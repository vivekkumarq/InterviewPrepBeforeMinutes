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
   "s": "Two threads run `count++` at the same moment. You'd expect the count to go from 5 to 7.",
   "add": "t1 t2 c",
   "m": {
    "count": "5",
    "Expected": "7"
   }
  },
  {
   "t": "count++ is three steps",
   "tag": "problem",
   "s": "`count++` looks like one step but it's three: read the value, add one, write it back. Both threads read 5 before either writes.",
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
   "s": "Both add one to their own copy and both write 6. One increment just vanished. This is a **race condition**, and it only shows up under load.",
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
   "s": "Wrap the update in `synchronized` or use a lock. Thread A gets the lock, B has to wait outside.",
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
   "s": "A releases the lock, B takes it and sees the fresh value. No update is lost.",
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
   "s": "For a simple counter, `AtomicInteger.incrementAndGet()` does the read-add-write as one CPU instruction (compare-and-swap). No waiting, no lock.",
   "k": "If shared data changes, either lock it, make it atomic, or don't share it."
  }
 ]
}
});
