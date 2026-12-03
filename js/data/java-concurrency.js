registerTopic("java-concurrency", [
{
  q: "What is the difference between a process and a thread?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<table>
<tr><th></th><th>Process</th><th>Thread</th></tr>
<tr><td>Memory</td><td>Own address space</td><td>Shares heap and metaspace with sibling threads</td></tr>
<tr><td>Private area</td><td>Everything</td><td>Own stack, program counter, native stack</td></tr>
<tr><td>Creation cost</td><td>Heavy</td><td>Light (~1 MB stack by default)</td></tr>
<tr><td>Communication</td><td>IPC: sockets, pipes, shared memory</td><td>Shared variables (which is why you need synchronisation)</td></tr>
<tr><td>Failure</td><td>Isolated</td><td>An uncaught error can take down the JVM</td></tr>
</table>
<p>The key consequence: threads share the heap, so <strong>any object that two threads can reach could have a race condition</strong>. Each thread's local variables and method frames live on its own stack, so they are automatically safe.</p>`
},
{
  q: "What are the states in a thread's lifecycle?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<figure class="fig">
<svg viewBox="0 0 640 200" role="img" aria-label="Thread lifecycle states">
  <rect class="dg-fill" x="10" y="80" width="96" height="34" rx="7"/><text class="dg-t" x="58" y="102" text-anchor="middle">NEW</text>
  <path class="dg-line" d="M110 97 H160" marker-end="url(#t1)"/><text class="dg-m" x="135" y="88" text-anchor="middle">start()</text>
  <rect class="dg-fill2" x="164" y="80" width="110" height="34" rx="7"/><text class="dg-t" x="219" y="102" text-anchor="middle">RUNNABLE</text>
  <path class="dg-line" d="M219 80 V44 H360" marker-end="url(#t1)"/><text class="dg-m" x="290" y="38" text-anchor="middle">lock held by other</text>
  <rect class="dg-box" x="364" y="28" width="110" height="32" rx="7"/><text class="dg-t" x="419" y="49" text-anchor="middle">BLOCKED</text>
  <path class="dg-line" d="M364 44 H300 V80" marker-end="url(#t1)"/>
  <path class="dg-line" d="M274 97 H360" marker-end="url(#t1)"/><text class="dg-m" x="317" y="90" text-anchor="middle">wait()/join()</text>
  <rect class="dg-box" x="364" y="80" width="110" height="34" rx="7"/><text class="dg-t" x="419" y="102" text-anchor="middle">WAITING</text>
  <path class="dg-line" d="M274 110 H340 V150 H360" marker-end="url(#t1)"/><text class="dg-m" x="300" y="146" text-anchor="middle">sleep(t)</text>
  <rect class="dg-box" x="364" y="134" width="140" height="34" rx="7"/><text class="dg-t" x="434" y="156" text-anchor="middle">TIMED_WAITING</text>
  <path class="dg-line" d="M219 114 V180 H540 V114" marker-end="url(#t1)"/>
  <rect class="dg-fill" x="516" y="80" width="112" height="34" rx="7"/><text class="dg-t" x="572" y="102" text-anchor="middle">TERMINATED</text>
  <text class="dg-m" x="380" y="192" text-anchor="middle">run() returns or throws</text>
  <defs><marker id="t1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>Six states from Thread.State: note RUNNABLE covers both "running" and "ready".</figcaption>
</figure>
<ul>
<li><strong>NEW</strong>: created, but <code>start()</code> has not been called. Calling <code>start()</code> twice throws <code>IllegalThreadStateException</code>.</li>
<li><strong>RUNNABLE</strong>: ready to run, and the operating system's scheduler decides when. Java does not tell "ready" and "running" apart.</li>
<li><strong>BLOCKED</strong>: waiting to get a <code>synchronized</code> monitor.</li>
<li><strong>WAITING</strong>: <code>wait()</code>, <code>join()</code>, or <code>LockSupport.park()</code> with no timeout.</li>
<li><strong>TIMED_WAITING</strong>: <code>sleep(t)</code>, <code>wait(t)</code>, <code>join(t)</code>, <code>tryLock(t)</code>.</li>
<li><strong>TERMINATED</strong>: <code>run()</code> has finished. A thread cannot be started again.</li>
</ul>`
},
{
  q: "start() vs run(). What happens if you call run() directly?",
  level: "beginner", hot: true, tags: ["basics", "gotcha"],
  a: `<p><code>start()</code> asks the JVM to create a new operating-system thread and call <code>run()</code> on it. Calling <code>run()</code> directly is just an ordinary method call <strong>on the current thread</strong>, with no concurrency at all.</p>
<pre><code>Thread t = new Thread(() -&gt; System.out.println(Thread.currentThread().getName()));
t.run();    // prints "main"     &lt;- no new thread
t.start();  // prints "Thread-0" &lt;- actual new thread</code></pre>
<p>This is the most common beginner trap in interviews. It also shows up as: "you have a thread pool, but everything runs one after another. Why?"</p>`
},
{
  q: "Runnable vs Callable vs Future",
  level: "beginner", hot: true, tags: ["executors"],
  a: `<table>
<tr><th></th><th>Runnable</th><th>Callable&lt;V&gt;</th></tr>
<tr><td>Method</td><td><code>void run()</code></td><td><code>V call() throws Exception</code></td></tr>
<tr><td>Returns a value</td><td>No</td><td>Yes</td></tr>
<tr><td>Checked exceptions</td><td>Cannot throw</td><td>Can throw</td></tr>
<tr><td>Since</td><td>1.0</td><td>1.5</td></tr>
</table>
<p><code>Future&lt;V&gt;</code> is a handle to a result that is not ready yet: <code>get()</code> (waits), <code>get(timeout)</code>, <code>cancel(mayInterrupt)</code>, <code>isDone()</code>.</p>
<pre><code>ExecutorService pool = Executors.newFixedThreadPool(4);
Future&lt;Invoice&gt; f = pool.submit(() -&gt; billingService.generate(orderId));  // Callable
try {
    Invoice inv = f.get(2, TimeUnit.SECONDS);
} catch (ExecutionException e) {
    // the task's exception is wrapped — unwrap with e.getCause()
} catch (TimeoutException e) {
    f.cancel(true);
}</code></pre>
<p><strong>Future's weaknesses</strong>, and the reason <code>CompletableFuture</code> exists: <code>get()</code> blocks, you cannot chain or combine futures, and there is no callback when it finishes.</p>`
},
{
  q: "What is synchronized? Method-level vs block-level, instance vs class lock",
  level: "beginner", hot: true, tags: ["locks"],
  a: `<p><code>synchronized</code> takes an object's <strong>monitor</strong>. Only one thread can hold a given monitor at a time, and releasing it creates a happens-before link, so it gives you both <em>mutual exclusion</em> (one thread at a time) and <em>visibility</em> (others see the changes).</p>
<pre><code>class Counter {
    private int count;

    public synchronized void inc() { count++; }          // locks 'this'
    public static synchronized void stat() { }           // locks Counter.class

    private final Object lock = new Object();
    public void incBlock() {
        // do expensive non-shared work here, outside the lock
        synchronized (lock) { count++; }                   // narrower critical section
    }
}</code></pre>
<ul>
<li>The <strong>instance lock</strong> (<code>this</code>) and the <strong>class lock</strong> (the <code>Class</code> object) are separate. A static synchronized method does not block an instance one.</li>
<li>Prefer a <strong>private final lock object</strong> over <code>this</code>. With <code>this</code>, any outside code can do <code>synchronized(yourObject)</code> and deadlock you.</li>
<li>Locks are <strong>reentrant</strong>: a thread can enter a monitor again that it already holds.</li>
<li>Never synchronize on a <code>String</code> literal or a boxed <code>Integer</code>: they are pooled or cached and shared across the whole JVM.</li>
</ul>`
},
{
  q: "What does volatile do, and what does it NOT do?",
  level: "beginner", hot: true, tags: ["jmm", "volatile"],
  a: `<p><strong>It does two things:</strong></p>
<ul>
<li><strong>Visibility</strong>: a write goes to main memory, and every later read sees it. Without it, a thread may keep the value cached in a register forever.</li>
<li><strong>Ordering</strong>: it adds memory barriers, which stop the compiler and CPU from reordering code across it. Everything written <em>before</em> a volatile write is visible to a thread that reads that volatile.</li>
</ul>
<p><strong>It does NOT make things atomic.</strong> <code>count++</code> is a read, a change and a write, three steps, so it still has a race condition on a volatile field.</p>
<pre><code>// Correct use: a flag
private volatile boolean running = true;
public void stop() { running = false; }
public void run() { while (running) { work(); } }   // without volatile: may loop forever

// Incorrect use: a counter
private volatile int count;
public void inc() { count++; }   // STILL RACY — use AtomicInteger</code></pre>
<p>The classic correct use, beyond flags, is the <strong>double-checked locking singleton</strong>. There, volatile stops another thread from seeing a half-built object, which could happen if creating the object and assigning it were reordered.</p>`
},
{
  q: "What is a race condition, and what is the difference from a data race?",
  level: "beginner", tags: ["jmm"],
  a: `<ul>
<li>A <strong>data race</strong> is an exact term from the Java Memory Model: two threads access the same memory location, at least one of them writes, and there is no happens-before order between them. The result is <em>undefined</em>, not just unpredictable.</li>
<li>A <strong>race condition</strong> is a correctness bug where the result depends on timing. You can have one even when every call is synchronised: "check, then act" across two atomic calls is the classic case.</li>
</ul>
<pre><code>// No data race (ConcurrentHashMap is thread-safe) but a REAL race condition
if (!map.containsKey(k)) {      // thread A and B both see false
    map.put(k, compute());      // one overwrites the other
}
// Fix: one atomic operation
map.computeIfAbsent(k, key -&gt; compute());</code></pre>
<p>The lesson to state: <em>thread-safe parts do not add up to a thread-safe program.</em> The atomic section must cover the whole rule you are protecting, not each call separately.</p>`
},
{
  q: "wait(), notify(), notifyAll(). How do they work and why must they be in a loop?",
  level: "advanced", hot: true, tags: ["locks"],
  a: `<p>These are <code>Object</code> methods, and you may only call them while holding that object's monitor, otherwise you get <code>IllegalMonitorStateException</code>. <code>wait()</code> <strong>releases the lock</strong> and pauses the thread. <code>notify()</code> wakes one waiting thread, and <code>notifyAll()</code> wakes them all. A woken thread must get the lock back before it carries on.</p>
<pre><code>synchronized (lock) {
    while (queue.isEmpty()) {     // WHILE, never IF
        lock.wait();
    }
    process(queue.poll());
}</code></pre>
<p><strong>Why use <code>while</code>:</strong></p>
<ol>
<li><strong>Spurious wakeups</strong> are allowed by the specification: a thread can return from <code>wait()</code> without anyone calling notify.</li>
<li><strong>Barging</strong>: between the notify and you getting the lock back, another thread may already have used up the condition.</li>
</ol>
<p><strong>notify versus notifyAll:</strong> <code>notify()</code> is only safe when every waiting thread is interchangeable and waiting for the same condition. Otherwise you can wake the wrong thread while the right one sleeps forever (a "missed signal" deadlock). Use <code>notifyAll()</code> by default, or better, use <code>Condition</code> objects with a <code>ReentrantLock</code>, which give you separate waiting groups (<code>notFull</code>, <code>notEmpty</code>).</p>
<p><code>sleep()</code> versus <code>wait()</code>: <code>sleep</code> is a static <code>Thread</code> method that <strong>keeps</strong> the lock; <code>wait</code> is an <code>Object</code> method that <strong>releases</strong> it.</p>`
},
{
  q: "What is a deadlock? How do you detect and prevent it?",
  level: "advanced", hot: true, tags: ["deadlock", "production"],
  a: `<p>Two or more threads each hold a lock that another needs, so none of them can move. It needs all four Coffman conditions at once: <strong>mutual exclusion, hold and wait, no preemption, and circular wait</strong>. Break any one of them and deadlock cannot happen.</p>
<pre><code>// Classic deadlock — inconsistent lock ordering
void transfer(Account from, Account to, BigDecimal amt) {
    synchronized (from) {
        synchronized (to) { from.debit(amt); to.credit(amt); }
    }
}
// transfer(A,B) on thread 1 and transfer(B,A) on thread 2 deadlock.

// Fix 1: global lock ordering
void transfer(Account from, Account to, BigDecimal amt) {
    Account first  = from.id() &lt; to.id() ? from : to;
    Account second = from.id() &lt; to.id() ? to   : from;
    synchronized (first) { synchronized (second) { ... } }
}

// Fix 2: timeout — break hold-and-wait
if (fromLock.tryLock(1, SECONDS)) {
    try { if (toLock.tryLock(1, SECONDS)) { try { ... } finally { toLock.unlock(); } } }
    finally { fromLock.unlock(); }
}</code></pre>
<p><strong>Finding it in production:</strong> <code>jstack &lt;pid&gt;</code> prints "Found one Java-level deadlock" with the exact cycle. You can also use <code>jcmd &lt;pid&gt; Thread.print</code>, VisualVM, or <code>ThreadMXBean.findDeadlockedThreads()</code> to raise alerts from code.</p>
<p>Also name its relatives: <strong>livelock</strong> (threads keep reacting to each other and get nowhere) and <strong>starvation</strong> (a thread never gets scheduled, or never wins the lock).</p>`
},
{
  q: "Explain the ExecutorService and thread pool parameters",
  level: "advanced", hot: true, tags: ["executors", "production"],
  a: `<pre><code>new ThreadPoolExecutor(
    corePoolSize,       // threads kept alive even when idle
    maximumPoolSize,    // hard ceiling
    keepAliveTime, unit,// idle timeout for threads above core
    workQueue,          // where tasks wait
    threadFactory,      // naming — do this, it saves you in thread dumps
    handler);           // rejection policy</code></pre>
<p><strong>How a task gets handled, including the surprising part:</strong></p>
<ol>
<li>Fewer than <code>core</code> threads: create a new thread.</li>
<li>Otherwise: <strong>put the task in the queue</strong>.</li>
<li>Queue full: create more threads, up to <code>max</code>.</li>
<li>Queue full and already at <code>max</code>: use the rejection handler.</li>
</ol>
<blockquote><p>With a queue that has <strong>no size limit</strong>, step 3 is never reached, so <code>maximumPoolSize</code> is quietly ignored. That is why <code>Executors.newFixedThreadPool</code> can queue millions of tasks until it runs out of memory.</p></blockquote>
<table>
<tr><th>Factory</th><th>Reality</th></tr>
<tr><td><code>newFixedThreadPool(n)</code></td><td>Unbounded <code>LinkedBlockingQueue</code> → OOM risk</td></tr>
<tr><td><code>newCachedThreadPool()</code></td><td><code>SynchronousQueue</code>, max = Integer.MAX_VALUE → unbounded thread creation</td></tr>
<tr><td><code>newSingleThreadExecutor()</code></td><td>Serial execution, unbounded queue</td></tr>
<tr><td><code>newVirtualThreadPerTaskExecutor()</code></td><td>Java 21: one virtual thread per task</td></tr>
</table>
<p><strong>Production advice:</strong> build the <code>ThreadPoolExecutor</code> yourself, with a size-limited queue and <code>CallerRunsPolicy</code> (which slows submitters down naturally, by making them do the work themselves). Size it: for CPU-heavy work, about cores + 1; for work that waits on I/O, about cores × (1 + wait time / compute time).</p>
<p>Always shut it down: <code>shutdown()</code>, then <code>awaitTermination()</code>, then <code>shutdownNow()</code>.</p>`
},
{
  q: "What is the Java Memory Model and happens-before?",
  level: "advanced", hot: true, tags: ["jmm"],
  a: `<p>The Java Memory Model (JMM) defines when a write by one thread becomes <em>visible</em> to another. Without it, compilers, CPUs and caches are free to reorder and cache anything, so "the order the code is written in" means nothing across threads.</p>
<p><strong>happens-before</strong> is the ordering guarantee: if A happens-before B, then everything A did is visible to B. The rules you should be able to list:</p>
<ol>
<li><strong>Program order</strong>: within one thread, each statement happens-before the ones after it.</li>
<li><strong>Monitor lock</strong>: unlocking a monitor happens-before any later lock of the same monitor.</li>
<li><strong>Volatile</strong>: a write to a volatile happens-before every later read of it.</li>
<li><strong>Thread start</strong>: <code>t.start()</code> happens-before anything inside <code>t</code>.</li>
<li><strong>Thread join</strong>: everything inside <code>t</code> happens-before <code>t.join()</code> returns.</li>
<li><strong>Final fields</strong>: final fields of a properly built object are visible without synchronisation.</li>
<li><strong>Transitivity</strong>: if A happens-before B and B happens-before C, then A happens-before C.</li>
</ol>
<p>What this means in practice: submitting to an executor happens-before the task runs. <code>CountDownLatch.countDown()</code> happens-before <code>await()</code> returns. Putting into a <code>BlockingQueue</code> happens-before taking it out. That is why handing an object over through a concurrent collection needs no extra synchronisation.</p>`
},
{
  q: "Atomic classes and CAS. How does AtomicInteger work without locks?",
  level: "advanced", hot: true, tags: ["atomics"],
  a: `<p>Atomics use <strong>compare-and-swap</strong> (CAS), a single CPU instruction (<code>lock cmpxchg</code> on x86) made available through <code>Unsafe</code>/<code>VarHandle</code>: "if the memory location still holds the value I expect, replace it; otherwise fail." <code>incrementAndGet</code> is a loop that keeps retrying it.</p>
<pre><code>// Conceptually what incrementAndGet does
int prev, next;
do {
    prev = get();
    next = prev + 1;
} while (!compareAndSet(prev, next));</code></pre>
<ul>
<li><strong>Non-blocking</strong>: no thread is ever paused, so there is no deadlock and no context-switch cost.</li>
<li><strong>When many threads fight over it</strong>, the retry loop burns CPU. That is why Java 8 added <code>LongAdder</code>/<code>DoubleAdder</code>, which keep separate cells for different threads and add them up when you read. They are far faster for busy counters (like metrics) that are written often and read rarely.</li>
<li><strong>The ABA problem</strong>: a value changes from A to B and back to A, and CAS wrongly succeeds. <code>AtomicStampedReference</code> adds a version number to fix it.</li>
</ul>
<p>The family: <code>AtomicInteger/Long/Boolean/Reference</code>, the array versions, <code>AtomicIntegerFieldUpdater</code>, and the modern <code>VarHandle</code> (Java 9+), which replaces <code>Unsafe</code>.</p>`
},
{
  q: "ReentrantLock vs synchronized. When do you need the explicit lock?",
  level: "advanced", tags: ["locks"],
  a: `<table>
<tr><th></th><th>synchronized</th><th>ReentrantLock</th></tr>
<tr><td>Release</td><td>Automatic (JVM)</td><td>Manual: <strong>must</strong> be in <code>finally</code></td></tr>
<tr><td>Try without blocking</td><td>No</td><td><code>tryLock()</code> / <code>tryLock(timeout)</code></td></tr>
<tr><td>Interruptible wait</td><td>No</td><td><code>lockInterruptibly()</code></td></tr>
<tr><td>Fairness</td><td>Always barging</td><td>Optional FIFO fairness</td></tr>
<tr><td>Condition variables</td><td>One wait set per object</td><td>Multiple <code>Condition</code>s</td></tr>
<tr><td>Lock across methods</td><td>No (block-scoped)</td><td>Yes</td></tr>
</table>
<pre><code>private final ReentrantLock lock = new ReentrantLock();
private final Condition notEmpty = lock.newCondition();
private final Condition notFull  = lock.newCondition();

public void put(T item) throws InterruptedException {
    lock.lock();
    try {
        while (isFull()) notFull.await();
        enqueue(item);
        notEmpty.signal();          // wakes only consumers, not producers
    } finally {
        lock.unlock();              // ALWAYS in finally
    }
}</code></pre>
<p><strong>Use <code>synchronized</code> by default</strong>: it is simpler, it cannot leave a lock locked by mistake, and modern JVMs optimise it well. Reach for <code>ReentrantLock</code> when you need a timeout, the ability to be interrupted, fairness, or several conditions. Also mention <code>ReentrantReadWriteLock</code> (many readers, one writer) and <code>StampedLock</code> (Java 8, with optimistic reads, but not reentrant).</p>`
},
{
  q: "CompletableFuture. How do you compose asynchronous calls?",
  level: "advanced", hot: true, tags: ["async"],
  a: `<pre><code>CompletableFuture&lt;Customer&gt; cf = CompletableFuture
    .supplyAsync(() -&gt; customerClient.fetch(id), ioPool)          // run async
    .thenApply(Customer::enrich)                                   // transform (sync)
    .thenCompose(c -&gt; CompletableFuture.supplyAsync(               // flatMap another future
            () -&gt; addressClient.fetch(c.addressId()), ioPool)
        .thenApply(c::withAddress))
    .orTimeout(3, TimeUnit.SECONDS)                                // Java 9+
    .exceptionally(ex -&gt; { log.warn("fallback", ex); return Customer.EMPTY; });

// Fan out and join
var orders  = CompletableFuture.supplyAsync(() -&gt; orderClient.byCustomer(id), ioPool);
var tickets = CompletableFuture.supplyAsync(() -&gt; ticketClient.byCustomer(id), ioPool);
CompletableFuture.allOf(orders, tickets).join();
var view = new CustomerView(orders.join(), tickets.join());</code></pre>
<p><strong>The differences they dig into:</strong></p>
<ul>
<li><code>thenApply</code> (returns a value) versus <code>thenCompose</code> (returns another future; this is the flatMap) versus <code>thenCombine</code> (merges two futures that do not depend on each other).</li>
<li><code>xxx</code> versus <code>xxxAsync</code>: without <code>Async</code>, the callback may run on the thread that finished the future, which could be a Netty I/O thread you must never block.</li>
<li><code>exceptionally</code> (recover from an error) versus <code>handle</code> (sees both the value and the exception) versus <code>whenComplete</code> (a side effect that does not change the result).</li>
<li><strong>Always pass your own executor.</strong> The default is the common ForkJoinPool, which has cores − 1 threads and is shared with parallel streams. One blocking call there starves the whole JVM.</li>
</ul>`
},
{
  q: "What are CountDownLatch, CyclicBarrier, Semaphore and Phaser?",
  level: "advanced", tags: ["synchronizers"],
  a: `<table>
<tr><th>Class</th><th>Purpose</th><th>Reusable</th><th>Typical use</th></tr>
<tr><td><code>CountDownLatch</code></td><td>Wait for N events to happen once</td><td><strong>No</strong>: one-shot</td><td>Wait for all services to warm up before serving traffic</td></tr>
<tr><td><code>CyclicBarrier</code></td><td>N threads wait for <em>each other</em></td><td>Yes</td><td>Iterative parallel simulations, batch phases</td></tr>
<tr><td><code>Semaphore</code></td><td>Limit concurrent access to N permits</td><td>Yes</td><td>Cap concurrent calls to a fragile downstream API</td></tr>
<tr><td><code>Phaser</code></td><td>Barrier with dynamic party registration</td><td>Yes</td><td>Variable-size phased workloads</td></tr>
<tr><td><code>Exchanger</code></td><td>Two threads swap objects</td><td>Yes</td><td>Buffer handoff pipelines</td></tr>
</table>
<pre><code>// Semaphore as a concurrency limiter — very common in microservices
private final Semaphore permits = new Semaphore(10);

public Response call(Request r) throws InterruptedException {
    if (!permits.tryAcquire(200, MILLISECONDS)) throw new TooManyRequestsException();
    try { return downstream.send(r); }
    finally { permits.release(); }   // finally, always
}</code></pre>
<p>The key difference interviewers want: a latch counts <em>events</em> and cannot be reset. A barrier counts <em>threads</em>, and resets by itself for the next round.</p>`
},
{
  q: "What are virtual threads (Project Loom) and when do they help?",
  level: "advanced", hot: true, tags: ["loom", "modern-java"],
  a: `<p>Virtual threads (final in <strong>Java 21</strong>) are lightweight threads that the JVM schedules onto a small pool of operating-system "carrier" threads. Creating millions is fine: each one starts with a few hundred bytes of stack on the heap, instead of about 1 MB of native stack.</p>
<pre><code>// One virtual thread per task — no pool sizing needed
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (var request : requests) {
        executor.submit(() -&gt; handle(request));   // blocking I/O is now fine
    }
}
// Spring Boot 3.2+: spring.threads.virtual.enabled=true</code></pre>
<p><strong>Why they matter:</strong> when a virtual thread blocks on I/O, the JVM <em>takes it off</em> its carrier thread, and the carrier goes off to run other work. You get the scalability of reactive programming while keeping simple, blocking, step-by-step code that is easy to debug and has real stack traces.</p>
<p><strong>They help</strong> with work that waits on I/O and has lots of concurrency (typical microservices calling databases and other services). <strong>They do not help</strong> CPU-heavy work, because you still cannot go beyond your number of cores.</p>
<p><strong>Warnings to mention:</strong> pinning. A virtual thread inside a <code>synchronized</code> block, holding a lock while it does blocking I/O, cannot be taken off its carrier (mostly fixed in Java 24, but use <code>ReentrantLock</code> to be safe). And thread pools become a bad idea, because virtual threads are meant to be created one per task, not pooled.</p>`
},
{
  q: "How would you implement a thread-safe singleton?",
  level: "advanced", hot: true, tags: ["patterns", "locks"],
  a: `<p>Four approaches, best first:</p>
<pre><code>// 1. Enum — Effective Java's recommendation. Serialization- and reflection-safe.
public enum ConfigService {
    INSTANCE;
    public String get(String key) { ... }
}

// 2. Initialization-on-demand holder — lazy, no synchronisation, JVM-guaranteed
public class ConfigService {
    private ConfigService() {}
    private static class Holder { static final ConfigService INSTANCE = new ConfigService(); }
    public static ConfigService getInstance() { return Holder.INSTANCE; }
}

// 3. Double-checked locking — volatile is MANDATORY
public class ConfigService {
    private static volatile ConfigService instance;
    public static ConfigService getInstance() {
        if (instance == null) {                      // no lock on the hot path
            synchronized (ConfigService.class) {
                if (instance == null) instance = new ConfigService();
            }
        }
        return instance;
    }
}</code></pre>
<p><strong>Why volatile is required in #3:</strong> <code>new</code> is three steps: set aside memory, run the constructor, assign the reference. Without volatile, steps 2 and 3 can be swapped, so another thread can see a non-null reference to a half-built object. The memory barrier stops that.</p>
<p><strong>In practice with Spring:</strong> just declare a <code>@Component</code>. Spring beans are singletons managed by the container, and they are easy to test and mock, unlike a static singleton, which is global changeable state and a nightmare to test.</p>`
},
{
  q: "What is ThreadLocal and what is its danger?",
  level: "advanced", tags: ["threadlocal", "memory"],
  a: `<p><code>ThreadLocal&lt;T&gt;</code> gives each thread its own separate copy of a variable, stored in a map on the <code>Thread</code> object itself.</p>
<pre><code>private static final ThreadLocal&lt;SimpleDateFormat&gt; FORMAT =
    ThreadLocal.withInitial(() -&gt; new SimpleDateFormat("yyyy-MM-dd"));  // SDF is not thread-safe

// Real-world uses
MDC.put("traceId", traceId);         // SLF4J logging context = ThreadLocal
SecurityContextHolder.getContext();  // Spring Security's authenticated user
TransactionSynchronizationManager;   // Spring's current transaction/connection</code></pre>
<p><strong>The danger: memory leaks in thread pools.</strong> Pool threads live forever, so anything you put in a ThreadLocal can still be reached after the request ends. It is worse in web servers: the value may point to a classloader, which stops the whole application from being unloaded when you redeploy.</p>
<pre><code>try {
    context.set(tenantId);
    process();
} finally {
    context.remove();   // NON-NEGOTIABLE in a pooled environment
}</code></pre>
<p><strong>Also note:</strong> ThreadLocals are not passed to child threads (<code>InheritableThreadLocal</code> does that, with its own leak risks), and they disappear across async boundaries. That is one of the real difficulties of reactive code, and it is why Java 21 added <code>ScopedValue</code> as a safer replacement that cannot be changed and cleans itself up automatically.</p>`
},
{
  q: "What is the ForkJoinPool and work stealing?",
  level: "advanced", tags: ["parallel"],
  a: `<p><code>ForkJoinPool</code> is built for divide-and-conquer work. Each worker thread has its own <strong>double-ended queue</strong>. It pushes and pops its own subtasks at the front (last in, first out, which uses the cache well), and when it runs out of work it <strong>steals</strong> from the <em>back</em> of another thread's queue (first in, first out, so it takes the biggest, oldest chunk). This keeps every core busy with very little competition.</p>
<pre><code>class SumTask extends RecursiveTask&lt;Long&gt; {
    private static final int THRESHOLD = 10_000;
    private final int[] a; private final int lo, hi;

    protected Long compute() {
        if (hi - lo &lt;= THRESHOLD) {              // small enough: do it directly
            long s = 0; for (int i = lo; i &lt; hi; i++) s += a[i]; return s;
        }
        int mid = (lo + hi) &gt;&gt;&gt; 1;
        SumTask left = new SumTask(a, lo, mid);
        left.fork();                              // async
        long right = new SumTask(a, mid, hi).compute();  // do half yourself
        return right + left.join();
    }
}</code></pre>
<p>Parallel streams use the <strong>common</strong> ForkJoinPool, which has <code>cores - 1</code> threads and is shared by the whole JVM. So blocking inside a parallel stream starves every other parallel stream and every default <code>CompletableFuture</code> in the process. It is the most common misuse in production.</p>`
},
{
  q: "How do you handle exceptions in threads and executors?",
  level: "advanced", tags: ["executors", "production"],
  a: `<p>An exception that escapes <code>run()</code> quietly kills that thread, with no stack trace unless you catch it. The behaviour depends on how the task was submitted, and that is the trap:</p>
<ul>
<li><code>execute(Runnable)</code>: the exception reaches the thread's <code>UncaughtExceptionHandler</code> and gets printed.</li>
<li><code>submit(...)</code>: the exception is <strong>caught inside the Future and swallowed</strong>. If nobody calls <code>get()</code>, you never find out it happened. This quietly loses errors in production.</li>
</ul>
<pre><code>// 1. Global safety net
Thread.setDefaultUncaughtExceptionHandler((t, e) -&gt; log.error("Uncaught in {}", t.getName(), e));

// 2. Named threads + handler via a factory (use Spring's or Guava's builder)
ThreadFactory tf = r -&gt; {
    Thread t = new Thread(r, "billing-worker");
    t.setUncaughtExceptionHandler((th, e) -&gt; log.error("worker died", e));
    return t;
};

// 3. Best: never let it escape the task
executor.submit(() -&gt; {
    try { doWork(); }
    catch (Exception e) { log.error("task failed for {}", id, e); metrics.increment("task.failed"); }
});

// 4. With CompletableFuture
future.exceptionally(ex -&gt; { log.error("async failed", ex); return fallback; });</code></pre>
<p>Also handle <code>InterruptedException</code> properly: either pass it on, or set the flag again with <code>Thread.currentThread().interrupt()</code>. Swallowing it breaks cancellation and clean shutdown everywhere further up.</p>`
},
{
  q: "What is the difference between concurrency and parallelism?",
  level: "beginner", tags: ["fundamentals"],
  a: `<ul>
<li><strong>Concurrency</strong>: dealing with many things at once (how the work is structured). Tasks make progress in overlapping periods of time, and even a single core can be concurrent by switching between tasks.</li>
<li><strong>Parallelism</strong>: doing many things at the same moment (how the work runs). It needs several cores.</li>
</ul>
<p>Rob Pike's line is the one to use: <em>"Concurrency is about dealing with lots of things at once. Parallelism is about doing lots of things at once."</em></p>
<p>What this means in practice: a web server handling 10,000 connections on 8 cores is highly concurrent but barely parallel. Making it faster means less blocking (async I/O, virtual threads), not more cores.</p>`
},
{
  q: "How do you stop a thread gracefully? Why is stop() deprecated?",
  level: "advanced", tags: ["lifecycle", "production"],
  a: `<p><code>Thread.stop()</code> was deprecated (and removed in Java 20) because it throws <code>ThreadDeath</code> at any random point in the bytecode. That releases every lock at once and leaves shared objects <strong>corrupted and half-updated</strong>, in a way you can neither recover from nor detect.</p>
<p><strong>The correct way is cooperative interruption:</strong></p>
<pre><code>class Worker implements Runnable {
    public void run() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Task t = queue.take();       // throws InterruptedException, CLEARS the flag
                process(t);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();   // restore the flag
                break;                                // then exit
            }
        }
        cleanup();
    }
}
thread.interrupt();   // request, not command</code></pre>
<p>Interruption is only a <em>request</em>: it sets a flag, and blocking methods (<code>sleep</code>, <code>wait</code>, <code>take</code>, <code>join</code>) respond by throwing <code>InterruptedException</code>. Code that never checks the flag and never blocks will not stop, so long CPU loops must check <code>isInterrupted()</code> themselves. Note that <code>InputStream.read()</code> on a socket can <em>not</em> be interrupted; close the socket instead.</p>
<p>For executors: <code>shutdown()</code> stops taking new work and lets the queue finish. <code>shutdownNow()</code> interrupts the running tasks and hands back the ones still waiting.</p>`
},
{
  q: "Explain the producer-consumer problem and implement it three ways",
  level: "advanced", tags: ["patterns"],
  a: `<pre><code>// 1. BlockingQueue — always the right answer in real code
BlockingQueue&lt;Order&gt; q = new ArrayBlockingQueue&lt;&gt;(100);
// producer
q.put(order);          // blocks when full = backpressure
// consumer
Order o = q.take();    // blocks when empty

// 2. wait/notify — what they ask you to write on the whiteboard
class Buffer&lt;T&gt; {
    private final Queue&lt;T&gt; q = new LinkedList&lt;&gt;();
    private final int cap;

    public synchronized void put(T item) throws InterruptedException {
        while (q.size() == cap) wait();
        q.add(item);
        notifyAll();
    }
    public synchronized T take() throws InterruptedException {
        while (q.isEmpty()) wait();
        T item = q.poll();
        notifyAll();
        return item;
    }
}

// 3. Lock + Conditions — the precise version, no lost wakeups
private final ReentrantLock lock = new ReentrantLock();
private final Condition notFull = lock.newCondition(), notEmpty = lock.newCondition();
// put: while(full) notFull.await(); ... notEmpty.signal();
// take: while(empty) notEmpty.await(); ... notFull.signal();</code></pre>
<p>Version 3 is better than 2 in every way, because <code>signal()</code> on a specific condition only wakes the threads that can actually continue, avoiding the stampede that <code>notifyAll()</code> causes.</p>`
},
{
  q: "You see high CPU in production on a Java service. How do you find the cause?",
  level: "advanced", hot: true, tags: ["production", "debugging"],
  a: `<ol>
<li><strong>Confirm it is the JVM:</strong> run <code>top</code> and note the PID.</li>
<li><strong>Find the busy thread:</strong> <code>top -H -p &lt;pid&gt;</code> shows CPU per thread. Take the guilty thread ID and turn it into hex: <code>printf '%x\\n' &lt;tid&gt;</code>.</li>
<li><strong>Take a thread dump:</strong> <code>jstack &lt;pid&gt; &gt; dump.txt</code> (take three dumps, ten seconds apart, so you can tell what is <em>stuck</em> from what is <em>busy</em>). Search for the hex ID as <code>nid=0x...</code> and read that stack.</li>
<li><strong>Read the pattern:</strong>
  <ul>
  <li>GC threads are busy: it is a memory problem, not a CPU one. Check <code>jstat -gcutil &lt;pid&gt; 1000</code>; a loop of full GCs maxes out every core.</li>
  <li>Your business thread is in a tight loop: an endless loop, or an O(n²) algorithm on data that has grown.</li>
  <li>Many threads <code>BLOCKED</code> on the same monitor: lock contention.</li>
  <li>Regex in the stack: catastrophic backtracking (ReDoS).</li>
  </ul>
</li>
<li><strong>Profile it properly:</strong> async-profiler or JFR (<code>jcmd &lt;pid&gt; JFR.start duration=60s filename=r.jfr</code>) gives a flame graph that names the method within seconds.</li>
<li><strong>Match it to a deploy or a traffic change</strong>: Micrometer/Prometheus timelines usually point straight at the release.</li>
</ol>
<blockquote><p>Give this as a <em>procedure</em>, not a guess. Interviewers score the methodical approach far more than the root cause you end up finding.</p></blockquote>`
}
]);
