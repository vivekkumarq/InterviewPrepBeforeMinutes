appendTopic("kafka", [
{
  q: "What is a Kafka producer's internal flow: batching, linger and compression?",
  level: "advanced", hot: true, tags: ["producer", "performance"],
  a: `<p><code>send()</code> does not write to the network. It adds the record to a buffer in memory, and a background <em>sender</em> thread groups records into batches for each partition and sends them.</p>
<pre><code>send() -&gt; serialize -&gt; partition -&gt; RecordAccumulator (per-partition batches)
                                        |
                              Sender thread -&gt; broker</code></pre>
<pre><code>batch.size: 65536            # bytes per partition batch; send when full
linger.ms: 10                # OR wait this long to fill the batch — the key throughput knob
compression.type: lz4        # compress the BATCH: bigger batch = better ratio
buffer.memory: 67108864      # total producer buffer; send() blocks when exhausted
max.block.ms: 5000           # how long send() may block before throwing
acks: all
enable.idempotence: true
max.in.flight.requests.per.connection: 5</code></pre>
<p><strong>The <code>linger.ms</code> trade-off is the heart of this question:</strong> the default is 0, meaning "send straight away", which creates lots of small requests. Setting it to 5–20 ms lets batches fill up, which greatly improves throughput and compression, at the cost of a few milliseconds of latency. For most event pipelines that is an excellent deal; for a request path that must be fast, it is not.</p>
<p><strong>Compression matters more than people expect:</strong> it applies to the whole batch, so bigger batches compress much better. <code>lz4</code> and <code>zstd</code> are the usual choices; <code>gzip</code> costs too much CPU, and <code>snappy</code> is fast but compresses less. Compressed batches also stay compressed on disk and are sent to consumers compressed, so you save network and storage at every step.</p>
<pre><code>// send() is ASYNC and returns a Future — never ignore the result
producer.send(record, (metadata, exception) -&gt; {
    if (exception != null) log.error("publish failed key={}", record.key(), exception);
});
// producer.send(record).get();   // synchronous — kills throughput, use only when required</code></pre>
<p>Also mention that when <code>buffer.memory</code> is full, <code>send()</code> blocks for up to <code>max.block.ms</code> and then throws. That is the backpressure signal telling you a slowdown further along has reached your producer.</p>`
},
{
  q: "How do you handle consumer lag and scale consumers?",
  level: "advanced", hot: true, tags: ["consumers", "production"],
  a: `<p><strong>Consumer lag</strong> = the latest offset in the partition minus the last committed offset. Growing lag means messages are being read more slowly than they are being written.</p>
<pre><code># Diagnose
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \\
    --describe --group billing-service
# TOPIC  PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG  CONSUMER-ID</code></pre>
<p><strong>Fixes, in the order I would try them:</strong></p>
<ol>
<li><strong>Find where the time goes.</strong> Measure processing time per record. Lag is nearly always caused by a slow call to another service, or an N+1 query in the handler, not by Kafka.</li>
<li><strong>Process in batches.</strong> Handle the whole poll batch at once. One bulk database write instead of 500 separate ones is often a 10× improvement, with no extra infrastructure.
<pre><code>@KafkaListener(topics = "orders", batch = "true")
public void consume(List&lt;OrderEvent&gt; events, Acknowledgment ack) {
    repo.saveAll(map(events));       // one round trip
    ack.acknowledge();
}</code></pre></li>
<li><strong>Add consumers</strong>, up to the number of partitions. Beyond that, extra instances sit idle.</li>
<li><strong>Add partitions</strong> if you have hit that ceiling, but remember this breaks the link between existing keys and their partitions.</li>
<li><strong>Increase <code>concurrency</code></strong> in Spring Kafka, which creates that many consumer threads inside one application instance.</li>
<li><strong>Work in parallel within a partition</strong>, but only if order does not matter, because handing records to a thread pool destroys the ordering Kafka gave you.</li>
<li><strong>Tune the poll loop</strong>: <code>max.poll.records</code>, <code>fetch.min.bytes</code>, <code>max.partition.fetch.bytes</code>.</li>
</ol>
<p><strong>Alert on lag, not throughput</strong>, and on the <em>trend</em> of the lag rather than a fixed number, because a healthy service often has lag that comes in bursts. Use Kafka Lag Exporter or Burrow, and consider <strong>KEDA</strong> to scale consumer pods directly on lag, which reacts much faster than scaling on CPU.</p>`
},
{
  q: "What is the difference between at-least-once processing and idempotent consumers in code?",
  level: "advanced", hot: true, tags: ["reliability", "patterns"],
  a: `<pre><code>// The problem: at-least-once delivery means duplicates are NORMAL, not exceptional.
// A rebalance, a redeploy, or a failed commit all cause redelivery.

@KafkaListener(topics = "payments", groupId = "ledger")
@Transactional                                   // dedupe + effect in ONE transaction
public void handle(PaymentCompletedEvent event, Acknowledgment ack) {
    try {
        // Unique constraint on event_id does the work — no check-then-act race
        processedRepo.saveAndFlush(new ProcessedEvent(event.eventId(), Instant.now()));
    } catch (DataIntegrityViolationException duplicate) {
        log.debug("event {} already processed", event.eventId());
        ack.acknowledge();
        return;
    }
    ledgerService.credit(event.accountId(), event.amount());   // the actual side effect
    ack.acknowledge();
}</code></pre>
<p><strong>Why the transaction boundary matters:</strong> if the dedupe insert and the business effect are in separate transactions, a crash between them either applies the effect twice or skips it forever. They must commit together.</p>
<p><strong>Alternatives that avoid a dedupe table completely, and are often better:</strong></p>
<pre><code>// 1. Naturally idempotent operation — absolute state, not a delta
UPDATE orders SET status = 'SHIPPED' WHERE id = ?;        // safe to repeat
UPDATE orders SET retry_count = retry_count + 1 ...       // NOT safe to repeat

// 2. Conditional update — the second attempt affects zero rows
UPDATE orders SET status = 'PAID', paid_at = ?
WHERE id = ? AND status = 'PENDING';

// 3. Business unique constraint
ALTER TABLE ledger_entry ADD CONSTRAINT uq_entry UNIQUE (account_id, payment_reference);</code></pre>
<p><strong>The operational detail people forget:</strong> the <code>processed_events</code> table grows forever. Give it an expiry that matches the longest time a message could be redelivered (a few days) plus a scheduled cleanup, or it becomes the biggest table in the database, and its index slows down every message you read.</p>
<p><strong>A good way to put it:</strong> "Kafka gives at-least-once delivery; the consumer turns that into effectively-once <em>processing</em>. Exactly-once from start to finish across an outside system does not exist. Idempotency is the engineering answer."</p>`
},
{
  q: "How do you migrate or reprocess data with Kafka?",
  level: "advanced", tags: ["operations"],
  a: `<p>Because Kafka keeps messages after they have been read, replay is a built-in feature. This is one of its main advantages over a queue.</p>
<pre><code># 1. Reset a consumer group's offsets (the group must be INACTIVE)
kafka-consumer-groups.sh --bootstrap-server kafka:9092 --group billing \\
  --reset-offsets --to-earliest --topic orders --execute

# Other reset targets
--to-datetime 2026-09-01T00:00:00.000    # replay from a point in time
--to-offset 12345
--shift-by -1000                          # go back 1000 messages
--by-duration PT2H                        # two hours ago
--dry-run                                 # ALWAYS run this first</code></pre>
<pre><code>// 2. A NEW consumer group replays independently without disturbing the live one
spring.kafka.consumer.group-id: billing-reprocess-2026-09
spring.kafka.consumer.auto-offset-reset: earliest</code></pre>
<p><strong>Common situations, and the right approach:</strong></p>
<ul>
<li><strong>A bug fix that needs things reprocessed</strong>: deploy the fix, then create a <em>new</em> consumer group and replay from the right point. The old group is untouched, so you can compare results before switching over.</li>
<li><strong>Building a new read model (projection)</strong>: a new group reads from <code>earliest</code> and builds the projection from the history. This is the core benefit of event sourcing.</li>
<li><strong>Recovering from an outage caused by a poison message</strong>: fix the handler, then replay from the DLT topic instead of the main topic.</li>
<li><strong>A schema migration</strong>: write to both the old topic and a v2 topic, backfill v2 from v1, move consumers over, then retire v1.</li>
</ul>
<p><strong>The critical requirement:</strong> replay only works if consumers are <strong>idempotent</strong>. Replaying a million payment events through a consumer that is not idempotent charges every customer again. Say this: it is the difference between knowing the command and understanding the practice.</p>
<p>Also think about the knock-on effects: a replay creates a big burst of load on the systems downstream. Slow down the reprocessing consumer, and run it as a separate consumer group with lower concurrency, so it does not starve live traffic.</p>`
},
{
  q: "What are Kafka Connect and its use cases?",
  level: "beginner", tags: ["ecosystem"],
  a: `<p>Kafka Connect is a framework for moving data between Kafka and outside systems <em>without writing code</em>. You configure connectors instead.</p>
<ul>
<li><strong>Source connectors</strong> pull data <em>into</em> Kafka: databases (Debezium CDC), files, S3, MQTT, JDBC.</li>
<li><strong>Sink connectors</strong> push data <em>out</em>: Elasticsearch, S3, JDBC, BigQuery, Snowflake.</li>
</ul>
<pre><code>{
  "name": "orders-cdc",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "postgres",
    "database.dbname": "orders",
    "table.include.list": "public.orders,public.outbox",
    "plugin.name": "pgoutput",
    "topic.prefix": "acme",
    "transforms": "outbox",
    "transforms.outbox.type": "io.debezium.transforms.outbox.EventRouter"
  }
}</code></pre>
<p><strong>Where it really earns its place:</strong></p>
<ul>
<li><strong>Change Data Capture with Debezium</strong>: reads the database's write-ahead log and publishes every row change as an event. This is the production-grade way to do the <strong>transactional outbox</strong> pattern: no polling, low latency, and it cannot miss a row.</li>
<li><strong>Strangler-fig migrations</strong>: stream an old database into Kafka so new services can use the data without the old system knowing.</li>
<li><strong>Feeding data into a search index or data warehouse</strong>, without making that your service's job.</li>
</ul>
<p><strong>What you get for free:</strong> running across several machines, offset tracking, safe restarts, schema handling with the registry, dead-letter queues, and Single Message Transforms for light reshaping. That is a lot of code you would otherwise have to write, test and run yourself.</p>
<p><strong>When not to use it:</strong> if the transformation is real business logic rather than plumbing, a Kafka Streams app or a normal consumer is clearer. Connect is for moving data, not for business rules.</p>`
},
{
  q: "How do you secure a Kafka cluster?",
  level: "advanced", tags: ["security", "production"],
  a: `<p>There are three separate layers, each set up on its own:</p>
<ol>
<li><strong>Encryption in transit: TLS</strong>
<pre><code>security.protocol: SSL
ssl.truststore.location: /etc/kafka/truststore.jks
ssl.keystore.location: /etc/kafka/keystore.jks       # for mTLS client auth</code></pre></li>
<li><strong>Authentication: SASL or mTLS</strong>
<pre><code>security.protocol: SASL_SSL
sasl.mechanism: SCRAM-SHA-512        # or OAUTHBEARER, GSSAPI (Kerberos), PLAIN
sasl.jaas.config: org.apache.kafka.common.security.scram.ScramLoginModule required \\
    username="billing-service" password="\${KAFKA_PASSWORD}";</code></pre>
Prefer SCRAM or mTLS over PLAIN. OAUTHBEARER plugs into an existing identity provider such as Keycloak, so you do not need a separate store of credentials.</li>
<li><strong>Authorization: ACLs</strong>
<pre><code>kafka-acls.sh --add --allow-principal User:billing-service \\
  --operation Read --topic orders --group billing-service

kafka-acls.sh --add --allow-principal User:order-service \\
  --operation Write --topic orders</code></pre>
Grant permissions per user, per topic and per operation: the least access each one needs. Note that a consumer needs <code>Read</code> on both the <em>topic</em> and the <em>group</em>.</li>
</ol>
<p><strong>Beyond the three layers:</strong></p>
<ul>
<li><strong>Encryption at rest</strong>: encrypt the brokers' disks; Kafka itself does not encrypt the messages. For really sensitive fields, encrypt them in the producer, so brokers and operators never see the plain text.</li>
<li><strong>Network isolation</strong>: put brokers in a private subnet, and use security groups or Kubernetes NetworkPolicies to control who can reach port 9092.</li>
<li><strong>Set <code>auto.create.topics.enable=false</code></strong>: otherwise a typo in a consumer creates a new topic with default settings and no ACLs.</li>
<li><strong>Audit</strong>: turn on authorizer logging so refused operations are visible. A sudden spike is a strong warning sign.</li>
<li><strong>Do not put personal data in message keys</strong>: keys show up in metrics, logs and partition tools.</li>
</ul>`
},
{
  q: "What happens when a broker fails, and how does leader election work?",
  level: "advanced", tags: ["reliability", "internals"],
  a: `<p>Each partition has one <strong>leader</strong> (which handles all reads and writes) and several <strong>followers</strong> that copy from it. Only replicas in the <strong>ISR</strong> (the in-sync replica set) can become the leader.</p>
<p><strong>When a broker fails:</strong></p>
<ol>
<li>The controller (chosen through KRaft, previously ZooKeeper) notices the failure when the broker's session expires.</li>
<li>For every partition that broker was leading, the controller picks a new leader from the ISR, normally the first replica in the list.</li>
<li>The new leader's address is shared in the metadata. Clients get <code>NOT_LEADER_FOR_PARTITION</code> and refresh their metadata automatically.</li>
<li>Producers and consumers retry without you noticing. A short spike in latency and retries is normal, and no data is lost as long as <code>acks=all</code> and <code>min.insync.replicas ≥ 2</code>.</li>
</ol>
<pre><code># The configuration that determines whether failover is safe
replication.factor: 3
min.insync.replicas: 2
unclean.leader.election.enable: false     # NEVER promote an out-of-sync replica</code></pre>
<p><strong>Why <code>unclean.leader.election</code> must stay false:</strong> setting it to true lets a replica that is behind become leader when no ISR member is available. The cluster stays writable, but every message the old leader had and this replica lacked is <strong>quietly lost</strong>. It trades durability for availability, and you cannot see the loss. The default is false for good reason.</p>
<p><strong>What to monitor:</strong> <code>UnderReplicatedPartitions</code> and <code>OfflinePartitionsCount</code> should both be 0, and <code>ActiveControllerCount</code> should be exactly 1 across the cluster. Replicas repeatedly dropping out of and rejoining the ISR point to a struggling broker or network, and usually come before a real incident.</p>
<p><strong>Also worth mentioning:</strong> rack awareness (<code>broker.rack</code>) spreads the copies across availability zones, so losing one zone cannot take out every copy of a partition. Without it, a replication factor of 3 does not protect you from the failure that actually happens.</p>`
}
]);
