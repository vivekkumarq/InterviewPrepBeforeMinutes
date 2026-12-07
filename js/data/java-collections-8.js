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
   "s": "You call `map.get(\"riya\")`. A list would have to check items one by one until it found a match. A HashMap avoids that search almost entirely.",
   "add": "you"
  },
  {
   "t": "Hash the key",
   "s": "Java calls `\"riya\".hashCode()` and turns that number into a bucket index. The same key always produces the same index, which is what makes the next step possible.",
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
   "s": "The map jumps straight to bucket 3 and checks the entry there with `equals()`. It never looks at the other buckets. That is why `get` is O(1) on average, however big the map is.",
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
   "s": "Sometimes two different keys land in the same bucket. That is a **collision**. The bucket then holds a short list, and Java uses `equals()` to find the entry that really matches.",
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
   "s": "If one bucket grows past 8 entries, Java 8 and later turn its list into a balanced tree. Even with many collisions, a lookup stays around O(log n) instead of becoming O(n).",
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
   "s": "If you override `equals` but not `hashCode`, two equal keys can produce different hash codes and land in different buckets. Then `get` returns null for a key you just added. Always override both together.",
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
