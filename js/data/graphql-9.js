/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("graphql", {
"": {
 "title": "One query, and the N+1 trap behind it",
 "metrics": [
  "DB calls"
 ],
 "nodes": {
  "app": "📱 App@0,50",
  "gql": "◈ GraphQL server@36,50",
  "dl": "⏳ DataLoader@70,12",
  "db": "🗄️ Database@100,50"
 },
 "steps": [
  {
   "t": "Ask for exactly what you need",
   "s": "The app sends one query asking for the last 10 posts, each with its author's name. It gets exactly those fields and nothing more, in a single request. A REST app might need one call for posts and more for authors.",
   "go": [
    [
     "app>gql: posts { title author { name } }"
    ]
   ]
  },
  {
   "t": "Resolvers run per field",
   "s": "On the server, each field has a resolver. The server fetches the 10 posts, then runs the `author` resolver once for each post. Resolvers run independently and do not know about each other.",
   "go": [
    [
     "gql>db: 10 posts"
    ]
   ],
   "m": {
    "DB calls": "1"
   }
  },
  {
   "t": "Ten author lookups",
   "tag": "problem",
   "s": "Done naively, each `author` resolver makes its own database call. That is 1 query for the posts plus 10 for authors, which is the N+1 problem. With 100 posts it becomes 101 queries for one screen.",
   "go": [
    [
     "gql>db: author 1",
     "gql>db: author 2",
     "gql>db: author 3"
    ]
   ],
   "m": {
    "DB calls": "!11"
   }
  },
  {
   "t": "Batch with DataLoader",
   "tag": "fix",
   "s": "A **DataLoader** collects all the author ids requested in the same tick, then loads them together with one `WHERE id IN (...)` query. It also caches within the request, so the same author is never fetched twice.",
   "go": [
    [
     "gql>dl: ids 1..10"
    ],
    [
     "dl>db: one IN query"
    ],
    [
     "db>dl: 10 authors"
    ]
   ],
   "m": {
    "DB calls": "+2"
   }
  },
  {
   "t": "Back to the app",
   "tag": "result",
   "s": "The server assembles the results and returns one JSON response, shaped exactly like the query. The app got what it asked for, and the database answered two queries instead of eleven.",
   "go": [
    [
     "dl>gql: authors"
    ],
    [
     "gql>app: posts + names"
    ]
   ]
  }
 ]
}
});
