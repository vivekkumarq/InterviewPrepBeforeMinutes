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
   "s": "You launch with one app server talking to one database. For the first few thousand users this is fine, and it is simple to run and debug. Do not add complexity before you need it.",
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
   "s": "During a Diwali sale, traffic jumps tenfold. The single server's CPU sits at 100% and pages take seconds to load. One machine can only do so much.",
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
   "s": "Put a load balancer in front and run two identical app servers. Keep them **stateless**, with sessions stored elsewhere, so any server can handle any request and you can add more servers whenever traffic grows.",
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
   "s": "Now both servers hit the same database for the same product pages, again and again. The app tier scales by adding servers, but the database is a single shared resource, so it becomes the bottleneck.",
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
   "s": "Check Redis first. If the product data is there, skip the database entirely. Most popular pages are read far more often than they change, so most reads never reach Postgres.",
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
   "s": "Scale the stateless part by adding servers. Protect the stateful part with caches and read replicas. Only shard the database when a single primary truly cannot keep up, because sharding is expensive to run.",
   "k": "Fix the bottleneck you have, then look for the next one."
  }
 ]
}
});
