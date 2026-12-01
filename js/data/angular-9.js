/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("angular", {
"": {
 "title": "Change detection after a click",
 "nodes": {
  "u": "👩 User@0,50",
  "zone": "🧭 Event handler@34,50",
  "sig": "⚡ Signal@68,12",
  "view": "📺 Template@100,50",
  "cmp": "📦 Other components@68,88"
 },
 "steps": [
  {
   "t": "User clicks Add",
   "s": "The user clicks *Add to cart*. Angular runs your click handler.",
   "go": [
    [
     "u>zone: click"
    ]
   ]
  },
  {
   "t": "Update the state",
   "s": "The handler sets a signal: `count.set(count() + 1)`. Signals know exactly which templates read them.",
   "go": [
    [
     "zone>sig: count + 1"
    ]
   ]
  },
  {
   "t": "Only what changed re-renders",
   "tag": "idea",
   "s": "Angular updates the template that reads `count`. Components that don't use it aren't touched.",
   "go": [
    [
     "sig>view: re-render badge"
    ]
   ],
   "note": {
    "view": "+🛒 3"
   }
  },
  {
   "t": "The old way checked everything",
   "tag": "problem",
   "s": "With default change detection and Zone.js, every event made Angular check the whole component tree, which gets slow on big pages.",
   "go": [
    [
     "zone>cmp: check all"
    ]
   ],
   "note": {
    "cmp": "!checked anyway"
   }
  },
  {
   "t": "What to do",
   "tag": "result",
   "s": "Use signals and `OnPush` components so Angular only checks what actually changed.",
   "hot": "sig",
   "k": "Less checking means smoother pages, especially with long lists."
  }
 ]
}
});
