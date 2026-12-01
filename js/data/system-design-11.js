/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("system-design", {
"": {
 "title": "Scaling a site from one server",
 "metrics": [
  "Users",
  "Page load"
 ],
 "nodes": {
  "u": "👥 Users@0,50",
  "lb": "⚖️ Load balancer@30,50",
  "a": "🖥️ App 1@62,12",
  "b": "🖥️ App 2@62,88",
  "cache": "⚡ Redis@100,12",
  "db": "🐘 Postgres@100,88"
 },
 "steps": [
  {
   "t": "One server does it all",
   "s": "You launch with one app server talking to one database. It works fine for the first few thousand users.",
   "go": [
    [
     "u>a"
    ],
    [
     "a>db: query"
    ]
   ],
   "m": {
    "Users": "5K",
    "Page load": "+200 ms"
   }
  },
  {
   "t": "Diwali sale traffic",
   "tag": "problem",
   "s": "Traffic jumps tenfold. The single server's CPU is at 100% and pages take seconds.",
   "go": [
    [
     "u>a: 10x traffic"
    ]
   ],
   "note": {
    "a": "!CPU 100%"
   },
   "m": {
    "Users": "50K",
    "Page load": "!4 s"
   }
  },
  {
   "t": "Add servers and a balancer",
   "tag": "fix",
   "s": "Put a load balancer in front and run two identical app servers. Keep them **stateless**, so any server can handle any request.",
   "cut": "u-a",
   "add": "lb b u-lb lb-a lb-b b-db",
   "go": [
    [
     "u>lb"
    ],
    [
     "lb>a",
     "lb>b"
    ]
   ],
   "m": {
    "Page load": "900 ms"
   }
  },
  {
   "t": "The database is now the bottleneck",
   "tag": "problem",
   "s": "Both servers hit the same database for the same product pages over and over.",
   "go": [
    [
     "a>db: same query",
     "b>db: same query"
    ]
   ],
   "note": {
    "db": "!busy"
   }
  },
  {
   "t": "Cache the hot reads",
   "tag": "fix",
   "s": "Check Redis first. If the page data is there, skip the database. Most reads never touch Postgres again.",
   "add": "a-cache b-cache",
   "go": [
    [
     "a>cache: get product:42"
    ],
    [
     "cache>a: hit"
    ]
   ],
   "m": {
    "Page load": "+120 ms"
   }
  },
  {
   "t": "What you say in the interview",
   "tag": "result",
   "s": "Scale the stateless part by adding servers, protect the stateful part with caches and replicas, and only shard when one database truly can't keep up.",
   "k": "Fix the bottleneck you have, then look for the next one."
  }
 ]
}
});
