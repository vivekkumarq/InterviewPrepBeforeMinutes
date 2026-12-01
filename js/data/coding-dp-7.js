/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("coding-dp", {
"": {
 "title": "Climbing stairs: stop recomputing",
 "metrics": [
  "Calls"
 ],
 "nodes": {
  "f5": "🧮 ways(5)@50,0",
  "f4": "🧮 ways(4)@16,50",
  "f3": "🧮 ways(3)@84,50",
  "f3b": "🧮 ways(3) again@0,100",
  "memo": "📒 Memo@50,100"
 },
 "steps": [
  {
   "t": "The rule",
   "s": "You can climb 1 or 2 steps at a time. Ways to reach step 5 = ways(4) + ways(3).",
   "add": "f5 f4 f3 f5-f4 f5-f3"
  },
  {
   "t": "Plain recursion repeats work",
   "tag": "problem",
   "s": "ways(4) also needs ways(3). So ways(3) is computed twice, and the repeats multiply as n grows: O(2ⁿ).",
   "go": [
    [
     "f4>f3b: again!"
    ]
   ],
   "note": {
    "f3b": "!duplicate"
   },
   "m": {
    "Calls": "!15"
   }
  },
  {
   "t": "Write answers down",
   "tag": "fix",
   "s": "Store each answer the first time you compute it. Next time, just read it. That's **memoisation**.",
   "hide": "f3b",
   "go": [
    [
     "f3>memo: save ways(3)=3"
    ],
    [
     "f4>memo: read ways(3)"
    ]
   ],
   "m": {
    "Calls": "+5"
   }
  },
  {
   "t": "Or build from the bottom",
   "tag": "idea",
   "s": "Start at ways(1)=1 and ways(2)=2 and fill upward with a loop. Same answers, no recursion. That's **tabulation**.",
   "note": {
    "memo": "1, 2, 3, 5, 8"
   }
  },
  {
   "t": "Spotting DP",
   "tag": "result",
   "s": "If a problem asks *how many ways* or *the best total*, and smaller versions of it repeat, it's dynamic programming.",
   "k": "DP is recursion plus a notebook."
  }
 ]
}
});
