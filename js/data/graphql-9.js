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
   "s": "The app sends one query: the last 10 posts, each with its author's name. No over-fetching, no second request.",
   "go": [
    [
     "app>gql: posts { title author { name } }"
    ]
   ]
  },
  {
   "t": "Resolvers run per field",
   "s": "The server fetches the 10 posts, then runs the `author` resolver for each post.",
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
   "s": "Done naively, that's one database call per post: 1 + 10 queries. With 100 posts it's 101.",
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
   "s": "A **DataLoader** collects all the author ids asked for in this tick and loads them in one call: `WHERE id IN (...)`.",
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
   "s": "The app gets one JSON response shaped exactly like its query.",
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
