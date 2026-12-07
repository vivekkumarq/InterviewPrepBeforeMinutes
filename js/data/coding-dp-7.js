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
   "s": "You can climb 1 or 2 steps at a time, and you want the number of ways to reach step 5. Your last move came either from step 4 or from step 3. So ways(5) = ways(4) + ways(3).",
   "add": "f5 f4 f3 f5-f4 f5-f3"
  },
  {
   "t": "Plain recursion repeats work",
   "tag": "problem",
   "s": "Plain recursion repeats work. ways(5) needs ways(3), and ways(4) also needs ways(3), so it is worked out twice. The repeats multiply as n grows, giving about O(2ⁿ) calls. For n = 50 that is far too slow.",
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
   "s": "Write each answer down the first time you work it out. The next time someone asks for ways(3), read it from the notebook instead of recomputing it. That is **memoisation**, and it brings the cost down to O(n).",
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
   "s": "You can also build from the bottom. Start with ways(1) = 1 and ways(2) = 2, then fill upwards with a simple loop. Same answers, no recursion, and no risk of a stack overflow. That is **tabulation**.",
   "note": {
    "memo": "1, 2, 3, 5, 8"
   }
  },
  {
   "t": "Spotting DP",
   "tag": "result",
   "s": "If a problem asks *how many ways* or *the best total*, and the same smaller problems keep coming up, it is dynamic programming. Write the recursive rule first, then add the notebook.",
   "k": "DP is recursion plus a notebook."
  }
 ]
}
});
