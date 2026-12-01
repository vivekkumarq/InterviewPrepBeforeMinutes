/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-arrays", {
"": {
 "title": "Two Sum with a HashMap in one pass",
 "metrics": [
  "Looked at"
 ],
 "nodes": {
  "arr": "🔢 [2, 7, 11, 15]@0,50",
  "loop": "🔁 Next number@38,50",
  "map": "🧮 Seen map@80,12",
  "ans": "✅ Answer@80,88"
 },
 "steps": [
  {
   "t": "The problem",
   "s": "Find two numbers that add up to 9. The slow way checks every pair: O(n²).",
   "add": "arr",
   "note": {
    "arr": "target 9"
   }
  },
  {
   "t": "Look at 2",
   "s": "For each number, ask: have I already seen the number that would complete it? 9 - 2 = 7. Not seen yet, so remember 2.",
   "go": [
    [
     "arr>loop: 2"
    ],
    [
     "loop>map: need 7? no. save 2"
    ]
   ],
   "m": {
    "Looked at": "1"
   }
  },
  {
   "t": "Look at 7",
   "tag": "idea",
   "s": "9 - 7 = 2. Is 2 in the map? Yes, at index 0.",
   "go": [
    [
     "arr>loop: 7"
    ],
    [
     "loop>map: need 2?"
    ],
    [
     "map>loop: yes, index 0"
    ]
   ],
   "m": {
    "Looked at": "2"
   }
  },
  {
   "t": "Done",
   "tag": "result",
   "s": "Return `[0, 1]`. One pass, O(n) time, paying O(n) memory for the map.",
   "go": [
    [
     "loop>ans: [0, 1]"
    ]
   ],
   "k": "When you're searching for a partner value, a HashMap turns a nested loop into one loop."
  }
 ]
}
});
