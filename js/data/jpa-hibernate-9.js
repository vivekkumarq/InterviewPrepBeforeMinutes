/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("jpa-hibernate", {
"": {
 "title": "The N+1 query problem",
 "metrics": [
  "SQL queries"
 ],
 "nodes": {
  "svc": "⚙️ Service@0,50",
  "hib": "🧠 Hibernate@40,50",
  "db": "🐘 Database@100,50"
 },
 "steps": [
  {
   "t": "Load 100 orders",
   "s": "You fetch 100 orders with one query. So far, so good.",
   "go": [
    [
     "svc>hib: findAll()"
    ],
    [
     "hib>db: SELECT orders"
    ],
    [
     "db>hib: 100 rows"
    ]
   ],
   "m": {
    "SQL queries": "1"
   }
  },
  {
   "t": "Touch each customer",
   "tag": "problem",
   "s": "Then you loop and print `order.getCustomer().getName()`. Customer is **lazy**, so each call fires its own query.",
   "go": [
    [
     "svc>hib: getCustomer()"
    ],
    [
     "hib>db: SELECT customer #1",
     "hib>db: #2",
     "hib>db: #3"
    ]
   ],
   "m": {
    "SQL queries": "!101"
   }
  },
  {
   "t": "Why it's slow",
   "tag": "problem",
   "s": "One query for the list plus one per row: **N+1**. Fine with 3 rows in dev, painful with 10,000 in production.",
   "note": {
    "db": "!busy"
   }
  },
  {
   "t": "Fetch it together",
   "tag": "fix",
   "s": "Use `JOIN FETCH` or an `@EntityGraph` so the orders and their customers come back in a single query.",
   "go": [
    [
     "svc>hib: findAllWithCustomer()"
    ],
    [
     "hib>db: SELECT ... JOIN customer"
    ],
    [
     "db>hib: 100 rows"
    ]
   ],
   "m": {
    "SQL queries": "+1"
   }
  },
  {
   "t": "Catch it early",
   "tag": "result",
   "s": "Turn on SQL logging in tests or count queries with a tool. If one page fires hundreds of queries, you've found an N+1.",
   "k": "Lazy loading is a good default. Just fetch what the page needs in one go."
  }
 ]
}
});
