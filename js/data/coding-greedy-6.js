/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-greedy", {
"": {
 "title": "Merging meeting slots",
 "nodes": {
  "m1": "📅 1–3@0,50",
  "m2": "📅 2–6@33,50",
  "m3": "📅 8–10@66,50",
  "out": "✅ Merged@100,50"
 },
 "steps": [
  {
   "t": "Sort by start",
   "s": "First sort the meetings by start time. Without sorting, you'd have to compare every pair.",
   "add": "m1 m2 m3"
  },
  {
   "t": "Overlap? Stretch it",
   "s": "1–3 and 2–6 overlap because 2 starts before 3 ends. Merge them into 1–6.",
   "go": [
    [
     "m1>m2: 2 ≤ 3, merge"
    ]
   ],
   "note": {
    "m2": "1–6"
   }
  },
  {
   "t": "Gap? Start a new block",
   "s": "8–10 starts after 6, so there's no overlap. Save 1–6 and start a new block.",
   "go": [
    [
     "m2>out: 1–6"
    ],
    [
     "m3>out: 8–10"
    ]
   ]
  },
  {
   "t": "Why greedy works here",
   "tag": "result",
   "s": "After sorting, you only ever need to compare with the last merged block. One decision at a time, never undone. O(n log n) because of the sort.",
   "k": "Most interval problems start with: sort by start, or sort by end."
  }
 ]
}
});
