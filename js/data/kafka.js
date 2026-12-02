registerTopic("kafka", [
{
  q: "What is Apache Kafka and how is it different from a traditional message queue?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<p>Kafka is a <strong>distributed, durable log that you can only add to</strong>. Producers add records to the end of a topic's partitions, and consumers read them by keeping track of an <em>offset</em> (their position in the log).</p>
<table>
<tr><th></th><th>Traditional queue (RabbitMQ, ActiveMQ)</th><th>Kafka</th></tr>
<tr><td>After consumption</td><td>Message is deleted</td><td><strong>Retained</strong> for the configured period</td></tr>
<tr><td>Replay</td><td>Not possible</td><td>Reset the offset and re-read</td></tr>
<tr><td>Multiple consumers</td><td>Compete for messages</td><td>Independent groups each read everything</td></tr>
<tr><td>Ordering</td><td>Per queue, lost with multiple consumers</td><td>Guaranteed <strong>per partition</strong></td></tr>
<tr><td>Throughput</td><td>Tens of thousands/s</td><td>Millions/s: sequential disk I/O, zero-copy</td></tr>
<tr><td>Routing</td><td>Rich (exchanges, bindings)</td><td>Simple: topic and partition only</td></tr>
<tr><td>Consumer state</td><td>Broker tracks it</td><td><strong>Consumer</strong> tracks the offset</td></tr>
</table>
<p><strong>The key change in thinking:</strong> Kafka is a log you read, not a queue you empty. That is what makes replay, many independent consumers and event sourcing possible, and it is why the broker stays simple and fast.</p>`
},
{
  q: "Explain topics, partitions, offsets and brokers",
  level: "beginner", hot: true, tags: ["architecture"],
  a: `<figure class="fig">
<svg viewBox="0 0 640 200" role="img" aria-label="Kafka topic partitions and consumer groups">
  <text class="dg-t" x="70" y="20" text-anchor="middle">Topic: orders</text>
  <text class="dg-s" x="70" y="52" text-anchor="middle">Partition 0</text>
  <rect class="dg-fill" x="130" y="36" width="34" height="26" rx="4"/><text class="dg-m" x="147" y="54" text-anchor="middle">0</text>
  <rect class="dg-fill" x="166" y="36" width="34" height="26" rx="4"/><text class="dg-m" x="183" y="54" text-anchor="middle">1</text>
  <rect class="dg-fill" x="202" y="36" width="34" height="26" rx="4"/><text class="dg-m" x="219" y="54" text-anchor="middle">2</text>
  <rect class="dg-box" x="238" y="36" width="34" height="26" rx="4"/><text class="dg-m" x="255" y="54" text-anchor="middle">3</text>
  <text class="dg-s" x="70" y="92" text-anchor="middle">Partition 1</text>
  <rect class="dg-fill2" x="130" y="76" width="34" height="26" rx="4"/><text class="dg-m" x="147" y="94" text-anchor="middle">0</text>
  <rect class="dg-fill2" x="166" y="76" width="34" height="26" rx="4"/><text class="dg-m" x="183" y="94" text-anchor="middle">1</text>
  <rect class="dg-box" x="202" y="76" width="34" height="26" rx="4"/><text class="dg-m" x="219" y="94" text-anchor="middle">2</text>
  <text class="dg-s" x="70" y="132" text-anchor="middle">Partition 2</text>
  <rect class="dg-fill" x="130" y="116" width="34" height="26" rx="4"/><text class="dg-m" x="147" y="134" text-anchor="middle">0</text>
  <rect class="dg-box" x="166" y="116" width="34" height="26" rx="4"/><text class="dg-m" x="183" y="134" text-anchor="middle">1</text>
  <text class="dg-s" x="300" y="160" text-anchor="middle">offsets increase →   appended at the end</text>
  <rect class="dg-box" x="400" y="30" width="110" height="38" rx="7"/><text class="dg-s" x="455" y="53" text-anchor="middle">Consumer A</text>
  <rect class="dg-box" x="400" y="76" width="110" height="38" rx="7"/><text class="dg-s" x="455" y="99" text-anchor="middle">Consumer B</text>
  <rect class="dg-box" x="400" y="122" width="110" height="38" rx="7"/><text class="dg-s" x="455" y="145" text-anchor="middle">Consumer C</text>
  <text class="dg-s" x="575" y="80" text-anchor="middle">group: billing</text>
  <text class="dg-s" x="575" y="96" text-anchor="middle">1 partition each</text>
  <path class="dg-line" d="M276 49 H396 M240 89 H396 M204 129 H396" marker-end="url(#k1)"/>
  <defs><marker id="k1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>A topic is split into partitions; each partition is consumed by exactly one member of a group.</figcaption>
</figure>
<ul>
<li><strong>Broker</strong>: one Kafka server. A cluster is many brokers. Each partition has a leader broker and follower copies on other brokers.</li>
<li><strong>Topic</strong>: a named stream of records. It is only a logical name.</li>
<li><strong>Partition</strong>: the unit of parallelism, ordering and storage. An ordered sequence that never changes and only grows at the end.</li>
<li><strong>Offset</strong>: a number that keeps going up, identifying a record <em>within</em> a partition. Consumers commit offsets to record how far they have got.</li>
<li><strong>Replication factor</strong>: how many copies of each partition exist. 3 is standard in production.</li>
</ul>
<p><strong>The most important consequence:</strong> order is guaranteed <em>only within a partition</em>, never across a whole topic. If you need events in order per customer, use the customer ID as the message key, so all their events land in the same partition.</p>`
},
{
  q: "How does a consumer group work and what triggers a rebalance?",
  level: "advanced", hot: true, tags: ["consumers"],
  a: `<p>A <strong>consumer group</strong> is a set of consumers that share a <code>group.id</code>. Kafka gives each partition to exactly <strong>one</strong> consumer in the group. That is how you scale out while keeping each partition in order.</p>
<ul>
<li>Fewer consumers than partitions: some consumers handle several partitions.</li>
<li>Equal numbers: ideal, one each.</li>
<li>More consumers than partitions: <strong>the extra ones sit idle</strong>. The number of partitions is your maximum parallelism, so choose it carefully.</li>
<li>Different groups are independent: each one gets every message.</li>
</ul>
<p><strong>A rebalance</strong> hands the partitions out again. It is triggered when a consumer joins, leaves or is thought to be dead, when partitions are added, or when a new topic matches a subscribed pattern.</p>
<p><strong>Why rebalances hurt:</strong> with the classic protocol, the whole group stops reading while partitions are reassigned. Frequent rebalances mean constant pauses.</p>
<pre><code>// The three timeouts that cause most unexplained rebalances
session.timeout.ms: 45000          # broker declares the consumer dead if no heartbeat
heartbeat.interval.ms: 3000        # background heartbeat thread, ~1/3 of session timeout
max.poll.interval.ms: 300000       # MAX TIME BETWEEN poll() CALLS
max.poll.records: 500              # reduce this if processing is slow</code></pre>
<blockquote><p><strong>The classic production bug:</strong> processing a batch takes longer than <code>max.poll.interval.ms</code>, so the broker decides the consumer is dead and rebalances. The consumer then fails to commit, the partition goes to someone else, and the messages are processed again. The symptoms are duplicate processing and a group that never settles down. Fix it by lowering <code>max.poll.records</code>, raising the interval, or moving slow work off the polling thread.</p></blockquote>
<p>Mention <strong>cooperative incremental rebalancing</strong> (<code>CooperativeStickyAssignor</code>, the default since 3.x), where only the partitions being moved pause, not the whole group. And <strong>static group membership</strong> (<code>group.instance.id</code>), which avoids a rebalance during a rolling restart.</p>`
},
{
  q: "How does Kafka guarantee message ordering?",
  level: "beginner", hot: true, tags: ["ordering"],
  a: `<p><strong>Only within a partition.</strong> There is no ordering across a whole topic, and there cannot be, because that would remove all parallelism.</p>
<p>The producer decides which partition a record goes to:</p>
<ol>
<li><strong>A key is given</strong>: <code>partition = murmur2(key) % numPartitions</code>. Same key means same partition, which means it stays in order.</li>
<li><strong>No key</strong>: sticky partitioning, which fills a batch for one partition and then switches, for throughput.</li>
<li><strong>A partition is set explicitly</strong>, or a custom <code>Partitioner</code> chooses.</li>
</ol>
<pre><code>// All events for one order stay ordered relative to each other
kafkaTemplate.send("order-events", order.getId(), event);</code></pre>
<p><strong>Two things that quietly break ordering, even with a key:</strong></p>
<ul>
<li><code>max.in.flight.requests.per.connection &gt; 1</code> together with <code>retries &gt; 0</code>: a failed request can be retried <em>after</em> a later one has succeeded, which puts the log out of order. Setting <code>enable.idempotence=true</code> (the default since 3.0) makes the broker remove duplicates and keep the order, even with up to 5 requests in flight.</li>
<li><strong>Adding partitions later</strong>: the hash changes, so an existing key can move to a different partition, and its old and new events are no longer in order with each other. Create more partitions than you need from the start.</li>
</ul>
<p>Also worth saying: processing records in parallel <em>inside</em> the consumer (handing them to a thread pool) destroys the ordering Kafka gave you. If order matters, process each partition's records one at a time.</p>`
},
{
  q: "What are the delivery semantics: at-most-once, at-least-once, exactly-once?",
  level: "advanced", hot: true, tags: ["semantics", "reliability"],
  a: `<table>
<tr><th>Semantic</th><th>Configuration</th><th>Risk</th></tr>
<tr><td><strong>At most once</strong></td><td>Commit offset <em>before</em> processing; <code>acks=0/1</code></td><td>Message loss on crash</td></tr>
<tr><td><strong>At least once</strong></td><td>Commit <em>after</em> processing; <code>acks=all</code>, retries</td><td><strong>Duplicates</strong>: the default and the right choice</td></tr>
<tr><td><strong>Exactly once</strong></td><td>Idempotent producer + transactions, or at-least-once + idempotent consumer</td><td>Complexity and throughput cost</td></tr>
</table>
<pre><code># Producer — no data loss
acks: all                      # wait for all in-sync replicas
enable.idempotence: true       # dedupes retries, preserves order (default in 3.x)
retries: 2147483647
max.in.flight.requests.per.connection: 5
min.insync.replicas: 2         # TOPIC-level: at least 2 replicas must ack

# Consumer — at least once
enable.auto.commit: false      # commit manually, AFTER processing</code></pre>
<p>True exactly-once all the way through an outside system (a database, an email) is impossible. Kafka's transactions only give exactly-once for <em>Kafka-to-Kafka</em> flows (read, process, write, with the offset commit inside the transaction).</p>
<p>For everything else, the industry pattern is <strong>at-least-once delivery plus a consumer that can safely see the same message twice</strong>, which gives you <em>effectively-once</em> processing:</p>
<pre><code>@KafkaListener(topics = "payments")
@Transactional
public void handle(PaymentEvent e, Acknowledgment ack) {
    if (processedRepo.existsById(e.eventId())) { ack.acknowledge(); return; }  // dedupe
    paymentService.apply(e);
    processedRepo.save(new ProcessedEvent(e.eventId(), Instant.now()));        // same tx
    ack.acknowledge();
}</code></pre>`
},
{
  q: "What are acks, ISR and min.insync.replicas?",
  level: "advanced", hot: true, tags: ["reliability", "replication"],
  a: `<p><strong><code>acks</code></strong> is how many confirmations the producer waits for:</p>
<ul>
<li><code>acks=0</code>: fire and forget. The fastest, and it loses data easily.</li>
<li><code>acks=1</code>: the leader has written it. It is lost if the leader dies before the followers copy it.</li>
<li><code>acks=all</code> (or <code>-1</code>): every <em>in-sync replica</em> has it. The safe choice.</li>
</ul>
<p><strong>ISR (In-Sync Replicas)</strong>: the set of copies that are up to date with the leader (within <code>replica.lag.time.max.ms</code>, 30 seconds by default). A follower that falls behind is taken out of the ISR, and added back once it catches up. Only ISR members can become the leader.</p>
<p><strong><code>min.insync.replicas</code></strong>: a per-topic minimum ISR size needed for an <code>acks=all</code> write to succeed. If the ISR shrinks below it, producers get <code>NotEnoughReplicasException</code>: the system chooses <em>consistency over availability</em>.</p>
<pre><code>replication.factor = 3
min.insync.replicas = 2
acks = all
// Tolerates ONE broker failure with no data loss and no write outage.
// Setting min.insync.replicas = 3 here means any single failure stops writes.</code></pre>
<p><strong>The trap:</strong> <code>acks=all</code> with <code>min.insync.replicas=1</code> gives you no real guarantee. "All" can mean "just the leader" if the others have dropped out of the ISR. You must think about the two settings together.</p>
<p>Also mention <code>unclean.leader.election.enable=false</code> (the default): never promote a replica that is behind to be the leader, because that quietly throws away committed messages.</p>`
},
{
  q: "How do consumer offsets and commits work?",
  level: "advanced", hot: true, tags: ["consumers", "offsets"],
  a: `<p>Offsets are stored in an internal compacted topic, <code>__consumer_offsets</code>, keyed by (group, topic, partition). The committed offset is <em>the next record to read</em>, not the last one processed.</p>
<pre><code># Auto-commit — convenient, but commits on a timer regardless of processing
enable.auto.commit: true
auto.commit.interval.ms: 5000     # can commit records you have not finished processing

# Manual — what you want in production
enable.auto.commit: false</code></pre>
<pre><code>// Spring Kafka
spring.kafka.listener.ack-mode: MANUAL_IMMEDIATE

@KafkaListener(topics = "orders", groupId = "billing")
public void consume(ConsumerRecord&lt;String, OrderEvent&gt; rec, Acknowledgment ack) {
    try {
        process(rec.value());
        ack.acknowledge();          // commit only after successful processing
    } catch (RetryableException e) {
        // do NOT ack — the record is redelivered after a rebalance/restart
        throw e;
    }
}</code></pre>
<p><strong>Sync versus async commit:</strong> <code>commitSync()</code> waits and retries: use it before shutting down and during a rebalance. <code>commitAsync()</code> is faster but does not retry (a retry could overwrite a newer offset). The standard pattern is async inside the loop, and sync in the <code>finally</code>.</p>
<p><strong><code>auto.offset.reset</code></strong> only applies when there is <em>no</em> committed offset: <code>latest</code> (the default: skip the history), <code>earliest</code> (read everything) or <code>none</code> (throw). This catches people out: a new consumer group with <code>latest</code> quietly ignores the whole existing backlog.</p>
<p><strong>Consumer lag</strong> (the end of the log minus the committed offset) is the most important metric to alert on.</p>`
},
{
  q: "How do you handle failures and retries in a Kafka consumer?",
  level: "advanced", hot: true, tags: ["reliability", "production"],
  a: `<p><strong>First, work out what kind of failure it is.</strong> That is the point of the question:</p>
<ul>
<li><strong>Temporary</strong> (a timeout from another service, a deadlock): retry with a growing delay.</li>
<li><strong>Permanent</strong> (a broken payload, a business rule violation): retrying forever blocks the partition. Send it to a dead-letter topic straight away.</li>
</ul>
<pre><code>@Bean
public DefaultErrorHandler errorHandler(KafkaTemplate&lt;?, ?&gt; template) {
    var recoverer = new DeadLetterPublishingRecoverer(template,
        (record, ex) -&gt; new TopicPartition(record.topic() + ".DLT", record.partition()));

    var backoff = new ExponentialBackOffWithMaxRetries(3);
    backoff.setInitialInterval(1000);
    backoff.setMultiplier(2.0);

    var handler = new DefaultErrorHandler(recoverer, backoff);
    handler.addNotRetryableExceptions(ValidationException.class,   // straight to DLT
                                      JsonProcessingException.class);
    return handler;
}

@RetryableTopic(attempts = "4", backoff = @Backoff(delay = 1000, multiplier = 2),
                dltTopicSuffix = "-dlt")
@KafkaListener(topics = "orders")
public void consume(OrderEvent e) { ... }</code></pre>
<p><strong>Blocking versus non-blocking retry, the key design point:</strong> retrying in place blocks the partition and holds up every message after it. <code>@RetryableTopic</code> instead re-sends the message to separate delay topics (<code>orders-retry-0</code>, <code>-retry-1</code>…), so the main partition keeps moving. The cost is that retried messages lose their place in the order.</p>
<p><strong>The DLT is not the end of the story.</strong> Alert on how many messages are in it, keep the original headers (topic, partition, offset, exception, stack trace) so you can work out what went wrong, and build a way to replay them after a fix. A dead-letter topic that nobody watches is just a slower way to lose data.</p>`
},
{
  q: "What is the transactional outbox pattern and why do you need it?",
  level: "advanced", hot: true, tags: ["patterns", "consistency"],
  a: `<p><strong>The dual-write problem:</strong> you must save to the database <em>and</em> publish to Kafka. These are two separate systems with no shared transaction, so a crash between the two leaves them out of step: the order exists but nobody was told, or the event was sent for an order that was rolled back.</p>
<pre><code>@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);                        // committed
    kafkaTemplate.send("orders", event);      // crash here = event lost
}                                             // or: DB rollback after send = phantom event</code></pre>
<p><strong>The outbox pattern:</strong> write the event to an <code>outbox</code> table <em>in the same database transaction</em> as the business change. A separate process then publishes the events from that table.</p>
<figure class="fig">
<svg viewBox="0 0 620 150" role="img" aria-label="Transactional outbox pattern">
  <rect class="dg-box" x="10" y="50" width="100" height="44" rx="8"/><text class="dg-s" x="60" y="77" text-anchor="middle">Service</text>
  <path class="dg-line" d="M114 72 H160" marker-end="url(#o1)"/>
  <rect class="dg-fill" x="164" y="24" width="150" height="96" rx="8"/>
  <text class="dg-t" x="239" y="46" text-anchor="middle">One DB transaction</text>
  <rect class="dg-fill2" x="176" y="56" width="126" height="24" rx="5"/><text class="dg-s" x="239" y="72" text-anchor="middle">orders table</text>
  <rect class="dg-fill2" x="176" y="86" width="126" height="24" rx="5"/><text class="dg-s" x="239" y="102" text-anchor="middle">outbox table</text>
  <path class="dg-line" d="M318 98 H370" marker-end="url(#o1)"/>
  <rect class="dg-box" x="374" y="76" width="118" height="44" rx="8"/>
  <text class="dg-s" x="433" y="96" text-anchor="middle">Relay / CDC</text><text class="dg-s" x="433" y="112" text-anchor="middle">(Debezium)</text>
  <path class="dg-line" d="M496 98 H544" marker-end="url(#o1)"/>
  <rect class="dg-fill" x="548" y="76" width="64" height="44" rx="8"/><text class="dg-s" x="580" y="102" text-anchor="middle">Kafka</text>
  <defs><marker id="o1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>Atomicity comes from the database; the relay provides at-least-once delivery.</figcaption>
</figure>
<pre><code>@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    outboxRepo.save(new OutboxEvent(UUID.randomUUID(), "Order", o.getId(),
                                    "OrderPlaced", toJson(event)));
}   // both commit or neither does — atomic by construction

@Scheduled(fixedDelay = 500)
@Transactional
public void publishOutbox() {
    for (var e : outboxRepo.findUnpublished(PageRequest.of(0, 100))) {
        kafkaTemplate.send("orders", e.aggregateId(), e.payload());
        e.markPublished();
    }
}</code></pre>
<p><strong>Delivery is at-least-once</strong> (the relay can crash after sending but before marking a row as sent), so consumers must drop duplicates using the <code>eventId</code>. The production-grade version replaces the polling relay with <strong>Debezium change data capture</strong>, which reads the database's write-ahead log. No polling, lower latency, and it cannot miss a row.</p>`
},
{
  q: "How do you choose the number of partitions?",
  level: "advanced", tags: ["design", "capacity"],
  a: `<p><strong>The formula:</strong> <code>partitions = max(target_throughput / producer_throughput_per_partition, target_throughput / consumer_throughput_per_partition)</code>. In practice you start from the consumer side, because that is usually the bottleneck.</p>
<p><strong>Things to consider:</strong></p>
<ul>
<li><strong>The parallelism ceiling</strong>: a consumer group can never have more active consumers than partitions. If you expect to scale to 12 pods, you need at least 12 partitions.</li>
<li><strong>How many different keys there are</strong>: partitions only help if your keys spread across them. A million events all keyed by one tenant ID land on one partition no matter what.</li>
<li><strong>Ordering needs</strong>: more partitions means weaker ordering across the topic.</li>
</ul>
<p><strong>The cost of too many partitions:</strong> more open files and memory on each broker, longer leader elections and rebalances after a failure, more end-to-end latency (each partition adds replication work), and more producer memory for batching. Problems start at thousands per broker.</p>
<p><strong>The critical limit:</strong> you can <em>increase</em> partitions but never decrease them, and increasing them <strong>breaks the link between keys and partitions</strong>: existing keys hash to different partitions, so ordering is lost for keys that are mid-flow. Create a few more than you need when designing (a common starting point is 2–3× the number of consumers you expect, rounded up), instead of planning to grow later.</p>`
},
{
  q: "What is log compaction and when would you use it?",
  level: "advanced", tags: ["storage"],
  a: `<p>There are two retention policies:</p>
<ul>
<li><strong><code>cleanup.policy=delete</code></strong> (the default): throw away segments older than <code>retention.ms</code>, or beyond <code>retention.bytes</code>.</li>
<li><strong><code>cleanup.policy=compact</code></strong>: keep <em>at least the latest value for every key</em>, forever. Older versions of the same key are removed.</li>
</ul>
<pre><code>Before compaction:  (k1,v1) (k2,v2) (k1,v3) (k3,v4) (k2,v5) (k1,null)
After compaction:                            (k3,v4) (k2,v5) (k1,null)
                                                              ^ tombstone,
                                                    deleted after delete.retention.ms</code></pre>
<p><strong>Use it when the topic holds <em>state</em> rather than <em>events</em></strong>:</p>
<ul>
<li>A changelog of current values: customer profiles, the product catalogue, feature flags, configuration.</li>
<li>Kafka's own <code>__consumer_offsets</code> topic.</li>
<li>Kafka Streams state store changelogs: this is how a stateful stream app gets its state back after a restart.</li>
<li>Any topic a new consumer must read from the start to build a full picture, without replaying years of history.</li>
</ul>
<p><strong>Requirements and warnings:</strong> messages must have keys (null keys cannot be compacted). The <em>active</em> segment is never compacted, so the newest data always has duplicates. And compaction guarantees the latest value survives, but does not guarantee there is <em>only</em> one copy at any moment. Use <code>compact,delete</code> together when you want both the latest value kept and a limit on age.</p>`
},
{
  q: "How do you produce and consume messages in Spring Boot?",
  level: "beginner", hot: true, tags: ["spring"],
  a: `<pre><code>spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
      acks: all
      properties.enable.idempotence: true
    consumer:
      group-id: billing-service
      auto-offset-reset: earliest
      enable-auto-commit: false
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties.spring.deserializer.value.delegate.class: org.springframework.kafka.support.serializer.JsonDeserializer
      properties.spring.json.trusted.packages: com.acme.events
    listener.ack-mode: MANUAL_IMMEDIATE</code></pre>
<pre><code>@Service
@RequiredArgsConstructor
public class OrderEventPublisher {
    private final KafkaTemplate&lt;String, OrderEvent&gt; template;

    public void publish(OrderEvent event) {
        template.send("order-events", event.orderId(), event)
                .whenComplete((result, ex) -&gt; {
                    if (ex != null) log.error("publish failed for {}", event.orderId(), ex);
                    else log.debug("sent to partition {} offset {}",
                            result.getRecordMetadata().partition(),
                            result.getRecordMetadata().offset());
                });
    }
}

@Component
public class OrderEventListener {

    @KafkaListener(topics = "order-events", groupId = "billing-service",
                   concurrency = "3")            // 3 consumer threads in this instance
    public void handle(@Payload OrderEvent event,
                       @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
                       @Header(KafkaHeaders.OFFSET) long offset,
                       Acknowledgment ack) {
        billingService.process(event);
        ack.acknowledge();
    }
}</code></pre>
<p><strong>Two details worth pointing out:</strong> <code>ErrorHandlingDeserializer</code> stops a single bad ("poison") message from trapping the consumer in an endless loop, which is a very real production failure. And <code>concurrency</code> creates that many consumer threads, but they still cannot be more than the number of partitions.</p>`
},
{
  q: "What is Kafka Streams and how does it differ from a plain consumer?",
  level: "advanced", tags: ["streams"],
  a: `<p>Kafka Streams is a <strong>library</strong> (not a cluster) for stream processing with state, on top of Kafka. You get transformations, joins, time windows and local state stores, with no extra infrastructure to run.</p>
<pre><code>StreamsBuilder builder = new StreamsBuilder();

KStream&lt;String, Order&gt; orders = builder.stream("orders");
KTable&lt;String, Customer&gt; customers = builder.table("customers");   // compacted topic

orders
  .filter((k, o) -&gt; o.total().compareTo(THRESHOLD) &gt; 0)
  .join(customers, (order, customer) -&gt; enrich(order, customer))
  .groupBy((k, v) -&gt; v.region())
  .windowedBy(TimeWindows.ofSizeWithNoGrace(Duration.ofMinutes(5)))
  .aggregate(Revenue::zero, (k, v, agg) -&gt; agg.add(v.total()),
             Materialized.as("revenue-store"))
  .toStream()
  .to("revenue-by-region");</code></pre>
<table>
<tr><th></th><th>Plain consumer</th><th>Kafka Streams</th></tr>
<tr><td>State</td><td>You manage it (database)</td><td>Local RocksDB store, backed by a changelog topic</td></tr>
<tr><td>Joins/windows</td><td>Hand-written</td><td>Built in</td></tr>
<tr><td>Fault tolerance</td><td>You handle it</td><td>State restored from the changelog automatically</td></tr>
<tr><td>Exactly-once</td><td>Manual</td><td><code>processing.guarantee=exactly_once_v2</code></td></tr>
</table>
<p><strong>The core ideas:</strong> a <code>KStream</code> is a stream of records where every event matters, like a log that only grows. A <code>KTable</code> is a stream of changes where only the latest value per key matters, like a table that is kept up to date. Understanding how a stream and a table are two views of the same data is what the question is really testing.</p>
<p>Compare it briefly with Flink (a separate cluster, with richer windowing and handling of event time, better for very large jobs with lots of state). Kafka Streams wins on simplicity to run, because it is just a jar inside your Spring Boot app.</p>`
},
{
  q: "How do you handle schema evolution with Kafka?",
  level: "advanced", hot: true, tags: ["schema", "design"],
  a: `<p>Producers and consumers are deployed separately, so the message format must be able to change without breaking either side. Use a <strong>Schema Registry</strong> with Avro, Protobuf or JSON Schema.</p>
<p>The producer registers the schema and writes only a schema ID plus the binary data. The consumer fetches the schema by its ID and decodes the data. Messages get smaller, and compatibility is checked <em>when the schema is registered</em>, so an incompatible schema is rejected before it ever reaches production.</p>
<table>
<tr><th>Compatibility mode</th><th>Allows</th><th>Upgrade order</th></tr>
<tr><td><strong>BACKWARD</strong> (default)</td><td>Delete a field, add an <em>optional</em> field</td><td>Consumers first</td></tr>
<tr><td><strong>FORWARD</strong></td><td>Add a field, delete an optional field</td><td>Producers first</td></tr>
<tr><td><strong>FULL</strong></td><td>Only add/remove optional fields with defaults</td><td>Either order</td></tr>
<tr><td>NONE</td><td>Anything</td><td>Good luck</td></tr>
</table>
<pre><code>{
  "type": "record", "name": "OrderPlaced",
  "fields": [
    { "name": "orderId",  "type": "string" },
    { "name": "total",    "type": "string" },
    { "name": "currency", "type": ["null","string"], "default": null }   // safe addition
  ]
}</code></pre>
<p><strong>Rules that keep you safe:</strong> always give new fields a default. Never rename a field (add a new one and phase out the old one). Never change a field's type. Never remove a required field. If you really must break compatibility, publish to a new topic (<code>orders.v2</code>) and move consumers over, instead of breaking the existing one.</p>
<p>If you use JSON without a registry, as many teams do, you need the same discipline by hand, plus <code>@JsonIgnoreProperties(ignoreUnknown = true)</code> on every consumer, so a new field does not crash it.</p>`
},
{
  q: "How do you monitor Kafka in production?",
  level: "advanced", hot: true, tags: ["production", "observability"],
  a: `<p><strong>The metric that matters most is consumer lag</strong>: the gap between the partition's latest offset and the group's committed offset. Growing lag means the consumers cannot keep up, and it is the early warning for almost every Kafka incident.</p>
<table>
<tr><th>Area</th><th>Metric</th><th>Why</th></tr>
<tr><td>Consumer</td><td><code>records-lag-max</code></td><td>Alert on sustained growth</td></tr>
<tr><td>Consumer</td><td>Rebalance rate</td><td>Frequent rebalances = timeout misconfiguration</td></tr>
<tr><td>Consumer</td><td><code>fetch-latency</code>, processing time per record</td><td>Find the slow handler</td></tr>
<tr><td>Producer</td><td><code>record-error-rate</code>, <code>record-retry-rate</code></td><td>Broker or network trouble</td></tr>
<tr><td>Producer</td><td><code>request-latency-avg</code>, buffer availability</td><td>Backpressure</td></tr>
<tr><td>Broker</td><td><code>UnderReplicatedPartitions</code></td><td><strong>Should always be 0</strong></td></tr>
<tr><td>Broker</td><td><code>OfflinePartitionsCount</code></td><td>Should be 0: data unavailable</td></tr>
<tr><td>Broker</td><td><code>ActiveControllerCount</code></td><td>Exactly 1 across the cluster</td></tr>
<tr><td>Broker</td><td>ISR shrink/expand rate</td><td>Replication instability</td></tr>
<tr><td>App</td><td>DLT message count</td><td>Failed messages nobody is looking at</td></tr>
</table>
<pre><code>management:
  metrics.tags.application: billing-service
  endpoints.web.exposure.include: prometheus
# Spring Kafka exports consumer/producer metrics through Micrometer automatically</code></pre>
<p>Tools to name: <strong>Kafka Lag Exporter</strong> or Burrow for lag; JMX → Prometheus → Grafana for broker metrics; and Conduktor, AKHQ or Kafka UI for looking inside topics. Add <strong>distributed tracing</strong> too: pass the trace ID in message headers, so a request that goes through Kafka still shows up as one connected trace.</p>`
},
{
  q: "What is ZooKeeper's role, and what is KRaft?",
  level: "advanced", tags: ["architecture"],
  a: `<p><strong>In the past</strong>, Kafka used Apache ZooKeeper to hold the cluster's metadata: which brokers exist, topic and partition settings, choosing the controller, and access rules (ACLs). Consumer offsets used to live there too, until they moved into the <code>__consumer_offsets</code> topic in version 0.9.</p>
<p><strong>Problems with that design:</strong> a second distributed system to run, secure and tune; every metadata change had to squeeze through ZooKeeper; switching to a new controller was slow on large clusters; and there was a hard limit on the number of partitions.</p>
<p><strong>KRaft (KIP-500)</strong> replaces ZooKeeper with a built-in Raft agreement protocol. The metadata becomes an internal Kafka topic, managed by a small group of controller nodes.</p>
<ul>
<li><strong>Simpler to run</strong>: one system, one kind of process.</li>
<li><strong>Much faster failover and startup</strong>: the metadata is a log the controllers already hold, not a tree to rebuild.</li>
<li><strong>Scales to millions of partitions.</strong></li>
</ul>
<p><strong>Where it stands:</strong> ready for production since Kafka 3.3, the default for new clusters, and ZooKeeper support was <strong>removed in Kafka 4.0</strong>. Any new deployment should use KRaft. Knowing this shows you are up to date: many candidates still describe ZooKeeper as required.</p>`
},
{
  q: "Kafka vs RabbitMQ. When would you choose each?",
  level: "advanced", hot: true, tags: ["architecture", "comparison"],
  a: `<table>
<tr><th></th><th>Kafka</th><th>RabbitMQ</th></tr>
<tr><td>Model</td><td>Distributed log: consumers pull and track offsets</td><td>Broker-managed queues: push, with acknowledgements</td></tr>
<tr><td>Retention</td><td>Time/size based; replay supported</td><td>Deleted after acknowledgement</td></tr>
<tr><td>Routing</td><td>Topic + partition only</td><td>Rich: direct, topic, fanout, headers exchanges</td></tr>
<tr><td>Throughput</td><td>Very high (millions/s)</td><td>High (tens of thousands/s)</td></tr>
<tr><td>Latency</td><td>Low (ms), tuned for batching</td><td>Very low</td></tr>
<tr><td>Per-message features</td><td>None</td><td>TTL, priority, delayed delivery, per-message ack</td></tr>
<tr><td>Ordering</td><td>Per partition</td><td>Per queue, lost with competing consumers</td></tr>
<tr><td>Operational weight</td><td>Heavier</td><td>Lighter</td></tr>
</table>
<p><strong>Choose Kafka for:</strong> event streaming and event sourcing, taking in large volumes of data (logs, metrics, clickstreams), many independent consumers of the same data, replaying and reprocessing, stream processing, and as the durable backbone between microservices.</p>
<p><strong>Choose RabbitMQ for:</strong> classic task queues and sharing out work, complex routing rules, per-message priority or delay, request/reply patterns, and smaller systems where being simple to run matters more than throughput.</p>
<p><strong>Something like:</strong> "Kafka is a durable log you replay; RabbitMQ is a smart router you empty. Use Kafka for events, and RabbitMQ for tasks." Many organisations run both, for exactly those reasons.</p>`
}
]);
