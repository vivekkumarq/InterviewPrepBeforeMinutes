/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("typescript", {
"": {
 "title": "Types catch the bug before the browser does",
 "nodes": {
  "dev": "🧑‍💻 Your code@0,50",
  "tsc": "🛡️ tsc@40,50",
  "js": "📁 Plain JS@80,12",
  "br": "🌐 Browser@80,88"
 },
 "steps": [
  {
   "t": "Call with the wrong shape",
   "s": "You call `greet(user.nmae)` with a typo. In plain JavaScript this runs and quietly prints *Hello undefined*.",
   "add": "dev",
   "note": {
    "dev": "user.nmae"
   }
  },
  {
   "t": "The compiler checks",
   "s": "TypeScript knows `User` has `name`, not `nmae`, and stops you in the editor.",
   "go": [
    [
     "dev>tsc: compile"
    ],
    [
     "tsc>dev!: Property 'nmae' does not exist"
    ]
   ],
   "tag": "problem"
  },
  {
   "t": "Fix and compile",
   "tag": "fix",
   "s": "You fix the typo. tsc checks again and outputs plain JavaScript.",
   "go": [
    [
     "dev>tsc: compile"
    ],
    [
     "tsc>js: .js output"
    ]
   ]
  },
  {
   "t": "Types disappear at runtime",
   "tag": "idea",
   "s": "The browser only runs the JavaScript. Types are gone by then, so data from an API still needs checking at runtime.",
   "go": [
    [
     "js>br: run"
    ]
   ],
   "k": "TypeScript protects your code from itself. Validate data that comes from outside."
  }
 ]
}
});
