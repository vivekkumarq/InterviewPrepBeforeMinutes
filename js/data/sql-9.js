/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("sql", {
"": {
 "title": "What an index does to a query",
 "metrics": [
  "Rows read",
  "Time"
 ],
 "nodes": {
  "q": "🧑‍💻 WHERE email = ?@0,50",
  "pl": "🧠 Planner@36,50",
  "tbl": "🗄️ users table@80,12",
  "idx": "📖 email index@80,88"
 },
 "steps": [
  {
   "t": "Find one user",
   "s": "You run `SELECT * FROM users WHERE email = 'riya@x.com'` on a table with 2 million rows. You expect one row back, and you would like it in milliseconds.",
   "go": [
    [
     "q>pl: query"
    ]
   ]
  },
  {
   "t": "No index: read everything",
   "tag": "problem",
   "s": "Without an index the database has no choice: it reads every row and checks its email. That is a **full table scan**. On 2 million rows it is slow, and it gets slower as the table grows.",
   "go": [
    [
     "pl>tbl!: scan 2M rows"
    ]
   ],
   "m": {
    "Rows read": "!2,000,000",
    "Time": "!1.8 s"
   }
  },
  {
   "t": "Add an index",
   "tag": "fix",
   "s": "`CREATE INDEX ON users(email)` builds a sorted structure, a B-tree, that maps each email to where its row lives. It works like the index at the back of a book.",
   "add": "idx"
  },
  {
   "t": "Jump straight to it",
   "s": "Now the planner walks the B-tree in a handful of steps and fetches just that one row. Even with a billion rows, a B-tree lookup takes only a few more steps.",
   "go": [
    [
     "pl>idx: lookup"
    ],
    [
     "idx>tbl: row 81,204"
    ],
    [
     "tbl>q: 1 row"
    ]
   ],
   "m": {
    "Rows read": "+1",
    "Time": "+2 ms"
   }
  },
  {
   "t": "The cost",
   "tag": "result",
   "s": "Indexes are not free. Every insert and update must also update the index, and it takes disk space. Index the columns you filter and join on, and use `EXPLAIN` to check that your query actually uses the index.",
   "k": "Run EXPLAIN to see whether your query uses the index or scans the table."
  }
 ]
}
});
