registerPrimer("typescript", `<p class="pr-lead"><b>TypeScript</b> is JavaScript with <b>types</b> added: labels that say what kind of value each variable holds, such as a number, a string or a <code>User</code>. Before your code runs, the TypeScript compiler checks these labels and points out mistakes, like passing text where a number is expected. Then it removes the types and produces plain JavaScript that runs in the browser or Node.</p>
<div class="pr-analogy"><b>Think of it like this</b>TypeScript is like a spell-checker for code. It underlines mistakes while you write, before anyone reads your document. But once the document is printed, the spell-checker is gone; it cannot fix a wrong word someone else hands you later. In the same way, TypeScript checks your own code at build time, but cannot check data that arrives while the program runs, such as a response from an API.</div>

<h3>Key words you will see</h3>
<dl class="pr-terms">
<dt>Type annotation</dt><dd>A label on a value: <code>let age: number = 30</code>.</dd>
<dt>Type inference</dt><dd>TypeScript working out the type by itself: <code>let age = 30</code> is already known to be a number.</dd>
<dt>Interface / type</dt><dd>A named description of an object's shape, such as "a User has a name (text) and an age (number)".</dd>
<dt>Union type</dt><dd>"One of these": <code>string | number</code> means either text or a number.</dd>
<dt>Narrowing</dt><dd>TypeScript following your checks (<code>if (typeof x === "number")</code>) to know the exact type inside each branch.</dd>
<dt>Generics</dt><dd>Writing a function or type that works with any type while keeping track of which one, like <code>Array&lt;T&gt;</code>.</dd>
<dt><code>any</code> / <code>unknown</code></dt><dd><code>any</code> switches checking off. <code>unknown</code> means "not checked yet" and forces you to check before use.</dd>
<dt>Event loop</dt><dd>How JavaScript, which runs one thing at a time, handles timers, clicks and network replies without freezing.</dd>
</dl>

<h3>Step by step: what happens when you build</h3>
<ol class="pr-steps">
<li>You write <code>.ts</code> files with types.</li>
<li>The compiler (<code>tsc</code>) <b>checks</b> every type and reports errors, such as calling <code>.toUpperCase()</code> on something that might be a number.</li>
<li>It then <b>erases</b> all the types, producing plain JavaScript.</li>
<li>The browser or Node runs that JavaScript. It never sees a single type.</li>
<li>So any data arriving at runtime (from an API, a form, local storage) is not checked automatically; you must validate it yourself.</li>
</ol>
<figure class="fig">
<svg viewBox="0 0 620 196" role="img" aria-label="TypeScript source is type-checked and then types are erased, producing plain JavaScript that runs without any type information">
  <defs><marker id="pr-ts" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z"/></marker></defs>
  <rect class="dg-box" x="10" y="20" width="200" height="110" rx="9"/>
  <text class="dg-t" x="22" y="40">user.ts</text>
  <text class="dg-m" x="22" y="64">interface User {</text>
  <text class="dg-m" x="34" y="80">name: string</text>
  <text class="dg-m" x="22" y="96">}</text>
  <text class="dg-m" x="22" y="116">function greet(u: User)</text>
  <line class="dg-line" x1="210" y1="75" x2="246" y2="75" marker-end="url(#pr-ts)"/>
  <rect class="dg-fill" x="248" y="20" width="130" height="110" rx="9"/>
  <text class="dg-t" x="313" y="44" text-anchor="middle">tsc</text>
  <text class="dg-s" x="313" y="68" text-anchor="middle">1. CHECK types</text>
  <text class="dg-s" x="313" y="84" text-anchor="middle">errors stop here</text>
  <text class="dg-s" x="313" y="108" text-anchor="middle">2. ERASE types</text>
  <line class="dg-line" x1="378" y1="75" x2="414" y2="75" marker-end="url(#pr-ts)"/>
  <rect class="dg-fill2" x="416" y="20" width="194" height="110" rx="9"/>
  <text class="dg-t" x="428" y="40">user.js</text>
  <text class="dg-m" x="428" y="64">function greet(u) {</text>
  <text class="dg-m" x="440" y="80">...</text>
  <text class="dg-m" x="428" y="96">}</text>
  <text class="dg-s" x="428" y="118">interface: gone entirely</text>
  <text class="dg-s" x="10" y="160">Compile time: types protect you from your own code.</text>
  <text class="dg-s" x="10" y="178">Runtime: nothing protects you from a server that sends a different shape. Validate at the boundary.</text>
</svg>
<figcaption>Types exist only while you write and build. At runtime it is plain JavaScript.</figcaption>
</figure>

<h3>A worked example: unions and narrowing</h3>
<pre><code>interface User { name: string; age: number }

function describe(value: string | number | null): string {
  if (value === null) return "nothing";        // here value is null
  if (typeof value === "number")
    return value.toFixed(2);                   // here value is a number
  return value.toUpperCase();                  // here it can only be a string
}

const u: User = { name: "Asha", age: 30 };     // OK
const v: User = { name: "Ravi" };              // ERROR: age is missing

const data = JSON.parse(text) as User;         // careful: 'as' checks nothing!</code></pre>
<ol class="pr-steps">
<li><code>interface User</code> describes the shape a user object must have.</li>
<li><code>string | number | null</code> says the value can be any one of three types.</li>
<li>Each <code>if</code> check narrows the possibilities, so in the last line TypeScript knows only a string is left, and allows <code>toUpperCase()</code>.</li>
<li>Creating a <code>User</code> without <code>age</code> is caught before the code ever runs.</li>
<li><code>as User</code> only tells the compiler "trust me". If the JSON is wrong, nothing stops it, which is why data from outside should be validated, for example with Zod.</li>
</ol>

<h3>Common mistakes beginners make</h3>
<div class="pr-mistake">
<p class="pm-what">❌ Using <code>any</code> to silence errors</p>
<p><code>any</code> turns off checking for that value and spreads to everything it touches, so bugs slip through quietly.</p>
<p class="pm-fix"><strong>✅ Fix:</strong> use <code>unknown</code> for data you have not checked yet, then narrow it with checks.</p>
</div>
<div class="pr-mistake">
<p class="pm-what">❌ Trusting <code>as</code> for API data</p>
<p><code>response as Order</code> does not check anything. If the API sends a different shape, your code fails later in a confusing place.</p>
<p class="pm-fix"><strong>✅ Fix:</strong> validate data at the boundary with a schema library such as Zod, which checks it and gives you the type.</p>
</div>
<div class="pr-mistake">
<p class="pm-what">❌ Confusing <code>||</code> with <code>??</code></p>
<p><code>count || 10</code> gives 10 even when count is 0, because 0 counts as "falsy". That is a real bug for valid zero values.</p>
<p class="pm-fix"><strong>✅ Fix:</strong> use <code>count ?? 10</code>, which only falls back when the value is null or undefined.</p>
</div>
<div class="pr-mistake">
<p class="pm-what">❌ Turning strict mode off</p>
<p>Without strict checks, TypeScript lets null and undefined go anywhere, which causes the classic "cannot read property of undefined" crashes.</p>
<p class="pm-fix"><strong>✅ Fix:</strong> set <code>"strict": true</code> in <code>tsconfig.json</code> for every new project.</p>
</div>

<h3>Remember this</h3>
<ul class="pr-remember">
<li>TypeScript checks types at build time, then removes them; nothing is checked at runtime.</li>
<li>Let TypeScript infer types where it can; annotate function inputs and outputs.</li>
<li>Use union types and narrowing to handle "one of several" values safely.</li>
<li>Prefer <code>unknown</code> over <code>any</code>, and validate outside data.</li>
<li>Always turn on strict mode.</li>
</ul>
<p><b>Next:</b> the questions below cover TypeScript types and generics, plus the JavaScript essentials: closures, <code>this</code>, promises and the event loop.</p>`);

appendTopic("typescript", [
{
  q: "Work through what 'this' refers to in each of these five cases",
  level: "advanced", hot: true, tags: ["javascript", "this", "closures", "must-know"],
  companies: ["Amazon", "Microsoft", "Adobe", "Google", "Flipkart", "Uber", "Zoho"],
  a: `<p>Six rules decide what <code>this</code> is, and they are checked in order. Learn the order and every trick question falls apart.</p>
<table>
<tr><th>#</th><th>Call form</th><th><code>this</code> is</th></tr>
<tr><td>1</td><td><code>new Fn()</code></td><td>The newly created object</td></tr>
<tr><td>2</td><td><code>fn.call(x)</code> / <code>.apply(x)</code> / <code>.bind(x)</code></td><td><code>x</code></td></tr>
<tr><td>3</td><td><code>obj.fn()</code></td><td><code>obj</code>: whatever is left of the dot</td></tr>
<tr><td>4</td><td><code>fn()</code> standalone</td><td><code>undefined</code> in strict mode / modules, else <code>globalThis</code></td></tr>
<tr><td>5</td><td><strong>Arrow function</strong></td><td><strong>Whatever it was where the arrow was written</strong>: it has no <code>this</code></td></tr>
<tr><td>6</td><td>Class field arrow</td><td>The instance, permanently</td></tr>
</table>
<pre><code>const user = {
    name: "Vivek",
    greetRegular() { return "hi " + this.name; },
    greetArrow: () =&gt; "hi " + this?.name
};

user.greetRegular();                 // "hi Vivek"      rule 3
user.greetArrow();                   // "hi undefined"  rule 5: the arrow was
                                     // written at module level, so 'this' is
                                     // NOT the object - a very common bug

const detached = user.greetRegular;
detached();                          // TypeError in strict mode: rule 4.
                                     // The function never belonged to user;
                                     // the dot only decided 'this' AT CALL TIME.

detached.call(user);                 // "hi Vivek"      rule 2
const bound = user.greetRegular.bind(user);
bound();                             // "hi Vivek" - bound forever, and
                                     // bound.call(other) CANNOT change it</code></pre>
<pre><code>// The one that bites in real code: a method passed as a callback.
class Timer {
    seconds = 0;

    tickBroken() { this.seconds++; }              // 'this' lost when detached
    tickFixed = () =&gt; { this.seconds++; };        // class field arrow: rule 6

    start() {
        setInterval(this.tickBroken, 1000);  // BOOM: 'this' is undefined
        setInterval(() =&gt; this.tickBroken(), 1000);  // fine: called ON this
        setInterval(this.tickBroken.bind(this), 1000);  // fine: rule 2
        setInterval(this.tickFixed, 1000);   // fine: the arrow captured 'this'
    }
}
// React class components needed bind-in-the-constructor for exactly this
// reason. Hooks removed the problem by removing 'this' from the picture.</code></pre>
<p><strong>You could say:</strong> "In JavaScript, <code>this</code> depends on <em>how a function is called</em>, not where it is written. The exception is arrow functions, which have no <code>this</code> of their own and just use the one from the code around them. That one exception is why arrow functions fixed the callback problem."</p>
<p><strong>The follow-up to be ready for:</strong> why does <code>obj.method()</code> work, but <code>const m = obj.method; m()</code> throws? Because the dot is not part of the function. It is part of the <em>call</em>. Taking the function out on its own loses the object, so the function is then called with nothing to its left.</p>`
},
{
  q: "Predict the output of this event loop puzzle, and explain the ordering",
  level: "advanced", hot: true, tags: ["event-loop", "async", "javascript", "must-know"],
  companies: ["Amazon", "Google", "Microsoft", "Adobe", "Uber", "Flipkart", "Goldman Sachs"],
  a: `<pre><code>console.log("1 script start");

setTimeout(() =&gt; console.log("2 timeout"), 0);

Promise.resolve()
    .then(() =&gt; console.log("3 promise one"))
    .then(() =&gt; console.log("4 promise two"));

queueMicrotask(() =&gt; console.log("5 microtask"));

(async () =&gt; {
    console.log("6 async body");         // runs SYNCHRONOUSLY up to the await
    await null;
    console.log("7 after await");        // this half is a microtask
})();

console.log("8 script end");</code></pre>
<p><strong>The output:</strong></p>
<pre><code>1 script start
6 async body       <- an async function body runs synchronously UNTIL its
8 script end          first await; it is not deferred wholesale
3 promise one      <- microtasks now drain, in the order they were queued
5 microtask
7 after await
4 promise two      <- queued only once "3" resolved, so it joins later
2 timeout          <- macrotask: LAST, even with a 0ms delay</code></pre>
<table>
<tr><th>Queue</th><th>Holds</th><th>When it runs</th></tr>
<tr><td><strong>Call stack</strong></td><td>Synchronous code</td><td>Now</td></tr>
<tr><td><strong>Microtasks</strong></td><td>Promise callbacks, <code>await</code> continuations, <code>queueMicrotask</code></td><td><strong>Drained completely</strong> after the stack empties</td></tr>
<tr><td><strong>Macrotasks</strong></td><td><code>setTimeout</code>, <code>setInterval</code>, I/O, UI events</td><td>One per loop turn, only after microtasks are empty</td></tr>
<tr><td><strong>Render</strong></td><td>Style, layout, paint</td><td>Between turns, never mid-microtask</td></tr>
</table>
<p><strong>Two facts decide every puzzle like this:</strong> all waiting microtasks run before even <em>one</em> macrotask, and <code>await</code> simply means "the rest of this function becomes a microtask". Everything before the first <code>await</code> is ordinary code that runs straight away.</p>
<pre><code>// Why this matters beyond quizzes: an infinite microtask chain FREEZES
// the page. Microtasks drain fully before rendering, so the browser never
// gets to paint.
function starve() { Promise.resolve().then(starve); }   // tab locks up

function breathe() { setTimeout(breathe, 0); }          // fine - yields each
                                                         // turn, page stays live

// And the practical version: chunking heavy work so the UI keeps responding
async function processAll(items) {
    for (let i = 0; i &lt; items.length; i++) {
        process(items[i]);
        if (i % 500 === 0) await new Promise(r =&gt; setTimeout(r, 0));  // yield
    }
}</code></pre>
<p><strong>Node differs in one detail worth naming:</strong> it has extra phases, and <code>process.nextTick</code> jumps ahead of the promise microtasks. In the browser there is just the one microtask queue.</p>`
},
{
  q: "Take this loosely typed function and tighten it step by step",
  level: "advanced", tags: ["types", "generics", "narrowing", "must-know"],
  companies: ["Amazon", "Microsoft", "Google", "Adobe", "SAP", "Flipkart", "Uber"],
  a: `<p>TypeScript questions are best answered by improving some real code, not by listing features. Here is one function tightened up in four passes.</p>
<pre><code>// PASS 0 - the starting point. Compiles, guarantees nothing.
function getField(obj: any, key: string): any {
    return obj[key];
}
const n: number = getField({ name: "Vivek" }, "name");   // no error. It is a
                                                          // string at runtime.</code></pre>
<pre><code>// PASS 1 - generics: tie the return type to the input.
function getField&lt;T, K extends keyof T&gt;(obj: T, key: K): T[K] {
    return obj[key];
}
const user = { name: "Vivek", age: 30 };
getField(user, "name");     // string  - inferred, no annotation needed
getField(user, "age");      // number
getField(user, "nope");     // COMPILE ERROR: "nope" is not keyof typeof user</code></pre>
<pre><code>// PASS 2 - discriminated unions instead of optional-everything.
// BEFORE: every field optional, so every use needs a null check and
// illegal combinations are representable.
type BadState = { loading?: boolean; data?: User; error?: string };
// nothing stops { loading: true, data: user, error: "x" }

// AFTER: the 'status' field discriminates, and TS narrows on it.
type State =
    | { status: "idle" }
    | { status: "loading" }
    | { status: "success"; data: User }
    | { status: "error"; error: string };

function render(s: State) {
    switch (s.status) {
        case "success": return s.data.name;   // data EXISTS here, no ?. needed
        case "error":   return s.error;       // error exists, data does not
        case "loading": return "…";
        case "idle":    return "";
    }
}
// Illegal states are now unrepresentable, and each branch has exactly the
// fields it should.</code></pre>
<pre><code>// PASS 3 - exhaustiveness that FAILS THE BUILD when a case is added.
function render(s: State): string {
    switch (s.status) {
        case "idle":    return "";
        case "loading": return "…";
        case "success": return s.data.name;
        case "error":   return s.error;
        default:
            const impossible: never = s;      // add a 5th status and THIS
            return impossible;                // line stops compiling
    }
}
// Assigning to 'never' only works when TS has narrowed s to nothing. That
// is what turns "I forgot a case" from a runtime surprise into a build error.</code></pre>
<pre><code>// PASS 4 - validate at the BOUNDARY. A type assertion is a lie to the
// compiler; it checks nothing at runtime.
const user = await res.json() as User;        // UNSAFE: any shape passes

function isUser(v: unknown): v is User {      // a type PREDICATE
    return typeof v === "object" && v !== null &&
           typeof (v as User).name === "string";
}
const raw: unknown = await res.json();
if (!isUser(raw)) throw new Error("unexpected response shape");
raw.name;                                      // narrowed to User, and CHECKED</code></pre>
<table>
<tr><th>Use</th><th>Not</th><th>Because</th></tr>
<tr><td><code>unknown</code></td><td><code>any</code></td><td><code>unknown</code> forces you to narrow before use; <code>any</code> disables checking entirely</td></tr>
<tr><td>A type predicate</td><td><code>as</code></td><td><code>as</code> is an assertion, not a check. It compiles away to nothing</td></tr>
<tr><td>Discriminated union</td><td>All-optional fields</td><td>Makes illegal states unrepresentable</td></tr>
<tr><td><code>never</code> in <code>default</code></td><td>Silent fallthrough</td><td>A new case becomes a compile error</td></tr>
</table>
<p><strong>A good way to put it:</strong> "TypeScript only helps where the types are honest. Every <code>as</code> and every <code>any</code> where data comes in from an API is a place where the compiler has been told to stop checking. So I check the data once, where it enters, with a type guard, and everything inside can then be trusted."</p>`
}
]);
