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
   "s": "When the app starts, Spring creates a **container**. Think of it as a box that will hold every object your app needs.",
   "add": "app ctx app-ctx"
  },
  {
   "t": "Find the classes",
   "s": "Spring scans your packages for classes marked `@Component`, `@Service` or `@Repository`. Each one becomes a **bean** it should create.",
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
   "s": "OrderService needs an OrderRepository in its constructor. So Spring creates the repository first.",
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
   "s": "Then it creates OrderService and passes the repository in. You never write `new OrderRepository()`. That's **dependency injection**.",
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
   "s": "By default each bean is a **singleton**: one instance for the whole app, so keep beans stateless.",
   "hot": "svc"
  },
  {
   "t": "Easy to test",
   "tag": "result",
   "s": "In a unit test you pass a fake repository into the constructor. No Spring, no database, a fast test.",
   "note": {
    "repo": "fake in tests"
   }
  }
 ]
}
});
