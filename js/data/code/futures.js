registerCode("futures", {
intro: `<p>A future is a handle to a result that does not exist yet. It lets you start some work, carry on with other things, and collect the answer later. That is how you turn a chain of slow calls into calls that run side by side.</p>
<table>
<tr><th>Idea</th><th>Java</th><th>Python</th></tr>
<tr><td>Handle to a pending result</td><td><code>CompletableFuture&lt;T&gt;</code></td><td><code>asyncio.Task</code>, <code>Future</code></td></tr>
<tr><td>Start background work</td><td><code>supplyAsync</code></td><td><code>asyncio.create_task</code></td></tr>
<tr><td>Transform the result</td><td><code>thenApply</code></td><td><code>await</code>, then use it</td></tr>
<tr><td>Chain a dependent call</td><td><code>thenCompose</code></td><td><code>await</code> twice</td></tr>
<tr><td>Wait for all</td><td><code>allOf</code></td><td><code>asyncio.gather</code></td></tr>
<tr><td>First to finish</td><td><code>anyOf</code></td><td><code>asyncio.wait(FIRST_COMPLETED)</code></td></tr>
<tr><td>Cancel</td><td><code>cancel(true)</code>, interrupts</td><td><code>task.cancel()</code></td></tr>
</table>
<p><strong>The point is latency, not throughput.</strong> Three calls of 200 ms each take 600 ms one after another; run together, they take 200 ms. Nothing got faster; you just stopped waiting for them one at a time.</p>
<p><strong>Java 21 changes the picture.</strong> With virtual threads, plain blocking code scales as well as this does and reads far better, so <code>CompletableFuture</code> is now mainly for combining existing async APIs. Knowing when a tool has been replaced is worth as much as knowing the tool.</p>`,
questions: [
{
  slug: "background-result", n: 168, title: "Get a Result From Background Work", difficulty: "easy",
  statement: `<p>Start a computation on another thread and collect its result.</p>`,
  approaches: [
    { name: "Future from an executor", time: "—", space: "O(1)",
      note: "submit returns straight away, and get waits until the result is ready. Simple, but get() ties up a whole thread while it waits, and you cannot attach any further steps to it.",
      java: `ExecutorService pool = Executors.newFixedThreadPool(4);
Future<Integer> future = pool.submit(() -> expensiveCalculation());

doSomethingElse();                       // runs while that computes

Integer result = future.get(5, TimeUnit.SECONDS);   // ALWAYS with a timeout
pool.shutdown();`,
      python: `from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=4) as pool:
    future = pool.submit(expensive_calculation)
    do_something_else()
    result = future.result(timeout=5)` },
    { name: "CompletableFuture", time: "—", space: "O(1)", best: true,
      note: "You can attach further steps, combine it with other futures, and handle failures, all without ever blocking. Always pass your own executor for I/O work.",
      java: `Executor io = Executors.newFixedThreadPool(50);

CompletableFuture<Integer> future =
    CompletableFuture.supplyAsync(() -> expensiveCalculation(), io)
                     .thenApply(value -> value * 2)
                     .exceptionally(error -> {
                         log.warn("failed, using default", error);
                         return 0;
                     });

Integer result = future.join();          // unchecked; get() throws checked`,
      python: `import asyncio

async def main() -> int:
    task = asyncio.create_task(expensive_calculation())   # starts now
    await do_something_else()
    try:
        value = await task
        return value * 2
    except Exception:
        log.warning("failed, using default")
        return 0` }
  ],
  note: `<p><strong>The default executor is a trap.</strong> Without an explicit executor, <code>supplyAsync</code> uses <code>ForkJoinPool.commonPool()</code>, which has one fewer thread than you have cores and is shared with parallel streams. One blocking JDBC call in there holds up unrelated work across the whole application.</p>
<p>Prefer <code>join()</code> to <code>get()</code> inside chains: it throws an unchecked exception, so it works smoothly with lambdas.</p>`
},
{
  slug: "async-await", n: 169, title: "Waiting Without Blocking", difficulty: "medium",
  statement: `<p>Wait for an I/O result without tying up a thread while you wait.</p>`,
  approaches: [
    { name: "Blocking on a platform thread", time: "—", space: "~1 MB per thread",
      note: "The straightforward version. Correct and readable, but it keeps an expensive OS thread sitting idle for the whole network round trip.",
      java: `public Order load(String id) {
    User user = userClient.fetch(id);        // thread blocked ~100 ms
    Order order = orderClient.fetch(id);     // thread blocked ~100 ms
    return combine(user, order);             // 200 ms, one thread held
}`,
      python: `def load(order_id: str):
    user = user_client.fetch(order_id)       # thread blocked
    order = order_client.fetch(order_id)
    return combine(user, order)` },
    { name: "Non-blocking composition", time: "—", space: "O(1) per pending call",
      note: "No thread waits. The next step runs when the result arrives, so a handful of threads can handle thousands of calls that are in progress at once.",
      java: `public CompletableFuture<Order> load(String id) {
    CompletableFuture<User> user = userClient.fetchAsync(id);
    CompletableFuture<Detail> detail = orderClient.fetchAsync(id);
    return user.thenCombine(detail, this::combine);     // both, in parallel
}`,
      python: `async def load(order_id: str):
    user, detail = await asyncio.gather(
        user_client.fetch(order_id),
        order_client.fetch(order_id),
    )
    return combine(user, detail)` },
    { name: "Virtual threads (Java 21+)", time: "—", space: "~hundreds of bytes", best: true,
      note: "Blocking code that scales. When the virtual thread blocks, the JVM sets it aside and the carrier thread runs something else, so the simple version is now also the efficient one.",
      java: `// Looks blocking, scales like async
public Order load(String id) {
    try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
        var user = scope.fork(() -> userClient.fetch(id));
        var detail = scope.fork(() -> orderClient.fetch(id));
        scope.join().throwIfFailed();           // either both, or neither
        return combine(user.get(), detail.get());
    }
}

// Spring Boot 3.2+: one property and every request gets a virtual thread
// spring.threads.virtual.enabled=true`,
      python: `# Python's equivalent is asyncio TaskGroup (3.11+): if one child fails,
# the others are cancelled and the error propagates normally.
async def load(order_id: str):
    async with asyncio.TaskGroup() as group:
        user = group.create_task(user_client.fetch(order_id))
        detail = group.create_task(order_client.fetch(order_id))
    return combine(user.result(), detail.result())` }
  ],
  note: `<p><strong>Pinning</strong> is the virtual-thread trap worth naming: a virtual thread that blocks inside a <code>synchronized</code> block cannot be set aside, so it holds on to its carrier thread. Use <code>ReentrantLock</code> instead, which does not pin.</p>
<p>And virtual threads <em>move</em> the bottleneck rather than removing it. A million of them hitting a HikariCP pool of ten connections just makes a million threads queue for the pool.</p>`
},
{
  slug: "run-together", n: 170, title: "Run Independent Calls Together", difficulty: "medium",
  statement: `<p>Three independent service calls. Run them in parallel and combine the results.</p>`,
  approaches: [
    { name: "Wait for all", time: "—", space: "O(n)", best: true,
      note: "The total time becomes the SLOWEST call, not the sum of all of them. allOf returns a future of Void, so you join each one afterwards; they have all finished by then, so those joins do not wait.",
      java: `CompletableFuture<User> user   = supplyAsync(() -> api.user(id), io);
CompletableFuture<List<Order>> orders = supplyAsync(() -> api.orders(id), io);
CompletableFuture<Prefs> prefs = supplyAsync(() -> api.prefs(id), io);

Dashboard dashboard = CompletableFuture.allOf(user, orders, prefs)
        .thenApply(v -> new Dashboard(user.join(), orders.join(), prefs.join()))
        .join();`,
      python: `import asyncio

async def dashboard(user_id: str) -> Dashboard:
    user, orders, prefs = await asyncio.gather(
        api.user(user_id),
        api.orders(user_id),
        api.prefs(user_id),
    )
    return Dashboard(user, orders, prefs)` },
    { name: "First to finish wins", time: "—", space: "O(n)",
      note: "Useful for hedged requests: ask two replicas and take whichever answers first. Cancel the others, or they keep using resources.",
      java: `CompletableFuture<Response> primary = callAsync(primaryRegion);
CompletableFuture<Response> backup = callAsync(backupRegion);

Response first = (Response) CompletableFuture.anyOf(primary, backup).join();
primary.cancel(true);                     // stop the loser
backup.cancel(true);`,
      python: `import asyncio

async def hedged(primary_url: str, backup_url: str):
    tasks = {asyncio.create_task(fetch(primary_url)),
             asyncio.create_task(fetch(backup_url))}
    done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    for task in pending:
        task.cancel()                     # stop the losers
    return next(iter(done)).result()` }
  ],
  note: `<p><code>gather</code> fails fast by default: one exception is raised straight away, while the other tasks keep running in the background. Pass <code>return_exceptions=True</code> to collect every result instead, which is what you want when partial results are still useful.</p>
<p>In Java, <code>allOf</code> fails if any of its inputs fails, and <code>join()</code> then throws a <code>CompletionException</code> that wraps the real cause.</p>`
},
{
  slug: "timeout", n: 171, title: "Give Up After a Time Limit", difficulty: "medium",
  statement: `<p>Abandon a call that takes too long, and fall back to something usable.</p>`,
  approaches: [
    { name: "Timeout with a fallback", time: "—", space: "O(1)", best: true,
      note: "completeOnTimeout fills in a default value; orTimeout fails instead. Neither one blocks, unlike passing a timeout to get().",
      java: `CompletableFuture<Stock> stock =
    CompletableFuture.supplyAsync(() -> inventory.check(sku), io)
        .completeOnTimeout(Stock.UNKNOWN, 300, TimeUnit.MILLISECONDS)
        .exceptionally(error -> {
            log.warn("inventory unavailable", error);
            return Stock.UNKNOWN;
        });

// orTimeout fails rather than substituting
CompletableFuture<Payment> payment =
    CompletableFuture.supplyAsync(() -> gateway.charge(order), io)
        .orTimeout(5, TimeUnit.SECONDS);   // TimeoutException on expiry`,
      python: `import asyncio

async def check_stock(sku: str) -> Stock:
    try:
        return await asyncio.wait_for(inventory.check(sku), timeout=0.3)
    except asyncio.TimeoutError:
        return Stock.UNKNOWN               # the task is cancelled for you
    except Exception:
        log.warning("inventory unavailable")
        return Stock.UNKNOWN` }
  ],
  note: `<p><strong>A timeout does not stop the work.</strong> In Java, the task underneath keeps running and keeps holding its thread and connection; you have only stopped <em>waiting</em> for it. Pair the timeout with a cancellation the task actually checks, or you leak resources under load.</p>
<p><code>asyncio.wait_for</code> behaves better: it cancels the task it was waiting for when time runs out.</p>
<p><strong>Timeout budgets:</strong> each call further down the chain must get a smaller time limit than the one calling it. A gateway with a 1 s limit in front of A (800 ms) → B (800 ms) makes no sense: the client gave up long before B was even asked.</p>`
},
{
  slug: "continuations", n: 172, title: "Do This, Then That", difficulty: "medium",
  statement: `<p>Chain dependent steps, where each needs the previous result.</p>`,
  approaches: [
    { name: "thenApply vs thenCompose", time: "—", space: "O(1)", best: true,
      note: "thenApply is map; thenCompose is flatMap. If your lambda already returns a future, thenApply gives you a future inside a future, and thenCompose flattens it. This difference gets asked about directly.",
      java: `// thenApply: the lambda returns a plain value
CompletableFuture<String> name =
    fetchUser(id).thenApply(user -> user.getName());

// thenCompose: the lambda returns ANOTHER future - flattened
CompletableFuture<Order> order =
    fetchUser(id).thenCompose(user -> fetchLatestOrder(user));

// Using thenApply here would give the awkward nested type:
CompletableFuture<CompletableFuture<Order>> nested =
    fetchUser(id).thenApply(user -> fetchLatestOrder(user));

// thenCombine merges two INDEPENDENT futures
CompletableFuture<Invoice> invoice =
    fetchOrder(id).thenCombine(fetchCustomer(id), Invoice::new);`,
      python: `# Python has no distinction: await flattens naturally.
async def pipeline(user_id: str) -> Order:
    user = await fetch_user(user_id)       # like thenApply
    order = await fetch_latest_order(user) # like thenCompose
    return order

async def invoice(order_id: str) -> Invoice:
    order, customer = await asyncio.gather(
        fetch_order(order_id),
        fetch_customer(order_id),
    )
    return Invoice(order, customer)` },
    { name: "Async variants and thread control", time: "—", space: "O(1)",
      note: "The non-Async versions may run on whichever thread finished the previous step, including the caller's. For anything slow, use the Async version with your own executor.",
      java: `// May run on the completing thread, or even the caller's
future.thenApply(this::transform);

// Guaranteed to run on the given executor
future.thenApplyAsync(this::transform, io);

// Side effects at the end of a chain
future.thenAccept(result -> log.info("got {}", result))
      .thenRun(() -> metrics.increment("done"));`,
      python: `# asyncio runs continuations on the event loop thread. For CPU-bound
# work, hand it to a pool so the loop is not blocked.
loop = asyncio.get_running_loop()
result = await loop.run_in_executor(None, cpu_heavy_transform, data)` }
  ],
  note: `<p>It is the same map/flatMap difference as in Streams and Optional. If the lambda already returns the wrapper type, you want the <code>compose</code>/<code>flatMap</code> form.</p>`
},
{
  slug: "cancellation", n: 173, title: "Stop Work Early", difficulty: "medium",
  statement: `<p>Cancel an operation that is in progress, because the user moved away or a faster answer arrived.</p>`,
  approaches: [
    { name: "Cooperative cancellation", time: "—", space: "O(1)", best: true,
      note: "Neither language can safely force a thread to stop. Cancelling is a REQUEST that the task has to check for; code that never checks cannot be cancelled.",
      java: `public void process(List<Item> items) {
    for (Item item : items) {
        if (Thread.currentThread().isInterrupted()) {   // CHECK it
            log.info("cancelled, stopping early");
            return;
        }
        handle(item);
    }
}

// Blocking calls throw InterruptedException. Never swallow it:
try {
    queue.take();
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();     // RESTORE the flag
    return;                                  // and stop
}

Future<?> task = pool.submit(job);
task.cancel(true);                           // true = interrupt if running`,
      python: `import asyncio

async def process(items: list) -> None:
    for item in items:
        await handle(item)          # cancellation lands at an await point

task = asyncio.create_task(process(items))
task.cancel()
try:
    await task
except asyncio.CancelledError:
    log.info("cancelled")
    raise                           # do NOT swallow: re-raise` },
    { name: "A shared cancellation flag", time: "—", space: "O(1)",
      note: "For work that never blocks, a volatile flag or an AtomicBoolean is the simplest signal. It must be volatile, or the worker may never see the change.",
      java: `public class Job implements Runnable {
    private volatile boolean cancelled = false;    // volatile is REQUIRED

    public void cancel() { cancelled = true; }

    @Override public void run() {
        while (!cancelled && hasMoreWork()) {
            doChunk();
        }
    }
}`,
      python: `import threading

class Job:
    def __init__(self) -> None:
        self._stop = threading.Event()

    def cancel(self) -> None:
        self._stop.set()

    def run(self) -> None:
        while not self._stop.is_set() and self.has_more_work():
            self.do_chunk()` }
  ],
  note: `<p><strong>Never swallow <code>InterruptedException</code>.</strong> Catching it clears the interrupt flag, so every layer above yours loses the signal, and the thread can no longer be cancelled. Either throw it again, or restore the flag with <code>Thread.currentThread().interrupt()</code> and return.</p>
<p>The same rule applies in Python: catching <code>CancelledError</code> without raising it again breaks cancellation for everything above you.</p>`
},
{
  slug: "async-errors", n: 174, title: "Handling Errors in Tasks", difficulty: "medium",
  statement: `<p>An exception thrown inside a background task does not reach the caller's try/catch. Handle it properly.</p>`,
  approaches: [
    { name: "exceptionally, handle, whenComplete", time: "—", space: "O(1)", best: true,
      note: "Three tools with different jobs: exceptionally recovers with a value; handle sees both success and failure and can change the result; whenComplete watches without changing anything.",
      java: `CompletableFuture<Price> price = supplyAsync(() -> api.quote(sku), io)

    // recover: supply a fallback VALUE on failure
    .exceptionally(error -> {
        log.warn("quote failed for {}", sku, error);
        return Price.UNAVAILABLE;
    })

    // or see both, and transform either
    .handle((value, error) ->
        error != null ? Price.UNAVAILABLE : value.withTax())

    // or just observe: cannot change the outcome
    .whenComplete((value, error) ->
        metrics.record(error == null ? "ok" : "fail"));

// The cause is WRAPPED in a CompletionException
try {
    price.join();
} catch (CompletionException e) {
    Throwable real = e.getCause();      // unwrap to get the original
}`,
      python: `async def quote(sku: str) -> Price:
    try:
        value = await api.quote(sku)
        return value.with_tax()
    except Exception:
        log.warning("quote failed for %s", sku, exc_info=True)
        return Price.UNAVAILABLE
    finally:
        metrics.record("done")          # like whenComplete` },
    { name: "The silent failure", time: "—", space: "O(1)",
      note: "The real danger. A future that fails, with no handler and nobody joining it, produces NO stack trace anywhere. The exception is stored inside the future and thrown away when the future is garbage-collected.",
      java: `// BUG: nothing observes this future, so the failure vanishes
CompletableFuture.supplyAsync(() -> riskyOperation(), io);

// Fixed: always terminate a chain with a handler
CompletableFuture.supplyAsync(() -> riskyOperation(), io)
    .whenComplete((value, error) -> {
        if (error != null) log.error("background job failed", error);
    });`,
      python: `# BUG: a fire-and-forget task whose exception nobody retrieves
asyncio.create_task(risky_operation())      # warning only at GC time

# Fixed: keep a reference and attach a callback
task = asyncio.create_task(risky_operation())
task.add_done_callback(
    lambda t: log.error("failed", exc_info=t.exception()) if not t.cancelled()
    and t.exception() else None
)` }
  ],
  note: `<p>Always unwrap the exception in Java. It arrives as a <code>CompletionException</code> (or an <code>ExecutionException</code> from <code>get()</code>) wrapping the real cause, so catching your own exception type directly never matches.</p>
<p>Fire-and-forget is the most common cause of invisible production failures in async code: the work fails, nothing is logged, and the symptom shows up somewhere else entirely.</p>`
},
{
  slug: "async-streams", n: 175, title: "Process Items as They Arrive", difficulty: "hard",
  statement: `<p>Handle results one at a time as they arrive, instead of waiting for the whole batch.</p>`,
  approaches: [
    { name: "Stream results as they complete", time: "—", space: "O(1) per item", best: true,
      note: "Start processing the first result straight away, instead of waiting for the slowest. Essential when the producer never stops or the batch is large.",
      java: `// Process each future in COMPLETION order, not submission order
ExecutorCompletionService<Result> service =
    new ExecutorCompletionService<>(pool);

for (Request r : requests) service.submit(() -> call(r));

for (int i = 0; i < requests.size(); i++) {
    Future<Result> next = service.take();      // whichever finished first
    handle(next.get());
}`,
      python: `import asyncio

async def process_as_they_arrive(requests: list) -> None:
    tasks = [asyncio.create_task(call(r)) for r in requests]
    for finished in asyncio.as_completed(tasks):
        result = await finished                # completion order
        handle(result)


# Or a true async generator, for an unbounded source
async def read_pages(url: str):
    while url:
        page = await fetch(url)
        for item in page.items:
            yield item                         # consumer sees it immediately
        url = page.next_url


async def consume() -> None:
    async for item in read_pages(start_url):
        await handle(item)` },
    { name: "Backpressure with a bounded channel", time: "—", space: "O(capacity)",
      note: "Without a limit, a fast producer fills memory until the process dies. A limited queue makes the producer wait, which is real backpressure rather than hope.",
      java: `BlockingQueue<Item> queue = new ArrayBlockingQueue<>(1000);   // BOUNDED

// producer blocks when full
producerPool.submit(() -> {
    for (Item i : source) queue.put(i);        // put() blocks, offer() drops
    queue.put(POISON_PILL);                    // signal the end
});

// consumer
consumerPool.submit(() -> {
    while (true) {
        Item item = queue.take();
        if (item == POISON_PILL) break;
        handle(item);
    }
});`,
      python: `import asyncio

async def pipeline() -> None:
    queue: asyncio.Queue = asyncio.Queue(maxsize=1000)   # BOUNDED

    async def producer() -> None:
        async for item in source():
            await queue.put(item)          # blocks when full
        await queue.put(None)              # sentinel

    async def consumer() -> None:
        while True:
            item = await queue.get()
            if item is None:
                break
            await handle(item)

    await asyncio.gather(producer(), consumer())` }
  ],
  note: `<p>A queue with <strong>no limit</strong> turns backpressure into an out-of-memory error. Set a limit, and decide clearly what happens when the queue is full: make the producer wait, drop the item, or reject it with an error. All three are valid; quietly growing is not.</p>`
},
{
  slug: "bounded-parallelism", n: 176, title: "Many Async Calls, a Few at a Time", difficulty: "medium",
  statement: `<p>Make ten thousand HTTP calls, but never more than twenty at the same time.</p>`,
  approaches: [
    { name: "Semaphore around the call", time: "—", space: "O(limit)", best: true,
      note: "The limit is there to protect the service you are calling, not you. Firing all ten thousand at once is how you knock over someone else's API, and get rate-limited or blocked.",
      java: `public List<Result> callAll(List<Request> requests) {
    Semaphore permits = new Semaphore(20);

    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
        List<Future<Result>> futures = requests.stream()
            .map(r -> executor.submit(() -> {
                permits.acquire();
                try { return client.send(r); }
                finally { permits.release(); }
            }))
            .toList();

        List<Result> out = new ArrayList<>();
        for (Future<Result> f : futures) out.add(f.get());
        return out;
    } catch (Exception e) {
        throw new RuntimeException(e);
    }
}`,
      python: `import asyncio

async def call_all(requests: list, limit: int = 20) -> list:
    semaphore = asyncio.Semaphore(limit)

    async def one(request):
        async with semaphore:              # at most "limit" in flight
            return await client.send(request)

    return await asyncio.gather(*(one(r) for r in requests))` },
    { name: "A fixed pool as the limit", time: "—", space: "O(pool)",
      note: "The pool size IS the limit on calls running at once. Simpler, but it ties the limit to the number of threads, so one limit applies to every service you call.",
      java: `// The pool size bounds concurrency implicitly
ExecutorService pool = Executors.newFixedThreadPool(20);
List<Future<Result>> futures = requests.stream()
        .map(r -> pool.submit(() -> client.send(r)))
        .toList();`,
      python: `from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=20) as pool:
    results = list(pool.map(client.send, requests))` }
  ],
  note: `<p>With virtual threads, the pool no longer limits anything, so the semaphore becomes <em>necessary</em> rather than optional. That is the important consequence of Java 21: the thread count used to limit the rate by accident, and now nothing does.</p>
<p>Use a separate semaphore for each service you call. One shared limit means a slow service holds up calls to a healthy one.</p>`
},
{
  slug: "callback-to-future", n: 177, title: "Turn a Callback API Into a Future", difficulty: "hard",
  statement: `<p>Wrap an old callback-style API so it can be awaited and combined like any other future.</p>`,
  approaches: [
    { name: "Complete a future from the callback", time: "—", space: "O(1)", best: true,
      note: "Create an empty future, give its completion methods to the callback, and return it. Both the success path and the failure path must complete it, or the caller waits forever.",
      java: `public CompletableFuture<Response> sendAsync(Request request) {
    CompletableFuture<Response> future = new CompletableFuture<>();

    legacyClient.send(request, new Callback() {
        @Override public void onSuccess(Response r) {
            future.complete(r);
        }
        @Override public void onFailure(Throwable error) {
            future.completeExceptionally(error);    // MUST handle this path
        }
    });

    return future;
}

// Now it composes like anything else
sendAsync(request)
    .orTimeout(5, TimeUnit.SECONDS)
    .thenApply(Response::body)
    .exceptionally(e -> "fallback");`,
      python: `import asyncio

def send_async(request) -> asyncio.Future:
    loop = asyncio.get_running_loop()
    future = loop.create_future()

    def on_success(response) -> None:
        # callbacks fire on another thread: hop back to the loop
        loop.call_soon_threadsafe(future.set_result, response)

    def on_failure(error: Exception) -> None:
        loop.call_soon_threadsafe(future.set_exception, error)

    legacy_client.send(request, on_success, on_failure)
    return future


async def use() -> str:
    try:
        response = await asyncio.wait_for(send_async(request), timeout=5)
        return response.body
    except Exception:
        return "fallback"` }
  ],
  note: `<p>Three ways to get this wrong, and all of them leave the caller hanging: forgetting the failure path, letting the callback throw before it completes the future, and a callback that never fires at all. Always add a timeout where you call it.</p>
<p>In Python the callback usually arrives on a different thread, so completing the future directly is unsafe: <code>call_soon_threadsafe</code> passes the work back to the event loop.</p>`
}
]});
