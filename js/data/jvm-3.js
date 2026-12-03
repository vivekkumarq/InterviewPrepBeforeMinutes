appendTopic("jvm", [
{
  q: "What are the essential JDK command-line tools for diagnosis?",
  level: "advanced", hot: true, tags: ["tooling", "production"],
  a: `<pre><code># jcmd — the modern swiss army knife, prefer it over the older tools
jcmd                                   # list running JVMs
jcmd &lt;pid&gt; help                        # what this JVM supports
jcmd &lt;pid&gt; Thread.print                # thread dump (replaces jstack)
jcmd &lt;pid&gt; GC.heap_info                # heap usage by generation
jcmd &lt;pid&gt; GC.heap_dump /tmp/heap.hprof
jcmd &lt;pid&gt; GC.class_histogram          # object counts by class
jcmd &lt;pid&gt; VM.system_properties
jcmd &lt;pid&gt; VM.flags                    # what flags are ACTUALLY in effect
jcmd &lt;pid&gt; VM.native_memory summary    # needs -XX:NativeMemoryTracking=summary
jcmd &lt;pid&gt; JFR.start duration=60s filename=/tmp/r.jfr

# jstat — sampling, ideal for watching a trend
jstat -gcutil &lt;pid&gt; 1000               # S0 S1 E O M CCS YGC YGCT FGC FGCT GCT
# O climbing and never dropping after full GCs = a memory leak

# jmap / jstack / jinfo — older equivalents, still widely used
jmap -histo:live &lt;pid&gt; | head -30      # quick "what is filling the heap"
jstack &lt;pid&gt; | grep -A 20 "BLOCKED"

# jlink / jdeps — build a minimal runtime
jdeps --print-module-deps app.jar
jlink --add-modules java.base,java.sql --strip-debug --output /runtime</code></pre>
<p><strong>The order I would check things in:</strong></p>
<ol>
<li><strong>High CPU</strong>: run <code>top -H -p &lt;pid&gt;</code> to find the busy thread, convert its thread ID to hex, then look for <code>nid=0x...</code> in <code>jcmd Thread.print</code>.</li>
<li><strong>Requests hanging</strong>: take three thread dumps ten seconds apart. Whatever is <em>stuck</em> in the same place in all three is your problem; a deadlock is reported by name.</li>
<li><strong>Memory growing</strong>: run <code>jstat -gcutil</code> first (is the old generation getting fuller after each full GC?), then <code>jmap -histo:live</code>, and only take a full heap dump if you need one.</li>
<li><strong>Container killed with no Java error</strong>: check <code>VM.native_memory</code>, because the problem is outside the heap.</li>
</ol>
<p><strong>The practical catch:</strong> these tools must run as the same user and inside the same container. In Kubernetes, that means <code>kubectl exec</code> into the pod. On a distroless image there is no shell, so use <code>kubectl debug --target=app</code> to attach a container that can see the app's processes. Also note that <code>jcmd GC.heap_dump</code> pauses the JVM and writes a file as big as your heap, so take the pod out of the load balancer first.</p>`
},
{
  q: "How does the JVM handle exceptions and what do they cost?",
  level: "advanced", tags: ["performance", "internals"],
  a: `<p>Each method's bytecode has an <strong>exception table</strong> that maps ranges of instructions to their handlers. Throwing walks up the stack looking for a matching handler. So the <code>try</code> block itself costs nothing when nothing is thrown; only the <em>throw</em> costs.</p>
<pre><code>// The expensive part is fillInStackTrace(), called by the Throwable constructor.
// It walks the entire stack and captures every frame.

// Measured roughly: a normal return is ~1ns; throwing with a stack trace can be
// hundreds of ns to microseconds, and grows with stack depth.

// Sometimes justified for control-flow-heavy hot paths (parsers, state machines):
public class FastLookupException extends RuntimeException {
    public FastLookupException(String msg) {
        super(msg, null, false, false);       // no suppression, NO writable stack trace
    }
    // Or override: public Throwable fillInStackTrace() { return this; }
}</code></pre>
<p><strong>The rules that follow:</strong></p>
<ul>
<li><strong>Never use exceptions for normal control flow.</strong> Returning <code>Optional.empty()</code> or a result object is both faster and clearer than throwing on a cache miss.</li>
<li><strong>Do not catch and rethrow without adding anything</strong>: each new exception you throw captures another stack trace.</li>
<li><strong>Always keep the cause</strong>: <code>throw new OrderFailedException(msg, e)</code>. Losing the original is the most common code-review comment, and makes debugging production far harder.</li>
<li><strong>Watch out for exceptions with no stack trace in production</strong>: the JIT can replace an exception that is thrown again and again with a ready-made one that has <em>no</em> stack trace at all. That is where the confusing "exception with no message and no trace" in logs comes from. The flag is <code>-XX:-OmitStackTraceInFastThrow</code>, and it is worth setting in production so traces are always complete.</li>
</ul>
<pre><code>// The bug this flag causes: after thousands of NPEs at the same site,
// the JIT replaces them with a preallocated exception. Your logs then show:
// java.lang.NullPointerException: null      (no stack trace whatsoever)
-XX:-OmitStackTraceInFastThrow</code></pre>
<p>That last point is a strong signal: it comes from real production experience, not a textbook.</p>`
},
{
  q: "What is the difference between heap and off-heap memory, and when do you use direct buffers?",
  level: "advanced", tags: ["memory", "performance"],
  a: `<pre><code>ByteBuffer heap   = ByteBuffer.allocate(1024);        // inside the Java heap, GC-managed
ByteBuffer direct = ByteBuffer.allocateDirect(1024);  // NATIVE memory, outside the heap</code></pre>
<table>
<tr><th></th><th>Heap buffer</th><th>Direct buffer</th></tr>
<tr><td>Location</td><td>Java heap</td><td>Native memory</td></tr>
<tr><td>Allocation cost</td><td>Cheap</td><td>Expensive</td></tr>
<tr><td>GC pressure</td><td>Counts toward the heap</td><td>None, but freed only when the wrapper is collected</td></tr>
<tr><td>I/O</td><td>Copied to a native buffer first</td><td><strong>No copy</strong>: the OS reads/writes it directly</td></tr>
<tr><td>Bounded by</td><td><code>-Xmx</code></td><td><code>-XX:MaxDirectMemorySize</code></td></tr>
</table>
<p><strong>Why direct buffers exist:</strong> the OS cannot do I/O straight into a heap buffer, because the garbage collector might move it. So a heap buffer gets copied into a temporary native buffer on every read or write. A direct buffer removes that copy, which is why Netty, NIO channels and fast I/O libraries use them.</p>
<p><strong>The failure to know about:</strong> direct memory is <em>not</em> managed by the normal GC. A <code>DirectByteBuffer</code> is only freed when its small Java wrapper object is collected and its <code>Cleaner</code> runs. So if the heap has plenty of room, the GC has no reason to run, and native memory keeps growing until you get <code>OutOfMemoryError: Direct buffer memory</code>, or the container is killed. The heap looks perfectly healthy while the process dies.</p>
<pre><code>-XX:MaxDirectMemorySize=256m           # bound it explicitly; the default is roughly -Xmx
-XX:NativeMemoryTracking=summary       # then: jcmd &lt;pid&gt; VM.native_memory summary</code></pre>
<p><strong>Advice:</strong> use direct buffers for I/O buffers that live a long time and get reused (which is why Netty pools them), and never for short-lived ones, where the cost of allocating them outweighs the gain. And when a container is killed with code 137 while the heap looks healthy, direct buffers and thread stacks are the first two things to check.</p>`
},
{
  q: "What is GraalVM native image and what are the trade-offs?",
  level: "advanced", hot: true, tags: ["graalvm", "modern"],
  a: `<pre><code># Spring Boot 3 has first-class support
mvn -Pnative native:compile
./target/order-service                 # a standalone executable, no JVM required

# Or a container image
mvn -Pnative spring-boot:build-image</code></pre>
<table>
<tr><th></th><th>JVM</th><th>Native image</th></tr>
<tr><td>Startup</td><td>2–10 seconds</td><td><strong>~50 ms</strong></td></tr>
<tr><td>Memory (RSS)</td><td>300–500 MB</td><td><strong>50–100 MB</strong></td></tr>
<tr><td>Peak throughput</td><td><strong>Higher</strong>: the JIT optimises with runtime profiles</td><td>Lower: AOT compiled, no profile-guided JIT</td></tr>
<tr><td>Build time</td><td>Seconds</td><td><strong>3–10 minutes</strong></td></tr>
<tr><td>Image size</td><td>~250 MB</td><td>~80 MB</td></tr>
</table>
<p><strong>How it works, and why that limits you:</strong> native image does a <strong>closed-world analysis</strong> at build time. It must work out every class and method that can be reached, then compiles them ahead of time. Anything that is only worked out at runtime is invisible to it:</p>
<ul>
<li><strong>Reflection, dynamic proxies, JNI and resource loading</strong> must be listed in configuration. Spring's AOT processing generates most of this for you, which is why Spring Boot 3 made native images practical.</li>
<li><strong>No class loading at runtime</strong>: anything not there at build time does not exist.</li>
<li><strong>Static initialisers</strong> may run at build time, so a class that stores the current time or a hostname captures the <em>build machine's</em> value. A really confusing kind of bug.</li>
<li><strong>Debugging and profiling</strong> are harder; JFR works, but with more limits.</li>
</ul>
<p><strong>When it is worth it:</strong> serverless and scale-to-zero (where users notice cold starts), command-line tools, and very large numbers of replicas, where 400 MB × 200 pods is real money. <strong>When it is not:</strong> a long-running service where top throughput matters more than startup. A warmed-up JIT beats ahead-of-time code, so a native image can be noticeably slower under steady load.</p>
<p><strong>The middle ground worth naming:</strong> Class Data Sharing plus Spring AOT on a normal JVM gives a real startup improvement with none of the reflection limits. For a typical microservice, that is often the better deal.</p>`
}
]);
