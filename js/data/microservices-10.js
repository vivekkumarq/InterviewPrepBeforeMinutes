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
   "s": "Booking a trip touches flights, hotels and payments. Each is its own service with its own database, so there's no single transaction across all three.",
   "add": "o f h p"
  },
  {
   "t": "Book step by step",
   "s": "The trip service books the flight, then the hotel. Each step commits on its own.",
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
   "s": "The card is declined. The flight and hotel are already booked, and you can't roll them back with a database rollback.",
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
   "s": "A **saga** runs a compensating step for everything that already succeeded: release the room, then release the seat.",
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
   "s": "For a few seconds the data looked half-done, but it ends up correct. That's **eventual consistency**, and it's the normal deal in microservices.",
   "k": "Every step in a saga needs an undo, and both should be safe to run twice."
  }
 ]
}
});
