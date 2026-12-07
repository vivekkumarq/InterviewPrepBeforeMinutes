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
   "s": "Delivery fees depend on the option the user picks. The first version is a long `if/else` inside the checkout code. Everyone edits it, every edit risks breaking another rule, and nobody trusts it.",
   "add": "cart",
   "note": {
    "cart": "!if... else if..."
   }
  },
  {
   "t": "Pull each rule out",
   "tag": "idea",
   "s": "Make a `FeeStrategy` interface with one method, `fee(cart)`. Move each rule into its own small class: Standard, Express, and so on. Each class now does one job and can be tested alone.",
   "add": "std exp free"
  },
  {
   "t": "The calculator holds one strategy",
   "s": "`FeeCalculator` is handed one strategy and simply calls it with the cart. It never asks which strategy it has. All the decision-making about fees lives in the strategy classes.",
   "add": "ctx cart-ctx",
   "go": [
    [
     "cart>ctx: total ₹350"
    ]
   ]
  },
  {
   "t": "Swap at runtime",
   "s": "The user picks Express, so you hand the calculator the Express strategy. The calling code is exactly the same, but the rule is different. You can swap strategies at runtime without any `if`.",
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
   "s": "A new *free over ₹499* offer is just one more class. The calculator and the old rules do not change, so nothing that already works can break. This is the Open/Closed idea in practice.",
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
