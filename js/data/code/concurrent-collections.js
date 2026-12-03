registerCode("concurrent-collections", {
intro: `<p>Wrapping a collection in a lock makes it safe, but slow: every thread queues up on one monitor. Concurrent collections are built for many threads at once instead, with smaller locks, reads that take no lock, and iterators that never throw.</p>
<table>
<tr><th>Need</th><th>Java</th><th>Python</th></tr>
<tr><td>Shared map</td><td><code>ConcurrentHashMap</code></td><td><code>dict</code> (atomic ops) + lock for compounds</td></tr>
<tr><td>Shared queue</td><td><code>ConcurrentLinkedQueue</code></td><td><code>collections.deque</code></td></tr>
<tr><td>Producer / consumer</td><td><code>ArrayBlockingQueue</code></td><td><code>queue.Queue</code></td></tr>
<tr><td>Async producer / consumer</td><td><code>Flow</code>, reactive streams</td><td><code>asyncio.Queue</code></td></tr>
<tr><td>Read-mostly list</td><td><code>CopyOnWriteArrayList</code></td><td>Copy on write by hand</td></tr>
</table>
<p><strong>Fail-fast versus weakly consistent:</strong> an <code>ArrayList</code> iterator throws <code>ConcurrentModificationException</code> if the list changes while you loop over it. A concurrent collection's iterator never throws; it just may not show the very latest writes. Both are deliberate, and the second is what lets you loop over a collection while others write to it.</p>
<p><strong>The trap that remains with every concurrent collection:</strong> each single operation is atomic, but <em>combinations</em> are not. <code>if (!map.containsKey(k)) map.put(k, v)</code> is a race, however thread-safe the map is. Use the built-in atomic combined methods instead.</p>`,
questions: [
{
  slug: "shared-map", n: 185, title: "A Dictionary Shared by Many Threads", difficulty: "medium",
  statement: `<p>Several threads read and update the same map. Make it correct without making every operation wait in one line.</p>`,
  approaches: [
    { name: "Synchronised wrapper", time: "—", space: "O(n)",
      note: "Correct, but every operation goes through one lock. Reads block other reads, which is the worst possible behaviour for a cache that is mostly read.",
      java: `Map<String, Integer> map =
        Collections.synchronizedMap(new HashMap<>());

map.put("a", 1);                      // one global lock

// And iteration STILL needs manual synchronisation:
synchronized (map) {
    for (Map.Entry<String, Integer> e : map.entrySet()) { ... }
}`,
      python: `import threading

lock = threading.Lock()
data: dict[str, int] = {}

with lock:
    data["a"] = 1` },
    { name: "ConcurrentHashMap with atomic compounds", time: "O(1) average", space: "O(n)", best: true,
      note: "Reads take no lock, and writes lock only the bucket they touch. The combined methods are the important part: they turn check-then-act into one atomic operation.",
      java: `ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();

// RACE: two separate operations, another thread can slip between them
if (!map.containsKey(key)) map.put(key, compute(key));      // WRONG

// Atomic: computed at most once, even under contention
map.computeIfAbsent(key, k -> compute(k));

map.merge(key, 1, Integer::sum);          // atomic increment
map.putIfAbsent(key, 0);                  // atomic insert-if-missing
map.compute(key, (k, v) -> v == null ? 1 : v + 1);
map.replace(key, oldValue, newValue);     // atomic CAS on a value

// No null keys or values: null would be ambiguous with "absent"`,
      python: `import threading

# CPython dict get/set are atomic under the GIL
cache: dict[str, int] = {}
cache["a"] = 1                     # atomic
value = cache.get("a")             # atomic

# But check-then-act is NOT, exactly as in Java:
lock = threading.Lock()

def compute_if_absent(key: str):
    value = cache.get(key)
    if value is not None:
        return value
    with lock:
        if key not in cache:       # re-check INSIDE the lock
            cache[key] = compute(key)
        return cache[key]

# setdefault is atomic, but it evaluates the default eagerly:
cache.setdefault(key, 0)` }
  ],
  note: `<p><strong>Keep the lambda inside <code>computeIfAbsent</code> short.</strong> It runs while the bucket is locked, so a slow call there blocks every other key in the same bucket, and changing the same map from inside it can deadlock completely.</p>
<p><code>size()</code> on a <code>ConcurrentHashMap</code> is only an estimate while other threads are changing it. Do not build logic that relies on it being exact.</p>`
},
{
  slug: "shared-queue", n: 186, title: "A Work Queue Shared by Many Threads", difficulty: "medium",
  statement: `<p>Many threads add work, and many take it. Nothing may be lost or handed out twice.</p>`,
  approaches: [
    { name: "Non-blocking queue", time: "O(1)", space: "O(n)",
      note: "Lock-free, using compare-and-swap. poll() returns null straight away when the queue is empty, so the caller has to decide what to do, which usually means a busy loop you did not want.",
      java: `Queue<Task> queue = new ConcurrentLinkedQueue<>();   // unbounded

queue.offer(task);                    // never blocks
Task t = queue.poll();                // null if empty, does NOT wait

// The caller ends up spinning, which burns CPU:
while (running) {
    Task next = queue.poll();
    if (next == null) { Thread.onSpinWait(); continue; }
    handle(next);
}`,
      python: `from collections import deque

queue: deque = deque()                # append/popleft are atomic
queue.append(task)
try:
    task = queue.popleft()
except IndexError:
    task = None                       # empty` },
    { name: "Bounded blocking queue", time: "O(1)", space: "O(capacity)", best: true,
      note: "Consumers wait when the queue is empty instead of spinning, and producers wait when it is full, which is backpressure. The size limit is the important part: with no limit, overload ends in an out-of-memory error.",
      java: `BlockingQueue<Task> queue = new ArrayBlockingQueue<>(1000);   // BOUNDED

// producer
queue.put(task);                      // blocks when full: BACKPRESSURE
queue.offer(task, 1, TimeUnit.SECONDS);   // or give up

// consumer
Task t = queue.take();                // blocks until something arrives
Task t2 = queue.poll(5, TimeUnit.SECONDS);   // or give up`,
      python: `import queue

work: queue.Queue = queue.Queue(maxsize=1000)    # BOUNDED

work.put(task)                        # blocks when full
work.put(task, timeout=1)             # or raises queue.Full

task = work.get()                     # blocks until available
task = work.get(timeout=5)            # or raises queue.Empty
work.task_done()                      # pairs with join()` }
  ],
  note: `<p><strong>Always put a limit on the queue.</strong> <code>Executors.newFixedThreadPool</code> uses an unlimited <code>LinkedBlockingQueue</code>, so under constant overload it keeps queueing until the heap runs out, instead of pushing back. That is the most common production failure with Java thread pools.</p>`
},
{
  slug: "producer-consumer", n: 187, title: "Producer and Consumers", difficulty: "medium",
  statement: `<p>One or more producers create work, and several consumers process it. Shut down cleanly when the input runs out.</p>`,
  approaches: [
    { name: "Blocking queue with poison pills", time: "—", space: "O(capacity)", best: true,
      note: "A special \"stop\" value (a sentinel) tells each consumer to finish. Send exactly one per consumer, and put it back after taking it, so it reaches everyone if the number of consumers changes.",
      java: `public class Pipeline {
    private static final Task POISON = new Task("STOP");
    private final BlockingQueue<Task> queue = new ArrayBlockingQueue<>(1000);

    public void run(List<Task> work, int consumers) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(consumers);

        for (int i = 0; i < consumers; i++) {
            pool.submit(() -> {
                while (true) {
                    Task t = queue.take();
                    if (t == POISON) {
                        queue.put(POISON);       // pass it on to the next
                        return;
                    }
                    try { handle(t); }
                    catch (Exception e) { log.error("task failed", e); }
                }
            });
        }

        for (Task t : work) queue.put(t);        // blocks when full
        queue.put(POISON);                       // one is enough: it propagates

        pool.shutdown();
        pool.awaitTermination(1, TimeUnit.MINUTES);
    }
}`,
      python: `import queue
import threading

POISON = object()

def run(work: list, consumers: int = 4) -> None:
    q: queue.Queue = queue.Queue(maxsize=1000)

    def consume() -> None:
        while True:
            item = q.get()
            if item is POISON:
                q.put(POISON)            # pass it on
                q.task_done()
                return
            try:
                handle(item)
            except Exception:
                log.exception("task failed")
            finally:
                q.task_done()

    threads = [threading.Thread(target=consume) for _ in range(consumers)]
    for t in threads:
        t.start()

    for item in work:
        q.put(item)
    q.put(POISON)

    for t in threads:
        t.join()` },
    { name: "Shutdown flag with a timeout", time: "—", space: "O(capacity)",
      note: "An alternative when the producer cannot add a sentinel: consumers poll with a timeout and check a volatile flag each time.",
      java: `private volatile boolean running = true;

void consume() {
    while (running || !queue.isEmpty()) {
        Task t = queue.poll(200, TimeUnit.MILLISECONDS);
        if (t != null) handle(t);
    }
}

void stop() { running = false; }`,
      python: `import queue
import threading

stop = threading.Event()

def consume(q: queue.Queue) -> None:
    while not stop.is_set() or not q.empty():
        try:
            item = q.get(timeout=0.2)
        except queue.Empty:
            continue
        handle(item)
        q.task_done()` }
  ],
  note: `<p><strong>Catch exceptions inside the consumer loop.</strong> An uncaught exception silently kills that consumer thread. The queue keeps filling, and throughput quietly halves, with nothing in the logs to explain why.</p>
<p>The order in <code>running || !queue.isEmpty()</code> matters in the flag version: checking only the flag would throw away whatever is still in the queue at shutdown.</p>`
},
{
  slug: "async-channels", n: 188, title: "Async Producer and Consumers", difficulty: "hard",
  statement: `<p>The same producer/consumer shape, but without giving each participant its own thread.</p>`,
  approaches: [
    { name: "Async queue on an event loop", time: "—", space: "O(capacity)", best: true,
      note: "C#'s Channels match asyncio.Queue in Python, and a blocking queue plus virtual threads in Java. Nothing holds up an OS thread while waiting.",
      java: `// Java 21: virtual threads make the blocking version async in effect.
// A blocked virtual thread unmounts, so its carrier runs something else.
BlockingQueue<Task> queue = new ArrayBlockingQueue<>(1000);

try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100; i++) {          // 100 cheap consumers
        executor.submit(() -> {
            while (true) {
                Task t = queue.take();       // unmounts, costs no OS thread
                if (t == POISON) { queue.put(POISON); return; }
                handle(t);
            }
        });
    }
    executor.submit(() -> {
        for (Task t : source) queue.put(t);
        queue.put(POISON);
        return null;
    });
}`,
      python: `import asyncio

async def pipeline(source, consumers: int = 10) -> None:
    queue: asyncio.Queue = asyncio.Queue(maxsize=1000)

    async def consume(worker_id: int) -> None:
        while True:
            item = await queue.get()
            try:
                if item is None:             # sentinel
                    return
                await handle(item)
            finally:
                queue.task_done()

    workers = [asyncio.create_task(consume(i)) for i in range(consumers)]

    async for item in source:
        await queue.put(item)                # waits when full: backpressure

    for _ in workers:
        await queue.put(None)                # one sentinel per consumer

    await asyncio.gather(*workers)` }
  ],
  note: `<p>With an async queue, send <strong>one sentinel per consumer</strong> instead of relying on putting it back: coroutines return as soon as they see the sentinel, and putting it back can race with the gather.</p>
<p><code>queue.join()</code> waits until <code>task_done()</code> has been called for every item, which is the cleaner signal to shut down when you do not know how many items there were.</p>`
},
{
  slug: "channel-pipeline", n: 189, title: "A Processing Pipeline", difficulty: "hard",
  statement: `<p>Chain several stages (fetch, parse, enrich, save), each running at the same time, with backpressure between them.</p>`,
  approaches: [
    { name: "A bounded queue between each stage", time: "—", space: "O(stages·capacity)", best: true,
      note: "Each stage reads from one queue and writes to the next. Limiting every queue means a slow stage slows the whole pipeline down, instead of using more and more memory. That is the whole point of the design.",
      java: `public class Pipeline {
    private final BlockingQueue<Raw> parsed = new ArrayBlockingQueue<>(500);
    private final BlockingQueue<Record> enriched = new ArrayBlockingQueue<>(500);

    public void start() {
        var executor = Executors.newVirtualThreadPerTaskExecutor();

        executor.submit(() -> {                       // stage 1: fetch+parse
            for (String line : source()) parsed.put(parse(line));
            parsed.put(Raw.END);
            return null;
        });

        executor.submit(() -> {                       // stage 2: enrich
            while (true) {
                Raw r = parsed.take();
                if (r == Raw.END) { enriched.put(Record.END); return null; }
                enriched.put(enrich(r));              // blocks if stage 3 lags
            }
        });

        executor.submit(() -> {                       // stage 3: persist
            List<Record> batch = new ArrayList<>(100);
            while (true) {
                Record rec = enriched.take();
                if (rec == Record.END) { flush(batch); return null; }
                batch.add(rec);
                if (batch.size() == 100) { flush(batch); batch.clear(); }
            }
        });
    }
}`,
      python: `import asyncio

async def pipeline(source) -> None:
    parsed: asyncio.Queue = asyncio.Queue(maxsize=500)
    enriched: asyncio.Queue = asyncio.Queue(maxsize=500)

    async def stage_parse() -> None:
        async for line in source:
            await parsed.put(parse(line))
        await parsed.put(None)

    async def stage_enrich() -> None:
        while True:
            item = await parsed.get()
            if item is None:
                await enriched.put(None)
                return
            await enriched.put(await enrich(item))   # blocks if stage 3 lags

    async def stage_persist() -> None:
        batch: list = []
        while True:
            record = await enriched.get()
            if record is None:
                await flush(batch)
                return
            batch.append(record)
            if len(batch) == 100:
                await flush(batch)
                batch.clear()

    await asyncio.gather(stage_parse(), stage_enrich(), stage_persist())` }
  ],
  note: `<p><strong>The slowest stage decides the throughput</strong>, and the limited queues make it visible: watch which queue stays full, and you have found your bottleneck without a profiler.</p>
<p>Batching in the last stage is usually the biggest single win. A hundred inserts in one round trip beat a hundred round trips, however parallel the earlier stages are.</p>`
}
]});
