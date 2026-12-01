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
   "s": "The list is 1 → 2 → 3 → null. Keep three pointers: `prev` (starts as null), `curr` and `next`.",
   "add": "n1 n2 n3 nil n1-n2 n2-n3 n3-nil",
   "note": {
    "n1": "curr"
   }
  },
  {
   "t": "Flip the first arrow",
   "s": "Save `next = curr.next` so you don't lose the rest. Then point 1 back at `prev`, which is null.",
   "cut": "n1-n2",
   "note": {
    "n1": "→ null",
    "n2": "next"
   }
  },
  {
   "t": "Step forward",
   "s": "Move `prev` to 1 and `curr` to 2. Point 2 back at 1.",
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
   "s": "Same again for 3: point it at 2. `curr` becomes null and the loop ends.",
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
   "s": "`prev` is now 3, the new head: 3 → 2 → 1 → null. O(n) time, O(1) space.",
   "k": "Always save next before you change curr.next, or the rest of the list is lost."
  }
 ]
}
});
