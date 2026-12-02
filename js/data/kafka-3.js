appendTopic("kafka", [
{
  q: "How do you design Kafka topics and naming conventions?",
  level: "advanced", tags: ["design", "governance"],
  a: `<pre><code># A convention that scales across teams
&lt;domain&gt;.&lt;entity&gt;.&lt;event-type&gt;.&lt;version&gt;

orders.order.placed.v1
orders.order.cancelled.v1
billing.invoice.issued.v1
orders.order.placed.v1.dlt          # dead letter
orders.order.placed.v1.retry-0      # retry tiers</code></pre>
<p><strong>The bigger design decision is how finely to split topics: one topic per event type, or one per aggregate?</strong></p>
<table>
<tr><th></th><th>Topic per event type</th><th>Topic per aggregate</th></tr>
<tr><td>Consumers</td><td>Subscribe to exactly what they need</td><td>Must filter events they do not care about</td></tr>
<tr><td>Ordering</td><td>Only within one event type</td><td><strong>Guaranteed across all events for an entity</strong></td></tr>
<tr><td>Topic count</td><td>Grows quickly</td><td>Manageable</td></tr>
</table>
<p><strong>The deciding factor is ordering.</strong> If a consumer must see <code>OrderPlaced</code> before <code>OrderCancelled</code> for the same order, those events must share a topic <em>and</em> a partition key. Split across topics, they have no order relative to each other at all. That one point usually settles it: one topic per aggregate, keyed by the aggregate's ID.</p>
<pre><code># Configuration decisions to make deliberately per topic
partitions: 12                     # = maximum consumer parallelism; cannot be reduced later
replication.factor: 3
min.insync.replicas: 2
retention.ms: 604800000            # 7 days
cleanup.policy: delete             # or 'compact' for state/changelog topics
max.message.bytes: 1048576         # keep messages small; use claim-check for large payloads</code></pre>
<p><strong>Governance points worth raising:</strong> switch off <code>auto.create.topics.enable</code>, so a typo does not quietly create a topic with default settings and no ACLs. Treat topic configuration as code (Terraform or a Kafka operator), instead of running <code>kafka-topics.sh</code> by hand. And register a schema for each topic, so the contract is written down and compatibility is checked at registration, not discovered when a consumer crashes.</p>
<p><strong>The claim-check pattern</strong> is worth naming for large payloads: put the large file in object storage and publish only a reference to it. Kafka is not a file transfer system, and a 50 MB message slows down the whole partition for everyone.</p>`
},
{
  q: "What is the difference between Kafka's consumer poll loop and the Spring listener container?",
  level: "advanced", tags: ["consumers", "spring"],
  a: `<pre><code>// The raw consumer loop — what Spring runs for you
try (var consumer = new KafkaConsumer&lt;String, Order&gt;(props)) {
    consumer.subscribe(List.of("orders"));
    while (running) {
        var records = consumer.poll(Duration.ofMillis(500));   // heartbeats happen HERE too
        for (var record : records) {
            process(record.value());
        }
        consumer.commitSync();                                  // after processing
    }
}</code></pre>
<p><strong>The most important thing to know:</strong> <code>poll()</code> does more than fetch records. It also keeps the consumer's membership of the group alive. If you take longer than <code>max.poll.interval.ms</code> between polls, the broker decides the consumer is dead and triggers a rebalance, and your next commit fails. That is what is behind most "duplicate processing" incidents.</p>
<pre><code>spring.kafka:
  listener:
    type: batch                     # hand the whole poll batch to the listener
    ack-mode: MANUAL_IMMEDIATE
    concurrency: 3                  # 3 consumer threads (≤ partition count)
  consumer:
    max-poll-records: 100           # LOWER this if processing is slow
    properties:
      max.poll.interval.ms: 300000</code></pre>
<pre><code>@KafkaListener(topics = "orders", concurrency = "3")
public void consume(List&lt;ConsumerRecord&lt;String, OrderEvent&gt;&gt; batch, Acknowledgment ack) {
    orderService.processAll(batch.stream().map(ConsumerRecord::value).toList());  // ONE bulk write
    ack.acknowledge();
}</code></pre>
<p><strong>What Spring's container adds:</strong> the poll loop and its lifecycle, thread management through <code>concurrency</code>, deserialisation with error handling, acknowledgement modes, retries and dead-letter routing through <code>DefaultErrorHandler</code>, clean shutdown, and Micrometer metrics. Writing all that correctly by hand is really hard, especially the rebalance listeners and committing on shutdown.</p>
<p>If a batch of 500 records takes longer than the poll interval to process, you have two choices: lower <code>max.poll.records</code> so each batch is quicker, or raise <code>max.poll.interval.ms</code>. Lowering the batch size is usually right, because a long interval also delays spotting a consumer that really is dead.</p>`
},
{
  q: "How do you handle large messages and the claim-check pattern in Kafka?",
  level: "advanced", tags: ["design", "patterns"],
  a: `<p>Kafka's default <code>max.message.bytes</code> is 1 MB, and raising it is usually the wrong instinct: large messages hurt everyone on the partition.</p>
<pre><code>// ✘ Publishing a 20 MB document into the topic
producer.send(new ProducerRecord&lt;&gt;("documents", docId, entireFileBytes));

// ✔ CLAIM CHECK — store the payload, publish the reference
String key = "documents/" + docId + "/" + UUID.randomUUID();
s3.putObject(bucket, key, inputStream);

producer.send(new ProducerRecord&lt;&gt;("documents", docId,
    new DocumentUploaded(docId, bucket, key, sizeBytes, sha256, contentType)));

// Consumer fetches only if it actually needs the bytes
@KafkaListener(topics = "documents")
public void handle(DocumentUploaded event) {
    if (!needsContent(event)) return;                 // many consumers only need metadata
    try (var stream = s3.getObject(event.bucket(), event.key())) {
        process(stream);
    }
}</code></pre>
<p><strong>Why raising the size limit is the wrong fix:</strong> every broker holds messages in memory; replication copies them across the cluster; consumers fetch whole batches, so one large message makes every fetch bigger; and a 20 MB message on a partition delays every message queued behind it. Raising the limit also needs matching changes on brokers, producers and consumers.</p>
<p><strong>The claim-check benefits beyond size:</strong> consumers that only need the metadata never download the payload at all. The object store handles retention separately from the topic. And reprocessing an old event still works, because the reference does not change, whereas a topic with 7-day retention would already have thrown the bytes away.</p>
<p><strong>Details to get right:</strong> include a checksum so the consumer can check the file is intact. Write to the object store <em>before</em> publishing the event (otherwise a consumer may look for a file that does not exist yet). Set the object's lifecycle policy to cover the topic's retention plus your replay window. And give outside consumers a pre-signed URL, instead of credentials to the whole bucket.</p>`
},
{
  q: "How do you migrate a Kafka cluster or topic without downtime?",
  level: "advanced", tags: ["operations", "migration"],
  a: `<p><strong>Scenario 1: moving partitions between brokers (adding capacity):</strong></p>
<pre><code># Generate and execute a reassignment plan
kafka-reassign-partitions.sh --bootstrap-server kafka:9092 \\
  --topics-to-move-json-file topics.json --broker-list "1,2,3,4,5" --generate

kafka-reassign-partitions.sh --bootstrap-server kafka:9092 \\
  --reassignment-json-file plan.json --execute \\
  --throttle 50000000            # THROTTLE — otherwise replication saturates the network

kafka-reassign-partitions.sh --reassignment-json-file plan.json --verify</code></pre>
<p>The throttle is the critical part. A reassignment with no throttle moves terabytes at full speed and starves the live traffic. Cruise Control automates this by rebalancing continuously.</p>
<p><strong>Scenario 2: moving to a completely new cluster:</strong></p>
<ol>
<li><strong>MirrorMaker 2</strong> copies topics, consumer groups and offsets from the old cluster to the new one, and keeps running until the switch-over.</li>
<li><strong>Move the producers first.</strong> They start writing to the new cluster, while MirrorMaker keeps the old one filled for consumers that have not moved yet.</li>
<li><strong>Move the consumers</strong> once they have caught up on the new cluster. Offset translation means they carry on from the right place, instead of reprocessing everything.</li>
<li><strong>Check everything</strong>, then shut the old cluster down.</li>
</ol>
<p><strong>Scenario 3: changing a topic's schema or partition count in a way that is not compatible:</strong> create a <em>new</em> topic (<code>orders.v2</code>), write to both, move consumers over one at a time, then retire v1. This is almost always safer than changing a live topic, because you can roll back just by pointing consumers back at v1.</p>
<p><strong>The limit worth stating:</strong> you can <em>increase</em> partitions but never decrease them, and increasing them breaks the link between keys and partitions. An existing key hashes to a different partition, so its old and new events are no longer in order with each other. If ordering matters, a new topic is the only correct way to migrate, not <code>--alter --partitions</code>.</p>`
}
]);
