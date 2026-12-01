/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("cicd", {
"": {
 "title": "A commit's trip to production",
 "nodes": {
  "dev": "🧑‍💻 git push@0,50",
  "ci": "⚙️ CI build@30,50",
  "tests": "🧪 Tests@62,12",
  "reg": "📦 Image registry@62,88",
  "prod": "🌍 Production@100,50"
 },
 "steps": [
  {
   "t": "Push a change",
   "s": "You push a branch. The CI server picks it up within seconds.",
   "go": [
    [
     "dev>ci: push"
    ]
   ]
  },
  {
   "t": "Build and test",
   "s": "CI compiles the code and runs the tests. Fast checks run first, so a typo fails in one minute, not twenty.",
   "go": [
    [
     "ci>tests: run tests"
    ]
   ]
  },
  {
   "t": "A test fails",
   "tag": "problem",
   "s": "One test breaks. The pipeline stops and tells you. Nothing broken gets any further.",
   "go": [
    [
     "tests>dev!: 1 failed"
    ]
   ]
  },
  {
   "t": "Fix and go green",
   "s": "You fix it and push again. All green, so CI builds an image once and tags it with the commit id.",
   "go": [
    [
     "dev>ci: push fix"
    ],
    [
     "ci>tests: run"
    ],
    [
     "tests>ci: pass"
    ],
    [
     "ci>reg: image :a1b2c3"
    ]
   ]
  },
  {
   "t": "Deploy the same image",
   "tag": "result",
   "s": "The exact image that passed the tests is deployed, first to staging and then to production. You never rebuild for production.",
   "go": [
    [
     "reg>prod: deploy a1b2c3"
    ]
   ],
   "k": "Build once, promote the same artifact through every environment."
  }
 ]
}
});
