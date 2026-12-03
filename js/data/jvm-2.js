appendTopic("jvm", [
{
  q: "What is the difference between the stack and the heap?",
  level: "beginner", hot: true, tags: ["memory"],
  a: `<table>
<tr><th></th><th>Stack</th><th>Heap</th></tr>
<tr><td>Scope</td><td>Per thread</td><td>Shared by all threads</td></tr>
<tr><td>Holds</td><td>Method frames: locals, parameters, return address, operand stack</td><td>All objects and arrays</td></tr>
<tr><td>Lifetime</td><td>Popped when the method returns</td><td>Until unreachable, then GC</td></tr>
<tr><td>Allocation</td><td>Push/pop: extremely fast</td><td>Bump pointer in TLAB, plus GC cost</td></tr>
<tr><td>Size</td><td><code>-Xss</code>, ~512 KB–1 MB per thread</td><td><code>-Xmx</code>, gigabytes</td></tr>
<tr><td>Overflow</td><td><code>StackOverflowError</code></td><td><code>OutOfMemoryError</code></td></tr>
<tr><td>Thread safety</td><td>Inherently safe, not shared</td><td>Needs synchronisation</td></tr>
</table>
<pre><code>void process() {
    int count = 5;                    // primitive local -> on the STACK
    Order order = new Order();        // reference on the stack, OBJECT on the heap
    int[] data = new int[100];        // reference on stack, array on heap
}   // frame popped: count and the references vanish; the objects become garbage</code></pre>
<p><strong>The key consequence:</strong> local variables and parameters belong to one thread automatically, which is why a method that only touches local variables is always thread-safe. The moment a reference escapes into a field, a static, or another thread, you need to think about synchronisation.</p>
<p><strong>A detail worth adding:</strong> escape analysis softens this rule. If the JIT can prove an object never leaves the method, it may break it into plain values and, in effect, put it on the stack, so it never touches the heap at all.</p>`
},
{
  q: "What is a TLAB and how does object allocation actually work?",
  level: "advanced", tags: ["memory", "performance"],
  a: `<p>A <strong>Thread-Local Allocation Buffer</strong> is a private piece of Eden given to each thread. Allocating inside it is just a <em>pointer bump</em> (move a pointer forward and return the old value), with no locking at all.</p>
<pre><code>// Conceptually, allocating in a TLAB:
if (tlabTop + objectSize &lt;= tlabEnd) {
    address = tlabTop;
    tlabTop += objectSize;        // no CAS, no lock — a few nanoseconds
} else {
    address = allocateSlowPath(); // request a new TLAB, or allocate directly in Eden
}</code></pre>
<p><strong>Why this matters:</strong> without TLABs, every allocation from every thread would fight over one shared pointer using CAS. TLABs make allocation in Java really cheap, often cheaper than <code>malloc</code> in C, because there is no searching for free space and no locking.</p>
<p><strong>Consequences to state:</strong></p>
<ul>
<li>Large objects that do not fit in a TLAB go straight into Eden (or straight into Old if they are bigger than <code>-XX:PretenureSizeThreshold</code>), which is slower and can leave gaps.</li>
<li>Each thread's TLAB size adjusts itself: a thread that allocates a lot gets a bigger one.</li>
<li>Some space at the end of each TLAB is wasted, but only a little; <code>-XX:+PrintTLAB</code> or JFR shows how much.</li>
</ul>
<p><strong>The practical point for interviews:</strong> "allocating is cheap, and collecting short-lived objects is nearly free". A generational collector's cost depends on the objects that <em>survive</em>, not on the garbage. That is why the old advice to pool objects is wrong in modern Java, and why the real problem is objects that live longer than they should.</p>`
},
{
  q: "How do you analyse a heap dump?",
  level: "advanced", hot: true, tags: ["production", "debugging"],
  a: `<pre><code># Capture — always have this flag on in production
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/var/log/app/

# On demand
jcmd &lt;pid&gt; GC.heap_dump /tmp/heap.hprof         # preferred
jmap -dump:live,format=b,file=/tmp/heap.hprof &lt;pid&gt;

# Quick look without a dump — top consumers by class
jmap -histo:live &lt;pid&gt; | head -30</code></pre>
<p><strong>Then open it in Eclipse MAT and work through it in this order:</strong></p>
<ol>
<li><strong>Leak Suspects report</strong>: MAT's automatic analysis is right surprisingly often, so start there.</li>
<li><strong>Dominator tree</strong>: sorts objects by <em>retained</em> heap (everything that would be freed if this object went away). This is the key idea: a <code>HashMap</code> that is 5 MB itself might be keeping 800 MB alive.</li>
<li><strong>Path to GC roots</strong>: on the biggest holder, choose "exclude weak/soft references", and MAT shows you exactly which chain of references is keeping it alive. That chain <em>is</em> your bug.</li>
<li><strong>Histogram</strong>: group by class to spot things like "3 million <code>char[]</code>" or "400,000 <code>OrderDto</code>".</li>
<li><strong>OQL</strong> for targeted queries, such as finding every map above a certain size.</li>
</ol>
<p><strong>Shallow versus retained size</strong> is the difference interviewers listen for. Shallow size is the object itself. Retained size is the object plus everything that only it keeps alive. Only retained size tells you how much freeing it would win back.</p>
<p><strong>The usual culprits found this way:</strong> a collection held by a static or a singleton with no eviction, ThreadLocals never removed on pooled threads, listeners never unregistered, a cache with no size limit, duplicate <code>String</code>s (MAT has a report just for these), and oversized session state.</p>
<p><strong>A practical warning:</strong> taking a heap dump pauses the JVM and writes a file as big as your heap. Do it on one instance taken out of the load balancer, not across every server at peak time.</p>`
},
{
  q: "What are the JVM's just-in-time deoptimisation and OSR?",
  level: "advanced", tags: ["jit", "internals"],
  a: `<p><strong>Deoptimisation</strong> is the JIT throwing away compiled code and going back to the interpreter, because a guess it made turned out to be wrong.</p>
<p>The JIT optimises by <em>guessing</em>, based on what it has seen so far:</p>
<ul>
<li><strong>Class hierarchy analysis</strong>: "only <code>JdbcOrderRepository</code> implements this interface, so I will inline it directly." If a second implementation loads later, that guess is broken, and the method is deoptimised and recompiled.</li>
<li><strong>Branch profiling</strong>: "this null check has never been true", so the JIT compiles in a rare-case trap instead of the branch. The first null triggers deoptimisation.</li>
<li><strong>Type profiling</strong> at a call site that has only ever seen one type of object.</li>
</ul>
<p><strong>On-Stack Replacement (OSR)</strong> handles the opposite problem. A method with a long-running loop might never be called again, so the normal "compile it before the next call" rule never kicks in. OSR compiles the method <em>while it is running</em>, and switches the running frame over to the compiled version in the middle of the loop.</p>
<pre><code># Observe it
-XX:+PrintCompilation        # 'made not entrant' / 'made zombie' = deoptimisation
                             # '%' in the output = OSR compilation</code></pre>
<p><strong>Why this matters in practice:</strong></p>
<ul>
<li>It explains <strong>warm-up</strong>: a service really is slower for its first few thousand requests. That is why load balancers should send traffic to a new instance gradually, and why benchmarks must warm up (use JMH).</li>
<li>Repeated deoptimisation makes performance <em>drop</em> after a new code path gets used, for example when a rarely used implementation loads for the first time in production.</li>
<li>It is why call sites that see many types (five or more implementations at one call) are slower: the JIT cannot inline by guessing.</li>
</ul>`
},
{
  q: "What is the difference between -Xmx, -Xms and container memory limits?",
  level: "beginner", hot: true, tags: ["tuning", "production"],
  a: `<table>
<tr><th>Flag</th><th>Meaning</th></tr>
<tr><td><code>-Xms</code></td><td>Initial heap size: the heap starts here</td></tr>
<tr><td><code>-Xmx</code></td><td>Maximum heap: the ceiling for the Java heap only</td></tr>
<tr><td><code>-Xss</code></td><td>Stack size per thread</td></tr>
<tr><td><code>-XX:MaxMetaspaceSize</code></td><td>Class metadata ceiling (native memory)</td></tr>
<tr><td><code>-XX:MaxRAMPercentage</code></td><td>Heap as a percentage of <em>available</em> memory: container-aware</td></tr>
</table>
<p><strong>The critical point: <code>-Xmx</code> is not the total memory the process uses.</strong> The total (RSS) is roughly:</p>
<pre><code>heap (-Xmx)
 + metaspace + compressed class space
 + code cache (JIT output, up to ~240 MB)
 + thread stacks (threads × -Xss)
 + GC data structures (G1 remembered sets etc.)
 + direct/mapped ByteBuffers (Netty, NIO)
 + JVM and native library overhead</code></pre>
<p>That is why a container with <code>--memory=1g</code> and <code>-Xmx1g</code> gets killed by the kernel with <strong>no Java stack trace at all</strong>. The JVM never ran out of Java heap; the container's memory limit killed the process.</p>
<pre><code># Correct for containers — scales with whatever limit is applied
-XX:MaxRAMPercentage=75.0
-XX:MaxMetaspaceSize=256m
-XX:+ExitOnOutOfMemoryError
-XX:NativeMemoryTracking=summary        # then: jcmd &lt;pid&gt; VM.native_memory summary</code></pre>
<p><strong>Setting <code>-Xms</code> equal to <code>-Xmx</code></strong> is common in production. It avoids pauses for resizing the heap and makes memory use predictable, at the cost of claiming it all up front. And exit code <strong>137</strong> from a container means SIGKILL: check for <code>OOMKilled: true</code> before assuming it was a problem in Java.</p>`
},
{
  q: "How does String interning and the compact string optimisation work?",
  level: "advanced", tags: ["string", "memory"],
  a: `<p><strong>Compact Strings (Java 9)</strong> changed how <code>String</code> stores its text, from <code>char[]</code> (2 bytes per character) to <code>byte[]</code> plus a one-byte <em>coder</em> flag. Latin-1 text uses one byte per character; only strings with characters outside Latin-1 use UTF-16.</p>
<pre><code>// Java 8:  private final char[] value;
// Java 9+: private final byte[] value;
//          private final byte coder;   // LATIN1 = 0, UTF16 = 1</code></pre>
<p>In a typical Java application, where most strings are ASCII log messages, keys and IDs, this roughly <strong>halves</strong> the memory used by strings, and strings are often 25–40% of the live heap. It was one of the biggest free wins in the JVM's history.</p>
<p><strong>Interning</strong> is a separate mechanism: the string pool keeps one shared copy of each distinct value.</p>
<pre><code>String a = "config";                  // literal — interned automatically at class load
String b = new String("config");      // new heap object
a == b;                               // false
a == b.intern();                      // true

// Tuning the pool
-XX:StringTableSize=1000003           // prime number; default is 65536
-XX:+PrintStringTableStatistics</code></pre>
<p><strong>When interning by hand helps, and when it hurts:</strong> it helps when you parse millions of records with a small set of repeated values (country codes, statuses), because it merges the duplicates. It hurts when values are mostly unique, because you fill the pool with strings that are never reused, and the pool itself becomes a memory problem. Note that the pool moved from PermGen to the heap in Java 7, so interned strings <em>can</em> be collected once nothing refers to them.</p>
<p><strong>Usually better options:</strong> an enum for a fixed set of values, or <code>-XX:+UseStringDeduplication</code> with G1, which lets the GC quietly share identical <code>byte[]</code> arrays without you calling <code>intern()</code> anywhere.</p>`
},
{
  q: "What is Java Flight Recorder and how do you use it?",
  level: "advanced", hot: true, tags: ["profiling", "production"],
  a: `<p>JFR is an event recorder built into the JVM, with very low overhead (about 1%). Unlike a sampling profiler you add from outside, it is designed to run <strong>all the time in production</strong>.</p>
<pre><code># Always-on recording, dumped if the JVM exits
-XX:StartFlightRecording=disk=true,maxsize=200M,maxage=6h,dumponexit=true,filename=/var/log/app.jfr

# Start on a running JVM when something looks wrong
jcmd &lt;pid&gt; JFR.start name=diag duration=120s filename=/tmp/diag.jfr settings=profile
jcmd &lt;pid&gt; JFR.dump  name=diag filename=/tmp/now.jfr
jcmd &lt;pid&gt; JFR.stop  name=diag

# Read it: JDK Mission Control (GUI), or the CLI
jfr summary /tmp/diag.jfr
jfr print --events CPULoad,GarbageCollection /tmp/diag.jfr</code></pre>
<p><strong>What it captures that logs and metrics cannot:</strong> CPU sampling per method with full stacks; <strong>allocation profiling</strong> (which line allocates the most, which is usually more useful than CPU); every GC event with its cause and pause time; lock contention and blocking; exceptions thrown (including ones you catch and swallow); thread parks; socket and file I/O with durations; and JVM-internal events like safepoints and compilation.</p>
<p><strong>Why this is the right answer to "how do you profile production":</strong> it is already in the JVM, needs no restart or agent, has limited overhead, and captures the time <em>before</em> an incident if you run it continuously with <code>maxage</code>. Being able to say "we had JFR running with a 6-hour rolling buffer, so when latency spiked I dumped the recording and had the allocation stack within minutes" is a strong, concrete answer.</p>
<p>You can also record your own events with the <code>jdk.jfr.Event</code> API, so business timings appear on the same timeline as GC and I/O.</p>`
},
{
  q: "What causes a StackOverflowError and how do you fix deep recursion?",
  level: "beginner", tags: ["errors", "debugging"],
  a: `<p>Each method call pushes a frame holding its local variables, parameters and working values. Going past <code>-Xss</code> (about 512 KB to 1 MB by default) throws <code>StackOverflowError</code>.</p>
<p><strong>Common causes:</strong></p>
<ul>
<li>Recursion with no end, or a missing base case.</li>
<li><strong>Methods calling each other in a circle</strong>: <code>equals</code> calls <code>hashCode</code>, which calls <code>equals</code>.</li>
<li><strong>A <code>toString()</code> that loops</strong> across a two-way JPA relationship: <code>Order.toString()</code> prints its items, and each item prints its order. Lombok's <code>@ToString</code> and <code>@Data</code> cause this all the time.</li>
<li>A getter that calls itself by mistake: <code>public String getName() { return getName(); }</code>.</li>
<li>Very deep object graphs during recursive serialisation.</li>
</ul>
<pre><code>// Recursive — one frame per element; overflows around 10-20k depth
int sum(Node n) { return n == null ? 0 : n.value + sum(n.next); }

// Iterative with an explicit stack — heap-bounded, no frame limit
int sum(Node head) {
    int total = 0;
    for (Node n = head; n != null; n = n.next) total += n.value;
    return total;
}

// Tree traversal converted to an explicit stack
Deque&lt;TreeNode&gt; stack = new ArrayDeque&lt;&gt;();
stack.push(root);
while (!stack.isEmpty()) {
    var node = stack.pop();
    visit(node);
    if (node.right != null) stack.push(node.right);
    if (node.left  != null) stack.push(node.left);
}</code></pre>
<p><strong>Important point:</strong> <strong>Java has no tail-call optimisation.</strong> Writing a method in tail-recursive form does not help, because every call still uses up a frame. Raising <code>-Xss</code> is a stopgap that also multiplies memory across every thread; turning the recursion into a loop is the real fix. Read the stack trace for the repeating cycle: it names the loop straight away.</p>`
},
{
  q: "What is the difference between G1 and ZGC in practical terms?",
  level: "advanced", tags: ["gc", "tuning"],
  a: `<table>
<tr><th></th><th>G1</th><th>ZGC</th></tr>
<tr><td>Default since</td><td>Java 9</td><td>Opt-in (<code>-XX:+UseZGC</code>)</td></tr>
<tr><td>Pause target</td><td>Soft goal, typically 50–200 ms</td><td><strong>Sub-millisecond</strong>, independent of heap size</td></tr>
<tr><td>Heap size sweet spot</td><td>4–32 GB</td><td>8 GB to multiple TB</td></tr>
<tr><td>Generational</td><td>Yes</td><td>Yes, since Java 21</td></tr>
<tr><td>Throughput</td><td>Higher</td><td>~5–15% lower: concurrent work costs CPU</td></tr>
<tr><td>Memory overhead</td><td>Lower</td><td>Higher (coloured pointers, load barriers)</td></tr>
</table>
<p><strong>How they work differently:</strong> G1 divides the heap into about 2,048 regions and does most of its marking while the app runs, but <em>evacuation</em> (copying the survivors) stops the world, so pause time grows with how much live data it moves. ZGC uses <strong>coloured pointers and load barriers</strong> to move objects <em>while the application keeps running</em>, so almost nothing stops the world, and pause time does not depend on heap size.</p>
<pre><code># G1, the sensible default for most services
-XX:+UseG1GC -XX:MaxGCPauseMillis=200

# ZGC, when p99 latency matters more than raw throughput
-XX:+UseZGC -XX:+ZGenerational</code></pre>
<p><strong>How to choose, honestly:</strong> "G1 is the default and the right choice for the vast majority of services. I would only move to ZGC with evidence: GC logs showing pauses that break our latency target, or a heap so large that G1's evacuation pauses grow. And I would test it under load, because ZGC gives up some throughput to get low latency, so a batch job might get slower."</p>
<p>Also mention that <strong>Parallel GC</strong> is still the right choice for batch work that cares about throughput and not pauses, and <strong>Serial GC</strong> for small containers, where extra GC threads would only add overhead.</p>`
},
{
  q: "How do you reduce a Java application's startup time?",
  level: "advanced", tags: ["performance", "production"],
  a: `<p>Startup time matters for autoscaling, rolling deploys, serverless and local development. Tackle it in this order:</p>
<ol>
<li><strong>Measure first</strong>: <code>-Xlog:class+load</code>, and Spring's <code>BufferingApplicationStartup</code> shown at <code>/actuator/startup</code>, tell you whether the time goes on loading classes, creating beans, or a slow call to something outside.</li>
<li><strong>Load fewer classes</strong>: remove unused starters and dependencies. Every auto-configuration is checked at startup.</li>
<li><strong>Class Data Sharing (CDS)</strong>: parse class metadata ahead of time into a shared archive, so the JVM just maps it in instead of parsing:
<pre><code>java -XX:ArchiveClassesAtExit=app.jsa -jar app.jar
java -XX:SharedArchiveFile=app.jsa -jar app.jar     # typically 20-40% faster startup</code></pre>
Spring Boot 3.3+ automates this with <code>-Dspring.aot.enabled</code> plus CDS.</li>
<li><strong>Limit tiered compilation for short-lived processes</strong>: <code>-XX:TieredStopAtLevel=1</code> skips the expensive C2 compiler. Great for command-line tools and tests; wrong for long-running servers, which need C2's top speed.</li>
<li><strong>Lazy initialisation</strong>: <code>spring.main.lazy-initialization=true</code>. Excellent for development and tests, but risky in production, because failures move from startup to the first request.</li>
<li><strong>Spring AOT + GraalVM native image</strong>: startup drops from seconds to tens of milliseconds, and memory use by 5–10×. The costs are long builds, limits on reflection (it needs configuration), and lower top throughput than a warmed-up JVM.</li>
<li><strong>Put off work that is not essential</strong>: do not warm caches or run migrations inside <code>@PostConstruct</code>. Let a readiness probe hold back traffic instead.</li>
<li><strong><code>-Djava.security.egd=file:/dev/./urandom</code></strong>: avoids waiting for random-number entropy, which can add seconds on some containers.</li>
</ol>
<p>For a long-running service, startup time mainly matters for deployment speed and how fast autoscaling responds, so CDS and trimming dependencies are usually enough. Native image is worth its complexity when you scale down to zero or run many short-lived instances.</p>`
},
{
  q: "What is the Java Module System (JPMS) and did it matter?",
  level: "advanced", tags: ["modules", "java9"],
  a: `<pre><code>// module-info.java
module com.acme.orders {
    requires java.sql;                       // dependencies are explicit
    requires transitive com.acme.domain;     // consumers get this too
    exports com.acme.orders.api;             // ONLY this package is public
    // com.acme.orders.internal stays inaccessible even though its classes are public
    opens com.acme.orders.dto to com.fasterxml.jackson.databind;  // reflection access
    provides OrderExporter with PdfExporter; // ServiceLoader
}</code></pre>
<p><strong>What it gives you:</strong> real encapsulation beyond <code>public</code> (a public class in a package that is not exported cannot be reached from outside the module); dependencies that are written down and checked at compile time; dependable configuration (missing or duplicate modules fail at startup, not later at runtime); and <code>jlink</code>, which builds a small runtime image containing only the modules you use, which is very handy for small container images.</p>
<p><strong>The honest assessment</strong>, which is what interviewers want:</p>
<ul>
<li><strong>Few applications have adopted it.</strong> Most Spring Boot services never write a <code>module-info.java</code>; they run everything on the classpath as the "unnamed module".</li>
<li><strong>Its real impact was on the JDK itself.</strong> Splitting the JDK into modules made <code>jlink</code> possible, removed <code>rt.jar</code>, and, most importantly, allowed <strong>the JDK's internal APIs to be locked away</strong>. That is why <code>sun.misc.Unsafe</code> and reflection into internals now need <code>--add-opens</code>, which broke many libraries when teams moved from Java 8 to 11 and later.</li>
<li><strong>Where you meet it in practice:</strong> adding <code>--add-opens java.base/java.lang=ALL-UNNAMED</code> to make an older library work, and using <code>jlink</code>/<code>jdeps</code> to shrink a runtime image.</li>
</ul>
<p>Saying "it mattered hugely inside the JDK, and much less in typical application code" is a more believable answer than either praising it or dismissing it outright.</p>`
}
]);
