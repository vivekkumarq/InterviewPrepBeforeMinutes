/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("spring-core", {
"": {
 "title": "How Spring builds and wires your beans",
 "nodes": {
  "app": "🚀 Spring starts@0,50",
  "scan": "🧭 Scan @Component@34,12",
  "ctx": "📦 Container@34,88",
  "svc": "⚙️ OrderService@70,50",
  "repo": "🗄️ OrderRepository@100,50"
 },
 "steps": [
  {
   "t": "The app starts",
   "s": "When the application starts, Spring creates a **container**, also called the application context. Think of it as a box that will create and hold every object your app needs.",
   "add": "app ctx app-ctx"
  },
  {
   "t": "Find the classes",
   "s": "Spring scans your packages for classes marked `@Component`, `@Service` or `@Repository`. Each one becomes a **bean**, an object Spring will create and manage for you.",
   "go": [
    [
     "app>scan: scan packages"
    ],
    [
     "scan>ctx: 2 beans found"
    ]
   ]
  },
  {
   "t": "Create what's needed first",
   "s": "OrderService needs an OrderRepository in its constructor, so Spring creates the repository first. It works out this order from the constructors themselves.",
   "go": [
    [
     "ctx>repo: new"
    ]
   ],
   "note": {
    "repo": "+ready"
   }
  },
  {
   "t": "Inject it",
   "tag": "idea",
   "s": "Then Spring creates OrderService and passes the repository in. Your code never writes `new OrderRepository()`. A class says what it needs and the container supplies it. That is **dependency injection**.",
   "go": [
    [
     "ctx>svc: new(repo)"
    ],
    [
     "svc>repo: uses"
    ]
   ],
   "k": "You say what a class needs; the container decides how to make it and hands it over."
  },
  {
   "t": "One shared copy",
   "s": "By default each bean is a **singleton**: one instance shared by the whole app and every request. So keep beans stateless. A field that stores per-request data will be shared by all users at once.",
   "hot": "svc"
  },
  {
   "t": "Easy to test",
   "tag": "result",
   "s": "Because dependencies arrive through the constructor, a unit test can pass in a fake repository. No Spring, no database, and the test runs in milliseconds.",
   "note": {
    "repo": "fake in tests"
   }
  }
 ]
}
});
