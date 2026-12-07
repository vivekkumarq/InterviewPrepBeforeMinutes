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
   "s": "You call `greet(user.nmae)` with a typo in the property name. Plain JavaScript runs it anyway and quietly prints *Hello undefined*. Nobody notices until a user does.",
   "add": "dev",
   "note": {
    "dev": "user.nmae"
   }
  },
  {
   "t": "The compiler checks",
   "s": "TypeScript knows that `User` has `name`, not `nmae`, and shows the error in your editor as you type. The bug is caught before the code ever runs.",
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
   "s": "You fix the typo. The compiler, tsc, checks the code again and produces plain JavaScript files, with all the type annotations removed.",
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
   "s": "The browser only ever runs the JavaScript, and the types are gone by then. So data that arrives from an API at runtime is not checked by TypeScript. Validate it yourself, for example with a schema library.",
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
