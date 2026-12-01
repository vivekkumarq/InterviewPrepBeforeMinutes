/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("react", {
"": {
 "title": "setState and the re-render",
 "nodes": {
  "u": "👩 User@0,50",
  "st": "🧠 State@33,50",
  "vd": "🌳 New virtual tree@66,12",
  "dom": "📺 Real DOM@100,50",
  "diff": "🔀 Diff@66,88"
 },
 "steps": [
  {
   "t": "Click",
   "s": "The user clicks a like button. The handler calls `setLikes(likes + 1)`.",
   "go": [
    [
     "u>st: setLikes(11)"
    ]
   ]
  },
  {
   "t": "React re-runs the component",
   "s": "State changed, so React calls your component function again and gets a new description of the UI.",
   "go": [
    [
     "st>vd: render()"
    ]
   ]
  },
  {
   "t": "Compare old and new",
   "tag": "idea",
   "s": "React compares the new tree with the previous one. This is **reconciliation**. Only the like count is different.",
   "go": [
    [
     "vd>diff: compare"
    ]
   ],
   "note": {
    "diff": "1 change"
   }
  },
  {
   "t": "Touch only that text",
   "s": "React updates that one text node in the real DOM. Everything else stays as it was.",
   "go": [
    [
     "diff>dom: 10 → 11"
    ]
   ]
  },
  {
   "t": "Keys in lists",
   "tag": "result",
   "s": "In lists, give each item a stable `key` such as its id. Without it React can mix up rows when items are added or removed.",
   "k": "State changes trigger a render, the diff finds what changed, and only that part of the DOM is touched."
  }
 ]
}
});
