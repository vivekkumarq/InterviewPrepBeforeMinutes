/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("design-patterns", {
"": {
 "title": "Strategy pattern: picking a delivery fee rule",
 "nodes": {
  "cart": "🛒 Cart@0,50",
  "ctx": "🧭 FeeCalculator@38,50",
  "std": "📦 Standard@90,8",
  "exp": "🛵 Express@90,50",
  "free": "🎁 Free over ₹499@90,92"
 },
 "steps": [
  {
   "t": "The if-else mess",
   "tag": "problem",
   "s": "Delivery fees depend on the option the user picks. The first version is a long `if/else` that everyone edits and nobody trusts.",
   "add": "cart",
   "note": {
    "cart": "!if... else if..."
   }
  },
  {
   "t": "Pull each rule out",
   "tag": "idea",
   "s": "Make a `FeeStrategy` interface with one method, `fee(cart)`. Each rule becomes its own small class.",
   "add": "std exp free"
  },
  {
   "t": "The calculator holds one strategy",
   "s": "`FeeCalculator` is given a strategy and simply calls it. It never needs to know which one it has.",
   "add": "ctx cart-ctx",
   "go": [
    [
     "cart>ctx: total ₹350"
    ]
   ]
  },
  {
   "t": "Swap at runtime",
   "s": "User picks Express? Hand the calculator the Express strategy. Same call, different rule.",
   "go": [
    [
     "ctx>exp: fee(cart)"
    ],
    [
     "exp>ctx: ₹49"
    ]
   ]
  },
  {
   "t": "Add a rule without touching old code",
   "tag": "result",
   "s": "A new *free over ₹499* offer is just one more class. The calculator and the other rules don't change, and each rule is easy to test alone.",
   "go": [
    [
     "ctx>free: fee(cart)"
    ],
    [
     "free>ctx: ₹0"
    ]
   ],
   "k": "Strategy swaps behaviour by swapping an object instead of editing a switch."
  }
 ]
}
});
