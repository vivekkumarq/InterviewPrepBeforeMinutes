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
   "s": "You want to print the tree level by level: 1, then 2 and 3, then 4 and 5. Going deep first, as DFS does, would print 1, 2, 4, 5, 3 instead. Level order needs a queue.",
   "add": "r l rr ll lr r-l r-rr l-ll l-lr"
  },
  {
   "t": "Start with the root in a queue",
   "s": "Put the root in a queue. Take it out, print 1, and add its children 2 and 3 to the back. A queue is first in, first out, so nodes come out in the order they were found.",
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
   "s": "The queue now holds 2 and 3. Take 2, print it, and add its children 4 and 5 to the back. Then take 3 and print it. It has no children, so nothing is added.",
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
   "s": "The queue now holds 4 and 5, the last level. Print both. They are leaves, so the queue becomes empty and the traversal is finished.",
   "hot": "ll lr",
   "note": {
    "ll": "printed",
    "lr": "printed"
   }
  },
  {
   "t": "Group by level",
   "tag": "result",
   "s": "To print each level on its own line, read the queue's size at the start of each round and take out exactly that many nodes. Everything added during the round belongs to the next level.",
   "k": "BFS uses a queue and visits by distance from the root. DFS uses recursion or a stack and goes deep first."
  }
 ]
}
});
