/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("jvm", {
"": {
 "title": "Where objects live and how garbage gets cleared",
 "metrics": [
  "Young gen",
  "Old gen"
 ],
 "nodes": {
  "code": "🧑‍💻 new Order()@0,50",
  "eden": "📦 Eden@34,12",
  "surv": "📦 Survivor@34,88",
  "old": "🗄️ Old gen@70,50",
  "gc": "🧹 GC@100,50"
 },
 "steps": [
  {
   "t": "New objects go to Eden",
   "s": "Every `new Order()` lands in a small area called **Eden**. Most objects die young: a request comes in, objects are made, the response goes out, and they're garbage.",
   "go": [
    [
     "code>eden: new Order()"
    ]
   ],
   "m": {
    "Young gen": "filling",
    "Old gen": "10%"
   }
  },
  {
   "t": "Eden fills up",
   "tag": "problem",
   "s": "Eden is small on purpose. When it's full, the JVM runs a quick **minor GC**.",
   "note": {
    "eden": "!full"
   },
   "m": {
    "Young gen": "!100%"
   }
  },
  {
   "t": "Minor GC: keep the living",
   "s": "The GC finds the few objects still in use and copies them to a **survivor** space. Everything else in Eden is wiped in one go. That's why minor GCs are fast.",
   "go": [
    [
     "gc>eden: scan"
    ],
    [
     "eden>surv: still alive"
    ]
   ],
   "m": {
    "Young gen": "+5%"
   }
  },
  {
   "t": "Old objects get promoted",
   "s": "Objects that survive several minor GCs, like a cache or a connection pool, are moved to the **old generation**.",
   "go": [
    [
     "surv>old: promote"
    ]
   ],
   "m": {
    "Old gen": "40%"
   }
  },
  {
   "t": "Old gen fills slowly",
   "tag": "problem",
   "s": "If something keeps references it should drop, like a static map that only grows, the old gen keeps filling. GC can't free what's still referenced.",
   "note": {
    "old": "!95%"
   },
   "m": {
    "Old gen": "!95%"
   }
  },
  {
   "t": "OutOfMemoryError",
   "tag": "result",
   "s": "Eventually a full GC frees almost nothing and you get `OutOfMemoryError`. Take a heap dump and look for the collection that keeps growing. That's nearly always the leak.",
   "go": [
    [
     "gc>old!: freed 1%"
    ]
   ],
   "k": "GC removes unreachable objects. A leak in Java is an object that's still reachable but no longer needed."
  }
 ]
}
});
