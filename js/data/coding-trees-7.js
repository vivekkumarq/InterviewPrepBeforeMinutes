/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-trees", {
"": {
 "title": "Level-order traversal with a queue",
 "nodes": {
  "r": "🌳 1@50,0",
  "l": "🌿 2@16,50",
  "rr": "🌿 3@84,50",
  "ll": "🍃 4@0,100",
  "lr": "🍃 5@33,100"
 },
 "steps": [
  {
   "t": "The tree",
   "s": "Print the tree level by level: 1, then 2 3, then 4 5. Going deep first (DFS) won't give you that order.",
   "add": "r l rr ll lr r-l r-rr l-ll l-lr"
  },
  {
   "t": "Start with the root in a queue",
   "s": "Put the root in a queue. Take it out, print 1, and add its children to the back.",
   "hot": "r",
   "go": [
    [
     "r>l: enqueue",
     "r>rr: enqueue"
    ]
   ],
   "note": {
    "r": "printed"
   }
  },
  {
   "t": "Next level",
   "s": "Queue is [2, 3]. Take 2, print it, add 4 and 5. Then take 3, print it. It has no children.",
   "hot": "l rr",
   "go": [
    [
     "l>ll: enqueue",
     "l>lr: enqueue"
    ]
   ],
   "note": {
    "l": "printed",
    "rr": "printed"
   }
  },
  {
   "t": "Last level",
   "s": "Queue is [4, 5]. Print both. The queue is empty, so you're done.",
   "hot": "ll lr",
   "note": {
    "ll": "printed",
    "lr": "printed"
   }
  },
  {
   "t": "Group by level",
   "tag": "result",
   "s": "To print each level on its own line, read the queue's size at the start of each round and only take that many.",
   "k": "BFS uses a queue and visits by distance from the root. DFS uses recursion or a stack and goes deep first."
  }
 ]
}
});
