/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("rest-api", {
"": {
 "title": "Making a payment retry safe",
 "nodes": {
  "app": "📱 App@0,50",
  "api": "🔌 Payments API@38,50",
  "keys": "🔑 Seen keys@70,12",
  "db": "🗄️ Payments DB@100,88"
 },
 "steps": [
  {
   "t": "First try",
   "s": "The app sends `POST /payments` for ₹500 with an extra header, `Idempotency-Key: abc-123`. The key is a random id the app creates once for this payment attempt.",
   "go": [
    [
     "app>api: POST /payments"
    ]
   ]
  },
  {
   "t": "Charge and remember",
   "s": "The API charges the card and saves the payment. It also stores the key together with the response it is about to send back.",
   "go": [
    [
     "api>db: insert payment"
    ],
    [
     "api>keys: save abc-123"
    ]
   ]
  },
  {
   "t": "The reply is lost",
   "tag": "problem",
   "s": "The network drops before the app hears back. The app now has no idea whether the payment went through. This happens far more often on mobile networks than people expect.",
   "go": [
    [
     "api>app!: lost on the way"
    ]
   ]
  },
  {
   "t": "The app retries",
   "s": "The app retries with the **same key**. Without the key, the server would see a brand new request and charge the user a second time.",
   "go": [
    [
     "app>api: POST again, abc-123"
    ],
    [
     "api>keys: seen before?"
    ]
   ],
   "note": {
    "keys": "+yes"
   }
  },
  {
   "t": "Return the saved answer",
   "tag": "fix",
   "s": "The API finds the key, skips the charge, and returns the original response. The user is charged once, however many times the app retries. This is how payment APIs such as Stripe make POST safe to repeat.",
   "go": [
    [
     "keys>api: old response"
    ],
    [
     "api>app: 201, same payment"
    ]
   ],
   "k": "GET, PUT and DELETE are idempotent by design. POST becomes safe to retry when the client sends a key."
  }
 ]
}
});
