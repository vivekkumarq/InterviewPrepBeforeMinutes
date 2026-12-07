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
   "s": "You need to find 730 in a sorted list of 1,000 numbers. Checking them one by one could take 1,000 looks in the worst case. Because the list is sorted, every look can tell you much more than \"yes\" or \"no\".",
   "add": "lo hi",
   "m": {
    "Left to search": "1000"
   }
  },
  {
   "t": "Look in the middle",
   "s": "Check the middle item, at position 500. It holds 498, which is smaller than 730. Since everything to its left is even smaller, the answer cannot be anywhere in the left half.",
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
   "s": "Move `low` to just after the middle and forget the left half completely. One comparison has just removed 500 candidates. Linear search would need 500 looks to do the same.",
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
   "s": "Keep halving: 250 left, then 125, then 62, and so on. After about 10 looks you have either found 730 or proven it is not there, because 2¹⁰ is 1,024. A million items would take only about 20 looks.",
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
   "s": "Most binary search bugs are off by one: `while (lo <= hi)` versus `<`, and `mid + 1` versus `mid`. Pick one convention and test it on a list of 1 and 2 items. Write `mid = lo + (hi - lo) / 2`, because `(lo + hi) / 2` can overflow on very large arrays.",
   "k": "Binary search works on anything sorted, including the answer itself."
  }
 ]
}
});
