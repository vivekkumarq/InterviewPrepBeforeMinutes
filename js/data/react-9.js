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
   "s": "The user clicks a like button, and the handler calls `setLikes(likes + 1)`. The screen does not change instantly. React schedules a re-render.",
   "go": [
    [
     "u>st: setLikes(11)"
    ]
   ]
  },
  {
   "t": "React re-runs the component",
   "s": "State changed, so React calls your component function again. It returns a new description of the UI, called the virtual tree. Nothing in the real page has been touched yet.",
   "go": [
    [
     "st>vd: render()"
    ]
   ]
  },
  {
   "t": "Compare old and new",
   "tag": "idea",
   "s": "React compares the new tree with the previous one. This step is **reconciliation**. Here the only difference is the like count.",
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
   "s": "React updates that one text node in the real DOM. Everything else on the page stays exactly as it was. Touching the real DOM is the slow part, so React does as little of it as possible.",
   "go": [
    [
     "diff>dom: 10 → 11"
    ]
   ]
  },
  {
   "t": "Keys in lists",
   "tag": "result",
   "s": "In lists, give each item a stable `key`, such as its id. React uses keys to match old rows with new ones. With array indexes as keys, adding or removing an item can make React reuse the wrong row and mix up its state.",
   "k": "State changes trigger a render, the diff finds what changed, and only that part of the DOM is touched."
  }
 ]
}
});
