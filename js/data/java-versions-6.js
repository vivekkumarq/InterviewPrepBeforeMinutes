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
   "s": "Before Java 21, each request got its own operating system thread. OS threads are heavy, about 1 MB of stack each, so a server tops out at a few thousand. Most of them are just sitting there waiting for the database.",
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
   "s": "Java 21 adds **virtual threads**. They are small objects managed by the JVM, so you can create millions of them. You still write ordinary blocking code, with no callbacks or reactive chains.",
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
   "s": "To actually run, a virtual thread mounts onto one of a few **carrier** threads. These are real OS threads, roughly one per CPU core.",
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
   "s": "When the code calls the database and has to wait, the virtual thread steps off its carrier. The carrier is immediately free to run another request. Waiting no longer ties up a real thread.",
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
   "s": "When the database replies, the virtual thread climbs back onto any free carrier and carries on from the same line. The code stays simple, but far more requests can be in flight at once.",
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
