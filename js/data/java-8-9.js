/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-8", {
"": {
 "title": "A stream, one item at a time",
 "metrics": [
  "Processed"
 ],
 "nodes": {
  "src": "📚 orders@0,50",
  "f": "🚧 filter(paid)@33,50",
  "m": "⚙️ map(total)@66,50",
  "out": "🧮 sum()@100,50"
 },
 "steps": [
  {
   "t": "Start with a list",
   "s": "You have a list of orders and want the total of the paid ones. The old way is a for-loop with an if and a running total.",
   "add": "src"
  },
  {
   "t": "Describe the steps",
   "s": "With streams you describe *what* you want: `orders.stream().filter(paid).map(total).sum()`. Nothing runs yet. `filter` and `map` are **lazy**.",
   "add": "f m src-f f-m m-out",
   "note": {
    "f": "lazy",
    "m": "lazy"
   }
  },
  {
   "t": "sum() starts the work",
   "tag": "idea",
   "s": "Only the last call, `sum()`, is a **terminal** operation. The moment you call it, items start flowing through the pipe.",
   "hot": "out"
  },
  {
   "t": "Paid order passes",
   "s": "Each order goes through the whole pipeline before the next one starts. A paid order of ₹499 passes the filter, becomes 499, and gets added.",
   "go": [
    [
     "src>f: order #1"
    ],
    [
     "f>m: paid"
    ],
    [
     "m>out: 499"
    ]
   ],
   "m": {
    "Processed": "1"
   }
  },
  {
   "t": "Unpaid order stops early",
   "s": "An unpaid order is dropped at the filter. `map` never even sees it, which saves work.",
   "go": [
    [
     "src>f: order #2"
    ],
    [
     "f>src!: not paid"
    ]
   ],
   "m": {
    "Processed": "2"
   }
  },
  {
   "t": "Done in one pass",
   "tag": "result",
   "s": "The list is walked once, there's no temporary list in the middle, and the code reads like the sentence you'd say out loud.",
   "k": "Intermediate operations are lazy; nothing happens until a terminal one like sum, collect or forEach."
  }
 ]
}
});
