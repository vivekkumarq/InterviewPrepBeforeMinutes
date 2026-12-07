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
   "s": "First, sort the meetings by start time. Without sorting, any meeting could overlap any other, and you would have to compare every pair. After sorting, you only ever look at neighbours.",
   "add": "m1 m2 m3"
  },
  {
   "t": "Overlap? Stretch it",
   "s": "1–3 and 2–6 overlap, because the second one starts at 2, before the first ends at 3. Merge them into one block running from 1 to 6. The new end is the later of the two ends.",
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
   "s": "8–10 starts after 6, so there is a gap. Save the finished block 1–6 and start a new block at 8–10. The input is sorted, so nothing later can reach back into 1–6.",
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
   "s": "After sorting, each meeting only needs comparing with the last merged block. You make one decision per meeting and never undo it, which is what makes it greedy. The sort dominates, so the total is O(n log n).",
   "k": "Most interval problems start with: sort by start, or sort by end."
  }
 ]
}
});
