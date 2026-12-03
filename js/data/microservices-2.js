appendTopic("microservices", [
{
  q: "What is the CQRS pattern and when is it worth the complexity?",
  level: "advanced", hot: true, tags: ["patterns", "architecture"],
  a: `<p><strong>Command Query Responsibility Segregation</strong> keeps the model that <em>writes</em> separate from the model that <em>reads</em>. They can have different schemas and different databases, and scale separately.</p>
<pre><code>Command side                          Query side
-----------                           ----------
POST /orders                          GET /orders?status=PAID
 -&gt; validate, enforce invariants        -&gt; read a denormalised projection
 -&gt; write to the normalised model       -&gt; no joins, no domain logic
 -&gt; publish OrderPlaced event  ------&gt;  -&gt; projection updated by the event</code></pre>
<pre><code>// Write model — rich domain object, enforces rules
@Entity
public class Order {
    public void cancel() {
        if (status != PENDING) throw new IllegalStateTransitionException(status, CANCELLED);
        this.status = CANCELLED;
        registerEvent(new OrderCancelledEvent(id));
    }
}

// Read model — a flat, query-shaped projection, updated by events
@Entity @Table(name = "order_summary_view")
public record OrderSummaryView(String orderId, String customerName, String customerEmail,
                               BigDecimal total, String status, int itemCount) { }</code></pre>
<p><strong>Why you would do this:</strong> reads and writes really do need different things. Reads usually happen 10–100× more often, need flattened shapes to avoid joins, and can cope with being slightly out of date. Writes need normalised data, rules and transactions. Forcing both through one model means every query fights the domain model, and every domain change breaks a report.</p>
<p><strong>When it is worth it:</strong> far more reads than writes, complex reporting across data owned by several services, or a domain where the write side really is complex. <strong>When it is not:</strong> ordinary create/read/update/delete. You would double the number of models and add eventual consistency for no benefit.</p>
<p><strong>Be clear about the cost:</strong> the read view lags behind the write, so a user may not see their own change straight away. You have to design for that: send their reads to the up-to-date side, update the UI optimistically, or show a visible "processing" state. Also monitor how far behind the read view is, and have a way to rebuild it, because read views <em>will</em> drift or get corrupted at some point.</p>
<p>CQRS does <em>not</em> need event sourcing, although the two often go together. That is worth saying, because interviewers often mix them up.</p>`
},
{
  q: "What is event sourcing and what are its trade-offs?",
  level: "advanced", hot: true, tags: ["patterns", "architecture"],
  a: `<p>Instead of storing the current state, you store the <strong>list of events</strong> that led to it. The current state is worked out by replaying them.</p>
<pre><code>// Traditional:  UPDATE account SET balance = 1500 WHERE id = 1;   (history is lost)

// Event sourced — the event log IS the source of truth
AccountOpened     { accountId: 1, initialBalance: 0     }
MoneyDeposited    { accountId: 1, amount: 2000          }
MoneyWithdrawn    { accountId: 1, amount: 500           }
// current balance = fold(events) = 1500

public class Account {
    private BigDecimal balance = ZERO;

    public void apply(Event e) {
        switch (e) {
            case MoneyDeposited d -&gt; balance = balance.add(d.amount());
            case MoneyWithdrawn w -&gt; balance = balance.subtract(w.amount());
            default -&gt; { }
        }
    }
    public static Account rehydrate(List&lt;Event&gt; history) {
        var a = new Account();
        history.forEach(a::apply);            // replay to reach current state
        return a;
    }
}</code></pre>
<table>
<tr><th>Benefits</th><th>Costs</th></tr>
<tr><td>Complete audit trail: free, and required in finance and healthcare</td><td>Querying current state requires projections</td></tr>
<tr><td>Time travel: reconstruct state at any past moment</td><td>Event schema evolution is genuinely hard; old events are immutable forever</td></tr>
<tr><td>New projections can be built from history</td><td>Steep learning curve; unfamiliar to most teams</td></tr>
<tr><td>Debugging: you can see exactly what happened</td><td>GDPR deletion conflicts with an immutable log (needs crypto-shredding)</td></tr>
<tr><td>Natural fit for event-driven integration</td><td>Storage grows indefinitely; needs snapshots for long-lived aggregates</td></tr>
</table>
<p><strong>Snapshots</strong> are the standard answer to performance: replaying 200,000 events on every read is not acceptable, so you save the aggregate's state from time to time, and only replay the events after the latest snapshot.</p>
<p><strong>A good way to put it:</strong> "I would use it where the event log really is valuable to the business: ledgers, order lifecycles, audit trails required by regulation. For ordinary create/read/update/delete, it adds a lot of complexity for a benefit nobody asked for. And the hardest part in practice is not writing events, it is changing their schema: an event written three years ago must still be readable today."</p>`
},
{
  q: "How do you handle distributed transactions without two-phase commit?",
  level: "advanced", hot: true, tags: ["consistency", "patterns"],
  a: `<p><strong>Why not 2PC:</strong> it holds locks across services for the whole transaction, the coordinator is a single point of failure, everything blocks if the coordinator dies after the prepare step, it does not scale, and most modern databases and message brokers do not support XA. It makes every participant's availability depend on all the others.</p>
<p><strong>The toolkit that replaces it:</strong></p>
<ol>
<li><strong>Saga</strong>: a series of local transactions, each with an action that undoes it. Orchestrated for complex flows, choreographed for simple ones.</li>
<li><strong>Transactional outbox</strong>: solves the dual-write problem. Write the business change and the event to publish in the <em>same</em> local transaction, and let a relay (or Debezium CDC) publish from the outbox table.</li>
<li><strong>Idempotent consumers</strong>: delivery is at-least-once, so every consumer drops duplicates using the event ID.</li>
<li><strong>The reservation pattern</strong>: instead of a distributed transaction, reserve capacity first and confirm later, with a timeout that releases it. This is how seat booking and stock allocation really work.</li>
</ol>
<pre><code>// Reservation pattern — avoids the need for cross-service atomicity entirely
1. POST /inventory/reservations { sku, qty, ttl: 15m }   -&gt; reservationId (stock held)
2. POST /payments { orderId, amount }                     -&gt; charged
3. POST /inventory/reservations/{id}/confirm              -&gt; stock committed
   // if step 2 fails, do nothing — the reservation expires and stock is released
   // a background sweeper reclaims expired reservations</code></pre>
<p><strong>The change in thinking to explain:</strong> you stop trying to make several services commit together, and instead design the business process to cope with in-between states. An order sits in <code>PENDING</code>; stock is <code>RESERVED</code>, not <code>SOLD</code>; the user sees "processing". Those states are not a workaround. They describe what is really happening.</p>
<p><strong>And always plan how to tidy up:</strong> a scheduled job that finds sagas stuck past a timeout, and a written runbook for sorting them out. In a distributed system some transactions <em>will</em> end up stuck, and the difference between a mature system and a fragile one is whether that case was designed for.</p>`
},
{
  q: "What is the Backend for Frontend (BFF) pattern?",
  level: "advanced", tags: ["architecture", "patterns"],
  a: `<p>Instead of one general-purpose API serving every client, you build a <strong>separate backend for each type of client</strong> (one for web, one for mobile, one for partners), each owned by the team that owns that frontend.</p>
<pre><code>Web app     -&gt; Web BFF     ─┐
Mobile app  -&gt; Mobile BFF  ─┼-&gt; Order service, Customer service, Payment service...
Partner API -&gt; Partner BFF ─┘</code></pre>
<p><strong>The problem it solves:</strong> one shared API always ends up as a compromise. Mobile needs small responses and few round trips; the web dashboard needs rich nested data; partners need a stable, limited contract. Serving all three from one API means every change needs talks between teams, and the API piles up optional parameters nobody fully understands.</p>
<p><strong>What each BFF does:</strong> combines several calls to other services into one response, reshapes the data for that particular UI, handles that client's kind of login (cookies for web, tokens for mobile), and can cache per client. Most importantly, it is <em>owned by the frontend team</em>, so they can change it without waiting for a backend team.</p>
<pre><code>@GetMapping("/mobile/home")                    // one call renders the whole screen
public HomeScreen home(@AuthenticationPrincipal Jwt jwt) {
    var orders  = CompletableFuture.supplyAsync(() -&gt; orderClient.recent(jwt), pool);
    var offers  = CompletableFuture.supplyAsync(() -&gt; offerClient.forUser(jwt), pool);
    var profile = CompletableFuture.supplyAsync(() -&gt; customerClient.summary(jwt), pool);
    CompletableFuture.allOf(orders, offers, profile).join();
    return HomeScreen.of(orders.join(), offers.join(), profile.join());   // trimmed for mobile
}</code></pre>
<p><strong>Costs to admit:</strong> logic duplicated across BFFs, more services to deploy and monitor, and a risk that business rules creep into what should be a thin combining layer. Keep business logic out of BFFs: they coordinate and reshape, they do not decide.</p>
<p><strong>The alternative worth comparing:</strong> GraphQL solves the same problem of fetching too much or too little with one endpoint, letting each client ask for its own shape. A BFF is simpler to run and gives tighter control per client; GraphQL avoids duplicating the combining code. Many organisations use GraphQL <em>as</em> the BFF.</p>`
},
{
  q: "How do you handle service versioning and contract evolution across teams?",
  level: "advanced", tags: ["versioning", "process"],
  a: `<p>The hard part is organisational: you cannot get ten teams to release at the same moment, so <strong>deploying without coordinating must be safe by design</strong>.</p>
<ol>
<li><strong>Consumer-driven contract tests</strong> are the single most useful control. Each consumer publishes what it expects, and the provider's CI checks every consumer's contract before merging. A breaking change fails the build instead of failing in production.
<pre><code># Pact broker — the deployment gate
pact-broker can-i-deploy --pacticipant order-service \\
    --version $GIT_SHA --to-environment production</code></pre></li>
<li><strong>Only add things, by default.</strong> New optional fields, new endpoints, new event types. Never rename, change the type of, or remove anything without a migration.</li>
<li><strong>Tolerant readers.</strong> Every consumer ignores fields it does not know and handles enum values it has not seen, so providers can add things without breaking anyone.</li>
<li><strong>Expand and contract</strong> for changes that really do break things, spread over several releases, with usage metrics telling you when the old form is safe to remove.</li>
<li><strong>A schema registry for events</strong>, with BACKWARD compatibility checked at registration, so an incompatible event schema is rejected before it reaches a topic.</li>
<li><strong>Run at most two versions</strong> at the same time, with a published end date. Every extra version is a permanent cost in maintenance and testing.</li>
</ol>
<p>A contract has two sides, and the provider cannot know every consumer's assumptions. Contract tests flip that around: consumers write down exactly what they expect, and the provider must meet those specific expectations instead of an imagined general contract. That is what makes deploying separately truly safe, instead of just hoped for.</p>
<p>Pair it with a service catalogue that records who uses what, so when you do need to break something, you know exactly whom to talk to.</p>`
},
{
  q: "What is a service mesh and do you need one?",
  level: "advanced", tags: ["infrastructure"],
  a: `<p>A service mesh moves network concerns that apply to every service out of your application and into a <strong>sidecar proxy</strong> (Envoy) that runs next to every pod. Istio, Linkerd and Consul Connect are the common ones.</p>
<table>
<tr><th>Concern</th><th>In the application</th><th>In the mesh</th></tr>
<tr><td>mTLS between services</td><td>Certificate handling in every service</td><td>Automatic, with rotation</td></tr>
<tr><td>Retries, timeouts, circuit breaking</td><td>Resilience4j per service, per language</td><td>Declarative policy</td></tr>
<tr><td>Traffic splitting (canary)</td><td>Custom routing</td><td>Percentage-based rules</td></tr>
<tr><td>Observability</td><td>Instrument every service</td><td>Uniform metrics and traces for free</td></tr>
<tr><td>Access policy</td><td>Code in each service</td><td>Central authorization policy</td></tr>
</table>
<pre><code>apiVersion: networking.istio.io/v1beta1
kind: VirtualService
spec:
  http:
    - route:
        - destination: { host: orders, subset: v1 }
          weight: 90
        - destination: { host: orders, subset: v2 }     # canary
          weight: 10
      retries: { attempts: 3, perTryTimeout: 2s, retryOn: 5xx,connect-failure }
      timeout: 10s</code></pre>
<p><strong>The real benefit:</strong> when your services are written in many languages, you build retries, mTLS and tracing <em>once</em> in the platform, instead of once per language. Policy becomes declared and auditable, and you get the same core metrics for every service without touching any code.</p>
<p><strong>The honest counterargument:</strong> a mesh adds a proxy to every pod, extra latency (usually a few milliseconds), extra memory, and a lot more to operate. Debugging gets harder, because there is one more hop that can fail. For a handful of JVM services, Resilience4j plus Micrometer gives you most of the value for a fraction of the complexity.</p>
<p><strong>My position:</strong> a mesh pays off at real scale, with many languages, or where zero-trust mTLS is a compliance requirement. Below that, you will spend more time running it than you gain from it. Linkerd is worth naming as the much lighter option if you do need one.</p>`
},
{
  q: "How do you migrate a shared database between microservices?",
  level: "advanced", hot: true, tags: ["migration", "data"],
  a: `<p>A shared database is the most damaging kind of coupling between microservices: nobody can change the schema, and any service can break another's rules. Untangling it has to be done step by step.</p>
<ol>
<li><strong>Decide who owns what.</strong> Decide which service owns each table. This is a design decision, not a technical one, and it is the step teams skip.</li>
<li><strong>Stop writes across services first.</strong> Writes are more dangerous than reads. Any service writing to another service's tables must switch to calling the owner's API or publishing an event.</li>
<li><strong>Add a read API, or copy the data.</strong> Services that only read another's tables either call the owner's API, or keep their own read-only copy, kept up to date by events (a materialised view).</li>
<li><strong>Split the schema.</strong> Move the tables into a separate schema, then a separate database instance. Foreign keys that cross the boundary must be dropped and replaced with references handled in the application. Expect this to be the painful part.</li>
<li><strong>Deal with the joins you lose.</strong> A query that joined orders to customers now needs an API call, a copy of the customer's name stored on the order, or a read model built from events. Copying the data is usually the right call here.</li>
<li><strong>Check with dual reads</strong> before switching over: read from both sources and compare, logging any differences until you trust the new path.</li>
</ol>
<pre><code>-- Interim step: enforce the boundary before physically splitting
REVOKE ALL ON orders FROM billing_service_user;
GRANT SELECT ON order_summary_view TO billing_service_user;   -- a deliberate contract</code></pre>
<p><strong>The technique worth naming:</strong> <strong>Debezium CDC</strong> makes this much easier. Stream the owner's table changes into Kafka, and let the services that depend on them build their own local copies. That separates them without the owner having to build a custom API for every consumer, and it works while both the old and new paths are live.</p>
<p><strong>Set expectations honestly:</strong> on a real system this takes several quarters, and the right approach is one group of tables at a time, alongside feature work, not a freeze-and-rewrite.</p>`
},
{
  q: "How do you decide between synchronous REST, async messaging and gRPC between services?",
  level: "advanced", tags: ["architecture", "communication"],
  a: `<p>Decide based on <em>how the services interact</em>, not on taste:</p>
<table>
<tr><th>Need</th><th>Choose</th><th>Why</th></tr>
<tr><td>A fresh answer now, caller cannot proceed without it</td><td><strong>REST or gRPC</strong></td><td>Request/response is the honest model</td></tr>
<tr><td>Notify others that something happened</td><td><strong>Events (Kafka)</strong></td><td>Publisher does not need to know or wait for consumers</td></tr>
<tr><td>Trigger work that can happen later</td><td><strong>Message queue</strong></td><td>Buffering, retry and backpressure for free</td></tr>
<tr><td>High-volume internal calls, latency sensitive</td><td><strong>gRPC</strong></td><td>Binary, multiplexed over HTTP/2, generated clients</td></tr>
<tr><td>Public or partner-facing</td><td><strong>REST</strong></td><td>Universal tooling and client support</td></tr>
<tr><td>Streaming data</td><td><strong>gRPC streams or Kafka</strong></td><td>Purpose-built</td></tr>
</table>
<p><strong>The rule I would state:</strong> <em>questions are synchronous, changes are asynchronous.</em> A read that must show the current state is a synchronous call. Something that <em>happened</em> (an order was placed, a payment went through) is an event, and everyone who cares subscribes.</p>
<p><strong>Why this matters in numbers:</strong> synchronous chains multiply failure. Five services at 99.9% availability in a row give 99.5%: roughly 44 hours of downtime a year, caused purely by the coupling. Each synchronous hop also adds its delay to what the user waits. Events break both chains.</p>
<pre><code>// ✘ Checkout blocked on four services being up and fast
order.save(); inventory.reserve(); payment.charge(); shipping.schedule(); email.send();

// ✔ Commit locally, publish once; consumers react independently and retry on their own
order.save();
publisher.publish(new OrderPlacedEvent(order.id()));</code></pre>
<p>Asynchronous means eventual consistency and harder debugging. You need distributed tracing, correlation IDs and dead-letter monitoring before you rely on it. Do not go event-driven until that observability is in place.</p>`
}
]);
