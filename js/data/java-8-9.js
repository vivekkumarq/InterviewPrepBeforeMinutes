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
   "s": "You have a list of orders and want the total of the paid ones. The old way is a for-loop with an `if` inside and a running total outside. It works, but the intent is buried in the mechanics.",
   "add": "src"
  },
  {
   "t": "Describe the steps",
   "s": "With streams you describe *what* you want: `orders.stream().filter(paid).map(total).sum()`. At this point nothing has run. `filter` and `map` are **lazy**: they only record the steps.",
   "add": "f m src-f f-m m-out",
   "note": {
    "f": "lazy",
    "m": "lazy"
   }
  },
  {
   "t": "sum() starts the work",
   "tag": "idea",
   "s": "Only the last call, `sum()`, is a **terminal** operation. The moment you call it, the stream starts pulling items through the pipeline. Without a terminal operation, the stream does nothing at all.",
   "hot": "out"
  },
  {
   "t": "Paid order passes",
   "s": "Each order travels through the whole pipeline before the next one starts. A paid order of ₹499 passes the filter, `map` turns it into 499, and `sum` adds it to the total.",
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
   "s": "An unpaid order is dropped at the filter, so `map` never sees it. This is why the order of operations matters: filter early and later steps do less work.",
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
   "s": "The list is walked exactly once, and no temporary list is built between the steps. The code also reads like the sentence you would say out loud, which makes it easier to review.",
   "k": "Intermediate operations are lazy; nothing happens until a terminal one like sum, collect or forEach."
  }
 ]
}
});
