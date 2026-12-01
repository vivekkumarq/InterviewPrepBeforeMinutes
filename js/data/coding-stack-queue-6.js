/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-stack-queue", {
"": {
 "title": "Checking brackets with a stack",
 "nodes": {
  "in": "⌨️ \"( [ ] )\"@0,50",
  "stk": "🥞 Stack@50,50",
  "ok": "✅ Valid@100,12",
  "bad": "❌ Invalid@100,88"
 },
 "steps": [
  {
   "t": "Read left to right",
   "s": "Every opening bracket is a promise that a matching closer will come later. A stack keeps track of open promises.",
   "add": "in stk"
  },
  {
   "t": "Opening brackets go in",
   "s": "Read `(` and push it. Read `[` and push it. The newest promise is on top.",
   "go": [
    [
     "in>stk: push (",
     "in>stk: push ["
    ]
   ],
   "note": {
    "stk": "( ["
   }
  },
  {
   "t": "A closer must match the top",
   "s": "Read `]`. The top is `[`, a match, so pop it. Then `)` matches `(`. Pop.",
   "go": [
    [
     "in>stk: ] pops ["
    ],
    [
     "in>stk: ) pops ("
    ]
   ],
   "note": {
    "stk": "empty"
   }
  },
  {
   "t": "Empty at the end means valid",
   "tag": "result",
   "s": "Every promise was kept and the stack is empty, so the string is valid.",
   "go": [
    [
     "stk>ok: empty"
    ]
   ]
  },
  {
   "t": "When it fails",
   "tag": "problem",
   "s": "For `( ]`, the closer `]` meets `(` on top. Mismatch, invalid. A leftover opener at the end is also invalid.",
   "go": [
    [
     "stk>bad!: ] vs ("
    ]
   ],
   "k": "Last opened, first closed. That's exactly what a stack does."
  }
 ]
}
});
