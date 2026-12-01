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
   "s": "The app sends `POST /payments` for ₹500 with a header `Idempotency-Key: abc-123`.",
   "go": [
    [
     "app>api: POST /payments"
    ]
   ]
  },
  {
   "t": "Charge and remember",
   "s": "The API charges the card, saves the payment and stores the key with the response.",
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
   "s": "The network drops before the app hears back. The app has no idea if the payment went through.",
   "go": [
    [
     "api>app!: lost on the way"
    ]
   ]
  },
  {
   "t": "The app retries",
   "s": "It sends the same request again with the **same key**. Without a key, this would charge the user twice.",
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
   "s": "The API finds the key and returns the original response. No second charge.",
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
