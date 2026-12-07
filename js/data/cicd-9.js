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
   "s": "You push a branch to the shared repository. Within seconds the CI server notices the new commit and starts a pipeline for it. Nobody has to remember to run anything by hand.",
   "go": [
    [
     "dev>ci: push"
    ]
   ]
  },
  {
   "t": "Build and test",
   "s": "CI compiles the code and runs the tests on a clean machine, not on your laptop. Fast checks such as linting and unit tests run first, so a typo fails in one minute instead of twenty. Slower integration tests run after.",
   "go": [
    [
     "ci>tests: run tests"
    ]
   ]
  },
  {
   "t": "A test fails",
   "tag": "problem",
   "s": "One test breaks, so the pipeline stops and reports the failure back to you. Nothing broken goes any further: no image is built and nothing is deployed. That is the whole point of the gate.",
   "go": [
    [
     "tests>dev!: 1 failed"
    ]
   ]
  },
  {
   "t": "Fix and go green",
   "s": "You fix the code and push again. This time everything passes, so CI builds a Docker image once and tags it with the commit id. That tag means you can always trace exactly which code is running.",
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
   "s": "The exact image that passed the tests is deployed, first to staging and then to production. You never rebuild for production, because a rebuild could pull a different library version. What you tested is what you ship.",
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
