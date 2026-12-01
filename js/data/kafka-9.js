/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("kafka", {
"": {
 "title": "Orders through a Kafka topic",
 "metrics": [
  "Lag"
 ],
 "nodes": {
  "p": "🛒 Order service@0,50",
  "t0": "📨 Partition 0@38,12",
  "t1": "📨 Partition 1@38,88",
  "c1": "⚙️ Consumer A@85,12",
  "c2": "⚙️ Consumer B@85,88"
 },
 "steps": [
  {
   "t": "Publish an order",
   "s": "The order service writes an event to the `orders` topic. It doesn't wait for anyone to process it. It just hands it to Kafka and moves on.",
   "go": [
    [
     "p>t0: order #101"
    ]
   ],
   "m": {
    "Lag": "1"
   }
  },
  {
   "t": "The key picks the partition",
   "tag": "idea",
   "s": "Events with the same key, say the same customer id, always go to the same partition. That keeps one customer's events **in order**.",
   "go": [
    [
     "p>t0: cust 7, #102",
     "p>t1: cust 9, #103"
    ]
   ],
   "m": {
    "Lag": "3"
   }
  },
  {
   "t": "One consumer per partition",
   "s": "In a consumer group, each partition is read by exactly one consumer. Two partitions, two consumers working in parallel.",
   "go": [
    [
     "t0>c1: #101, #102",
     "t1>c2: #103"
    ]
   ],
   "m": {
    "Lag": "+0"
   }
  },
  {
   "t": "Commit the offset",
   "s": "After processing, a consumer commits its **offset**: a bookmark saying *I've done everything up to here*.",
   "note": {
    "c1": "offset 102",
    "c2": "offset 103"
   }
  },
  {
   "t": "A consumer crashes",
   "tag": "problem",
   "s": "Consumer B dies. Kafka notices and **rebalances**: partition 1 is handed to consumer A.",
   "down": "c2",
   "go": [
    [
     "t1>c1: resume from 103"
    ]
   ],
   "m": {
    "Lag": "!2"
   }
  },
  {
   "t": "Nothing is lost",
   "tag": "result",
   "s": "A carries on from B's last committed offset. Events after that may be processed twice, so make your consumer **idempotent**.",
   "k": "Kafka gives at-least-once by default. Design consumers so seeing the same event twice is harmless."
  }
 ]
}
});
