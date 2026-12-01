/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-collections", {
"": {
 "title": "How a HashMap finds your value",
 "metrics": [
  "Steps to find"
 ],
 "nodes": {
  "you": "🧑‍💻 map.get(\"riya\")@0,50",
  "hash": "🧮 hashCode()@33,50",
  "b3": "🗂️ Bucket 3@70,12",
  "b7": "🗂️ Bucket 7@70,88",
  "node": "📒 riya=42@100,12"
 },
 "steps": [
  {
   "t": "You ask for a key",
   "s": "You call `map.get(\"riya\")`. A list would check every item one by one. A HashMap does something smarter.",
   "add": "you"
  },
  {
   "t": "Hash the key",
   "s": "Java calls `\"riya\".hashCode()` and turns that number into a bucket index. The same key always gives the same index.",
   "go": [
    [
     "you>hash: \"riya\""
    ]
   ],
   "note": {
    "hash": "index 3"
   }
  },
  {
   "t": "Jump straight to the bucket",
   "tag": "idea",
   "s": "The map jumps directly to bucket 3. It never looks at the other buckets. This is why `get` is O(1) on average.",
   "go": [
    [
     "hash>b3: bucket 3"
    ],
    [
     "b3>node: equals()?"
    ],
    [
     "node>you: 42"
    ]
   ],
   "m": {
    "Steps to find": "+1"
   }
  },
  {
   "t": "Two keys, same bucket",
   "tag": "problem",
   "s": "Sometimes two keys land in the same bucket. That's a **collision**. The bucket then holds a small list, and Java uses `equals()` to pick the right entry.",
   "add": "b7",
   "note": {
    "b3": "!2 entries"
   },
   "m": {
    "Steps to find": "2"
   }
  },
  {
   "t": "Too many in one bucket",
   "s": "If a bucket grows past 8 entries, Java 8+ turns that list into a balanced tree, so even the worst case stays around O(log n) instead of O(n).",
   "note": {
    "b3": "→ tree"
   },
   "m": {
    "Steps to find": "+log n"
   }
  },
  {
   "t": "Why equals and hashCode go together",
   "tag": "result",
   "s": "If you override `equals` but not `hashCode`, two equal keys can land in different buckets and `get` returns null for a key you just put in. Always override both.",
   "go": [
    [
     "you>hash"
    ],
    [
     "hash>b7!: wrong bucket"
    ]
   ],
   "k": "Equal objects must have equal hash codes. Break that and the map loses your data."
  }
 ]
}
});
