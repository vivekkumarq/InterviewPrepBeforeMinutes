registerTopic("jvm", [
{
  q: "What are the JVM runtime memory areas?",
  level: "beginner", hot: true, tags: ["memory"],
  a: `<figure class="fig">
<svg viewBox="0 0 640 250" role="img" aria-label="JVM runtime memory areas">
  <rect class="dg-box" x="8" y="8" width="300" height="234" rx="10"/>
  <text class="dg-t" x="158" y="30" text-anchor="middle">Shared across all threads</text>
  <rect class="dg-fill" x="24" y="42" width="268" height="106" rx="8"/>
  <text class="dg-t" x="158" y="64" text-anchor="middle">Heap</text>
  <rect class="dg-fill2" x="38" y="74" width="118" height="30" rx="6"/><text class="dg-s" x="97" y="93" text-anchor="middle">Young (Eden+S0+S1)</text>
  <rect class="dg-fill2" x="164" y="74" width="118" height="30" rx="6"/><text class="dg-s" x="223" y="93" text-anchor="middle">Old / Tenured</text>
  <text class="dg-s" x="158" y="124" text-anchor="middle">all objects and arrays live here</text>
  <text class="dg-s" x="158" y="140" text-anchor="middle">-Xms / -Xmx</text>
  <rect class="dg-fill" x="24" y="158" width="268" height="34" rx="8"/>
  <text class="dg-t" x="158" y="179" text-anchor="middle">Metaspace (native memory)</text>
  <rect class="dg-fill" x="24" y="198" width="268" height="34" rx="8"/>
  <text class="dg-t" x="158" y="219" text-anchor="middle">Code Cache (JIT output)</text>
  <rect class="dg-box" x="326" y="8" width="306" height="234" rx="10"/>
  <text class="dg-t" x="479" y="30" text-anchor="middle">Per thread</text>
  <rect class="dg-fill2" x="342" y="42" width="274" height="52" rx="8"/>
  <text class="dg-t" x="479" y="64" text-anchor="middle">JVM Stack — frames</text>
  <text class="dg-s" x="479" y="82" text-anchor="middle">locals, operand stack, -Xss</text>
  <rect class="dg-fill2" x="342" y="104" width="274" height="42" rx="8"/>
  <text class="dg-t" x="479" y="130" text-anchor="middle">Program Counter register</text>
  <rect class="dg-fill2" x="342" y="156" width="274" height="42" rx="8"/>
  <text class="dg-t" x="479" y="182" text-anchor="middle">Native Method Stack (JNI)</text>
  <text class="dg-s" x="479" y="224" text-anchor="middle">StackOverflowError comes from here</text>
</svg>
<figcaption>Heap and Metaspace are shared; stacks and PC are per thread.</figcaption>
</figure>
<ul>
<li><strong>Heap</strong>: holds all objects and arrays. It is split into Young (Eden plus two Survivor spaces) and Old, and it is garbage collected. Running out gives <code>OutOfMemoryError: Java heap space</code>.</li>
<li><strong>Metaspace</strong> (which replaced PermGen in Java 8): holds class metadata in <em>native</em> memory, so it keeps growing until the OS runs out, unless you set <code>-XX:MaxMetaspaceSize</code>.</li>
<li><strong>JVM Stack</strong>: one per thread, with a frame for each method call holding its local variables and working values. Recursion that goes too deep gives <code>StackOverflowError</code>.</li>
<li><strong>PC register</strong>: the address of the current instruction, one per thread.</li>
<li><strong>Native method stack</strong>: used for JNI calls.</li>
<li><strong>Code cache</strong>: holds the native code the JIT produced. If it fills up, the JVM falls back to the interpreter and gets far slower.</li>
</ul>`
},
{
  q: "Explain the class loading process",
  level: "beginner", hot: true, tags: ["classloading"],
  a: `<p>Three phases, and the middle one has three smaller steps:</p>
<ol>
<li><strong>Loading</strong>: a ClassLoader reads the <code>.class</code> bytes and creates a <code>Class</code> object on the heap.</li>
<li><strong>Linking</strong>
  <ul>
  <li><em>Verification</em>: the bytecode is checked for safety (correct stack use, correct types). This is why you cannot hand-craft bytecode to get around the type system.</li>
  <li><em>Preparation</em>: memory is set aside and static fields get <strong>default</strong> values (0 or null).</li>
  <li><em>Resolution</em>: references to other classes by name are turned into real links (this may happen later, on first use).</li>
  </ul>
</li>
<li><strong>Initialization</strong>: static initialisers and static field assignments run, in source order, exactly once, safely across threads (the JVM holds a lock while it does this).</li>
</ol>
<p><strong>What triggers initialisation:</strong> <code>new</code>, reading a static field (except a compile-time constant, which is copied in at compile time), calling a static method, reflection, or initialising a subclass.</p>
<pre><code>class Config {
    static final String NAME = "svc";      // constant — inlined, does NOT trigger init
    static final Logger LOG = ...;         // not a constant — DOES trigger init
    static { System.out.println("init"); }
}</code></pre>`
},
{
  q: "What is the parent delegation model of class loaders?",
  level: "advanced", hot: true, tags: ["classloading"],
  a: `<p>Before loading a class itself, a class loader <strong>asks its parent first</strong>, all the way up to the top. Only if every loader above it fails does it try to load the class itself.</p>
<ol>
<li><strong>Bootstrap</strong> (native code, no Java object): the core JDK classes from <code>java.base</code>.</li>
<li><strong>Platform</strong> (formerly Extension): JDK modules beyond the core.</li>
<li><strong>Application/System</strong>: your classpath.</li>
<li><strong>Custom loaders</strong>: web containers, plugin systems, hot reload.</li>
</ol>
<p><strong>Why it works this way:</strong> security and consistency. If you write your own <code>java.lang.String</code>, asking the parent first means the bootstrap loader's real String always wins, so you cannot swap out core classes. It also guarantees one class per name along a chain of loaders.</p>
<p><strong>The key consequence:</strong> a class's identity is <em>(its full name + its class loader)</em>. The same class loaded by two loaders is two different types. That is exactly where the maddening <code>ClassCastException: com.x.Foo cannot be cast to com.x.Foo</code> comes from in application servers and hot-reload setups.</p>
<p>Frameworks that deliberately break this rule (Tomcat loads a web app's own classes first; OSGi uses a graph instead of a tree) do it to keep deployed applications apart from each other.</p>`
},
{
  q: "How does garbage collection work? Explain the generational hypothesis",
  level: "beginner", hot: true, tags: ["gc"],
  a: `<p>The <strong>weak generational hypothesis</strong>: most objects die young, and few references point from old objects to young ones. So the heap is split in two, and the young generation is collected much more often, and much more cheaply.</p>
<figure class="fig">
<svg viewBox="0 0 620 160" role="img" aria-label="Generational heap layout and object promotion">
  <rect class="dg-box" x="10" y="30" width="380" height="70" rx="8"/>
  <text class="dg-s" x="200" y="22" text-anchor="middle">Young Generation — minor GC, frequent and fast</text>
  <rect class="dg-fill" x="22" y="42" width="200" height="46" rx="6"/><text class="dg-t" x="122" y="70" text-anchor="middle">Eden</text>
  <rect class="dg-fill2" x="230" y="42" width="72" height="46" rx="6"/><text class="dg-s" x="266" y="70" text-anchor="middle">S0</text>
  <rect class="dg-fill2" x="308" y="42" width="72" height="46" rx="6"/><text class="dg-s" x="344" y="70" text-anchor="middle">S1</text>
  <path class="dg-line" d="M394 65 H424" marker-end="url(#g1)"/>
  <text class="dg-m" x="409" y="20" text-anchor="middle">age &gt; 15</text>
  <rect class="dg-fill" x="428" y="30" width="182" height="70" rx="8"/>
  <text class="dg-t" x="519" y="62" text-anchor="middle">Old Generation</text>
  <text class="dg-s" x="519" y="82" text-anchor="middle">major GC — slow</text>
  <text class="dg-s" x="200" y="124" text-anchor="middle">new objects allocated in Eden (TLAB, bump pointer)</text>
  <text class="dg-s" x="200" y="142" text-anchor="middle">survivors copied S0 ↔ S1 each minor GC, age++</text>
  <defs><marker id="g1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>Allocation in Eden, copying between survivors, promotion to Old.</figcaption>
</figure>
<p><strong>The cycle:</strong> new objects go into Eden. When Eden fills up, a <strong>minor GC</strong> runs. Live objects are copied to a survivor space and their age goes up by one, and everything else is thrown away in one go (a copying collector's cost depends on how much is <em>alive</em>, not how much is garbage). After surviving <code>-XX:MaxTenuringThreshold</code> cycles (15 by default), or if the survivor space overflows, objects are <strong>promoted</strong> to Old. When Old fills up, a <strong>major/full GC</strong> runs, which is much more expensive.</p>
<p><strong>Reachability:</strong> collection starts from the <em>GC roots</em> (local variables on stacks, static fields, JNI references, running threads) and marks everything it can reach from them. Anything unreachable is garbage. That is how Java handles objects that point at each other in a loop correctly, unlike simple reference counting.</p>`
},
{
  q: "Compare the garbage collectors: Serial, Parallel, CMS, G1, ZGC, Shenandoah",
  level: "advanced", hot: true, tags: ["gc", "tuning"],
  a: `<table>
<tr><th>Collector</th><th>Flag</th><th>Best for</th><th>Pause characteristic</th></tr>
<tr><td>Serial</td><td><code>-XX:+UseSerialGC</code></td><td>Small heaps, single core, containers &lt; 100 MB</td><td>Stop-the-world, single-threaded</td></tr>
<tr><td>Parallel (Throughput)</td><td><code>-XX:+UseParallelGC</code></td><td>Batch jobs where throughput beats latency</td><td>Stop-the-world, multithreaded</td></tr>
<tr><td>CMS</td><td>removed in 14</td><td>—</td><td>Concurrent marking, fragmentation issues</td></tr>
<tr><td><strong>G1</strong></td><td><code>-XX:+UseG1GC</code> (default since 9)</td><td>Most server apps, heaps 4–32 GB</td><td>Region-based, pause target ~200 ms</td></tr>
<tr><td><strong>ZGC</strong></td><td><code>-XX:+UseZGC</code></td><td>Very large heaps, latency-critical</td><td>Sub-millisecond, scales to TBs</td></tr>
<tr><td>Shenandoah</td><td><code>-XX:+UseShenandoahGC</code></td><td>Low latency, Red Hat builds</td><td>Concurrent compaction</td></tr>
</table>
<p><strong>G1 in one paragraph:</strong> it divides the heap into about 2,048 equal regions, and labels each one Eden, Survivor, Old or Humongous as needed. While the app runs, it marks which objects are alive, then collects the regions with the most garbage first (hence "garbage first"), copying the survivors and compacting as it goes. You set a goal, such as <code>-XX:MaxGCPauseMillis=200</code>, and it chooses how much to collect each time to try to meet it.</p>
<p><strong>Practical advice for the interview:</strong> "G1 is the default, and right for almost everything. I would only move to ZGC if the p99 latency targets were tight and the heap was large, and I would decide from GC logs, not from reputation."</p>`
},
{
  q: "What is a stop-the-world pause and how do you reduce it?",
  level: "advanced", tags: ["gc", "tuning"],
  a: `<p>A stop-the-world pause is when the JVM halts <em>all</em> application threads at a <strong>safepoint</strong>, so the collector can safely move objects or scan the roots. Every collector has some of these; modern ones keep them short by doing the marking while the app keeps running.</p>
<p><strong>How to reduce them:</strong></p>
<ul>
<li><strong>Allocate less.</strong> The cheapest object is the one you never create: reuse large buffers, use primitives instead of boxed types, and avoid needless temporary collections. Most GC problems are really allocation problems.</li>
<li><strong>Size the young generation properly.</strong> Too small, and objects get promoted too early, causing expensive full GCs. Too large, and minor pauses get longer.</li>
<li><strong>Use a low-pause collector</strong> (G1 with a pause target, or ZGC).</li>
<li><strong>Avoid humongous allocations</strong>: an object bigger than half a G1 region gets special, expensive handling.</li>
<li><strong>Watch for long safepoint times</strong> that have nothing to do with GC: revoking biased locks, huge counted loops with no safepoint checks, or <code>Thread.dump</code>. Turn on <code>-Xlog:safepoint</code>.</li>
</ul>
<p>Also, never call <code>System.gc()</code>. It asks for a full GC, and that is exactly why production systems switch it off with <code>-XX:+DisableExplicitGC</code>.</p>`
},
{
  q: "What causes OutOfMemoryError, and how do you diagnose it?",
  level: "advanced", hot: true, tags: ["production", "memory"],
  a: `<table>
<tr><th>Message</th><th>Cause</th></tr>
<tr><td><code>Java heap space</code></td><td>Genuine leak, undersized heap, or loading too much at once</td></tr>
<tr><td><code>GC overhead limit exceeded</code></td><td>&gt;98% of time in GC recovering &lt;2% heap. A leak, almost always</td></tr>
<tr><td><code>Metaspace</code></td><td>Class loader leak: repeated redeploys, dynamic proxy/CGLIB generation in a loop</td></tr>
<tr><td><code>unable to create new native thread</code></td><td>Thread leak or OS limit; each thread costs ~1 MB of native stack</td></tr>
<tr><td><code>Requested array size exceeds VM limit</code></td><td>Array larger than <code>Integer.MAX_VALUE - 2</code></td></tr>
<tr><td><code>Direct buffer memory</code></td><td>Off-heap <code>ByteBuffer</code>s not released: common with NIO and Netty</td></tr>
</table>
<p><strong>How to diagnose it:</strong></p>
<pre><code># 1. Always have this on in production
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/var/log/app/

# 2. Watch generation usage live
jstat -gcutil &lt;pid&gt; 1000        # OU column climbing after full GCs = leak

# 3. Cheap histogram — top consumers by class, no dump needed
jmap -histo:live &lt;pid&gt; | head -30

# 4. Full dump for real analysis
jcmd &lt;pid&gt; GC.heap_dump /tmp/heap.hprof</code></pre>
<p>Then open the dump in <strong>Eclipse MAT</strong> and run the Leak Suspects report. Look at the <em>dominator tree</em> and the <em>path to GC roots</em> to see what is holding on to the memory. The usual culprits: a cache or <code>static Map</code> with no size limit, a <code>ThreadLocal</code> never removed on a pooled thread, listeners that are registered but never removed, and streams or connections never closed.</p>`
},
{
  q: "What is JIT compilation, C1/C2 and tiered compilation?",
  level: "advanced", hot: true, tags: ["jit", "performance"],
  a: `<p>The JVM starts by <strong>interpreting</strong> bytecode, which is slow but starts instantly. It counts how often each method is called and each loop runs. Once a method is "hot", the <strong>JIT</strong> compiles it to native code.</p>
<ul>
<li><strong>C1 (client)</strong>: compiles quickly, optimises lightly. Good for startup.</li>
<li><strong>C2 (server)</strong>: compiles slowly, optimises heavily. Good for top speed in long-running apps.</li>
<li><strong>Tiered compilation</strong> (the default): uses C1 first for quick gains while collecting profiling data, then recompiles the hottest methods with C2 using that profile. The best of both.</li>
</ul>
<p><strong>Key optimisations to name:</strong></p>
<ul>
<li><strong>Inlining</strong>: the most valuable one. It removes the cost of the call, and makes every other optimisation possible.</li>
<li><strong>Escape analysis</strong>: if an object never leaves the method, it can be broken into plain local values and never allocated at all (in effect, stack allocation), and its locks can be removed.</li>
<li><strong>Loop unrolling, removing dead code, and working out constants in advance.</strong></li>
<li><strong>Guessing, with a way back</strong>: the JIT assumes a call site only ever sees one type, and inlines it. If a second implementation loads later, it throws that code away (deoptimises) and recompiles.</li>
</ul>
<p><strong>Why this matters in interviews:</strong> it is why naive microbenchmarks lie. The first thousand loops run in the interpreter, and code whose result is unused gets removed completely. Use <strong>JMH</strong>, which handles warm-up, dead-code removal and running in a fresh JVM.</p>
<p>An ahead-of-time alternative worth naming: <strong>GraalVM native-image</strong>, which gives up top throughput and some dynamic features in exchange for millisecond startup and low memory. It is the reason Quarkus exists.</p>`
},
{
  q: "How do you tune JVM memory for a container (Docker/Kubernetes)?",
  level: "advanced", hot: true, tags: ["tuning", "docker"],
  a: `<p><strong>The old problem:</strong> a JVM before Java 8u191 read the <em>host machine's</em> memory and cores, not the container's limit. So a 512 MB container would set a 4 GB heap and get killed by the kernel for using too much memory, with no Java stack trace at all.</p>
<pre><code># Modern JVMs are container-aware (UseContainerSupport is on by default).
# Size by percentage, not fixed values, so the same image works at any limit:
-XX:MaxRAMPercentage=75.0
-XX:InitialRAMPercentage=50.0

# Verify what the JVM actually thinks it has:
java -XX:+PrintFlagsFinal -version | grep -i maxheap</code></pre>
<p><strong>Why not 100%?</strong> The heap is not all the memory Java uses. Native memory also holds Metaspace, thread stacks (about 1 MB each), the code cache, GC bookkeeping and direct byte buffers. Leave roughly 25% spare. When the container is killed but the heap looks fine, use <strong>Native Memory Tracking</strong> (<code>-XX:NativeMemoryTracking=summary</code>, then <code>jcmd &lt;pid&gt; VM.native_memory summary</code>).</p>
<p><strong>Kubernetes details:</strong> set the container memory <em>limit</em> equal to the <em>request</em> for predictable behaviour. Keep CPU limits generous enough that GC threads are not throttled (CPU throttling causes mysterious latency spikes). And remember <code>-XX:ActiveProcessorCount</code> if the CPU limit is a fraction, because the GC and ForkJoin pool sizes are worked out from it.</p>`
},
{
  q: "What are strong, soft, weak and phantom references?",
  level: "advanced", tags: ["memory", "gc"],
  a: `<table>
<tr><th>Type</th><th>Collected when</th><th>Use case</th></tr>
<tr><td><strong>Strong</strong>: <code>Object o = new Object()</code></td><td>Never while reachable</td><td>Everything normal</td></tr>
<tr><td><strong>Soft</strong>: <code>SoftReference</code></td><td>Only when memory is tight, before OOM</td><td>Memory-sensitive caches</td></tr>
<tr><td><strong>Weak</strong>: <code>WeakReference</code></td><td>At the next GC once no strong refs exist</td><td>Canonicalising maps, metadata (<code>WeakHashMap</code>)</td></tr>
<tr><td><strong>Phantom</strong>: <code>PhantomReference</code></td><td>After finalisation; <code>get()</code> always returns null</td><td>Post-mortem cleanup of native resources (<code>Cleaner</code>)</td></tr>
</table>
<pre><code>ReferenceQueue&lt;LargeObject&gt; queue = new ReferenceQueue&lt;&gt;();
WeakReference&lt;LargeObject&gt; ref = new WeakReference&lt;&gt;(obj, queue);
LargeObject o = ref.get();     // may be null at any time — always check</code></pre>
<p><strong>A practical warning:</strong> soft references sound perfect for caches, but in practice the JVM clears them in a rough, unpredictable way, and they add GC pressure. A cache with a size limit and a clear eviction policy (Caffeine) is almost always the better engineering choice. Say that, instead of recommending soft references.</p>`
},
{
  q: "How do you read a GC log and decide whether GC is your problem?",
  level: "advanced", tags: ["gc", "production"],
  a: `<pre><code># Unified logging, Java 9+
-Xlog:gc*:file=/var/log/gc.log:time,uptime,level,tags:filecount=5,filesize=20M</code></pre>
<p><strong>What to look at, in order:</strong></p>
<ol>
<li><strong>GC throughput</strong>: the share of real time spent in GC. Under 5% is healthy; above 10% is a problem worth fixing.</li>
<li><strong>The spread of pauses</strong>: not the average, but the p99 and the maximum. One 8-second full GC will break your service's latency target even if the average looks fine.</li>
<li><strong>How full the old generation is <em>after</em> each full GC.</strong> This is the most telling number. If it keeps climbing for hours and never drops back to a baseline, you have a memory leak. If it levels off, your heap is simply too small for the data you are working with.</li>
<li><strong>Promotion rate</strong>: lots of objects surviving into Old means the young generation is too small, or objects are being held on to for too long.</li>
<li><strong>Allocation rate</strong> (MB/s): high rates mean frequent minor GCs, and this is often fixed in the code rather than by tuning.</li>
</ol>
<p>Tools: <strong>GCeasy.io</strong> for a quick analysis of an uploaded log, and JDK Mission Control with JFR for the full picture. And the honest way to put it: <em>"Most 'GC problems' are really allocation or leak problems. I only tune flags after I have looked at what the application is allocating."</em></p>`
},
{
  q: "What is the difference between StackOverflowError and OutOfMemoryError?",
  level: "beginner", tags: ["errors"],
  a: `<ul>
<li><strong><code>StackOverflowError</code></strong>: one thread's stack grew past <code>-Xss</code> (about 512 KB to 1 MB by default). The cause is recursion with no end, two methods calling each other forever, or a <code>toString()</code> or JPA relationship that loops back on itself. You can see the same lines repeating in the stack trace.</li>
<li><strong><code>OutOfMemoryError</code></strong>: the JVM cannot find room in the heap (or in metaspace or native memory). The cause is a leak or a heap that is too small.</li>
</ul>
<p>Both are <code>Error</code>s, not exceptions, so you should not catch them. The exception is that <code>StackOverflowError</code> is sometimes caught in recursive parsers, as a safety measure.</p>
<p><strong>Fixing deep recursion:</strong> turn it into a loop with your own stack. Java has no tail-call optimisation, so even a "tail recursive" method still uses up one frame per call. That is worth saying, because candidates often assume otherwise.</p>`
},
{
  q: "What are the JVM's memory-related startup flags you would set in production?",
  level: "advanced", tags: ["tuning"],
  a: `<pre><code># Heap — in containers use percentages
-XX:MaxRAMPercentage=75.0

# Collector (G1 is default; be explicit for clarity)
-XX:+UseG1GC -XX:MaxGCPauseMillis=200

# Diagnostics you will be grateful for at 3am
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/var/log/app/heapdump.hprof
-Xlog:gc*:file=/var/log/app/gc.log:time,uptime:filecount=5,filesize=20M
-XX:NativeMemoryTracking=summary

# Fail fast rather than limp along
-XX:+ExitOnOutOfMemoryError        # let the orchestrator restart the pod

# Flight Recorder, always-on low overhead profiling (~1%)
-XX:StartFlightRecording=disk=true,maxsize=200M,dumponexit=true

# Misc
-Djava.security.egd=file:/dev/./urandom   # avoids startup entropy stalls
-Duser.timezone=UTC</code></pre>
<p><strong>The approach to describe:</strong> start with the defaults plus flags that let you see what is going on, measure, then change one thing at a time. Copying a list of flags from a tuning blog into your service is how people make things slower and never find out.</p>`
},
{
  q: "What is a memory leak in Java if there is a garbage collector?",
  level: "advanced", hot: true, tags: ["memory", "production"],
  a: `<p>A Java memory leak is <strong>holding on to objects by accident</strong>: they are no longer needed, but can still be reached from a GC root, so the collector is right to refuse to free them.</p>
<p><strong>The classic causes:</strong></p>
<ul>
<li><strong>Static collections</strong>: a <code>static Map</code> used as a cache, with no eviction, grows forever.</li>
<li><strong>ThreadLocal in a thread pool</strong>: pooled threads never die, so the value is never released. Always call <code>remove()</code> in a finally block.</li>
<li><strong>Listeners and callbacks never removed</strong>: the publisher keeps a strong reference to the subscriber forever.</li>
<li><strong>Non-static inner classes</strong> keeping their outer object alive.</li>
<li><strong>Hash-map keys that were changed</strong>: the entry can no longer be found, but it is never removed.</li>
<li><strong>Resources never closed</strong>: streams, connections and their buffers.</li>
<li><strong>ClassLoader leaks</strong> on redeploy: one leftover reference keeps the whole old application in memory.</li>
<li><strong><code>substring</code> before Java 7</strong>: it kept the parent string's whole char array. Fixed in 7u6, but a good example from history.</li>
</ul>
<pre><code>// The textbook leak
public class Stack {
    private Object[] items = new Object[16];
    private int size;
    public Object pop() {
        return items[--size];       // the slot still references the object!
    }
    public Object popFixed() {
        Object o = items[--size];
        items[size] = null;         // eliminate the obsolete reference
        return o;
    }
}</code></pre>`
},
{
  q: "How does the JVM handle method invocation. What are the invoke bytecodes?",
  level: "advanced", tags: ["bytecode"],
  a: `<table>
<tr><th>Instruction</th><th>Used for</th><th>Dispatch</th></tr>
<tr><td><code>invokestatic</code></td><td>Static methods</td><td>Compile-time, no receiver</td></tr>
<tr><td><code>invokespecial</code></td><td>Constructors, <code>private</code> methods, <code>super.x()</code></td><td>Compile-time, exact method</td></tr>
<tr><td><code>invokevirtual</code></td><td>Normal instance methods</td><td>Runtime, via the class vtable</td></tr>
<tr><td><code>invokeinterface</code></td><td>Interface methods</td><td>Runtime, via itable: slightly slower lookup</td></tr>
<tr><td><code>invokedynamic</code></td><td>Lambdas, string concat, records' equals/hashCode</td><td>Bootstrapped once, then a linked call site</td></tr>
</table>
<p><code>invokedynamic</code> (Java 7, first added for dynamic languages) is the interesting one. The first time it runs, it calls a bootstrap method (<code>LambdaMetafactory</code>) that builds and links a <code>CallSite</code>; after that, calls go straight there. This is why lambdas do not each produce a class file, and why the JDK can change how they work between versions without you recompiling.</p>
<p>Use <code>javap -c YourClass</code> to see all this. Being able to say "I read the bytecode with javap" is a strong signal.</p>`
},
{
  q: "What is escape analysis and scalar replacement?",
  level: "advanced", tags: ["jit", "performance"],
  a: `<p><strong>Escape analysis</strong> is a check the JIT does to see whether a reference to an object can leave the method that created it. There are three outcomes:</p>
<ul>
<li><strong>No escape</strong>: the object is only used inside the method. The JIT can do <strong>scalar replacement</strong>: break the object into its separate fields and keep them in CPU registers. Nothing is allocated on the heap at all, so there is nothing for GC to collect.</li>
<li><strong>Argument escape</strong>: it is passed to another method but not stored. Only limited optimisation, though locks may still be removed.</li>
<li><strong>Global escape</strong>: it is stored in a field or returned. No optimisation.</li>
</ul>
<pre><code>public double distance(double x1, double y1, double x2, double y2) {
    Point a = new Point(x1, y1);      // does not escape
    Point b = new Point(x2, y2);      // does not escape
    return a.distanceTo(b);           // after inlining, both objects vanish
}</code></pre>
<p>It also allows <strong>lock elision</strong>: locking an object no other thread can see does nothing, so the lock is removed. That is why a <code>StringBuffer</code> used locally costs almost nothing today.</p>
<p><strong>The practical point for interviews:</strong> this is why "avoid allocation by writing your own object pools" is usually the wrong instinct in modern Java. Short-lived local objects are often free.</p>`
},
{
  q: "Explain how you would profile a slow Java application end to end",
  level: "advanced", hot: true, tags: ["production", "performance"],
  a: `<ol>
<li><strong>Measure before guessing.</strong> Pin down what "slow" means (p50/p95/p99 latency, throughput, error rate) from Micrometer or Prometheus, not from stories.</li>
<li><strong>Find the layer.</strong> Distributed tracing (Sleuth/OpenTelemetry, Zipkin/Jaeger) tells you whether the time goes in your service, in a call to another service, or in the database. Most "Java is slow" tickets turn out to be a database query.</li>
<li><strong>Check the easy, structural causes first</strong>: N+1 queries, a missing index, no connection pool, a blocking call that should be async, no caching, or a chatty API called in a loop.</li>
<li><strong>Profile the CPU</strong> with async-profiler or JFR, and read the flame graph. The widest frame is your bottleneck. <code>jcmd &lt;pid&gt; JFR.start duration=120s filename=r.jfr</code>.</li>
<li><strong>Profile allocation</strong>: the same tools show allocation flame graphs. High allocation rates cause GC pressure that looks like random latency.</li>
<li><strong>Check for contention</strong>: thread dumps showing many <code>BLOCKED</code> threads on one monitor, or JFR's lock events.</li>
<li><strong>Prove it with a benchmark.</strong> JMH for small pieces of code, a load test (k6, Gatling) for the whole service, and confirm the fix using the same measurement you started with.</li>
</ol>
<blockquote><p><strong>Build the answer around evidence.</strong> Interviewers are listening for "I measured, I found, I fixed, I checked", not a list of tools.</p></blockquote>`
},
{
  q: "What is the difference between Metaspace and PermGen?",
  level: "advanced", tags: ["memory"],
  a: `<table>
<tr><th></th><th>PermGen (≤ Java 7)</th><th>Metaspace (Java 8+)</th></tr>
<tr><td>Location</td><td>Part of the heap</td><td><strong>Native memory</strong></td></tr>
<tr><td>Default size</td><td>Fixed, small (64–82 MB)</td><td>Unlimited: grows until the OS says no</td></tr>
<tr><td>Flag</td><td><code>-XX:MaxPermSize</code></td><td><code>-XX:MaxMetaspaceSize</code></td></tr>
<tr><td>Contained</td><td>Class metadata, interned strings, static fields</td><td>Class metadata only (strings moved to heap in Java 7, statics to the class object)</td></tr>
<tr><td>Collection</td><td>Only on full GC, often ineffective</td><td>Per class loader, when a loader dies, all its metadata is freed together</td></tr>
</table>
<p><strong>Why it changed:</strong> PermGen was impossible to size correctly. Application servers with many redeploys hit <code>OutOfMemoryError: PermGen space</code> all the time. Metaspace grows as needed and frees metadata per class loader, which matches how classes really get unloaded.</p>
<p><strong>The new trap:</strong> because it has no limit by default, a class loader leak now uses up the <em>machine's</em> memory instead of throwing a clear error. Always set <code>-XX:MaxMetaspaceSize</code> in production.</p>`
}
]);
