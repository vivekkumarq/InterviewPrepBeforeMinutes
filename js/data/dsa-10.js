/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("dsa", {
"": {
 "title": "Choosing the right data structure",
 "nodes": {
  "q": "🙋 What do I need?@0,50",
  "arr": "🔢 Array@50,0",
  "map": "🧮 HashMap@100,30",
  "heap": "⛰️ Heap@100,70",
  "tree": "🌳 Sorted tree@50,100"
 },
 "steps": [
  {
   "t": "Start from the operation",
   "s": "Don't pick a structure first. Ask which operation you'll do most often.",
   "add": "q"
  },
  {
   "t": "Read by position",
   "s": "Need the 5th item fast? An **array** gives O(1) access by index.",
   "go": [
    [
     "q>arr: get(i)"
    ]
   ]
  },
  {
   "t": "Look up by key",
   "s": "Need to find a user by email? A **HashMap** answers in O(1) on average.",
   "go": [
    [
     "q>map: get(key)"
    ]
   ]
  },
  {
   "t": "Always want the smallest",
   "s": "Need the next-cheapest delivery or the top 10 scores? A **heap** gives the min or max in O(log n).",
   "go": [
    [
     "q>heap: poll()"
    ]
   ]
  },
  {
   "t": "Need things in order",
   "tag": "result",
   "s": "Need a range, like all orders between two dates? A sorted tree (TreeMap) keeps keys ordered.",
   "go": [
    [
     "q>tree: range(a, b)"
    ]
   ],
   "k": "In an interview, say which operation drives your choice. That's what they're listening for."
  }
 ]
}
});
