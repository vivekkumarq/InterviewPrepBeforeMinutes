/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-linked-list", {
"": {
 "title": "Reversing a linked list",
 "nodes": {
  "n1": "📦 1@0,50",
  "n2": "📦 2@33,50",
  "n3": "📦 3@66,50",
  "nil": "⭕ null@100,50"
 },
 "steps": [
  {
   "t": "Start",
   "s": "The list is 1 → 2 → 3 → null, and you want 3 → 2 → 1 → null without making a new list. Keep three pointers: `prev` starts as null, `curr` starts at the head, and `next` is a temporary.",
   "add": "n1 n2 n3 nil n1-n2 n2-n3 n3-nil",
   "note": {
    "n1": "curr"
   }
  },
  {
   "t": "Flip the first arrow",
   "s": "First save `next = curr.next`, or you would lose the rest of the list. Then point node 1 back at `prev`, which is null. Node 1 is now the tail of the reversed part.",
   "cut": "n1-n2",
   "note": {
    "n1": "→ null",
    "n2": "next"
   }
  },
  {
   "t": "Step forward",
   "s": "Move forward: `prev` becomes 1 and `curr` becomes 2. Save 2's next, then point 2 back at 1. The reversed part is now 2 → 1.",
   "cut": "n2-n3",
   "add": "n1-n2",
   "go": [
    [
     "n2>n1: 2 → 1"
    ]
   ],
   "note": {
    "n2": "curr",
    "n1": "prev"
   }
  },
  {
   "t": "Last node",
   "s": "Do the same for 3 and point it at 2. Now `curr` becomes null, which means you have run off the end of the original list, so the loop stops.",
   "cut": "n3-nil",
   "add": "n2-n3",
   "go": [
    [
     "n3>n2: 3 → 2"
    ]
   ],
   "note": {
    "n3": "new head"
   }
  },
  {
   "t": "Return prev",
   "tag": "result",
   "s": "Return `prev`, which is node 3, the new head: 3 → 2 → 1 → null. You visited each node once and used only three pointers, so it is O(n) time and O(1) space.",
   "k": "Always save next before you change curr.next, or the rest of the list is lost."
  }
 ]
}
});
