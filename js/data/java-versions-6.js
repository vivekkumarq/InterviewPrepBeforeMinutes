/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-versions", {
"": {
 "title": "Virtual threads: 10,000 waits, a handful of real threads",
 "metrics": [
  "OS threads",
  "Requests waiting"
 ],
 "nodes": {
  "users": "👥 10,000 requests@0,50",
  "vt": "🧵 Virtual threads@38,50",
  "os": "🖥️ Carrier threads@70,12",
  "db": "🐘 Database@100,88"
 },
 "steps": [
  {
   "t": "The old problem",
   "tag": "problem",
   "s": "Before Java 21, each request got a real OS thread. Threads are heavy, so a server tops out at a few thousand, most of them just waiting on the database.",
   "add": "users os",
   "go": [
    [
     "users>os: 1 thread each"
    ]
   ],
   "m": {
    "OS threads": "!10,000",
    "Requests waiting": "10,000"
   }
  },
  {
   "t": "Virtual threads are cheap",
   "tag": "idea",
   "s": "Java 21 adds **virtual threads**. They're tiny objects managed by the JVM, so you can have millions. You still write normal blocking code.",
   "add": "vt",
   "cut": "users-os",
   "go": [
    [
     "users>vt: 1 virtual each"
    ]
   ]
  },
  {
   "t": "They borrow a real thread",
   "s": "To actually run, a virtual thread mounts on one of a few **carrier** threads, roughly one per CPU core.",
   "go": [
    [
     "vt>os: mount"
    ]
   ],
   "m": {
    "OS threads": "+8"
   }
  },
  {
   "t": "Waiting frees the carrier",
   "s": "When the code calls the database and waits, the virtual thread steps off. The carrier is free to run someone else's request.",
   "go": [
    [
     "os>db: query"
    ],
    [
     "vt>os: unmount"
    ]
   ],
   "note": {
    "vt": "parked"
   }
  },
  {
   "t": "Reply arrives, carry on",
   "tag": "result",
   "s": "When the database answers, the virtual thread hops back on any free carrier and continues from the same line. Same simple code, far more requests in flight.",
   "go": [
    [
     "db>os: rows"
    ],
    [
     "os>vt: resume"
    ]
   ],
   "k": "Virtual threads help when work is mostly waiting (I/O). They don't make CPU-heavy code faster."
  }
 ]
}
});
