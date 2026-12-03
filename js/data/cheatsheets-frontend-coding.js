registerSheet("angular", [
  { h: "Change detection", t: "list", items: [
    "Zone.js hooks into every async API; when one fires, Angular checks the <b>whole tree</b>.",
    "<code>OnPush</code> only checks again when: an <code>@Input</code> <b>reference</b> changes, its own template fires an event, an <code>async</code> pipe emits, or you call <code>markForCheck()</code>.",
    "Changing an array in place does <b>not</b> change its reference, so OnPush children never update.",
    "Signals update only what depends on them; <code>provideZonelessChangeDetection()</code> removes Zone.js completely.",
    "Slow list? A function call in a template runs again on every check, and a missing <code>track</code> rebuilds every DOM node."
  ]},
  { h: "RxJS operator choice", t: "table", rows: [
    ["Operator", "On a new emission", "Use for"],
    ["<code>switchMap</code>", "<b>Cancels</b> the in-flight one", "Search, autocomplete, navigation"],
    ["<code>concatMap</code>", "Queues, preserves order", "Sequential writes"],
    ["<code>mergeMap</code>", "Runs in parallel", "Independent requests"],
    ["<code>exhaustMap</code>", "Ignores new until done", "<b>Submit buttons</b>: stops double submit"]
  ]},
  { h: "The catchError placement bug", t: "code", lang: "typescript", code:
"results$ = this.search$.pipe(\n  debounceTime(300), distinctUntilChanged(),\n  switchMap(term => this.api.search(term).pipe(\n    catchError(() => of([]))       // ✔ INSIDE. One failure kills one request\n  ))\n);\n// catchError on the OUTER stream completes it, and the search box\n// stops working permanently. This is the most common RxJS bug." },
  { h: "Forms", t: "table", rows: [
    ["", "Reactive", "Template-driven"],
    ["Model lives in", "The component", "The template"],
    ["Dynamic fields", "<b><code>FormArray</code></b>", "Awkward"],
    ["Unit-testable without DOM", "<b>Yes</b>", "No"],
    ["Use for", "Anything non-trivial", "A two-field login"]
  ]},
  { h: "Performance", t: "list", items: [
    "Lazy-load routes with <code>loadChildren</code>; use <code>canMatch</code> so a user without access never downloads the chunk.",
    "<code>@defer (on viewport)</code> for heavy widgets further down the page.",
    "<code>track</code> in every <code>@for</code>.",
    "Set build budgets so the build <b>fails</b> when a bundle gets too big.",
    "Unsubscribe with the <code>async</code> pipe or <code>takeUntilDestroyed()</code>."
  ]}
]);

registerSheet("react", [
  { h: "Rules of hooks, and why", t: "list", items: [
    "Call hooks only at the <b>top level</b>, and only from a component or another hook.",
    "React matches hooks <b>by the order they are called</b>, not by name. It keeps an ordered list for each component.",
    "A hook inside a condition shifts every later slot, so state ends up in the wrong hook.",
    "Fix it by always calling the hook and branching inside it, or by splitting into two components."
  ]},
  { h: "Which hook", t: "table", rows: [
    ["Hook", "For"],
    ["<code>useState</code>", "Local state; pass a function to set it up lazily"],
    ["<code>useReducer</code>", "Several interdependent fields"],
    ["<code>useEffect</code>", "<b>Syncing with the outside world</b>, not working out state"],
    ["<code>useLayoutEffect</code>", "Measuring before paint"],
    ["<code>useRef</code>", "A changeable value that must not cause a re-render; DOM refs"],
    ["<code>useMemo</code>/<code>useCallback</code>", "Keep an expensive value, or a function's identity, the same between renders"],
    ["<code>useTransition</code>", "Mark an update non-urgent"],
    ["<code>useSyncExternalStore</code>", "Subscribe safely to a store outside React"]
  ]},
  { h: "The most common misuse", t: "code", lang: "javascript", code:
"// ✗ two renders, an intermediate wrong state, a sync bug waiting\nconst [full, setFull] = useState('');\nuseEffect(() => setFull(first + ' ' + last), [first, last]);\n\n// ✔ it is not state, it is a value\nconst full = first + ' ' + last;\n\n// Rule: if it can be computed from props or existing state, it is NOT state." },
  { h: "Controlled vs uncontrolled", t: "table", rows: [
    ["", "Controlled", "Uncontrolled"],
    ["Value in", "React state", "The DOM node"],
    ["Re-renders", "<b>Every keystroke</b>", "None"],
    ["Read via", "State", "A ref, on submit"],
    ["Use for", "Live validation, small forms", "Large forms, file inputs, third-party widgets"]
  ]},
  { h: "Server Components", t: "table", rows: [
    ["", "Server", "Client (<code>'use client'</code>)"],
    ["Ships JS", "<b>None</b>", "Yes"],
    ["Hooks / state", "No", "Yes"],
    ["DB access / secrets", "<b>Yes</b>", "No"],
    ["Rule", "Server components by default; push <code>'use client'</code> down to the leaves", "The boundary is viral downward"]
  ]}
]);

registerSheet("typescript", [
  { h: "Narrowing tools", t: "table", rows: [
    ["Tool", "Works on"],
    ["<code>typeof</code>", "Primitives"],
    ["<code>instanceof</code>", "Classes (fails across realms)"],
    ["<code>in</code>", "Object shapes"],
    ["Literal comparison", "<b>Discriminated unions</b>: most reliable"],
    ["<code>v is T</code>", "Anything: <b>you</b> guarantee it"],
    ["<code>asserts v is T</code>", "Narrows the type for the rest of the scope"]
  ]},
  { h: "Make illegal states unrepresentable", t: "code", lang: "typescript", code:
"type State<T> =\n  | { status: 'loading' }\n  | { status: 'success'; data: T }      // data ONLY here\n  | { status: 'error'; error: Error };  // error ONLY here\n\n// vs { loading: boolean; data?: T; error?: Error }\n// which lets { loading: true, data: [...], error: e } compile, and someone\n// eventually renders a spinner over stale data next to an error." },
  { h: "Utility types", t: "table", rows: [
    ["<code>Partial&lt;T&gt;</code> / <code>Required&lt;T&gt;</code>", "All optional / all required"],
    ["<code>Pick&lt;T,K&gt;</code> / <code>Omit&lt;T,K&gt;</code>", "Select or exclude keys"],
    ["<code>Record&lt;K,V&gt;</code>", "Object with keys K"],
    ["<code>Exclude&lt;T,U&gt;</code> / <code>Extract&lt;T,U&gt;</code>", "Filter a union"],
    ["<code>ReturnType</code>, <code>Parameters</code>, <code>Awaited</code>", "Extract from functions and promises"],
    ["<code>NoInfer&lt;T&gt;</code>", "Block inference at one position"]
  ]},
  { h: "Event loop order", t: "code", lang: "javascript", code:
"console.log('1');\nsetTimeout(() => console.log('2'), 0);           // MACROtask\nPromise.resolve().then(() => console.log('3'));  // MICROtask\nconsole.log('4');\n// -> 1, 4, 3, 2\n\n// The ENTIRE microtask queue drains after every macrotask, and BEFORE\n// the browser paints. An infinite microtask chain freezes the tab." },
  { h: "this binding, in precedence order", t: "list", items: [
    "<code>new Foo()</code> → the new object",
    "<code>fn.call/apply/bind(x)</code> → <code>x</code>",
    "<code>obj.method()</code> → <code>obj</code>",
    "<code>fn()</code> → <code>undefined</code> (strict) or <code>globalThis</code>",
    "<b>Arrow function</b> → taken from where it was <i>defined</i>; cannot be changed"
  ]}
]);

registerSheet("dsa", [
  { h: "Complexity vs input size", t: "table", rows: [
    ["n up to", "Target"],
    ["10⁸+", "O(n) or O(log n)"],
    ["10⁶", "O(n) or O(n log n)"],
    ["10⁴", "O(n²)"],
    ["500", "O(n³)"],
    ["20", "O(2ⁿ): bitmask DP"],
    ["11", "O(n!): permutations"]
  ]},
  { h: "Clue → technique", t: "table", rows: [
    ["Sorted array", "Binary search, two pointers"],
    ["Contiguous subarray/substring", "Sliding window, prefix sums"],
    ["Top K / median of a stream", "Heap"],
    ["All permutations / combinations", "Backtracking"],
    ["Number of ways / min cost", "Dynamic programming"],
    ["Shortest path, grid", "BFS (unweighted), Dijkstra (weighted)"],
    ["Prefix / autocomplete", "Trie"],
    ["Next greater element", "Monotonic stack"],
    ["Overlapping ranges", "Sort, then sweep"],
    ["Connectivity over time", "Union-Find"],
    ["In place, O(1) space", "Two pointers, index-as-hash, bit tricks"]
  ]},
  { h: "Amortised vs average vs worst", t: "list", items: [
    "<b>Amortised O(1)</b>: the total over a sequence of calls is O(n). <code>ArrayList.add</code>.",
    "<b>Average O(1)</b>: expected on random input. <code>HashMap.get</code>.",
    "<b>Worst-case O(1)</b>: on every call, always. Array indexing.",
    "These are three different claims. Say which one you mean."
  ]},
  { h: "The method", t: "list", items: [
    "Repeat the problem back and clarify: nulls, duplicates, empty input, ranges, is there exactly one answer?",
    "Work through a small example by hand; the pattern usually shows up here.",
    "State the brute force: now you have <i>a</i> solution.",
    "Name the bottleneck: what am I working out again that I could remember instead?",
    "Agree the approach and complexity <i>before</i> coding.",
    "Trace your own code on the example, then state the edge cases and complexity.",
    "<b>Think out loud.</b> Interviewers cannot give marks for reasoning they cannot hear."
  ]}
]);

registerSheet("hr", [
  { h: "STAR, with the right weight", t: "table", rows: [
    ["Part", "Time", "Content"],
    ["Situation", "15%", "Context in one or two sentences"],
    ["Task", "15%", "What <b>you</b> were responsible for"],
    ["<b>Action</b>", "<b>60%</b>", "What you did, and the trade-off you considered"],
    ["Result", "10%", "The result, with a real number if you have one"]
  ]},
  { h: "Questions to expect", t: "list", items: [
    "Tell me about yourself: 90 seconds covering now, the relevant past, and why this role.",
    "A project you are proud of: pick one you can defend when questioned in detail.",
    "A conflict with a teammate: show that you asked for their reasoning first.",
    "A production incident you caused: own it, then describe the fix to the system.",
    "Feedback you received and acted on.",
    "Why are you leaving?: talk about what you are moving towards, and never criticise.",
    "Where do you see yourself?: a direction, not a job title."
  ]},
  { h: "Ask them", t: "list", items: [
    "What does a typical week look like for this role?",
    "How does work get from an idea to production?",
    "What is the on-call rotation like, and how often does it fire?",
    "How is technical debt handled? Is time set aside for it?",
    "What would success look like at three and six months?",
    "Why is this role open?",
    "What is one thing you would change about working here?"
  ]},
  { h: "Salary", t: "list", items: [
    "Hold off early: “I'd like to learn more about the role first. What is the salary band?”",
    "Give a <b>range</b> based on market research, not on your current pay.",
    "Negotiate the whole package: base, bonus, equity, notice period, leave, remote work.",
    "Never accept on the call: “Thank you. May I have it in writing, and reply by Friday?”"
  ]},
  { h: "Say this", t: "quote", text: "The strongest answers are specific. A clearly explained bug fix, where you found the root cause and added a regression test, beats a vague microservices migration: depth of understanding scores, size does not." }
]);
