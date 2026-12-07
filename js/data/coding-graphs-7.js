/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-graphs", {
"": {
 "title": "Shortest path in a maze with BFS",
 "metrics": [
  "Steps"
 ],
 "nodes": {
  "s": "🙂 Start@0,50",
  "a": "🚪 A@33,12",
  "b": "🚪 B@33,88",
  "c": "🚪 C@66,12",
  "e": "🏁 Exit@100,50"
 },
 "steps": [
  {
   "t": "The map",
   "s": "Each room connects to a few others, and you want the fewest moves from Start to Exit. Think of the rooms as nodes and the doors as edges. Every move costs the same, which matters for choosing the algorithm.",
   "add": "s a b c e s-a s-b a-c b-e c-e"
  },
  {
   "t": "Ring 1",
   "s": "BFS looks at every room one step away first, here A and B. Mark them as visited the moment you add them to the queue, so you never walk back into them. That one rule keeps BFS from looping forever.",
   "go": [
    [
     "s>a: 1",
     "s>b: 1"
    ]
   ],
   "m": {
    "Steps": "1"
   }
  },
  {
   "t": "Ring 2",
   "tag": "idea",
   "s": "Next come the rooms two steps away. From B you reach the Exit. Because BFS goes ring by ring, the first time it reaches the Exit is guaranteed to be by a shortest path.",
   "go": [
    [
     "a>c: 2",
     "b>e: 2"
    ]
   ],
   "note": {
    "e": "+found"
   },
   "m": {
    "Steps": "+2"
   }
  },
  {
   "t": "Why not DFS?",
   "tag": "problem",
   "s": "DFS dives as deep as it can before backing up. It might wander Start → A → C → Exit and report 3 moves, even though 2 was possible. DFS answers \"is there a path?\" well, but not \"what is the shortest?\".",
   "go": [
    [
     "s>a"
    ],
    [
     "a>c"
    ],
    [
     "c>e!: 3 moves"
    ]
   ]
  },
  {
   "t": "The template",
   "tag": "result",
   "s": "The pattern is a queue, a visited set, and processing level by level. The same code solves counting islands, rotting oranges and word ladder. If edges have different weights, switch to Dijkstra.",
   "k": "Unweighted shortest path: BFS. Weighted: Dijkstra."
  }
 ]
}
});
