/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("algorithms", {
"": {
 "title": "Binary search: halve the problem each time",
 "metrics": [
  "Left to search"
 ],
 "nodes": {
  "lo": "📖 low@0,50",
  "mid": "🎯 mid@50,50",
  "hi": "📖 high@100,50"
 },
 "steps": [
  {
   "t": "A sorted list of 1,000",
   "s": "Find 730 in a sorted list of 1,000 numbers. Checking one by one could take 1,000 looks.",
   "add": "lo hi",
   "m": {
    "Left to search": "1000"
   }
  },
  {
   "t": "Look in the middle",
   "s": "Check the middle item, position 500. It's 498, which is smaller than 730, so the answer can't be in the left half.",
   "go": [
    [
     "lo>mid: check 500"
    ]
   ],
   "note": {
    "mid": "498 < 730"
   },
   "m": {
    "Left to search": "500"
   }
  },
  {
   "t": "Throw half away",
   "tag": "idea",
   "s": "Move `low` to just after the middle. One comparison removed 500 candidates.",
   "go": [
    [
     "mid>hi: low = mid + 1"
    ]
   ],
   "m": {
    "Left to search": "250"
   }
  },
  {
   "t": "Repeat",
   "s": "Keep halving: 250, 125, 62 and so on. After about 10 looks you've found it, or proven it isn't there.",
   "m": {
    "Left to search": "+1"
   },
   "note": {
    "mid": "+730 found"
   }
  },
  {
   "t": "The trap",
   "tag": "problem",
   "s": "Most bugs are off-by-one: `while (lo <= hi)` against `<`, and `mid + 1` against `mid`. Write `mid = lo + (hi - lo) / 2` to avoid overflow.",
   "k": "Binary search works on anything sorted, including the answer itself."
  }
 ]
}
});
