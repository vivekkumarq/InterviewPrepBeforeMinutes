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
   "s": "You run `SELECT * FROM users WHERE email = 'riya@x.com'` on a table with 2 million rows.",
   "go": [
    [
     "q>pl: query"
    ]
   ]
  },
  {
   "t": "No index: read everything",
   "tag": "problem",
   "s": "Without an index the database has no choice. It reads every row and checks the email. That's a **full table scan**.",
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
   "s": "`CREATE INDEX ON users(email)`. The index is a sorted structure (a B-tree) that maps each email to where its row lives, a bit like the index at the back of a book.",
   "add": "idx"
  },
  {
   "t": "Jump straight to it",
   "s": "Now the planner walks the B-tree in a few steps and fetches just that one row.",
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
   "s": "Every insert and update now also updates the index, and it takes disk space. Index the columns you search and join on, not everything.",
   "k": "Run EXPLAIN to see whether your query uses the index or scans the table."
  }
 ]
}
});
