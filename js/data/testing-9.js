/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("testing", {
"": {
 "title": "Unit test with a mock",
 "nodes": {
  "t": "🧪 Test@0,50",
  "svc": "⚙️ OrderService@40,50",
  "mock": "🎭 Mock PaymentClient@90,12",
  "real": "🏦 Real bank@90,88"
 },
 "steps": [
  {
   "t": "The thing you want to test",
   "s": "OrderService calls a payment client, which talks to a real bank. You want to test your own logic, not the bank. Real bank calls are slow, cost money, and fail for reasons that have nothing to do with your code.",
   "add": "svc real svc-real"
  },
  {
   "t": "Swap in a mock",
   "tag": "idea",
   "s": "In the test, give OrderService a **mock** PaymentClient instead of the real one. A mock is a stand-in that returns whatever you tell it to and records how it was called.",
   "cut": "svc-real",
   "hide": "real",
   "add": "mock svc-mock",
   "note": {
    "mock": "when(charge) → OK"
   }
  },
  {
   "t": "Arrange, act",
   "s": "Call `placeOrder()`. The service calls the mock, the mock answers OK, and no network or bank is involved. The test checks your logic in isolation.",
   "go": [
    [
     "t>svc: placeOrder()"
    ],
    [
     "svc>mock: charge(499)"
    ],
    [
     "mock>svc: OK"
    ]
   ]
  },
  {
   "t": "Test the failure too",
   "tag": "problem",
   "s": "Now tell the mock to answer *declined*. Does the order end up FAILED and not PAID? A real bank will not decline on demand, so this path is hard to test without a mock and easy with one.",
   "go": [
    [
     "svc>mock: charge(499)"
    ],
    [
     "mock>svc!: declined"
    ]
   ],
   "note": {
    "svc": "status FAILED?"
   }
  },
  {
   "t": "Assert",
   "tag": "result",
   "s": "Assert the result: the order status, and that `charge` was called exactly once. The whole test runs in milliseconds. Mock what is slow or outside your control, but never the class you are testing.",
   "go": [
    [
     "svc>t: FAILED"
    ]
   ],
   "k": "Mock what's slow or outside your control. Don't mock the class you're testing."
  }
 ]
}
});
