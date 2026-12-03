appendTopic("typescript", [
{
  q: "What are conditional types, infer and template literal types?",
  level: "advanced", tags: ["types", "advanced"],
  a: `<pre><code>// Conditional type — a type-level if/else
type IsArray&lt;T&gt; = T extends unknown[] ? true : false;
type A = IsArray&lt;string[]&gt;;      // true
type B = IsArray&lt;string&gt;;        // false

// infer — extract a type from within another type
type ElementOf&lt;T&gt; = T extends (infer U)[] ? U : never;
type C = ElementOf&lt;Order[]&gt;;     // Order

type Unwrap&lt;T&gt; = T extends Promise&lt;infer U&gt; ? U : T;
type D = Unwrap&lt;Promise&lt;Order&gt;&gt;; // Order

// This is how the built-in utility types are written
type MyReturnType&lt;T&gt; = T extends (...args: never[]) =&gt; infer R ? R : never;
type MyParameters&lt;T&gt; = T extends (...args: infer P) =&gt; unknown ? P : never;

// Template literal types — build string types from other types
type EventName&lt;T extends string&gt; = \`on\${Capitalize&lt;T&gt;}\`;
type E = EventName&lt;'click'&gt;;     // "onClick"

type ApiRoute = \`/api/v1/\${'orders' | 'customers'}/\${string}\`;
const r: ApiRoute = '/api/v1/orders/42';        // ✔
const bad: ApiRoute = '/api/orders/42';         // ✘ compile error

// Combined: type-safe getters derived from a model
type Getters&lt;T&gt; = {
  [K in keyof T as \`get\${Capitalize&lt;string &amp; K&gt;}\`]: () =&gt; T[K]
};
type OrderGetters = Getters&lt;{ id: string; total: number }&gt;;
// { getId: () =&gt; string; getTotal: () =&gt; number }</code></pre>
<p><strong>Where this is really useful, and not just clever:</strong> building types from other types instead of copying them. An API client can work out its response types from a map of routes. A form library can get field names from a schema. An event emitter can type its listeners from a map of events. Each time, the compiler catches a mismatch that would otherwise be a runtime bug.</p>
<p><strong>A word of caution:</strong> deeply nested conditional types produce error messages that are truly unreadable, and they slow the compiler down noticeably on big codebases. I keep fancy type tricks to shared library code where they really pay off, and write plain, obvious types in application code. The next developer has to maintain it.</p>`
},
{
  q: "How do you type an API client and handle unknown data safely?",
  level: "advanced", hot: true, tags: ["types", "validation"],
  a: `<pre><code>// The core problem: TypeScript types are ERASED at runtime.
const user = await res.json() as User;    // a LIE — nothing validated anything

// Zod: one schema gives you runtime validation AND the static type
import { z } from 'zod';

const OrderSchema = z.object({
  id: z.string().uuid(),
  reference: z.string(),
  total: z.number().nonnegative(),
  status: z.enum(['PENDING', 'PAID', 'SHIPPED']),
  placedAt: z.string().datetime().transform(s =&gt; new Date(s)),
  items: z.array(z.object({ sku: z.string(), qty: z.number().int().positive() })).min(1),
});

type Order = z.infer&lt;typeof OrderSchema&gt;;   // the type is DERIVED — they cannot drift

async function getOrder(id: string): Promise&lt;Order&gt; {
  const res = await fetch(\`/api/v1/orders/\${id}\`);
  if (!res.ok) throw new ApiError(res.status, await res.text());
  return OrderSchema.parse(await res.json());   // throws on shape mismatch, at the BOUNDARY
}

// safeParse when you want to handle it rather than throw
const result = OrderSchema.safeParse(data);
if (!result.success) { logger.warn('contract violation', result.error.issues); }</code></pre>
<p><strong>Why <code>as</code> is dangerous:</strong> a type assertion tells the compiler to stop checking. If the API sends <code>total</code> as a string, or leaves out <code>status</code>, TypeScript says nothing, and the failure shows up later as <code>undefined is not a function</code> somewhere unrelated. Checking the data where it comes in turns a confusing crash later on into a clear, immediate error that names the field.</p>
<p>Check data everywhere it enters from outside: HTTP responses, <code>JSON.parse</code>, <code>localStorage</code>, URL parameters, environment variables and WebSocket messages. Inside that line, trust the types completely. That is what makes strict TypeScript really mean something, instead of being decoration.</p>
<p><strong>Generate types instead of writing them by hand:</strong> if the API has an OpenAPI spec, generate the client and types from it (<code>openapi-typescript</code>, or OpenAPI Generator's <code>typescript-axios</code>). Then the frontend cannot drift away from the contract, and a breaking backend change becomes a compile error in CI.</p>`
},
{
  q: "What is the difference between unknown, any, never and void?",
  level: "advanced", hot: true, tags: ["types"],
  a: `<table>
<tr><th>Type</th><th>Meaning</th><th>Assignable to</th><th>Use for</th></tr>
<tr><td><code>any</code></td><td>Disables all checking</td><td>Everything</td><td>Escape hatch: avoid</td></tr>
<tr><td><code>unknown</code></td><td>"Some value, type not yet known"</td><td>Nothing without narrowing</td><td><strong>Safe alternative to <code>any</code></strong></td></tr>
<tr><td><code>never</code></td><td>A value that can never occur</td><td>Everything (it is the bottom type)</td><td>Exhaustiveness checks, functions that never return</td></tr>
<tr><td><code>void</code></td><td>No meaningful return value</td><td>—</td><td>Function return type</td></tr>
</table>
<pre><code>// any — the compiler stops helping entirely
function process(data: any) {
  data.foo.bar.baz();          // compiles fine, crashes at runtime
}

// unknown — forces you to prove the type before use
function process(data: unknown) {
  data.foo;                    // ✘ compile error: 'data' is of type 'unknown'
  if (typeof data === 'object' &amp;&amp; data !== null &amp;&amp; 'foo' in data) {
    data.foo;                  // ✔ narrowed
  }
}

// never — exhaustiveness checking, the most valuable use
type Status = 'PENDING' | 'PAID' | 'SHIPPED';

function label(s: Status): string {
  switch (s) {
    case 'PENDING': return 'Awaiting payment';
    case 'PAID':    return 'Paid';
    case 'SHIPPED': return 'On its way';
    default:
      const exhaustive: never = s;      // adding a Status BREAKS THE BUILD here
      throw new Error(\`Unhandled: \${exhaustive}\`);
  }
}

// never as a return type — the function never completes normally
function fail(msg: string): never { throw new Error(msg); }</code></pre>
<p><strong>The practical rule:</strong> use <code>unknown</code> instead of <code>any</code> wherever a function accepts data that could be anything: a caught error (<code>catch (e: unknown)</code> is the default under <code>useUnknownInCatchVariables</code>), a JSON payload, or a callback from a third-party library. It costs one narrowing check and removes a whole kind of runtime failure.</p>
<p><strong>The <code>never</code> exhaustiveness trick deserves a mention:</strong> it turns "someone added an enum value and forgot to handle it" from a production bug into a compile error, in every switch across the codebase. That one pattern is reason enough to use discriminated unions.</p>`
},
{
  q: "How do modules, imports and tree-shaking work in modern JavaScript?",
  level: "advanced", tags: ["javascript", "bundling"],
  a: `<pre><code>// ES Modules — STATIC, analysable at build time
import { formatMoney } from './money';           // named — tree-shakeable
import Money from './money';                     // default
import * as utils from './utils';                // namespace — often defeats tree-shaking
export { formatMoney };
export default class Money {}

// Dynamic import — returns a promise, creates a separate chunk
const { heavyChart } = await import('./charts');  // code splitting

// CommonJS — DYNAMIC, resolved at runtime
const { formatMoney } = require('./money');       // cannot be statically analysed</code></pre>
<p><strong>Why it matters that one is fixed and the other is not:</strong> ES module imports are worked out at <em>build</em> time, so a bundler can draw an exact map of what depends on what and drop code that nothing imports. This is called <strong>tree-shaking</strong>. A CommonJS <code>require</code> can be called inside an if statement with a path built at runtime, so the bundler has to keep everything.</p>
<pre><code>// ✘ imports the entire library — often hundreds of kilobytes
import _ from 'lodash';
import * as dateFns from 'date-fns';

// ✔ only what is used survives bundling
import debounce from 'lodash/debounce';
import { format } from 'date-fns';</code></pre>
<p><strong>What stops tree-shaking</strong> is worth knowing, because it explains most oversized bundles:</p>
<ul>
<li><strong>Code that runs as soon as a module is imported.</strong> If importing a module does something (registers a polyfill, changes a prototype), the bundler cannot remove it. Set <code>"sideEffects": false</code> in <code>package.json</code> when your package really has no such code.</li>
<li><strong>CommonJS dependencies</strong>: one CJS package in the mix can drag in everything.</li>
<li><strong>Namespace imports</strong> and barrel files that re-export everything (an <code>index.ts</code> re-exporting 200 modules) often defeat it.</li>
</ul>
<p><strong>How to deal with it in practice:</strong> look inside the bundle (<code>source-map-explorer</code>, <code>vite-bundle-visualizer</code>, webpack-bundle-analyzer), find the biggest pieces, and check whether each one is imported correctly and really needed. The usual culprits are moment.js, a whole icon set, and a chart library imported at the top level instead of loaded when needed.</p>`
},
{
  q: "What is the prototype chain and how does class inheritance work in JavaScript?",
  level: "advanced", tags: ["javascript", "fundamentals"],
  a: `<p>JavaScript has no real classes at runtime: <code>class</code> is just nicer syntax for <strong>prototype-based inheritance</strong>. Every object has a hidden link to another object (its prototype), and looking up a property follows that chain of links until it finds the property or reaches <code>null</code>.</p>
<pre><code>const order = new Order();
// lookup: order -&gt; Order.prototype -&gt; Object.prototype -&gt; null

Object.getPrototypeOf(order) === Order.prototype;          // true
order.hasOwnProperty('total');                             // own property?
'toString' in order;                                       // true — found on the chain

class Order {
  #internal = 1;                       // TRUE private field (not just a convention)
  static count = 0;                    // static field
  constructor(total) { this.total = total; }
  describe() { return \`Order \${this.total}\`; }   // lives on Order.prototype, SHARED
}

class RushOrder extends Order {
  constructor(total) { super(total); }            // super() MUST come first
  describe() { return \`RUSH: \${super.describe()}\`; }
}</code></pre>
<p>Methods live on the prototype and are <em>shared</em> by every instance: one function, not one per object. A method written as a class <em>field</em> (<code>describe = () =&gt; {}</code>) is created again for every instance instead. That uses more memory, but it fixes <code>this</code> to the instance, which is why React class components used that form for event handlers.</p>
<p><strong>What this means in practice:</strong></p>
<ul>
<li><strong>Never change built-in prototypes</strong> (<code>Array.prototype.foo = ...</code>). It affects every array in the program, breaks <code>for...in</code>, and clashes with future language features. This is how the "smoosh-gate" incident happened.</li>
<li><strong><code>Object.create(null)</code></strong> makes an object with no prototype. It is useful as a dictionary, because an inherited <code>toString</code> or a <code>__proto__</code> key cannot confuse it. It is also the defence against <strong>prototype pollution</strong>, a real kind of security hole where merging untrusted JSON that contains <code>__proto__</code> changes <code>Object.prototype</code> for the whole program.</li>
<li><strong><code>instanceof</code> follows the prototype chain</strong>, so it fails across realms (iframes and worker threads), where each one has its own <code>Array</code>. Use <code>Array.isArray</code> instead.</li>
</ul>`
},
{
  q: "What are the JavaScript memory management and garbage collection concepts?",
  level: "advanced", tags: ["javascript", "memory"],
  a: `<p>JavaScript engines use <strong>mark-and-sweep</strong>. Starting from the roots (the global object, the current call stack, and closures in scope), the collector marks everything it can reach and frees the rest. Objects that point at each other in a loop are still collected properly, unlike with simple reference counting.</p>
<p><strong>The usual causes of leaks in a browser app:</strong></p>
<pre><code>// 1. Forgotten timers — the closure keeps the whole component alive
useEffect(() =&gt; {
  const id = setInterval(poll, 1000);
  return () =&gt; clearInterval(id);          // MUST clean up
}, []);

// 2. Event listeners never removed
useEffect(() =&gt; {
  const onResize = () =&gt; setWidth(window.innerWidth);
  window.addEventListener('resize', onResize);
  return () =&gt; window.removeEventListener('resize', onResize);
}, []);

// 3. Detached DOM nodes — the element is removed from the page but still referenced
const cache = new Map();
cache.set('row', document.getElementById('row'));   // keeps the DOM subtree alive forever

// 4. Growing module-level caches
const cache = new Map();                            // never evicted = a leak with a nice name

// 5. Closures capturing more than intended
function makeHandler(hugeArray) {
  return () =&gt; console.log('clicked');               // captures hugeArray unnecessarily
}</code></pre>
<pre><code>// WeakMap / WeakSet — entries do not prevent collection of their KEYS
const metadata = new WeakMap();
metadata.set(domNode, { clicks: 0 });
// When domNode is removed and unreferenced, the entry disappears automatically.
// Ideal for attaching data to objects you do not own.</code></pre>
<p><strong>How to find a leak in practice:</strong> open Chrome DevTools → Memory. Take a heap snapshot, repeat the suspect action (navigate away and back several times), take another snapshot, and use the <strong>Comparison</strong> view to see what grew. Detached DOM nodes are listed by name. The memory timeline in the Performance panel shows whether the sawtooth drops back to the same level each time. A level that keeps rising is the sign of a leak.</p>
<p><strong>The most common cause in single-page apps</strong> is a subscription or listener added when a component appears and never removed, so every navigation leaves one more copy of the component alive. That is exactly why <code>useEffect</code> returns a cleanup function, and why Angular has <code>takeUntilDestroyed</code>.</p>`
}
]);
