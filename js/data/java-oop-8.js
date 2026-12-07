/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-oop", {
"": {
 "title": "One payment call, three different behaviours",
 "nodes": {
  "app": "🛒 Checkout@0,50",
  "pay": "🔌 Payment@36,50",
  "upi": "📱 UPI@92,8",
  "card": "💳 Card@92,50",
  "cod": "🛵 Cash on delivery@92,92"
 },
 "steps": [
  {
   "t": "Checkout needs to charge",
   "s": "A shopping app has to take money, but users pay in different ways. If Checkout knew the details of every payment method, it would grow into one giant `if/else`, and every new method would mean editing it.",
   "tag": "problem",
   "add": "app",
   "note": {
    "app": "if upi... else if card..."
   }
  },
  {
   "t": "Hide it behind an interface",
   "tag": "idea",
   "s": "Create a `Payment` interface with one method, `pay(amount)`. Checkout only talks to that interface and has no idea what is behind it. Hiding the details behind a simple contract is **abstraction**.",
   "go": [
    [
     "app>pay: pay(499)"
    ]
   ]
  },
  {
   "t": "Each method has its own class",
   "s": "`UpiPayment`, `CardPayment` and `CodPayment` each implement `pay` in their own way. Their internal details, such as OTP handling, stay private inside each class. Keeping data and the code that uses it together is **encapsulation**.",
   "add": "upi card cod pay-upi pay-card pay-cod"
  },
  {
   "t": "Same call, different result",
   "s": "At runtime, Java calls the version of `pay` that belongs to the actual object. One line in Checkout produces three different behaviours. That is **polymorphism**: the caller writes one line and the object decides what happens.",
   "go": [
    [
     "app>pay: pay(499)"
    ],
    [
     "pay>upi: UPI intent",
     "pay>card: OTP",
     "pay>cod: mark unpaid"
    ]
   ],
   "k": "Polymorphism means the caller writes one line and the object decides what happens."
  },
  {
   "t": "Add wallets later",
   "tag": "result",
   "s": "Next year you add a wallet. You write one new class, and Checkout does not change at all. Adding behaviour without editing code that already works is the **Open/Closed** principle in practice.",
   "note": {
    "pay": "+new class only"
   },
   "hot": "pay"
  }
 ]
}
});
