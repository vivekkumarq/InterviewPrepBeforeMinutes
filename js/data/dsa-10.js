/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("dsa", {
"": {
 "title": "Choosing the right data structure",
 "nodes": {
  "q": "🙋 What do I need?@0,50",
  "arr": "🔢 Array@50,0",
  "map": "🧮 HashMap@100,30",
  "heap": "⛰️ Heap@100,70",
  "tree": "🌳 Sorted tree@50,100"
 },
 "steps": [
  {
   "t": "Start from the operation",
   "s": "Do not pick a data structure first. Start by asking which operation your code will do most often. The right structure is the one that makes that operation cheap.",
   "add": "q"
  },
  {
   "t": "Read by position",
   "s": "If you need the 5th item quickly, an **array** gives you O(1) access by index. Inserting in the middle is slow, though, because everything after it has to shift.",
   "go": [
    [
     "q>arr: get(i)"
    ]
   ]
  },
  {
   "t": "Look up by key",
   "s": "If you need to find a user by email, a **HashMap** answers in O(1) on average. It does not keep any order, so it cannot answer \"the next email after this one\".",
   "go": [
    [
     "q>map: get(key)"
    ]
   ]
  },
  {
   "t": "Always want the smallest",
   "s": "If you always want the smallest or largest item, such as the next delivery due or the top 10 scores, use a **heap**. It hands you the min or max and takes O(log n) for each insert or removal.",
   "go": [
    [
     "q>heap: poll()"
    ]
   ]
  },
  {
   "t": "Need things in order",
   "tag": "result",
   "s": "If you need things in sorted order, such as all orders between two dates, a sorted tree like TreeMap keeps keys ordered. Lookups are O(log n) instead of O(1), and that is the price of ordering.",
   "go": [
    [
     "q>tree: range(a, b)"
    ]
   ],
   "k": "In an interview, say which operation drives your choice. That's what they're listening for."
  }
 ]
}
});
