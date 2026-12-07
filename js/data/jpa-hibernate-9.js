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
   "s": "You fetch 100 orders with one query. Hibernate returns 100 Order objects, but each order's customer has not been loaded yet. So far there is only one round trip to the database.",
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
   "s": "Then you loop over the orders and print `order.getCustomer().getName()`. The customer field is **lazy**, so each first access fires its own SELECT. One loop has quietly become many queries.",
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
   "s": "That is one query for the list plus one per row: **N+1**. With 3 rows on your laptop nobody notices. With 10,000 rows in production, the page takes seconds and the database is busy with tiny queries.",
   "note": {
    "db": "!busy"
   }
  },
  {
   "t": "Fetch it together",
   "tag": "fix",
   "s": "Use `JOIN FETCH` in the query, or an `@EntityGraph`, so the orders and their customers come back together in a single query. You decide per use case what to load, instead of making everything eager.",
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
   "s": "Turn on SQL logging in tests, or use a tool that counts queries per request. If one page fires hundreds of queries, you have found an N+1. Catching it in a test is much cheaper than finding it in production.",
   "k": "Lazy loading is a good default. Just fetch what the page needs in one go."
  }
 ]
}
});
