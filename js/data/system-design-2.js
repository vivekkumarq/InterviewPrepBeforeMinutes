appendTopic("system-design", [
{
  q: "Design a distributed ID generator",
  level: "advanced", hot: true, tags: ["design-question"],
  a: `<p><strong>Requirements:</strong> unique everywhere, roughly in time order (so database indexes stay efficient), high throughput, no single point of failure, and ideally hard to guess.</p>
<table>
<tr><th>Approach</th><th>Pros</th><th>Cons</th></tr>
<tr><td>Database auto-increment</td><td>Simple, ordered</td><td>Single point of failure, does not scale writes</td></tr>
<tr><td>UUIDv4 (random)</td><td>No coordination at all</td><td>128-bit, <strong>random</strong>: destroys B-tree locality, causes index bloat</td></tr>
<tr><td><strong>UUIDv7</strong></td><td>Time-ordered, no coordination</td><td>Still 128-bit</td></tr>
<tr><td><strong>Snowflake</strong></td><td>64-bit, sortable, ~4M/sec per node</td><td>Needs machine IDs and clock discipline</td></tr>
<tr><td>Ticket server / range allocation</td><td>Compact, sequential</td><td>Central service, though ranges reduce the load</td></tr>
</table>
<pre><code>// Snowflake — 64 bits, the answer I would give
// | 1 unused | 41 bits timestamp (ms) | 10 bits machine id | 12 bits sequence |
public synchronized long nextId() {
    long now = System.currentTimeMillis();
    if (now &lt; lastTimestamp) throw new ClockMovedBackwardsException();   // must handle this
    if (now == lastTimestamp) {
        sequence = (sequence + 1) &amp; 0xFFF;              // 4096 ids per ms per node
        if (sequence == 0) now = waitNextMillis(lastTimestamp);
    } else {
        sequence = 0;
    }
    lastTimestamp = now;
    return ((now - EPOCH) &lt;&lt; 22) | (machineId &lt;&lt; 12) | sequence;
}</code></pre>
<p><strong>The detail that shows depth: why random UUIDs hurt.</strong> A B-tree index on a random key writes to a different page every time, so the pages in use never fit in cache, pages split all the time, and the index becomes fragmented. A key ordered by time always adds to the rightmost page. On a large table, that is the difference between fast inserts and slow ones, and it is why UUIDv7 was standardised.</p>
<p><strong>Other points to raise:</strong> clock skew is the hard operational problem with Snowflake. NTP must be reliable, and you need a defined plan for when the clock jumps backwards. Machine IDs can be handed out by ZooKeeper/etcd, or taken from the pod number in a StatefulSet. And if IDs must not be guessable (because they appear in URLs), either use a random ID or show a separate opaque public ID, because sequential IDs reveal your order volume to competitors.</p>`
},
{
  q: "Design a distributed cache like Redis",
  level: "advanced", tags: ["design-question"],
  a: `<p><strong>Requirements:</strong> reads in under a millisecond, scaling out across machines, surviving node failures, and limited memory with eviction.</p>
<p><strong>1. Spreading the data.</strong> Use <strong>consistent hashing with virtual nodes</strong>, so adding or removing a node moves only about 1/N of the keys instead of nearly all of them. Redis Cluster uses 16,384 fixed hash slots assigned to nodes: the same idea, with simpler rebalancing, because you move slots instead of recalculating a ring.</p>
<p><strong>2. Replication.</strong> Each shard has a primary and one or more replicas, copying data asynchronously. Asynchronous means a failover can lose the last few writes. That is an acceptable trade for a cache, but not for a system of record.</p>
<p><strong>3. Spotting failures and failing over.</strong> Nodes gossip with each other; when a quorum agrees a primary is down, a replica is promoted. Redis Sentinel or Cluster mode handles this. The key design point is avoiding <strong>split brain</strong>: require a majority before promoting.</p>
<p><strong>4. Eviction.</strong> Memory is limited, so choose a policy:</p>
<pre><code>maxmemory 4gb
maxmemory-policy allkeys-lru       # or allkeys-lfu, volatile-ttl, noeviction</code></pre>
<p><strong>5. Persistence</strong> (optional for a cache): RDB snapshots are compact and quick to load, but lose recent writes; AOF logs every write, which is safer but costs more. Many cache setups turn both off on purpose.</p>
<p><strong>Design questions worth raising without being asked:</strong></p>
<ul>
<li><strong>Hot keys</strong>: one celebrity key can overload a single shard, however well you hash. Reduce it with a local cache of hot keys on the client, or by splitting the key (<code>key:1</code>…<code>key:N</code>).</li>
<li><strong>Cache stampede</strong> when a key expires: use a single-flight lock or a random early refresh.</li>
<li><strong>Thundering herd after a restart</strong>: an empty cache sends all traffic to the database. Warm it up first, or restart nodes gradually.</li>
<li><strong>One thread runs commands</strong>: Redis processes commands on a single thread, which is why an <code>O(n)</code> command like <code>KEYS *</code> on a large keyspace blocks every other client. Use <code>SCAN</code>.</li>
</ul>`
},
{
  q: "Design a search / autocomplete system",
  level: "advanced", tags: ["design-question"],
  a: `<p><strong>Requirements:</strong> suggestions in under 100 ms as the user types, ranked by relevance and popularity, coping with typos, and updated as new content appears.</p>
<p><strong>Autocomplete (prefix search):</strong></p>
<ul>
<li><strong>Trie</strong>: the classic data structure. Each node holds a character, and the path spells out the prefix. Store the <em>top K completions at each node</em>, so a lookup is O(prefix length) with no walk through the subtree. That pre-computing is the key optimisation.</li>
<li><strong>Memory</strong>: a full trie of every query is large, so compress it (radix tree / DAWG), keep it entirely in RAM, and shard it by prefix.</li>
<li><strong>Ranking</strong>: weight by how often a query was searched, how recently, and personalisation. Frequencies are worked out offline from a query log and pushed into the trie from time to time; you do not update it on every keystroke.</li>
<li><strong>Serving</strong>: the trie is mostly read, so copy it widely, and rebuild it instead of changing it in place.</li>
</ul>
<pre><code>Client types "lap"
 -&gt; debounce ~150ms client-side (do not query every keystroke)
 -&gt; CDN / edge cache (prefixes are highly repetitive — very high hit rate)
 -&gt; autocomplete service -&gt; in-memory trie shard -&gt; top 10 completions</code></pre>
<p><strong>Full-text search:</strong> use an <strong>inverted index</strong>: a map from each word to the list of documents that contain it, which is exactly what Elasticsearch/Lucene builds. Ranking is usually BM25, plus business signals. Handle typos with edit-distance (fuzzy) matching and n-grams, and use analyzers for stemming and stop words.</p>
<p><strong>Keeping the index up to date:</strong> do not write to the search index while handling the request. Publish domain events, and let an indexer read them and update Elasticsearch in the background, accepting a second or two of delay. That also gives you an easy way to rebuild the index: replay the topic.</p>
<p><strong>What to offer:</strong> for many applications, PostgreSQL full-text search plus a <code>pg_trgm</code> index for fuzzy matching is all you need, and saves you running a second datastore. Reach for Elasticsearch when you need facets, relevance tuning and scale that really are beyond the database.</p>`
},
{
  q: "Design a payment processing system",
  level: "advanced", hot: true, tags: ["design-question"],
  a: `<p><strong>Requirements:</strong> never charge twice, never lose a payment, be auditable, cope with failures at the third-party gateway, and reconcile against the provider.</p>
<p><strong>The must-haves. This question is about correctness, not scale:</strong></p>
<ol>
<li><strong>Idempotency everywhere.</strong> Every charge request carries an <code>Idempotency-Key</code>; repeating the same key returns the original result instead of charging again. The gateway (Stripe, Razorpay) supports this too, so pass it along.</li>
<li><strong>Never store money as a floating-point number.</strong> Use <code>BigDecimal</code>, or a whole number of minor units (such as paise or cents) with the currency stated. Always store the currency next to the amount.</li>
<li><strong>A double-entry ledger.</strong> Every movement is two entries that add up to zero, and the ledger is <strong>append-only</strong>. You never update or delete a row; you post a reversing entry. Balances are calculated from it, and can be recalculated from the ledger at any time.</li>
<li><strong>A state machine for each payment</strong>, with clear final states: <code>INITIATED → AUTHORIZED → CAPTURED → SETTLED</code>, plus <code>FAILED</code>, <code>REVERSED</code> and <code>REFUNDED</code>. Illegal moves between states must be impossible, not just unlikely.</li>
<li><strong>The outbox pattern</strong> for publishing payment events, so the ledger write and the event happen together or not at all.</li>
<li><strong>Webhooks from the gateway</strong> are the source of truth for results that arrive later: check the signature, expect them at least once (possibly more), and drop duplicates by the provider's event ID.</li>
<li><strong>A reconciliation job</strong>: every day, compare your ledger with the provider's settlement report, and alert on any difference. This is not optional; timeouts and lost webhooks guarantee the two will drift apart at some point.</li>
</ol>
<pre><code>-- Ledger: append-only, no UPDATE, no DELETE
CREATE TABLE ledger_entry (
    id            bigserial PRIMARY KEY,
    transaction_id uuid NOT NULL,
    account_id    bigint NOT NULL,
    direction     text NOT NULL CHECK (direction IN ('DEBIT','CREDIT')),
    amount_minor  bigint NOT NULL CHECK (amount_minor &gt; 0),
    currency      char(3) NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    UNIQUE (transaction_id, account_id, direction)     -- idempotent posting
);
-- Invariant, checkable at any time:
-- SELECT sum(CASE direction WHEN 'DEBIT' THEN amount_minor ELSE -amount_minor END) = 0</code></pre>
<p><strong>You could say:</strong> "In payments I would rather be slow and correct than fast and wrong. Every choice here (idempotency, an append-only ledger, clear states, reconciliation) exists so that after a failure I can always work out exactly what happened, and fix it."</p>`
},
{
  q: "How do you design for observability from the start?",
  level: "advanced", tags: ["production", "architecture"],
  a: `<p>Observability is being able to answer questions about your system that you did not think of in advance. Build it in from the start, because adding it in the middle of an incident is impossible.</p>
<ol>
<li><strong>Correlation first.</strong> A trace ID created at the edge, passed through every HTTP call and message header (W3C <code>traceparent</code>), included in every log line, and returned to the client in error responses. Without this, nothing else fits together.</li>
<li><strong>Structured logs.</strong> JSON with the same field names everywhere: <code>traceId</code>, <code>userId</code>, <code>tenantId</code>, <code>operation</code>, <code>durationMs</code>. Log events, not sentences.</li>
<li><strong>The RED metrics for each endpoint and each dependency</strong> (Rate, Errors, Duration), plus signs of saturation: queue depth, connection pool usage, consumer lag, and rejected tasks in thread pools.</li>
<li><strong>Business metrics next to technical ones</strong>: orders placed per minute, payment success rate. These catch problems technical metrics miss completely, such as a deploy that leaves CPU and latency perfectly healthy while quietly rejecting every order.</li>
<li><strong>Distributed tracing with sensible sampling</strong>: keep 1–10% of requests chosen at the start, plus tail-based sampling that always keeps errors and slow requests.</li>
<li><strong>Health endpoints that tell liveness and readiness apart.</strong></li>
<li><strong>Deploy markers on dashboards</strong>, so "what changed?" can be answered in seconds. It is the first question in every incident.</li>
</ol>
<pre><code>// One log line that is actually useful during an incident
{"ts":"2026-09-06T10:00:00Z","level":"ERROR","traceId":"b7d3f1a9",
 "service":"order-service","operation":"placeOrder","tenantId":"acme",
 "orderId":"ORD-42","durationMs":3021,"error":"PaymentTimeoutException",
 "downstream":"payment-gateway"}</code></pre>
<p><strong>Alert on symptoms, not causes.</strong> Page people on SLO burn rate, error rate and p99 latency: things users feel. High CPU is not an incident; slow checkout is. Every alert needs a runbook, and an alert nobody acts on should be deleted, because alert fatigue is how real incidents get missed.</p>
<p><strong>The test of whether you have it:</strong> can you answer "why was this particular user's request slow at 14:32 yesterday?" If that means adding logging and redeploying, you have monitoring, not observability.</p>`
},
{
  q: "Design a ride-hailing / delivery matching system",
  level: "advanced", tags: ["design-question"],
  a: `<p><strong>Requirements:</strong> match a rider with a nearby driver within seconds, track locations all the time, handle a high volume of writes, and work in crowded cities.</p>
<p><strong>The core problem is geospatial indexing</strong>: finding "drivers within 3 km" quickly when locations change every few seconds.</p>
<table>
<tr><th>Approach</th><th>Notes</th></tr>
<tr><td>Naive distance to every driver</td><td>O(n) per query: impossible at scale</td></tr>
<tr><td><strong>Geohash</strong></td><td>Encode lat/long into a string prefix; nearby points share a prefix, so it becomes a prefix lookup. Simple, works with any key-value store</td></tr>
<tr><td><strong>Quadtree</strong></td><td>Recursively subdivide space; adapts to density (dense city centre = deeper tree)</td></tr>
<tr><td><strong>H3 / S2</strong></td><td>Hexagonal or spherical cell grids: Uber built H3 for exactly this; uniform neighbours, no geohash edge artefacts</td></tr>
<tr><td>PostGIS / Redis GEO</td><td>Ready-made, good enough for many systems</td></tr>
</table>
<pre><code>// Location updates: extremely high write volume, low durability requirement
Driver app -&gt; every 4s -&gt; location service
   -&gt; Redis GEOADD drivers:h3_8928308280f  &lt;lon&gt; &lt;lat&gt; driver-123   (TTL 30s)
   -&gt; also to Kafka for analytics/history (fire and forget)

// Matching
1. Rider requests -&gt; compute the rider's H3 cell
2. Query that cell + its ring of neighbours for candidate drivers
3. Filter: available, vehicle type, rating, direction of travel
4. Rank by ETA (road distance, not straight line) — call a routing service
5. Offer to the best driver with a short timeout; on decline or timeout, offer the next</code></pre>
<p><strong>Design points worth raising:</strong></p>
<ul>
<li><strong>Location writes do not need to be durable</strong>: a lost position is corrected 4 seconds later. Keep them in memory with a TTL; do not write them to your main database.</li>
<li><strong>Straight-line distance is wrong</strong>: a driver across a river is 200 m away but 15 minutes from the rider. Rank by the ETA from routing.</li>
<li><strong>Avoid giving one driver two rides</strong>: a driver must be offered only one ride at a time. Use an atomic compare-and-set on the driver's state, exactly like the parking-bay allocation problem.</li>
<li><strong>Surge pricing and supply/demand</strong>: worked out per map cell over a short window, which is a natural stream-processing job.</li>
<li><strong>Sharding by place</strong>: split services and data by city or region. Rides almost never cross those borders, so it shards naturally.</li>
</ul>`
},
{
  q: "How do you estimate and plan capacity for a new service?",
  level: "advanced", tags: ["estimation", "production"],
  a: `<p>Work forward from how users behave to the infrastructure you need, saying your assumptions out loud.</p>
<pre><code>1. TRAFFIC
   1M daily active users x 20 requests/day = 20M requests/day
   20M / 86,400 ≈ 230 QPS average
   Peak = 3x average ≈ 700 QPS       (traffic is never uniform)

2. LATENCY BUDGET (target p99 &lt; 300ms)
   network 20ms + auth 10ms + business logic 30ms + DB 40ms + serialise 10ms
   = 110ms baseline, leaving headroom for GC and outliers

3. THROUGHPUT PER INSTANCE
   Measured: one pod handles ~150 QPS at 60% CPU with p99 180ms
   700 peak QPS / 150 = 5 pods, + 2 for headroom and rolling deploys = 7
   Spread across 3 AZs so losing one zone leaves capacity

4. STORAGE
   20M requests/day x 2KB stored = 40GB/day = 14TB/year
   With 90-day retention: ~3.6TB hot, older archived to object storage

5. DATABASE
   Writes: 230 QPS x 20% = 46 writes/sec — comfortable for one primary
   Reads: 184 QPS, mostly cacheable -&gt; Redis absorbs ~80%, ~37 QPS reaches the DB
   Connection pool: 10 per pod x 7 pods = 70 connections (well under PostgreSQL limits)

6. BANDWIDTH
   700 QPS x 5KB response = 3.5 MB/s ≈ 28 Mbps peak</code></pre>
<p><strong>The principles behind the numbers:</strong></p>
<ul>
<li><strong>Measure one instance, then multiply.</strong> Guessing how much one pod can handle is the biggest source of error, so load test to find out.</li>
<li><strong>Plan for the peak, not the average</strong>, and know what your peaks look like (daily cycle, weekly, seasonal, marketing spikes).</li>
<li><strong>Leave about 40% spare.</strong> Running at 90% CPU leaves no room for a rolling deploy, a burst of retries, or a lost availability zone.</li>
<li><strong>Find the real limit</strong>: it is usually database connections or a downstream API's rate limit, not your own CPU.</li>
<li><strong>State your growth assumption</strong>: enough capacity for today plus 12 months, with autoscaling for the ups and downs.</li>
</ul>
<p>Then say how you would check it: a load test at twice the expected peak, and a soak test at the expected peak for several hours, to catch memory leaks and running out of connections, which a short test misses.</p>`
}
]);
