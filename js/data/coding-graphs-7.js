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
   "s": "Each room connects to a few others. Find the fewest moves from Start to Exit.",
   "add": "s a b c e s-a s-b a-c b-e c-e"
  },
  {
   "t": "Ring 1",
   "s": "BFS looks at everything 1 step away first: A and B. Mark them visited so you never go back.",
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
   "s": "Now everything 2 steps away. From B you reach the Exit. Because BFS goes ring by ring, the first time you reach the Exit is the shortest way.",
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
   "s": "DFS could wander Start → A → C → Exit and report 3 moves, which isn't the shortest.",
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
   "s": "Queue, visited set, process level by level. The same code solves islands, rotting oranges and word ladder.",
   "k": "Unweighted shortest path: BFS. Weighted: Dijkstra."
  }
 ]
}
});
