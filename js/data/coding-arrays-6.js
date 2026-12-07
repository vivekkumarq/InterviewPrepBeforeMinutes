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
   "s": "You need two numbers in `[2, 7, 11, 15]` that add up to 9. The slow way tries every pair, which is O(n²) and gets painful on large inputs. The trick is to remember what you have already seen.",
   "add": "arr",
   "note": {
    "arr": "target 9"
   }
  },
  {
   "t": "Look at 2",
   "s": "Take each number and ask one question: have I already seen the number that would complete it? For 2, you need 9 - 2 = 7. You have not seen 7 yet, so you store 2 in the map with its index and move on.",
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
   "s": "Now take 7. You need 9 - 7 = 2, and the map says 2 was seen at index 0. That is the pair. You found it with a single lookup instead of scanning the list again.",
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
   "s": "Return `[0, 1]`. You walked the list once, so the time is O(n), and you paid O(n) extra memory for the map. In an interview, say that trade-off out loud: memory for speed.",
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
