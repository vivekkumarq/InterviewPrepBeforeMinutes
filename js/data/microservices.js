registerTopic("microservices", [
{
  q: "What are microservices and what are the real trade-offs?",
  level: "beginner", hot: true, tags: ["basics", "architecture"],
  a: `<p>A way of building an application as a set of small services, each of which can be deployed on its own, owns its own data, and talks to the others over the network.</p>
<table>
<tr><th>Benefits</th><th>Costs</th></tr>
<tr><td>Independent deployment and release cadence</td><td>Distributed systems complexity: network, partial failure, latency</td></tr>
<tr><td>Independent scaling of hot components</td><td>Data consistency becomes eventual; no distributed transactions</td></tr>
<tr><td>Technology diversity per service</td><td>Operational overhead: CI/CD, observability, service discovery for N services</td></tr>
<tr><td>Fault isolation</td><td>Debugging spans many services and logs</td></tr>
<tr><td>Team autonomy and clear ownership</td><td>Testing end-to-end is genuinely hard</td></tr>
</table>
<blockquote><p><strong>A good way to put it:</strong> "Microservices solve a problem of growing <em>teams</em>, not a technical problem. If you have one team of six people, a well-organised modular monolith will ship faster and break less. Start there, and only pull out a service when a specific boundary proves it needs to scale or be deployed on its own."</p></blockquote>
<p>Martin Fowler's "MonolithFirst" and the idea of the <strong>modular monolith</strong> are worth naming. They show you are not just copying what is fashionable.</p>`
},
{
  q: "How do you decide service boundaries?",
  level: "advanced", hot: true, tags: ["design", "ddd"],
  a: `<p>The wrong way is to split by technical layer (a "database service", a "UI service"). That gives you a distributed monolith, where every feature needs three deployments.</p>
<p><strong>The right way: Domain-Driven Design.</strong></p>
<ol>
<li><strong>Bounded context</strong>: an area within which a word has one clear meaning. "Customer" in Sales and "Customer" in Billing are different models, and that boundary is a candidate for a service.</li>
<li><strong>Business capability</strong>: Ordering, Inventory, Payments, Shipping. Each one owns a complete piece of the business from start to finish.</li>
<li><strong>Aggregate</strong>: the boundary inside which data must stay consistent in one transaction. A service should own whole aggregates, so it never needs a distributed transaction.</li>
<li><strong>Team ownership (Conway's Law)</strong>: your architecture will end up mirroring how your teams talk to each other, so design the two together.</li>
</ol>
<p><strong>Practical tests for a good boundary:</strong></p>
<ul>
<li>Can it be <strong>deployed on its own</strong>, without planning a release together with another team?</li>
<li>Does it own its data, with no other service reading its tables?</li>
<li>Do most features change <em>one</em> service, not five? (Too much coupling shows up as deployments that must happen together.)</li>
<li>Is the amount of back-and-forth acceptable, or are you making 20 network calls to show one screen?</li>
</ul>
<p>If a "service" cannot be deployed without another one, it is not really a service. It is a module with network delays added.</p>`
},
{
  q: "How do microservices communicate? Synchronous vs asynchronous",
  level: "beginner", hot: true, tags: ["communication"],
  a: `<table>
<tr><th></th><th>Synchronous (REST, gRPC)</th><th>Asynchronous (Kafka, RabbitMQ)</th></tr>
<tr><td>Coupling</td><td>Temporal: the callee must be up</td><td>Decoupled: the broker buffers</td></tr>
<tr><td>Consistency</td><td>Immediate</td><td>Eventual</td></tr>
<tr><td>Failure impact</td><td>Cascades to the caller</td><td>Isolated; messages wait</td></tr>
<tr><td>Complexity</td><td>Simple to reason about</td><td>Harder: ordering, duplicates, debugging</td></tr>
<tr><td>Use for</td><td>Query and read paths needing a fresh answer</td><td>State changes others react to</td></tr>
</table>
<p>Use synchronous calls for <em>questions</em> (reading data), and asynchronous events for <em>changes</em>. A chain of five synchronous calls multiplies both the delay and the chance of failure: at 99.9% availability each, five in a row gives 99.5%.</p>
<pre><code>// Bad: order service synchronously calls inventory, payment, shipping, email
// One slow service makes checkout slow; one down service makes checkout fail.

// Better: commit the order, publish an event, let consumers react
orderRepo.save(order);
publisher.publish(new OrderPlacedEvent(order.id(), order.items()));
// inventory reserves, payment charges, shipping schedules, email notifies — independently</code></pre>
<p>Also tell apart <strong>orchestration</strong> (a central coordinator tells each service what to do: clearer, but everything depends on it) and <strong>choreography</strong> (services react to each other's events: looser, but the overall flow is not written down anywhere).</p>`
},
{
  q: "What is the Saga pattern and how do you implement it?",
  level: "advanced", hot: true, tags: ["patterns", "consistency"],
  a: `<p>Distributed transactions (two-phase commit) do not work across microservices. They hold locks across the network, do not scale, and most modern databases do not support them. A <strong>saga</strong> is a series of local transactions, where each step publishes an event that triggers the next, and every step has a <strong>compensating action</strong> that undoes it.</p>
<figure class="fig">
<svg viewBox="0 0 640 160" role="img" aria-label="Choreographed saga with compensation">
  <rect class="dg-fill" x="10" y="20" width="126" height="42" rx="8"/><text class="dg-s" x="73" y="40" text-anchor="middle">Order created</text><text class="dg-s" x="73" y="55" text-anchor="middle">PENDING</text>
  <path class="dg-line" d="M140 41 H180" marker-end="url(#sa)"/>
  <rect class="dg-fill" x="184" y="20" width="126" height="42" rx="8"/><text class="dg-s" x="247" y="40" text-anchor="middle">Stock reserved</text>
  <path class="dg-line" d="M314 41 H354" marker-end="url(#sa)"/>
  <rect class="dg-fill" x="358" y="20" width="126" height="42" rx="8"/><text class="dg-s" x="421" y="40" text-anchor="middle">Payment taken</text>
  <path class="dg-line" d="M488 41 H528" marker-end="url(#sa)"/>
  <rect class="dg-fill2" x="532" y="20" width="100" height="42" rx="8"/><text class="dg-s" x="582" y="46" text-anchor="middle">CONFIRMED</text>
  <text class="dg-s" x="421" y="88" text-anchor="middle">payment fails ↓</text>
  <rect class="dg-box" x="358" y="98" width="126" height="40" rx="8"/><text class="dg-s" x="421" y="123" text-anchor="middle">Release stock</text>
  <path class="dg-line" d="M354 118 H180" marker-end="url(#sa)"/>
  <rect class="dg-box" x="54" y="98" width="126" height="40" rx="8"/><text class="dg-s" x="117" y="123" text-anchor="middle">Cancel order</text>
  <text class="dg-s" x="270" y="152" text-anchor="middle">compensating transactions, in reverse</text>
  <defs><marker id="sa" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>No rollback: you compensate forward with new transactions.</figcaption>
</figure>
<p><strong>Two styles:</strong></p>
<ul>
<li><strong>Choreography</strong>: each service listens for events and sends its own. There is no central coordinator, so it is loosely coupled, but the end-to-end flow only exists in people's heads. Good for 3–4 steps.</li>
<li><strong>Orchestration</strong>: a saga orchestrator holds the state machine and sends commands. The flow is written down, testable and visible; the cost is one component that knows about everyone. Better beyond 4 steps.</li>
</ul>
<p><strong>What you must get right:</strong> compensations must be <em>idempotent</em>, and must cope with "the thing I am undoing never actually happened". Steps must cope with duplicate events (drop them using the event ID). And you need a timeout for sagas that get stuck. Note too that sagas are <strong>not isolated</strong>: other transactions can see the half-finished states, so model that on purpose (a PENDING status, stock that is reserved but not yet sold).</p>`
},
{
  q: "What is a circuit breaker and how do you configure one?",
  level: "advanced", hot: true, tags: ["resilience"],
  a: `<p>A circuit breaker stops calling a dependency that is failing, and fails fast instead of piling up threads waiting on timeouts. That pile-up is how one slow service takes down everything that calls it (a cascading failure).</p>
<figure class="fig">
<svg viewBox="0 0 620 130" role="img" aria-label="Circuit breaker states">
  <rect class="dg-fill" x="30" y="44" width="120" height="44" rx="9"/><text class="dg-t" x="90" y="70" text-anchor="middle">CLOSED</text>
  <text class="dg-s" x="90" y="106" text-anchor="middle">calls pass through</text>
  <path class="dg-line" d="M154 60 H236" marker-end="url(#cb)"/><text class="dg-m" x="195" y="52" text-anchor="middle">failure % &gt; 50</text>
  <rect class="dg-fill2" x="240" y="44" width="120" height="44" rx="9"/><text class="dg-t" x="300" y="70" text-anchor="middle">OPEN</text>
  <text class="dg-s" x="300" y="106" text-anchor="middle">fail fast, no calls</text>
  <path class="dg-line" d="M364 60 H446" marker-end="url(#cb)"/><text class="dg-m" x="405" y="52" text-anchor="middle">after 30s</text>
  <rect class="dg-box" x="450" y="44" width="140" height="44" rx="9"/><text class="dg-t" x="520" y="70" text-anchor="middle">HALF-OPEN</text>
  <text class="dg-s" x="520" y="106" text-anchor="middle">a few trial calls</text>
  <path class="dg-line" d="M520 44 V20 H90 V44" marker-end="url(#cb)"/><text class="dg-m" x="300" y="14" text-anchor="middle">trials succeed → close</text>
  <defs><marker id="cb" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
</figure>
<pre><code>resilience4j.circuitbreaker.instances.paymentService:
  slidingWindowType: COUNT_BASED
  slidingWindowSize: 20
  minimumNumberOfCalls: 10          # do not trip on 1 failure out of 1
  failureRateThreshold: 50          # percent
  slowCallRateThreshold: 50
  slowCallDurationThreshold: 2s     # slow calls count as failures — important
  waitDurationInOpenState: 30s
  permittedNumberOfCallsInHalfOpenState: 3
  automaticTransitionFromOpenToHalfOpenEnabled: true</code></pre>
<pre><code>@CircuitBreaker(name = "paymentService", fallbackMethod = "paymentFallback")
@Retry(name = "paymentService")
@Bulkhead(name = "paymentService")
@TimeLimiter(name = "paymentService")
public PaymentResult charge(PaymentRequest req) { return client.charge(req); }

private PaymentResult paymentFallback(PaymentRequest req, CallNotPermittedException e) {
    return PaymentResult.queued(req.id());     // degrade gracefully, do not just error
}</code></pre>
<p><strong>Points that show experience:</strong> set up a <em>separate</em> breaker for each dependency (not one global one). Count slow calls as failures, because a storm of timeouts is worse than errors. Never retry inside an open breaker. Make the fallback useful (a cached value, queued for later, a reduced feature) instead of a generic 500. And always publish the breaker's state as a metric, so you can see it trip.</p>`
},
{
  q: "What resilience patterns should every microservice have?",
  level: "advanced", hot: true, tags: ["resilience", "production"],
  a: `<ol>
<li><strong>Timeouts</strong>: on every outgoing call, always. A call with no timeout is a thread leak waiting to happen. Set them shorter than your own SLA.</li>
<li><strong>Retries with exponential backoff and jitter</strong>: but <em>only for idempotent operations</em>, and with a limit. Jitter (a bit of randomness) matters: retries that all fire at the same moment cause a stampede that keeps the recovering service down.</li>
<li><strong>Circuit breaker</strong>: stop calling a service that is clearly failing.</li>
<li><strong>Bulkhead</strong>: separate thread pools or semaphores for each dependency, so one slow service cannot use up every thread in yours. Named after the watertight compartments in a ship.</li>
<li><strong>Rate limiting / throttling</strong>: protect yourself and the services you call.</li>
<li><strong>Fallback and graceful degradation</strong>: serve an old cached value, a default, or a reduced feature instead of an error page.</li>
<li><strong>Load shedding</strong>: when overloaded, turn work away early instead of accepting work you cannot finish. A fast 503 beats a slow timeout.</li>
<li><strong>Health checks</strong>: keep liveness (am I alive?) separate from readiness (should I get traffic?). Getting this wrong causes restart loops.</li>
<li><strong>Idempotency</strong>: because retries mean duplicates, always.</li>
</ol>
<blockquote><p><strong>Combining them correctly matters:</strong> from the outside in, the order should be Retry → Circuit Breaker → Bulkhead → Timeout, so retries do not fire while the circuit is open, and each attempt has its own time limit. Resilience4j applies its annotations in a fixed order; say that you know it can be configured.</p></blockquote>`
},
{
  q: "What is service discovery and an API gateway?",
  level: "beginner", tags: ["infrastructure"],
  a: `<p><strong>Service discovery</strong> answers "where is the inventory service right now?", when instances keep scaling up and down and getting new IPs.</p>
<ul>
<li><strong>Client-side discovery</strong>: the client asks a registry (Eureka, Consul) and spreads the load itself. More control, but more logic in the client.</li>
<li><strong>Server-side discovery</strong>: the client calls a fixed address and a load balancer routes it. In <strong>Kubernetes this is built in</strong>: a Service gives you a stable DNS name and virtual IP, and its endpoints update automatically. Most teams no longer need Eureka.</li>
</ul>
<p><strong>An API gateway</strong> is the single front door for outside clients. Its jobs:</p>
<ul>
<li>Routing, and combining several calls into one</li>
<li>Authentication and token checks at the edge</li>
<li>Rate limiting and quotas</li>
<li>TLS termination, CORS, and reshaping requests and responses</li>
<li>Observability: one place to measure all incoming traffic</li>
</ul>
<pre><code>spring:
  cloud.gateway.routes:
    - id: orders
      uri: lb://order-service
      predicates: [ Path=/api/orders/** ]
      filters:
        - StripPrefix=1
        - name: CircuitBreaker
          args: { name: ordersCB, fallbackUri: forward:/fallback/orders }
        - name: RequestRateLimiter
          args: { redis-rate-limiter.replenishRate: 100, redis-rate-limiter.burstCapacity: 200 }</code></pre>
<p><strong>The warning to give:</strong> a gateway easily turns into a monolith full of business logic, and a single point of failure. Keep it to concerns that apply to everything, run several replicas, and never let it own business rules. The <em>backend-for-frontend</em> (BFF) pattern, with one gateway per type of client, is a good way to keep the combining logic under control.</p>`
},
{
  q: "How do you handle distributed tracing and observability?",
  level: "advanced", hot: true, tags: ["observability", "production"],
  a: `<p><strong>The three pillars, and the question each one answers:</strong></p>
<ul>
<li><strong>Logs</strong>: what happened, in detail. Structured JSON, sent to a central place (ELK, Loki), always including the trace ID.</li>
<li><strong>Metrics</strong>: overall health over time. Micrometer → Prometheus → Grafana. Cheap to store and good for alerts.</li>
<li><strong>Traces</strong>: the path of one request across services. OpenTelemetry → Jaeger/Tempo/Zipkin. This is what makes "the API is slow" something you can actually answer.</li>
</ul>
<p><strong>How tracing works:</strong> the first service creates a <code>traceId</code>, and each operation creates a <code>spanId</code> with a parent. This context travels in HTTP headers (W3C <code>traceparent</code>) and Kafka headers, so the collector can rebuild the whole tree and show exactly which span used up the time.</p>
<pre><code>&lt;dependency&gt;
  &lt;groupId&gt;io.micrometer&lt;/groupId&gt;&lt;artifactId&gt;micrometer-tracing-bridge-otel&lt;/artifactId&gt;
&lt;/dependency&gt;

# every log line carries the ids
logging.pattern.level: "%5p [\${spring.application.name},%X{traceId:-},%X{spanId:-}]"
management.tracing.sampling.probability: 0.1    # sample 10% in production</code></pre>
<p><strong>What to actually alert on:</strong> the RED method for services (Rate, Errors, Duration) and USE for resources (Utilisation, Saturation, Errors). Alert on <em>symptoms users feel</em> (error rate, p99 latency, how fast you are using up your SLO), not on causes like CPU, or you will drown in noise.</p>
<p>Add <strong>correlation IDs</strong> that are sent back to the client in error responses, so a support ticket leads straight to a trace.</p>`
},
{
  q: "How do you manage data consistency across microservices?",
  level: "advanced", hot: true, tags: ["consistency", "data"],
  a: `<p><strong>A database per service</strong> is the rule. No shared database, no joins across services, and no other service reading your tables. That is what makes deploying separately and changing your schema possible. The price is that you cannot use a single ACID transaction.</p>
<p><strong>The toolkit:</strong></p>
<ul>
<li><strong>Saga</strong>: for business transactions across several services, with compensations.</li>
<li><strong>Transactional outbox</strong>: save the state and the event to publish together, atomically, which solves the dual-write problem.</li>
<li><strong>Idempotent consumers</strong>: drop duplicates using the event ID, because delivery is at-least-once.</li>
<li><strong>Event sourcing</strong>: store the sequence of events as the source of truth, and work out the current state from them. Powerful, and it gives you a full audit log and the ability to look back in time, but it is a big commitment.</li>
<li><strong>CQRS</strong>: separate models for writing and reading. The read side is built from events, so queries across services become local reads of a ready-made view.</li>
<li><strong>Materialised views / copying data</strong>: a service keeps its own read-only copy of the data it needs from another service, updated by events. That takes synchronous calls out of the read path.</li>
</ul>
<blockquote><p><strong>You could say:</strong> "You give up strong consistency in exchange for availability and independence. The engineering work is making eventual consistency <em>visible and acceptable to the business</em>: a PENDING status the user understands, a job that reconciles differences, and monitoring of how far behind the read views are."</p></blockquote>
<p>Also mention what you should <em>not</em> do: distributed two-phase commit, and shared databases with a "just this one join" exception, which is how a distributed monolith is born.</p>`
},
{
  q: "What is the difference between orchestration and choreography?",
  level: "advanced", tags: ["patterns"],
  a: `<table>
<tr><th></th><th>Orchestration</th><th>Choreography</th></tr>
<tr><td>Control</td><td>A central orchestrator issues commands</td><td>Each service reacts to events independently</td></tr>
<tr><td>Coupling</td><td>Orchestrator knows all participants</td><td>Services know only event contracts</td></tr>
<tr><td>Visibility</td><td>The whole flow is in one place: easy to reason about and monitor</td><td>Emergent; no single place describes the process</td></tr>
<tr><td>Change</td><td>Adding a step changes the orchestrator</td><td>Adding a consumer changes nothing existing</td></tr>
<tr><td>Failure handling</td><td>Centralised, explicit compensation</td><td>Distributed, harder to guarantee</td></tr>
<tr><td>Risk</td><td>Orchestrator becomes a god service</td><td>Cyclic event chains nobody understands</td></tr>
</table>
<pre><code>// Orchestration — explicit state machine
class OrderSaga {
    void onOrderCreated(e)     { send(new ReserveStock(e.orderId())); }
    void onStockReserved(e)    { send(new ChargePayment(e.orderId())); }
    void onPaymentFailed(e)    { send(new ReleaseStock(e.orderId()));
                                 send(new CancelOrder(e.orderId())); }
}

// Choreography — each service listens and emits
// OrderService: publishes OrderCreated
// InventoryService: on OrderCreated -&gt; publishes StockReserved / StockRejected
// PaymentService: on StockReserved -&gt; publishes PaymentCompleted / PaymentFailed</code></pre>
<p><strong>Practical advice:</strong> use choreography for simple flows of 2–3 steps, and for reactions that really are independent (send an email, update analytics). Use orchestration once there are branches, compensations, timeouts or an SLA. You need to be able to answer "where is order 12345 stuck?", and only an orchestrator can tell you. Tools: Temporal, Camunda, AWS Step Functions, or your own state machine.</p>`
},
{
  q: "How do you version and evolve microservice APIs without breaking consumers?",
  level: "advanced", tags: ["versioning", "design"],
  a: `<ol>
<li><strong>Only add things, wherever possible.</strong> New optional fields and new endpoints break nobody, as long as consumers follow the <em>tolerant reader</em> rule: ignore fields you do not know, and do not fail on new enum values.</li>
<li><strong>Expand and contract (parallel change)</strong> for breaking changes: add the new field next to the old one, write both, move consumers over, watch until nobody uses the old field, then remove it. Never do it all in one deployment.</li>
<li><strong>Consumer-driven contract tests</strong> (Pact, Spring Cloud Contract). Each consumer publishes what it expects, and the provider's CI checks every consumer's contract before merging. This is the single most effective control: it turns "will this break someone?" from a guess into a failed build.</li>
<li><strong>Events that stay backwards-compatible.</strong> The same rules apply to Kafka: a schema registry with BACKWARD compatibility, defaults on new fields, and never renaming or changing a field's type.</li>
<li><strong>Deprecate using data</strong>: <code>Deprecation</code> and <code>Sunset</code> headers, usage metrics per client and per version, talking directly to the teams that use it, and a real removal date.</li>
<li><strong>Never break things during a rolling deploy.</strong> Both versions run at the same time, so version N+1 must work with data written by N, and the other way round. The same goes for database migrations.</li>
</ol>
<p>The organisational point matters as much as the technical one: with many teams, you cannot arrange for everyone to release at the same moment. The whole design goal is to make <em>uncoordinated</em> deployments safe.</p>`
},
{
  q: "What is idempotency in a distributed system and how do you achieve it?",
  level: "advanced", hot: true, tags: ["reliability", "patterns"],
  a: `<p>In a distributed system, retries cannot be avoided, because a timeout does not tell you whether the operation succeeded. So every operation that can be retried must be safe to apply more than once.</p>
<p><strong>Techniques, best first:</strong></p>
<ol>
<li><strong>Make it idempotent by nature.</strong> <code>SET status = 'SHIPPED'</code> is idempotent; <code>INCREMENT attempts</code> is not. Prefer setting the final state over adding changes.</li>
<li><strong>An idempotency key</strong> for commands: the client sends a unique key, you store the key with its result, and you send back the stored response if it comes again.</li>
<li><strong>A dedupe table for events</strong>: a <code>processed_events</code> table with a unique constraint on the event ID, written in the same transaction as the change.</li>
<li><strong>Conditional updates</strong>: optimistic locking with a version, or <code>UPDATE ... WHERE status = 'PENDING'</code>, so the second attempt changes zero rows.</li>
<li><strong>Natural business keys</strong>: a unique constraint on <code>(order_id, payment_reference)</code> makes a duplicate insert fail loudly, instead of quietly charging twice.</li>
</ol>
<pre><code>@Transactional
public void handle(PaymentEvent event) {
    // unique constraint on event_id makes this the whole mechanism
    try {
        processedRepo.saveAndFlush(new ProcessedEvent(event.id()));
    } catch (DataIntegrityViolationException dup) {
        log.debug("event {} already processed, skipping", event.id());
        return;
    }
    accountService.credit(event.accountId(), event.amount());
}</code></pre>
<p><strong>Two subtle points worth raising:</strong> the dedupe record and the change must be in the <em>same</em> transaction, or a crash between them brings the bug back. And dedupe records need a retention policy, or the table grows forever; usually an expiry that matches your longest retry window.</p>`
},
{
  q: "How do you handle configuration and secrets across many services?",
  level: "advanced", tags: ["configuration", "production"],
  a: `<p><strong>The principle:</strong> configuration lives in the environment, not in the build. The same image runs in dev, staging and production, with different configuration passed in.</p>
<ul>
<li><strong>Environment variables / ConfigMaps</strong>: the twelve-factor baseline; Spring Boot's relaxed binding makes this easy.</li>
<li><strong>A central config server</strong>: Spring Cloud Config backed by Git gives you versions, reviews and an audit trail for configuration changes, with <code>/actuator/refresh</code> or Spring Cloud Bus to update it while running.</li>
<li><strong>A secrets manager</strong>: HashiCorp Vault, AWS Secrets Manager or sealed secrets. Never Git, never a ConfigMap, never baked into an image.</li>
<li><strong>Kubernetes Secrets</strong>: remember they are only base64-encoded, not encrypted, unless you turn on encryption at rest and RBAC.</li>
</ul>
<p><strong>Practices that matter:</strong></p>
<ul>
<li><strong>Fail fast when configuration is missing</strong>: check it with <code>@ConfigurationProperties</code> + <code>@Validated</code>, so the app refuses to start, instead of failing at 3am on the first request that needs it.</li>
<li><strong>Rotate secrets</strong> without redeploying: short-lived credentials created on demand by Vault are the mature answer.</li>
<li><strong>Never log configuration</strong>, and lock down <code>/actuator/env</code> and <code>/configprops</code>, which will happily print your database password.</li>
<li><strong>Keep configuration separate from feature flags</strong>: flags need to be switched while running and targeted at particular users, which a config file cannot do. Use a flag service.</li>
</ul>`
},
{
  q: "How do you test microservices?",
  level: "advanced", hot: true, tags: ["testing"],
  a: `<p>The <strong>test pyramid</strong> changes shape in a distributed system. You cannot rely on end-to-end tests, because they are slow, flaky, and need every service running.</p>
<ol>
<li><strong>Unit tests</strong>: most of your tests. Pure logic, no Spring context, milliseconds each.</li>
<li><strong>Integration tests</strong>: the service with its real database through <strong>Testcontainers</strong>, and its Kafka through an embedded or containerised broker. This is where most real bugs get caught.</li>
<li><strong>Component tests</strong>: the whole service on its own, with every service it calls stubbed out by WireMock. This tests your service's behaviour without depending on anyone else being up.</li>
<li><strong>Contract tests</strong>: the crucial layer. Consumers state what they expect (Pact / Spring Cloud Contract), and the provider's CI checks it. This replaces most end-to-end testing, and catches breaking changes at merge time instead of in staging.</li>
<li><strong>End-to-end tests</strong>: only a few critical user journeys. Accept that they are slow and sometimes flaky, and do not make them your safety net.</li>
<li><strong>Checking in production</strong>: synthetic monitoring, canary releases that roll back automatically if the error rate rises, and feature flags so a bad path can be switched off without a deploy.</li>
</ol>
<pre><code>@SpringBootTest @Testcontainers @AutoConfigureWireMock(port = 0)
class OrderServiceIT {
    @Container static PostgreSQLContainer&lt;?&gt; db = new PostgreSQLContainer&lt;&gt;("postgres:16");
    @Container static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka"));

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", db::getJdbcUrl);
        r.add("spring.kafka.bootstrap-servers", kafka::getBootstrapServers);
    }
}</code></pre>
<p>Worth adding: <strong>chaos testing</strong>. Deliberately add delays and failures (Chaos Monkey, Litmus) to check that your timeouts, retries and circuit breakers really behave as configured. Resilience settings that have never been exercised are just a guess.</p>`
},
{
  q: "What is the strangler fig pattern for migrating a monolith?",
  level: "advanced", tags: ["migration", "architecture"],
  a: `<p>It is named after a vine that grows around a tree until the tree dies and the vine stands on its own. You replace the monolith's features with services bit by bit, sending traffic through a facade, until nothing of the original is left.</p>
<ol>
<li><strong>Put a facade in front</strong>: a proxy or gateway that all traffic goes through. At first it forwards everything to the monolith.</li>
<li><strong>Choose the first piece carefully.</strong> Pick something with a clear boundary, few connections to the rest, and real business value in being separate, often something that mostly reads data or needs to scale on its own. Do not start with the hardest, most central part.</li>
<li><strong>Build the new service</strong> and send just that path to it. Everything else stays the same.</li>
<li><strong>Deal with the data.</strong> This is the hard part: usually write to both, with the monolith as the source of truth, then keep them in sync with CDC or events, then hand ownership over once you are confident.</li>
<li><strong>Check in production</strong>: run both side by side and compare the results (shadow traffic, or a dark launch) before switching.</li>
<li><strong>Repeat</strong>, and delete the monolith's code as each piece is retired. This is the step teams skip, which leaves them running both forever.</li>
</ol>
<p><strong>Why this beats a big-bang rewrite:</strong> value is delivered all the way through, the risk of each step is limited, you can stop or go back at any point, and the business keeps running. Big-bang rewrites are the project shape that fails most reliably in our industry.</p>
<p><strong>Be honest about the in-between state</strong>: you will run a mix of old and new for a long time, with duplicated logic and the effort of keeping them in sync. That cost is real, and must be planned for, not discovered.</p>`
},
{
  q: "How do you deploy microservices safely: blue-green, canary, rolling?",
  level: "advanced", tags: ["deployment", "production"],
  a: `<table>
<tr><th>Strategy</th><th>How</th><th>Trade-off</th></tr>
<tr><td><strong>Rolling</strong></td><td>Replace instances gradually</td><td>Kubernetes default; both versions run together, so backwards compatibility is mandatory</td></tr>
<tr><td><strong>Blue-green</strong></td><td>Two full environments, switch traffic at once</td><td>Instant rollback; doubles infrastructure cost; database schema must serve both</td></tr>
<tr><td><strong>Canary</strong></td><td>Route 1% → 10% → 50% → 100%, watching metrics</td><td>Best risk control; needs good metrics and traffic-splitting infrastructure</td></tr>
<tr><td><strong>Feature flags</strong></td><td>Deploy dark, enable per user/segment</td><td>Decouples deploy from release entirely: the most powerful of the four</td></tr>
</table>
<pre><code># Kubernetes rolling update with zero downtime
strategy:
  rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
readinessProbe:                # do not send traffic until ready
  httpGet: { path: /actuator/health/readiness, port: 8081 }
livenessProbe:                 # restart if genuinely stuck
  httpGet: { path: /actuator/health/liveness, port: 8081 }
lifecycle:
  preStop: { exec: { command: ["sh","-c","sleep 5"] } }   # let the LB deregister first
terminationGracePeriodSeconds: 45</code></pre>
<p><strong>The things you cannot skip</strong>, whichever you choose: graceful shutdown (finish requests already in progress), database migrations that stay backwards-compatible (expand, then contract, and never rename in one step), automatic rollback when the error rate or latency gets worse, and a health check that really reflects readiness, instead of always returning 200.</p>`
},
{
  q: "What are the anti-patterns in microservices?",
  level: "advanced", hot: true, tags: ["anti-patterns"],
  a: `<ul>
<li><strong>Distributed monolith</strong>: services that must be deployed together. All the running costs of microservices, and none of the independence. The clearest symptom is a "release train".</li>
<li><strong>Shared database</strong>: two services writing to the same tables. Nobody can change the schema, and you have tied them together at the deepest possible level.</li>
<li><strong>Nano-services</strong>: a service per class or per table. The network overhead and running effort dwarf any benefit.</li>
<li><strong>Chatty communication</strong>: showing one page needs 30 synchronous calls. Delays add up, and availability goes down with every call.</li>
<li><strong>Synchronous call chains</strong>: A → B → C → D. The delays add up, and any failure reaches the user.</li>
<li><strong>No API contracts or versioning</strong>: every deploy is a gamble.</li>
<li><strong>Missing observability</strong>: a distributed system without tracing is impossible to debug. This must exist <em>before</em> you split, not after.</li>
<li><strong>Entity services</strong>: a "Customer service" that is just create/read/update/delete over a table, with all the logic in its callers. Services should own behaviour, not just data.</li>
<li><strong>Ignoring the network</strong>: treating a remote call like a local one, with no timeout, retry or circuit breaker. The fallacies of distributed computing exist for a reason.</li>
<li><strong>Microservices without DevOps maturity</strong>: no CI/CD, no automated tests, deployments by hand. You have multiplied your operational pain by N.</li>
</ul>
<blockquote><p><strong>The strongest closing line:</strong> "The most common anti-pattern is adopting microservices at all, for a team and a problem that did not need them."</p></blockquote>`
}
]);
