/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-basics", {
"": {
 "title": "Is it a palindrome? Two fingers from both ends",
 "metrics": [
  "Checks"
 ],
 "nodes": {
  "a": "🔤 r@0,50",
  "b": "🔤 a@33,50",
  "c": "🔤 a@66,50",
  "d": "🔤 r@100,50"
 },
 "steps": [
  {
   "t": "The word",
   "s": "You want to know whether `raar` reads the same forwards and backwards. You could build a reversed copy and compare, but that costs extra memory. Two pointers can check it in place.",
   "add": "a b c d"
  },
  {
   "t": "Compare the ends",
   "s": "Put one finger on the first letter and one on the last. Both are `r`, so this pair matches. If the outer letters did not match, you could stop immediately.",
   "go": [
    [
     "a>d: r == r?"
    ]
   ],
   "hot": "a d",
   "note": {
    "a": "left",
    "d": "right"
   },
   "m": {
    "Checks": "1"
   }
  },
  {
   "t": "Move inward",
   "s": "Move both fingers one step towards the middle and compare again: `a` and `a`. Each step checks one more pair from the outside in.",
   "go": [
    [
     "b>c: a == a?"
    ]
   ],
   "hot": "b c",
   "note": {
    "b": "left",
    "c": "right"
   },
   "m": {
    "Checks": "2"
   }
  },
  {
   "t": "Fingers meet",
   "tag": "result",
   "s": "The fingers have met in the middle and every pair matched, so it is a palindrome. You only looked at each letter once and used no extra memory. That is O(n) time and O(1) space.",
   "m": {
    "Checks": "+2"
   },
   "k": "Two pointers: O(n) time, O(1) extra space. Say both out loud in the interview."
  },
  {
   "t": "One mismatch is enough",
   "tag": "problem",
   "s": "For `raxr`, the second pair is `a` and `x`. They differ, so you return false straight away. One mismatch is enough proof, and there is no reason to check the rest.",
   "go": [
    [
     "b>c!: a ≠ x"
    ]
   ]
  }
 ]
}
});
