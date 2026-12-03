appendTopic("microservices", [
{
  q: "How do you handle schema and data migration across services during a release?",
  level: "advanced", tags: ["migration", "deployment"],
  a: `<p>The limit that drives everything: during a rolling deploy, version N and N+1 run <strong>at the same time</strong> against the <em>same</em> schema. Every migration must work with both.</p>
<pre><code>-- ✘ One-step rename — breaks version N the instant it runs
ALTER TABLE orders RENAME COLUMN amount TO total_amount;

-- ✔ Expand and contract, across SEPARATE releases
-- Release 1: EXPAND — add the new column, nullable
ALTER TABLE orders ADD COLUMN total_amount numeric(19,2);

-- Release 2: dual write — application writes BOTH, reads the old one
order.setAmount(v); order.setTotalAmount(v);

-- Release 3: backfill in batches, then switch reads to the new column
UPDATE orders SET total_amount = amount WHERE total_amount IS NULL LIMIT 10000;  -- batched

-- Release 4: stop writing the old column
-- Release 5: CONTRACT — finally drop it
ALTER TABLE orders DROP COLUMN amount;</code></pre>
<p><strong>The same principle applies to events</strong>, and this is where releases across several services really break. A consumer deployed before the producer must cope with the old event shape, and a consumer deployed after must cope with the new one. Schema registry compatibility (BACKWARD) enforces this, and new fields always need defaults.</p>
<p><strong>Ordering rules for a release across several services:</strong></p>
<ol>
<li><strong>Deploy consumers before producers</strong> when an event only gains a field: consumers must be able to handle the new field before it appears.</li>
<li><strong>Deploy producers before consumers</strong> when consumers depend on a new field being there.</li>
<li><strong>Avoid needing any particular order</strong> if you can: design the change so either order works, because in real life deployments fail halfway and get rolled back.</li>
</ol>
<p><strong>Operational details:</strong> run migrations as a separate step (an init container or a Job), not on startup in every replica, so N pods do not race each other. Set a <code>lock_timeout</code>, so a migration waiting for a lock cannot block the whole table. And use <code>CREATE INDEX CONCURRENTLY</code> and <code>NOT VALID</code> constraints, so schema changes do not take an exclusive lock.</p>
<p>A rename spread over five releases feels like a lot of work, and teams often cut corners. The shortcut is fine until the deploy needs rolling back. Then the old version cannot read the new schema, and you have an outage with no way out.</p>`
},
{
  q: "What is a distributed lock and when do you need one?",
  level: "advanced", hot: true, tags: ["concurrency", "patterns"],
  a: `<pre><code>// Redis with Redisson — the common implementation
RLock lock = redisson.getLock("order:" + orderId);
if (lock.tryLock(2, 30, TimeUnit.SECONDS)) {      // wait 2s, hold at most 30s
    try {
        processOrder(orderId);
    } finally {
        if (lock.isHeldByCurrentThread()) lock.unlock();   // ALWAYS in finally
    }
}

// Database advisory lock — no extra infrastructure
SELECT pg_try_advisory_xact_lock(hashtext('nightly-report'));  -- released at commit

// ShedLock — for the single-runner scheduled job case specifically
@Scheduled(cron = "0 0 2 * * *")
@SchedulerLock(name = "nightlyReport", lockAtMostFor = "30m", lockAtLeastFor = "5m")
void nightlyReport() { }</code></pre>
<p><strong>Where a distributed lock really is needed:</strong> making sure only one instance runs a scheduled job; making calls to an outside resource without transactions happen one at a time; and choosing a leader.</p>
<p><strong>Where it is the wrong tool, which is the more important half of the answer:</strong> most "we need a lock" situations are better solved by the database. If the resource is a database row, an atomic conditional update or optimistic locking gives you correctness with no extra system, no timeouts to tune, and nothing extra to fail:</p>
<pre><code>-- No distributed lock needed at all
UPDATE inventory SET stock = stock - :qty
WHERE sku = :sku AND stock &gt;= :qty;      -- 0 rows updated = insufficient stock

UPDATE order SET status = 'PROCESSING'
WHERE id = :id AND status = 'PENDING';    -- only one caller can win</code></pre>
<p><strong>The correctness warning you should raise:</strong> a Redis lock is <em>not</em> a safety guarantee. If the process holding the lock is paused by a long GC, or cut off by a network problem, for longer than the lock's TTL, the lock expires and a second process takes it: now two processes both think they hold it. Martin Kleppmann's critique of Redlock covers this. The fixes are fencing tokens (a number that only ever goes up, which the resource checks), keeping the locked section short, and, most reliably, making the protected operation idempotent, so running it twice does no harm.</p>
<p><strong>You could say:</strong> "Use a distributed lock for coordination and efficiency, never as the only guarantee of correctness. If correctness depends on it, put the check where the data lives."</p>`
},
{
  q: "How do you design service-level objectives and error budgets?",
  level: "advanced", tags: ["production", "sre"],
  a: `<table>
<tr><th>Term</th><th>Meaning</th></tr>
<tr><td><strong>SLI</strong></td><td>Service Level <em>Indicator</em>: the measurement. "% of requests returning under 300 ms"</td></tr>
<tr><td><strong>SLO</strong></td><td>Service Level <em>Objective</em>: the internal target. "99.9% over 30 days"</td></tr>
<tr><td><strong>SLA</strong></td><td>Service Level <em>Agreement</em>: the contractual promise, with penalties. Always looser than the SLO</td></tr>
<tr><td><strong>Error budget</strong></td><td>1 − SLO. At 99.9%, you may be unavailable ~43 minutes per 30 days</td></tr>
</table>
<pre><code># Availability SLI as a Prometheus ratio
sum(rate(http_server_requests_seconds_count{status!~"5.."}[30d]))
/ sum(rate(http_server_requests_seconds_count[30d]))

# Latency SLI — proportion of requests within the target
sum(rate(http_server_requests_seconds_bucket{le="0.3"}[30d]))
/ sum(rate(http_server_requests_seconds_count[30d]))

# Burn-rate alert: fires when the budget is being consumed too fast,
# rather than on a fixed error-rate threshold
(1 - slo_ratio_5m) &gt; 14.4 * (1 - 0.999)     # 2% of a 30-day budget in 1 hour -> page</code></pre>
<p><strong>Why the error budget is the useful idea:</strong> it turns reliability from an argument into a number. If there is budget left, the team ships features freely. If it is used up, the rule agreed in advance kicks in: feature work pauses and reliability work comes first. That ends the recurring "this refactor or that feature?" debate, because the data decides.</p>
<p><strong>Practical advice:</strong></p>
<ul>
<li><strong>Measure what users experience</strong>: request success and latency at the edge, not CPU or pod restarts.</li>
<li><strong>Do not aim for 100%.</strong> Each extra nine costs far more than the one before, and a service with zero errors is one where you are spending too much on reliability compared with features.</li>
<li><strong>Alert on burn rate, not fixed thresholds.</strong> An alert that looks at several time windows and burn rates pages someone for a fast burn and opens a ticket for a slow one. That is what stops alert fatigue.</li>
<li><strong>Set the SLO from what users really need</strong>, and remember your SLO cannot be better than the services you depend on.</li>
</ul>`
},
{
  q: "How do you decide when a microservice is too big or too small?",
  level: "advanced", hot: true, tags: ["design", "judgement"],
  a: `<p>No number of lines answers this. The useful signals are about <em>coupling</em> and <em>change</em>.</p>
<p><strong>Signs a service is too big:</strong></p>
<ul>
<li>Several teams change it, and their releases hold each other up.</li>
<li>It has several unrelated reasons to change: billing rules and shipping labels in the same deployable.</li>
<li>Parts of it need very different scaling: one endpoint needs 20 replicas, the rest needs 2.</li>
<li>Its database has clearly separate groups of tables with no joins between them.</li>
<li>The test suite takes so long that people stop running it.</li>
</ul>
<p><strong>Signs a service is too small:</strong></p>
<ul>
<li><strong>It cannot be deployed without another one.</strong> This is the clearest signal of all: it is a distributed module, not a service.</li>
<li>Most features need changes to it <em>and</em> its neighbour in the same sprint.</li>
<li>It talks more than it does: every operation makes three network calls to finish one logical action.</li>
<li>It owns no data of its own, and only coordinates others.</li>
<li>The effort to run it (pipeline, dashboards, on-call, dependency updates) is bigger than the code inside it.</li>
</ul>
<p><strong>The tests I would really apply:</strong></p>
<ol>
<li><strong>Can it be deployed on its own?</strong> Can it be released without coordinating with anyone? If not, the boundary is wrong.</li>
<li><strong>Does it own its data?</strong> Does it own its tables, with no other service reading them?</li>
<li><strong>Can one team own it?</strong> Can one team own it from end to end? (Conway's Law describes what happens anyway: the architecture will match how teams talk, whether you plan it or not.)</li>
<li><strong>Do changes stay local?</strong> Does a typical feature touch one service, or five?</li>
</ol>
<blockquote><p><strong>A good way to put it:</strong> "I would rather start with fewer, larger services and split one when a boundary proves itself: a specific need to scale, a real split in team ownership, or a part that changes at a different pace. Merging two services that were split too early is much harder than splitting one that grew too big, because you have already spread out the data."</p></blockquote>`
}
]);
