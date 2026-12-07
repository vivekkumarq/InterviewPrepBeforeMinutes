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
   "s": "Read the brackets from left to right. Every opening bracket is a promise that a matching closer will come later. The most recent promise must be kept first, and a stack is exactly the tool for that.",
   "add": "in stk"
  },
  {
   "t": "Opening brackets go in",
   "s": "Read `(` and push it. Read `[` and push it. The newest open bracket is always on top, ready to be matched by the next closer.",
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
   "s": "Read `]`. The top of the stack is `[`, which matches, so pop it. Then `)` arrives and matches `(` on top, so pop that too. Each closer only ever looks at the top.",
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
   "s": "You reached the end and the stack is empty, so every promise was kept. The string is valid. The check runs in one pass over the input.",
   "go": [
    [
     "stk>ok: empty"
    ]
   ]
  },
  {
   "t": "When it fails",
   "tag": "problem",
   "s": "For `( ]`, the closer `]` meets `(` on top, which is a mismatch, so it is invalid. A string like `((` is also invalid, because openers are left on the stack at the end. Check both cases.",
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
