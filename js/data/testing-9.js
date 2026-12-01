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
   "s": "OrderService calls a payment client that talks to a real bank. You want to test your logic, not the bank.",
   "add": "svc real svc-real"
  },
  {
   "t": "Swap in a mock",
   "tag": "idea",
   "s": "In the test, give OrderService a **mock** PaymentClient instead. A mock is a stand-in that returns whatever you tell it to.",
   "cut": "svc-real",
   "hide": "real",
   "add": "mock svc-mock",
   "note": {
    "mock": "when(charge) → OK"
   }
  },
  {
   "t": "Arrange, act",
   "s": "Call `placeOrder()`. The service calls the mock, the mock says OK, no network, no bank.",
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
   "s": "Now make the mock say *declined*. Does the order end up FAILED and not PAID? This is hard to test with a real bank and easy with a mock.",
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
   "s": "Check the result: the order status, and that `charge` was called exactly once. The test runs in milliseconds.",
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
