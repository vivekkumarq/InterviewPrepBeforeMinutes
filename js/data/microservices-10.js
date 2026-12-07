/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("microservices", {
"": {
 "title": "A saga: booking a trip without one big transaction",
 "nodes": {
  "o": "🧳 Trip service@0,50",
  "f": "✈️ Flights@40,8",
  "h": "🏨 Hotels@40,92",
  "p": "💳 Payments@86,50"
 },
 "steps": [
  {
   "t": "Three services, three databases",
   "s": "Booking a trip touches flights, hotels and payments. Each is its own service with its own database, so there is no single transaction that can cover all three. If one step fails, you cannot just roll everything back.",
   "add": "o f h p"
  },
  {
   "t": "Book step by step",
   "s": "The trip service books the flight, then the hotel. Each step commits in its own service straight away. The trip is now half-booked, and that is expected.",
   "go": [
    [
     "o>f: hold seat"
    ],
    [
     "f>o: ok"
    ],
    [
     "o>h: hold room"
    ],
    [
     "h>o: ok"
    ]
   ],
   "note": {
    "f": "+held",
    "h": "+held"
   }
  },
  {
   "t": "Payment fails",
   "tag": "problem",
   "s": "The card is declined. The flight seat and hotel room are already held in two other databases, and a database rollback in the payment service cannot reach them.",
   "go": [
    [
     "o>p: charge ₹42,000"
    ],
    [
     "p>o!: declined"
    ]
   ],
   "note": {
    "p": "!declined"
   }
  },
  {
   "t": "Undo with compensations",
   "tag": "fix",
   "s": "A **saga** runs a compensating step for each step that already succeeded, in reverse order: release the room, then release the seat. A compensation is a new action that undoes the effect, not a rollback.",
   "go": [
    [
     "o>h: release room"
    ],
    [
     "o>f: release seat"
    ]
   ],
   "note": {
    "f": "released",
    "h": "released"
   }
  },
  {
   "t": "Consistent in the end",
   "tag": "result",
   "s": "For a few seconds the data looked half-done, but it ends up correct. That is **eventual consistency**, and it is the normal deal in microservices. Make every step and every undo safe to run twice, because retries will happen.",
   "k": "Every step in a saga needs an undo, and both should be safe to run twice."
  }
 ]
}
});
