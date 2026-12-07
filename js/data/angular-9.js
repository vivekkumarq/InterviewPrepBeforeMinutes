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
   "s": "The user clicks *Add to cart*, and Angular runs your click handler. Nothing on screen has changed yet. Angular now has to work out which parts of the page need updating.",
   "go": [
    [
     "u>zone: click"
    ]
   ]
  },
  {
   "t": "Update the state",
   "s": "The handler updates a signal with `count.set(count() + 1)`. A signal remembers which templates read it. So Angular already knows exactly who cares about this change, without searching for it.",
   "go": [
    [
     "zone>sig: count + 1"
    ]
   ]
  },
  {
   "t": "Only what changed re-renders",
   "tag": "idea",
   "s": "Angular re-renders only the template that reads `count`, which here is the cart badge. Components that never read `count` are not touched at all. On a big page, that is the difference between updating one thing and checking hundreds.",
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
   "s": "With default change detection and Zone.js, any event made Angular check the whole component tree from the top. It could not know what changed, so it looked everywhere. On pages with long lists this is a common cause of lag.",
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
   "s": "Use signals for state, and mark components `OnPush` so Angular only checks them when their inputs or signals change. New apps can go further and drop Zone.js entirely. The result is less work per click and smoother scrolling.",
   "hot": "sig",
   "k": "Less checking means smoother pages, especially with long lists."
  }
 ]
}
});
