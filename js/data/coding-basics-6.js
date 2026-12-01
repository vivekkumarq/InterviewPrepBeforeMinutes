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
   "s": "Check whether `raar` reads the same both ways. No need to build a reversed copy.",
   "add": "a b c d"
  },
  {
   "t": "Compare the ends",
   "s": "Put one finger on the first letter and one on the last. Both are `r`, so far so good.",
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
   "s": "Move both fingers one step toward the middle and compare again: `a` and `a`.",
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
   "s": "The fingers have crossed, and every pair matched, so it's a palindrome. You only looked at half the word.",
   "m": {
    "Checks": "+2"
   },
   "k": "Two pointers: O(n) time, O(1) extra space. Say both out loud in the interview."
  },
  {
   "t": "One mismatch is enough",
   "tag": "problem",
   "s": "For `raxr`, the second pair is `a` and `x`. Stop right there and return false. No need to look further.",
   "go": [
    [
     "b>c!: a ≠ x"
    ]
   ]
  }
 ]
}
});
