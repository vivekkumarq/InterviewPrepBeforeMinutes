/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-concurrency", {
"": {
 "title": "Two threads, one counter",
 "metrics": [
  "count",
  "Expected"
 ],
 "nodes": {
  "t1": "🧑 Thread A@0,12",
  "t2": "👩 Thread B@0,88",
  "c": "🧮 count@60,50",
  "lock": "🔑 Lock@100,50"
 },
 "steps": [
  {
   "t": "Both want to add 1",
   "s": "Two threads run `count++` at the same moment, and the count starts at 5. You would expect it to end at 7. Run this a million times and it often will not.",
   "add": "t1 t2 c",
   "m": {
    "count": "5",
    "Expected": "7"
   }
  },
  {
   "t": "count++ is three steps",
   "tag": "problem",
   "s": "`count++` looks like one step but is really three: read the value, add one, write it back. Here both threads read 5 before either of them has written anything.",
   "go": [
    [
     "c>t1: read 5",
     "c>t2: read 5"
    ]
   ]
  },
  {
   "t": "One update is lost",
   "tag": "problem",
   "s": "Each thread adds one to its own copy and both write 6. One increment has simply vanished. This is a **race condition**, and it is hard to find because it only happens when the timing is unlucky, usually under load.",
   "go": [
    [
     "t1>c: write 6",
     "t2>c!: write 6"
    ]
   ],
   "m": {
    "count": "!6"
   }
  },
  {
   "t": "Take turns with a lock",
   "tag": "fix",
   "s": "Wrap the update in `synchronized`, or use an explicit lock. Thread A gets the lock first, so thread B has to wait. Now the read, add and write happen together without interruption.",
   "go": [
    [
     "t1>lock: lock()"
    ],
    [
     "t1>c: read 6, write 7"
    ]
   ],
   "note": {
    "t2": "waiting"
   },
   "m": {
    "count": "7"
   }
  },
  {
   "t": "B goes next",
   "s": "A finishes and releases the lock. B takes it and reads the fresh value, 7, then writes 8. Nothing is lost, at the cost of B waiting for a moment.",
   "go": [
    [
     "t2>lock: lock()"
    ],
    [
     "t2>c: read 7, write 8"
    ]
   ],
   "m": {
    "count": "+8",
    "Expected": "8"
   }
  },
  {
   "t": "Or skip the lock",
   "tag": "idea",
   "s": "For a simple counter, `AtomicInteger.incrementAndGet()` does the read, add and write as one hardware operation called compare-and-swap. No thread ever waits for a lock, which makes it faster under contention.",
   "k": "If shared data changes, either lock it, make it atomic, or don't share it."
  }
 ]
}
});
