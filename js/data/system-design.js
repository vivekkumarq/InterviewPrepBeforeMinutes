registerTopic("system-design", [
{
  q: "How do you approach a system design interview?",
  level: "beginner", hot: true, tags: ["framework", "process"],
  a: `<p>Follow a structure: interviewers score your <em>process</em> more than your final diagram.</p>
<ol>
<li><strong>Clarify the requirements (5 min).</strong> Functional: what must it do? Non-functional: how many users, the ratio of reads to writes, the latency target, how consistent it must be, the availability target. <em>Ask; do not assume.</em></li>
<li><strong>Estimate the scale (5 min).</strong> Rough numbers: requests per second, storage per year, bandwidth. These drive every later decision.</li>
<li><strong>Define the API (5 min).</strong> A few endpoints or method signatures pin down what is in scope.</li>
<li><strong>Data model (5 min).</strong> Entities and relationships, and, importantly, SQL or NoSQL <em>with a reason</em>.</li>
<li><strong>High-level design (10 min).</strong> Boxes and arrows: clients, load balancer, services, cache, database, queue.</li>
<li><strong>Deep dive (10 min).</strong> The interviewer will pick one part. Be ready to go deep on sharding, the caching strategy, or a specific algorithm.</li>
<li><strong>Find the bottlenecks and scale (5 min).</strong> Single points of failure, hot partitions, cache stampedes, and what breaks at 10× the load.</li>
</ol>
<blockquote><p><strong>What really scores points:</strong> stating trade-offs out loud ("I would use eventual consistency here because…"), leading the conversation, and admitting what you do not know. There is no single correct design, only well-justified reasoning.</p></blockquote>`
},
{
  q: "What numbers should you memorise for capacity estimation?",
  level: "beginner", hot: true, tags: ["estimation"],
  a: `<table>
<tr><th>Operation</th><th>Latency</th></tr>
<tr><td>L1 cache reference</td><td>~1 ns</td></tr>
<tr><td>Main memory reference</td><td>~100 ns</td></tr>
<tr><td>SSD random read</td><td>~100 µs</td></tr>
<tr><td>Round trip within a datacentre</td><td>~0.5 ms</td></tr>
<tr><td>Disk seek (HDD)</td><td>~10 ms</td></tr>
<tr><td>Round trip India → US</td><td>~150 ms</td></tr>
</table>
<p><strong>Useful conversions:</strong></p>
<ul>
<li>1 million requests a day ≈ <strong>12 per second</strong>. 100 million a day ≈ 1,160 per second.</li>
<li>Peak traffic is usually <strong>2–3× the average</strong>.</li>
<li>1 day ≈ 86,400 s ≈ 10⁵. 1 month ≈ 2.6 million s.</li>
<li>1 KB × 1 million = 1 GB. 1 KB × 1 billion = 1 TB.</li>
<li>A modern server handles roughly 1,000–10,000 requests per second for simple work.</li>
</ul>
<pre><code>Example — Twitter-like feed:
  300M monthly active, 50% daily active  -&gt; 150M DAU
  Each posts 2 tweets/day                -&gt; 300M writes/day  -&gt; ~3,500 QPS avg, ~10K peak
  Each reads 100 tweets/day              -&gt; 15B reads/day    -&gt; ~175K QPS  (read heavy: 50:1)
  Tweet ~300 bytes + metadata ~1 KB      -&gt; 300 GB/day       -&gt; ~110 TB/year
Conclusion: read-heavy, so heavy caching and fan-out on write; storage is large but not extreme.</code></pre>
<p>Round boldly and say your assumptions out loud. Precision is not the point; the <em>shape</em> of the answer is.</p>`
},
{
  q: "Explain the CAP theorem and PACELC",
  level: "advanced", hot: true, tags: ["theory", "distributed"],
  a: `<p><strong>CAP:</strong> when the network is split (a <strong>P</strong>artition), a distributed system must choose between <strong>C</strong>onsistency (every read sees the latest write) and <strong>A</strong>vailability (every request gets an answer).</p>
<figure class="fig">
<svg viewBox="0 0 560 170" role="img" aria-label="CAP theorem trade-offs">
  <rect class="dg-fill" x="30" y="30" width="150" height="60" rx="9"/>
  <text class="dg-t" x="105" y="55" text-anchor="middle">CP</text>
  <text class="dg-s" x="105" y="74" text-anchor="middle">consistent, may reject</text>
  <rect class="dg-fill2" x="205" y="30" width="150" height="60" rx="9"/>
  <text class="dg-t" x="280" y="55" text-anchor="middle">AP</text>
  <text class="dg-s" x="280" y="74" text-anchor="middle">available, may be stale</text>
  <rect class="dg-box" x="380" y="30" width="150" height="60" rx="9"/>
  <text class="dg-t" x="455" y="55" text-anchor="middle">CA</text>
  <text class="dg-s" x="455" y="74" text-anchor="middle">single node only</text>
  <text class="dg-s" x="105" y="112" text-anchor="middle">PostgreSQL, MongoDB,</text>
  <text class="dg-s" x="105" y="128" text-anchor="middle">HBase, ZooKeeper, etcd</text>
  <text class="dg-s" x="280" y="112" text-anchor="middle">Cassandra, DynamoDB,</text>
  <text class="dg-s" x="280" y="128" text-anchor="middle">CouchDB, Riak</text>
  <text class="dg-s" x="455" y="112" text-anchor="middle">not achievable in a</text>
  <text class="dg-s" x="455" y="128" text-anchor="middle">real distributed system</text>
  <text class="dg-s" x="280" y="158" text-anchor="middle">partitions are not optional — you only choose C or A</text>
</svg>
</figure>
<p><strong>The common misunderstanding:</strong> CAP is not "pick two". Partitions <em>will</em> happen, so P is not optional; the real choice is C or A <em>while a partition is happening</em>.</p>
<p><strong>PACELC</strong> extends it and is the more useful model: <em>if there is a <strong>P</strong>artition, choose <strong>A</strong> or <strong>C</strong>; <strong>E</strong>lse (normal running), choose <strong>L</strong>atency or <strong>C</strong>onsistency.</em> This captures the everyday trade-off: even when the network is healthy, waiting for a quorum costs time.</p>
<ul>
<li>PostgreSQL with synchronous replication: PC/EC.</li>
<li>Cassandra with adjustable consistency: PA/EL.</li>
<li>DynamoDB: PA/EL by default, PC/EC with strongly consistent reads.</li>
</ul>
<p>This is a decision for each operation, not for the whole system. Payments need consistency; a follower count does not.</p>`
},
{
  q: "How does caching work and what are the caching strategies?",
  level: "advanced", hot: true, tags: ["caching", "performance"],
  a: `<p><strong>Where to cache:</strong> browser → CDN → API gateway → application (local, such as Caffeine) → distributed (Redis) → the database's buffer pool. Each layer is cheaper and faster than the one below it.</p>
<table>
<tr><th>Strategy</th><th>Read</th><th>Write</th><th>Use when</th></tr>
<tr><td><strong>Cache-aside</strong> (lazy loading)</td><td>App checks cache, on miss reads DB and populates</td><td>Write DB, invalidate cache</td><td>The default: most read-heavy workloads</td></tr>
<tr><td><strong>Read-through</strong></td><td>Cache itself loads from DB</td><td>—</td><td>Cleaner app code, needs cache library support</td></tr>
<tr><td><strong>Write-through</strong></td><td>—</td><td>Write cache and DB synchronously</td><td>Consistency matters; slower writes</td></tr>
<tr><td><strong>Write-behind</strong></td><td>—</td><td>Write cache, flush to DB async</td><td>Write-heavy; risk of loss on crash</td></tr>
<tr><td><strong>Refresh-ahead</strong></td><td>Refresh before expiry</td><td>—</td><td>Predictable hot keys, avoids miss latency</td></tr>
</table>
<p><strong>The three failure modes to name:</strong></p>
<ul>
<li><strong>Cache stampede / thundering herd</strong>: a popular key expires and 10,000 requests hit the database at the same moment. Fix it with a mutex or single-flight (only one loader per key), early expiry at random times, or <code>@Cacheable(sync = true)</code>.</li>
<li><strong>Cache penetration</strong>: repeated lookups for keys that do not exist skip the cache every time. Fix it by caching "not found" results with a short TTL, or with a Bloom filter.</li>
<li><strong>Cache avalanche</strong>: many keys expire at the same instant. Fix it by adding some randomness (jitter) to TTLs.</li>
</ul>
<p><strong>Invalidation</strong> is the hard part: TTL (simple, but allows stale data), invalidation by events (accurate, but more coupling), or versioned keys (<code>user:42:v7</code>: never invalidate, just change the key). Always set a maximum size and an eviction policy (LRU/LFU); a cache with no limit is a memory leak.</p>`
},
{
  q: "What is load balancing and what algorithms exist?",
  level: "beginner", hot: true, tags: ["scaling"],
  a: `<table>
<tr><th>Algorithm</th><th>Behaviour</th><th>Good for</th></tr>
<tr><td>Round robin</td><td>Rotate through servers</td><td>Homogeneous servers, uniform requests</td></tr>
<tr><td>Weighted round robin</td><td>Proportional to capacity</td><td>Mixed hardware</td></tr>
<tr><td>Least connections</td><td>Fewest active connections</td><td>Variable request durations, usually the best default</td></tr>
<tr><td>Least response time</td><td>Fastest observed server</td><td>Latency-sensitive</td></tr>
<tr><td>IP hash / consistent hash</td><td>Same client → same server</td><td>Session affinity, cache locality</td></tr>
<tr><td>Random with two choices</td><td>Pick 2, choose the less loaded</td><td>Excellent in practice, very cheap</td></tr>
</table>
<p><strong>Layer 4 vs Layer 7:</strong> L4 balances on IP address and port. It is fast, works with any protocol, and cannot see inside the request. L7 understands HTTP, so it can route by path or header, terminate TLS, and retry idempotent requests, at a higher cost.</p>
<p><strong>Essential behaviours:</strong> active health checks that remove unhealthy instances automatically, letting connections finish on shutdown, and no single point of failure (several load balancers behind DNS or an anycast VIP).</p>
<p>Also worth mentioning: <strong>consistent hashing</strong> matters when the set of backends changes. Plain <code>hash % N</code> moves almost every key when N changes, while consistent hashing with virtual nodes moves only about 1/N of them. That is why it sits under Cassandra, DynamoDB and CDN routing.</p>`
},
{
  q: "How do you scale a database?",
  level: "advanced", hot: true, tags: ["database", "scaling"],
  a: `<p>In this order, without skipping steps; most systems never need the last one:</p>
<ol>
<li><strong>Optimise first.</strong> Indexes, rewriting queries, connection pooling, removing N+1 queries. A missing index is far more often the problem than too little hardware.</li>
<li><strong>Scale up.</strong> A bigger machine. Simple and immediate, and modern hardware goes a long way, but there is a ceiling, and it is a single point of failure.</li>
<li><strong>Read replicas.</strong> Send reads to replicas and writes to the primary. This solves read-heavy workloads (the common case). The cost is <strong>replication lag</strong>: a user may not see their own write, so send reads of a user's own changes to the primary.</li>
<li><strong>Caching.</strong> Redis in front of the database removes most reads completely.</li>
<li><strong>Vertical partitioning</strong>: split tables by groups of columns, or move one subsystem's tables to their own database.</li>
<li><strong>Sharding (horizontal partitioning)</strong>: the last resort. Split rows across databases using a shard key.</li>
</ol>
<p><strong>Ways to shard:</strong></p>
<ul>
<li><strong>By hash</strong>: an even spread, but range queries hit every shard, and resharding is painful (use consistent hashing).</li>
<li><strong>By range</strong>: efficient range scans, but hot spots when the data is uneven (everyone signs up this month).</li>
<li><strong>By directory</strong>: a lookup service maps each key to a shard. Flexible, but the directory becomes a bottleneck and a single point of failure.</li>
<li><strong>By region or tenant</strong>: natural for multi-tenant SaaS and for rules about where data must be stored.</li>
</ul>
<p><strong>What sharding costs you:</strong> joins and transactions across shards become the application's problem, unique constraints span shards, rebalancing is a whole operation, and every query must carry the shard key. Say this clearly. It is why "just shard it" is the wrong first answer.</p>`
},
{
  q: "SQL vs NoSQL. How do you choose?",
  level: "beginner", hot: true, tags: ["database"],
  a: `<table>
<tr><th></th><th>SQL (PostgreSQL, MySQL)</th><th>NoSQL</th></tr>
<tr><td>Schema</td><td>Fixed, enforced</td><td>Flexible</td></tr>
<tr><td>Transactions</td><td>ACID across tables</td><td>Usually limited to one document/partition</td></tr>
<tr><td>Joins</td><td>Native and optimised</td><td>Application-side or denormalised</td></tr>
<tr><td>Scaling</td><td>Vertical + read replicas; sharding is manual</td><td>Horizontal by design</td></tr>
<tr><td>Query flexibility</td><td>Ad hoc SQL over anything</td><td>Optimised for known access patterns</td></tr>
</table>
<p><strong>NoSQL families and what they suit:</strong></p>
<ul>
<li><strong>Document</strong> (MongoDB): varied or changing schemas, content, catalogues.</li>
<li><strong>Key-value</strong> (Redis, DynamoDB): sessions, caches, feature flags, and very high volumes of single-key lookups.</li>
<li><strong>Wide-column</strong> (Cassandra, HBase): huge write volumes, time series, write-heavy logs.</li>
<li><strong>Graph</strong> (Neo4j): following relationships: social graphs, fraud rings, recommendations.</li>
<li><strong>Search</strong> (Elasticsearch): full-text and faceted search.</li>
</ul>
<blockquote><p><strong>You could say:</strong> "Default to PostgreSQL. It does JSONB, full-text search, arrays and geospatial, scales further than most people assume, and gives you the transactions and the freedom to run any query that you will need. Move a specific workload to a specialised store when you have a measured reason, and expect to end up using several kinds of store, rather than picking one for everything."</p></blockquote>`
},
{
  q: "Design a URL shortener (like bit.ly)",
  level: "advanced", hot: true, tags: ["design-question"],
  a: `<p><strong>1. Requirements.</strong> Shorten a URL; redirect; optional custom alias and expiry; analytics. 100M new URLs a day, with about 100 reads per write → about 1,200 writes per second and 120,000 reads per second. Latency under 100 ms. Highly available, because a broken redirect is a broken link forever.</p>
<p><strong>2. API.</strong></p>
<pre><code>POST /api/v1/urls { "longUrl": "...", "alias": "optional", "ttlDays": 365 }
  -&gt; 201 { "shortUrl": "https://sho.rt/aB3xY9" }
GET /{code}  -&gt; 301/302 redirect</code></pre>
<p><strong>3. The core question: how to make the code.</strong></p>
<ul>
<li><strong>Hash the URL (MD5/SHA) and take 7 characters</strong>: always gives the same code for the same URL, but you have to handle collisions.</li>
<li><strong>Base62 of an auto-increment ID</strong>: never collides and gives the shortest codes, but they are sequential and guessable, and the counter is a bottleneck.</li>
<li><strong>A counter with a distributed range allocator</strong> (each instance claims a block of 10,000 IDs from ZooKeeper/Redis): no collisions, and no coordination on each request. <strong>This is the answer I would give.</strong></li>
<li>62⁷ ≈ 3.5 trillion codes, so 7 characters is plenty for 100M a day for decades.</li>
</ul>
<p><strong>4. Storage.</strong> A key-value store is the natural fit: <code>code → {longUrl, userId, createdAt, expiresAt}</code>. 100M a day × 500 bytes ≈ 50 GB a day → sharded by a hash of the code. Cassandra or DynamoDB; PostgreSQL is fine at smaller scale.</p>
<p><strong>5. The read path is everything.</strong> Redirects are 99% of the traffic and the data never changes, so cache hard. Redis with an LRU policy in front of the database gives a very high hit rate (link popularity follows a power law: the top 20% of links get about 80% of the traffic). Put a CDN in front to cut latency around the world.</p>
<p><strong>6. Details that impress:</strong> use <strong>302</strong> (temporary) rather than 301 if you want analytics, because browsers cache a 301 and you never see the second click. Deal with abuse: rate-limit link creation, check submitted URLs against a malware list, and prevent redirect loops. Analytics should be fire-and-forget onto Kafka, never on the redirect's critical path.</p>`
},
{
  q: "Design a rate limiter",
  level: "advanced", hot: true, tags: ["design-question"],
  a: `<p><strong>Requirements.</strong> Limit requests per user, API key or IP; work across many application instances; add very little delay (it runs on every request); and either let traffic through or block it when the limiter fails, depending on policy.</p>
<p><strong>Algorithms:</strong></p>
<table>
<tr><th>Algorithm</th><th>Memory</th><th>Accuracy</th><th>Bursts</th></tr>
<tr><td>Fixed window counter</td><td>Tiny</td><td>Poor: 2× burst at boundaries</td><td>Allowed at the edge</td></tr>
<tr><td>Sliding window log</td><td>High: timestamp per request</td><td>Exact</td><td>Smooth</td></tr>
<tr><td>Sliding window counter</td><td>Low</td><td>Very good approximation</td><td>Smooth</td></tr>
<tr><td><strong>Token bucket</strong></td><td>Two numbers per key</td><td>Good</td><td><strong>Allows controlled bursts</strong></td></tr>
<tr><td>Leaky bucket</td><td>Queue</td><td>Good</td><td>Smooths output to a constant rate</td></tr>
</table>
<p><strong>I would choose a token bucket</strong>: it is cheap (store <code>tokens</code> and <code>lastRefillTime</code>), and allowing a burst while limiting the average matches how real clients behave.</p>
<pre><code>-- Redis Lua script: atomic check-and-consume, one round trip
local tokens = tonumber(redis.call('HGET', KEYS[1], 'tokens') or capacity)
local last   = tonumber(redis.call('HGET', KEYS[1], 'ts') or now)
tokens = math.min(capacity, tokens + (now - last) * refillRate)
if tokens &lt; 1 then return 0 end
redis.call('HSET', KEYS[1], 'tokens', tokens - 1, 'ts', now)
redis.call('EXPIRE', KEYS[1], ttl)
return 1</code></pre>
<p><strong>Design points:</strong> the counter must be shared (Redis), or each of N instances allows the full quota; use a Lua script or Redis atomic operations to avoid a check-then-act race; return <code>429</code> with <code>Retry-After</code> and <code>X-RateLimit-*</code> headers; and decide what happens when it fails: if Redis is down, do you let traffic through (stay available) or block it (stay protected)? For most APIs, let it through and raise an alert.</p>
<p>At very high scale, add a <strong>local first-level limiter</strong> on each instance with a share of the quota, so you avoid a trip to Redis on every request, and sync from time to time. That gives up a little accuracy for a big cut in latency.</p>`
},
{
  q: "Design a news feed (like Twitter/Instagram)",
  level: "advanced", hot: true, tags: ["design-question"],
  a: `<p><strong>The core decision: fan-out on write or fan-out on read?</strong></p>
<table>
<tr><th></th><th>Fan-out on write (push)</th><th>Fan-out on read (pull)</th></tr>
<tr><td>On post</td><td>Write to every follower's feed cache</td><td>Do nothing</td></tr>
<tr><td>On read</td><td>Read one precomputed list: very fast</td><td>Query all followees and merge: slow</td></tr>
<tr><td>Cost</td><td>Expensive for users with millions of followers</td><td>Expensive for every read</td></tr>
<tr><td>Best for</td><td>Normal users; read-heavy systems</td><td>Celebrities; users who rarely log in</td></tr>
</table>
<p><strong>The real answer is a mix of both</strong>, and saying so is the point of the question. Fan out on write for ordinary users. For celebrities (say, more than 10,000 followers), do not fan out; instead, at read time, merge the prebuilt feed with a live fetch of the few celebrity accounts the user follows. Twitter is widely described as working this way.</p>
<p><strong>Components:</strong></p>
<ul>
<li><strong>Post service</strong> → saves the post and publishes an event to Kafka.</li>
<li><strong>Fan-out workers</strong> read the event and push the post ID into each follower's feed list in Redis (a list capped at about 500–1,000 IDs).</li>
<li><strong>Feed service</strong> reads the list of IDs from Redis, then <em>fills in</em> the posts from a cache or the database in one batch.</li>
<li><strong>Graph service</strong> stores who follows whom.</li>
<li><strong>Ranking</strong>: newest-first is simplest; a ranked feed adds a scoring service that uses engagement signals.</li>
</ul>
<p><strong>Details worth raising:</strong> store IDs, not content, in the feed cache (so an edited or deleted post is handled when the feed is filled in); paginate with a cursor, not an offset; fan out in the background so posting stays fast; and accept eventual consistency. A follower seeing a post a few seconds late is fine, and saying that clearly shows you know where consistency is worth paying for.</p>`
},
{
  q: "Design a chat application (like WhatsApp)",
  level: "advanced", tags: ["design-question"],
  a: `<p><strong>Requirements.</strong> One-to-one and group messaging, online status, delivery and read receipts, message history, push notifications when offline, and messages kept in order within a conversation.</p>
<p><strong>Transport.</strong> HTTP polling is the wrong tool: use a <strong>WebSocket</strong> for a lasting two-way connection. Each client keeps a connection to a chat server, and a <em>session registry</em> (Redis) maps <code>userId → serverId</code>, so a message can be sent to whichever server holds the recipient's connection.</p>
<pre><code>Alice --WS--&gt; ChatServer1 --&gt; message queue / router --&gt; ChatServer7 --WS--&gt; Bob
                    |
                    +--&gt; message store (Cassandra)   +--&gt; push (APNs/FCM) if Bob offline</code></pre>
<p><strong>Storage.</strong> Messages are written far more than they change, are only ever appended, and are looked up by conversation and time. That is a perfect fit for <strong>Cassandra</strong>, with <code>conversationId</code> as the partition key and <code>messageId</code> (descending) as the clustering key, so fetching the latest N messages is one sequential read.</p>
<p><strong>Message IDs and ordering.</strong> Do not use timestamps: clocks on different machines disagree, and two messages can get the same time. Use a <strong>Snowflake-style ID</strong> (timestamp + machine ID + sequence), which sorts roughly by time and is unique everywhere, or a sequence number per conversation.</p>
<p><strong>Delivery.</strong> Store first, then deliver, then confirm. The client confirms it received the message, the server marks it delivered, and read receipts are a separate event. The client must drop duplicates by message ID, because retries mean duplicates.</p>
<p><strong>Online status.</strong> A heartbeat about every 30 seconds writes to Redis with a TTL; no heartbeat means offline. Do not broadcast status to everyone, only to users looking at that contact right now, or you create an O(n²) flood.</p>
<p><strong>Things worth mentioning:</strong> group messages fan out (limit group size, or fan out in the background); end-to-end encryption means the server stores only encrypted text and cannot search it; and offline users need a queue plus a push notification, with the message delivered when they reconnect.</p>`
},
{
  q: "What is consistent hashing and why does it matter?",
  level: "advanced", hot: true, tags: ["distributed", "algorithms"],
  a: `<p><strong>The problem with <code>hash(key) % N</code>:</strong> when N changes (a node is added or fails), almost every key maps to a different node. For a distributed cache, that means nearly every lookup misses at once; for a database, it means moving nearly all the data.</p>
<p><strong>Consistent hashing</strong> places both keys and nodes on an imaginary ring (hash values from 0 to 2³²−1). A key belongs to the first node clockwise from it. Adding or removing a node only affects the keys between it and its neighbour, so <strong>on average only K/N keys move</strong>, instead of nearly all of them.</p>
<figure class="fig">
<svg viewBox="0 0 340 200" role="img" aria-label="Consistent hashing ring">
  <circle cx="170" cy="100" r="72" class="dg-line" fill="none" stroke-dasharray="4 4"/>
  <circle cx="170" cy="28" r="8" class="dg-fill"/><text class="dg-s" x="170" y="16" text-anchor="middle">Node A</text>
  <circle cx="242" cy="100" r="8" class="dg-fill"/><text class="dg-s" x="278" y="104" text-anchor="middle">Node B</text>
  <circle cx="170" cy="172" r="8" class="dg-fill"/><text class="dg-s" x="170" y="192" text-anchor="middle">Node C</text>
  <circle cx="98" cy="100" r="8" class="dg-fill"/><text class="dg-s" x="62" y="104" text-anchor="middle">Node D</text>
  <circle cx="221" cy="49" r="4" class="dg-fill2"/><text class="dg-s" x="236" y="42" text-anchor="middle">k1</text>
  <circle cx="228" cy="145" r="4" class="dg-fill2"/><text class="dg-s" x="248" y="152" text-anchor="middle">k2</text>
  <circle cx="112" cy="145" r="4" class="dg-fill2"/><text class="dg-s" x="92" y="156" text-anchor="middle">k3</text>
  <text class="dg-s" x="170" y="104" text-anchor="middle">key → first node</text>
  <text class="dg-s" x="170" y="120" text-anchor="middle">clockwise</text>
</svg>
</figure>
<p><strong>Virtual nodes</strong> solve the remaining problem: with only a few physical nodes, the ring is split unevenly and the load is lopsided. Each physical node is placed at 100–200 points on the ring. That evens out the spread, and after a failure the load moves across <em>all</em> remaining nodes instead of landing on one neighbour.</p>
<p><strong>Where it is used:</strong> Cassandra and DynamoDB partitioning, client-side sharding for Memcached and Redis, choosing a CDN edge, and load balancers with sticky routing. Mention <strong>rendezvous hashing</strong> and <strong>jump consistent hash</strong> as simpler modern alternatives.</p>`
},
{
  q: "How do you design for high availability?",
  level: "advanced", tags: ["availability", "production"],
  a: `<table>
<tr><th>Availability</th><th>Downtime per year</th><th>Typical approach</th></tr>
<tr><td>99% (two nines)</td><td>3.65 days</td><td>Single server</td></tr>
<tr><td>99.9%</td><td>8.8 hours</td><td>Redundancy in one zone</td></tr>
<tr><td>99.99%</td><td>52 minutes</td><td>Multi-AZ, automated failover</td></tr>
<tr><td>99.999%</td><td>5 minutes</td><td>Multi-region, active-active</td></tr>
</table>
<p><strong>Principles:</strong></p>
<ol>
<li><strong>Remove single points of failure.</strong> Run several copies of every component, across availability zones. For every box in your diagram, ask: what happens when this dies?</li>
<li><strong>Redundancy with automatic failover</strong>, and test the failover, because failover that has never been tested does not work.</li>
<li><strong>Degrade gracefully</strong>: if the recommendations service is down, hide a widget; do not break checkout.</li>
<li><strong>Contain failures</strong>: bulkheads, circuit breakers, and a cell-based architecture, so one bad tenant or shard cannot take everyone down.</li>
<li><strong>Avoid shared weak points</strong>: the classic mistake is redundant instances that all depend on one database, one config service or one certificate.</li>
<li><strong>Plan for dependencies failing</strong>: timeouts, retries with jitter, fallbacks, and a cache that can serve slightly old data during an outage.</li>
</ol>
<p><strong>Also:</strong> availability multiplies along a chain of synchronous calls: five services at 99.9% each give 99.5% overall. Cutting synchronous dependencies is often the availability work that pays off most, more than adding replicas.</p>
<p>Finish with the operational side: health checks that mean something, canary deploys with automatic rollback, runbooks, and chaos testing to prove the theory.</p>`
},
{
  q: "What is the difference between horizontal and vertical scaling?",
  level: "beginner", tags: ["scaling"],
  a: `<table>
<tr><th></th><th>Vertical (scale up)</th><th>Horizontal (scale out)</th></tr>
<tr><td>Method</td><td>Bigger machine</td><td>More machines</td></tr>
<tr><td>Limit</td><td>Hard ceiling</td><td>Effectively unlimited</td></tr>
<tr><td>Complexity</td><td>None: no code changes</td><td>Load balancing, statelessness, distributed data</td></tr>
<tr><td>Downtime</td><td>Usually requires a restart</td><td>Zero: add nodes live</td></tr>
<tr><td>Fault tolerance</td><td>Single point of failure</td><td>Built in</td></tr>
<tr><td>Cost curve</td><td>Superlinear at the high end</td><td>Roughly linear</td></tr>
</table>
<p><strong>Horizontal scaling needs stateless servers.</strong> If a server keeps session data in memory, requests have to stick to that server, which breaks scaling and failover. Move the state to Redis or a database, and the application layer becomes easy to scale. This is why twelve-factor apps insist on it.</p>
<p><strong>Practical advice:</strong> scale up first. It costs no engineering time, and modern hardware is huge. Scale out when you hit the ceiling, need fault tolerance, or need to scale parts separately. The database is usually the part that is hardest to scale out, which is why read replicas and caching come before sharding.</p>`
},
{
  q: "How would you design a notification system?",
  level: "advanced", tags: ["design-question"],
  a: `<p><strong>Requirements.</strong> Several channels (push, SMS, email, in-app), templates and translations, user preferences and opt-out, no duplicates, a rate limit per user, retries, and delivery tracking. Millions a day, arriving in bursts.</p>
<pre><code>Producers (any service)
    -&gt; Kafka topic: notification.requested
    -&gt; Notification service
         validate -&gt; check user preferences -&gt; deduplicate -&gt; render template
         -&gt; route per channel -&gt; channel topics
    -&gt; Channel workers (push / sms / email) -&gt; third-party providers
    -&gt; delivery status events -&gt; tracking store + DLQ</code></pre>
<p><strong>Design decisions worth explaining:</strong></p>
<ul>
<li><strong>Always use a queue.</strong> The calling service must not wait on a third-party provider. Publishing an event separates its speed and failures from yours.</li>
<li><strong>A separate queue per channel</strong>: SMS providers are slower and rate-limited differently from push, and a backlog in one channel must not hold up another.</li>
<li><strong>Preferences and quiet hours</strong> are checked in one central place, not by every sender; otherwise you can never guarantee compliance.</li>
<li><strong>Deduplication</strong>: a notification key (user + event type + entity) with a TTL stops five identical emails when retries pile up further upstream.</li>
<li><strong>Rate limiting and digests per user</strong>: combine "10 people liked your post" into one notification instead of ten.</li>
<li><strong>Retries with exponential backoff</strong> and a dead-letter queue per channel; tell permanent failures (invalid number, unsubscribed) apart from temporary ones, and stop retrying the permanent ones.</li>
<li><strong>Versioned templates</strong> stored centrally, filled in at send time, and translated for the user's locale.</li>
<li><strong>A provider layer with failover</strong>: one interface per channel with more than one provider behind it, so an outage at one SMS vendor is a config change, not an incident.</li>
</ul>
<p>Track every stage: requested → rendered → sent → delivered → opened → failed. Without that funnel you cannot investigate "the customer says they never got the email".</p>`
},
{
  q: "What is eventual consistency and how do you design around it?",
  level: "advanced", tags: ["consistency", "distributed"],
  a: `<p><strong>Eventual consistency</strong> means that if no new updates happen, all replicas will <em>eventually</em> hold the same value, but reads in the meantime may return old data.</p>
<p><strong>Stronger guarantees you can build on top, and should name:</strong></p>
<ul>
<li><strong>Read-your-own-writes</strong>: a user always sees their own changes. Do it by sending that user's reads to the primary for a short time, or to the replica that already has their write (using a version token).</li>
<li><strong>Monotonic reads</strong>: a user never sees time go backwards. Do it by keeping the user on one replica.</li>
<li><strong>Causal consistency</strong>: if A caused B, everyone sees A before B. Do it with version vectors.</li>
</ul>
<p><strong>Designing around it in practice:</strong></p>
<ol>
<li><strong>Make the UI honest.</strong> Show a PENDING state instead of pretending the operation is finished. Optimistic UI updates work well when something reconciles them afterwards.</li>
<li><strong>Choose the consistency for each operation.</strong> Payment balance: strong. Follower count, view count, search index: eventual. Say which, and why.</li>
<li><strong>Idempotency and deduplication</strong> everywhere, since retries and messages arriving out of order are normal.</li>
<li><strong>A way to resolve conflicts</strong>: last write wins (simple, but loses data), version vectors, or CRDTs for edits that really do happen at the same time.</li>
<li><strong>Monitor the lag.</strong> Replication lag and projection lag should be metrics with alerts; "eventually" must have a measured limit.</li>
<li><strong>Reconciliation jobs</strong>: a regular sweep that finds and repairs differences. Assume something will go wrong, and build the repair path.</li>
</ol>
<blockquote><p>The engineering skill is not avoiding eventual consistency. It is knowing exactly <em>where</em> the business can live with it, and making that choice visible instead of accidental.</p></blockquote>`
},
{
  q: "How do you design a system for multi-tenancy?",
  level: "advanced", tags: ["saas", "architecture"],
  a: `<table>
<tr><th>Model</th><th>Isolation</th><th>Cost</th><th>Fit</th></tr>
<tr><td><strong>Database per tenant</strong></td><td>Strongest</td><td>Highest</td><td>Enterprise, regulated, data residency requirements</td></tr>
<tr><td><strong>Schema per tenant</strong></td><td>Good</td><td>Medium</td><td>Hundreds of tenants; per-tenant backup/restore</td></tr>
<tr><td><strong>Shared schema + tenant_id</strong></td><td>Logical only</td><td>Lowest</td><td>Thousands of tenants, standard SaaS</td></tr>
</table>
<p><strong>With a shared schema (the usual choice), the risks are all about data leaking between tenants:</strong></p>
<ul>
<li><strong>Never rely on developers remembering <code>WHERE tenant_id = ?</code>.</strong> Enforce it in the structure: a Hibernate filter, a base repository that always adds the condition, or, best of all, PostgreSQL <strong>row-level security</strong>, so the database itself refuses to return another tenant's rows.</li>
<li><strong>Take the tenant from the authenticated token</strong> (a JWT claim), never from a request parameter or header that a client can set.</li>
<li><strong>Pass the tenant context along</strong> through background work and events: a ThreadLocal cleared in a finally block, and an explicit field on every message.</li>
<li><strong>Index on <code>(tenant_id, ...)</code></strong> with the tenant as the first column, or every query scans across all tenants.</li>
<li><strong>Noisy neighbours</strong>: rate limits and quotas per tenant, so one tenant's bulk import does not slow everyone down. Think about dedicated infrastructure for the biggest tenants.</li>
<li><strong>Test isolation explicitly</strong>: for every endpoint, have a test that logs in as tenant A and checks it cannot read tenant B's data.</li>
</ul>
<p>Also plan for settings, feature flags and plan limits per tenant, and for the tenant's whole life: onboarding, suspension, export and deletion. GDPR makes "delete everything for tenant X" a hard requirement, and that is much easier with a database per tenant, which is a real argument for it.</p>`
}
]);
