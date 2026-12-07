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
   "s": "The order service writes an event to the `orders` topic. It does not wait for anyone to process the event. It hands it to Kafka and moves on, so a slow consumer can never slow down checkout.",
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
   "s": "Events with the same key, such as the same customer id, always go to the same partition. Kafka only keeps order within a partition, so this is how you keep one customer's events **in order**.",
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
   "s": "In a consumer group, each partition is read by exactly one consumer. Two partitions means two consumers can work in parallel. A third consumer would sit idle, because there is no partition left for it.",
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
   "s": "After processing, a consumer commits its **offset**, a bookmark saying *I have handled everything up to here*. If it restarts, it continues from that bookmark instead of from the beginning.",
   "note": {
    "c1": "offset 102",
    "c2": "offset 103"
   }
  },
  {
   "t": "A consumer crashes",
   "tag": "problem",
   "s": "Consumer B crashes. Kafka notices that it stopped sending heartbeats and **rebalances** the group. Partition 1 is handed to consumer A, so no partition is left unread.",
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
   "s": "A carries on from B's last committed offset. Any events B processed after its last commit will be processed again. That is why consumers must be **idempotent**: handling the same event twice must be harmless.",
   "k": "Kafka gives at-least-once by default. Design consumers so seeing the same event twice is harmless."
  }
 ]
}
});
