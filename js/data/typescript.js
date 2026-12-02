registerTopic("typescript", [
{
  q: "What is TypeScript and what does it give you over JavaScript?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<p>TypeScript is JavaScript with types added. It compiles down to plain JavaScript, and all the types are removed when it does: <strong>nothing checks types while the program runs</strong>.</p>
<ul>
<li><strong>It catches mistakes before you run the code</strong>: typos, wrong arguments, and using something that might be null.</li>
<li><strong>Better editor help</strong>: accurate autocomplete, safe renaming, and finding every place something is used. For most people this is the biggest everyday benefit.</li>
<li><strong>Types work as documentation</strong> that cannot go out of date, because the compiler checks them.</li>
<li><strong>Safer refactoring</strong> in big codebases: change a type and the compiler lists every place you need to update.</li>
</ul>
<pre><code>interface Order { id: string; total: number; status: 'PENDING' | 'PAID'; }

function applyDiscount(order: Order, rate: number): Order {
  return { ...order, total: order.total * (1 - rate) };
}
applyDiscount(order, "10");     // ✘ compile error: string is not assignable to number</code></pre>
<p><strong>The honest limitation:</strong> because types are removed, data coming in from outside is <em>not</em> checked. That includes an API response, <code>JSON.parse</code> and <code>localStorage</code>. Writing <code>const user = await res.json() as User</code> is a promise you make, not a check. Use a runtime validator such as <strong>Zod</strong> where data comes in, and get the type from the schema, so the compile-time type and the real runtime shape can never drift apart.</p>`
},
{
  q: "What is the difference between interface and type?",
  level: "beginner", hot: true, tags: ["types"],
  a: `<table>
<tr><th></th><th><code>interface</code></th><th><code>type</code></th></tr>
<tr><td>Declaration merging</td><td><strong>Yes</strong>: reopening adds members</td><td>No: duplicate name is an error</td></tr>
<tr><td>Extends</td><td><code>extends</code></td><td>Intersection <code>&amp;</code></td></tr>
<tr><td>Unions</td><td>No</td><td><strong>Yes</strong></td></tr>
<tr><td>Primitives, tuples, mapped types</td><td>No</td><td><strong>Yes</strong></td></tr>
<tr><td>Error messages</td><td>Often clearer</td><td>Can expand into large inline types</td></tr>
</table>
<pre><code>interface Order { id: string }
interface Order { total: number }        // merged — Order now has both

type Status = 'PENDING' | 'PAID';        // only 'type' can do this
type Pair = [string, number];
type Handler = (e: Event) =&gt; void;
type WithTimestamps&lt;T&gt; = T &amp; { createdAt: Date };</code></pre>
<p><strong>Practical advice:</strong> use <code>interface</code> for object shapes that others will extend or implement, especially in public APIs, because declaration merging lets users of your code add to your types. Use <code>type</code> for unions, tuples, function types, and mapped and conditional types.</p>
<p>Beyond that, the difference rarely matters. Pick one convention for the codebase and stick to it. That is a better answer than arguing for one rule everywhere.</p>`
},
{
  q: "Explain generics with a real example",
  level: "advanced", hot: true, tags: ["generics"],
  a: `<p>Generics let a function or type work with many types while keeping the link between what goes in and what comes out.</p>
<pre><code>// Without generics you lose the type
function firstAny(items: any[]): any { return items[0]; }

// With generics the caller keeps full type information
function first&lt;T&gt;(items: T[]): T | undefined { return items[0]; }
const o = first(orders);      // inferred as Order | undefined

// Constraints
function pluck&lt;T, K extends keyof T&gt;(items: T[], key: K): T[K][] {
  return items.map(i =&gt; i[key]);
}
pluck(orders, 'total');       // number[]   — checked and inferred
pluck(orders, 'nope');        // ✘ compile error

// A typed API client
async function get&lt;T&gt;(url: string): Promise&lt;T&gt; {
  const res = await fetch(url);
  if (!res.ok) throw new ApiError(res.status);
  return res.json() as Promise&lt;T&gt;;
}
const order = await get&lt;Order&gt;('/api/orders/1');

// Generic with a default and multiple parameters
interface Paged&lt;T, M = Record&lt;string, unknown&gt;&gt; {
  content: T[];
  page: { number: number; totalElements: number };
  meta?: M;
}</code></pre>
<p>Generics are about <em>keeping that link</em>. <code>any</code> also accepts anything, but it throws the type information away, so the caller gets no autocomplete and no checking afterwards. A generic says "whatever type goes in, this type comes out", and the compiler can then check that everywhere.</p>`
},
{
  q: "What are utility types and which do you use?",
  level: "advanced", hot: true, tags: ["types"],
  a: `<pre><code>interface Order { id: string; total: number; status: Status; notes?: string; }

Partial&lt;Order&gt;                  // all properties optional — PATCH payloads
Required&lt;Order&gt;                 // all required
Readonly&lt;Order&gt;                 // all readonly
Pick&lt;Order, 'id' | 'total'&gt;     // subset
Omit&lt;Order, 'id'&gt;               // everything except — create-request DTOs
Record&lt;Status, string&gt;          // a map with exhaustive keys
Exclude&lt;Status, 'PAID'&gt;         // remove union members
Extract&lt;A | B, A&gt;               // keep matching members
NonNullable&lt;string | null&gt;      // string
ReturnType&lt;typeof createOrder&gt;  // infer a function's return type
Parameters&lt;typeof fn&gt;           // tuple of parameter types
Awaited&lt;Promise&lt;Order&gt;&gt;         // unwrap a promise</code></pre>
<pre><code>// Real usage: derive DTOs from the domain type so they cannot drift
type CreateOrderRequest = Omit&lt;Order, 'id' | 'createdAt'&gt;;
type UpdateOrderRequest = Partial&lt;CreateOrderRequest&gt;;

// Record with a union key is exhaustive — adding a Status breaks the build until handled
const LABELS: Record&lt;Status, string&gt; = {
  PENDING: 'Awaiting payment',
  PAID: 'Paid',
  SHIPPED: 'On its way',
};

// Writing your own
type Nullable&lt;T&gt; = { [K in keyof T]: T[K] | null };
type DeepPartial&lt;T&gt; = { [K in keyof T]?: T[K] extends object ? DeepPartial&lt;T[K]&gt; : T[K] };</code></pre>
<p><strong>Why this matters in practice:</strong> when you build types from other types instead of copying them, a change to <code>Order</code> flows through to every DTO automatically. Any place that stops compiling is a place you really did need to update. That one pattern sums up the whole value of TypeScript.</p>`
},
{
  q: "What are union types, discriminated unions and type narrowing?",
  level: "advanced", hot: true, tags: ["types"],
  a: `<pre><code>// Discriminated union — a shared literal field distinguishes the variants
type Result =
  | { status: 'loading' }
  | { status: 'success'; data: Order[] }
  | { status: 'error'; error: string };

function render(result: Result) {
  switch (result.status) {
    case 'loading': return &lt;Spinner /&gt;;
    case 'success': return &lt;List items={result.data} /&gt;;    // data is available HERE only
    case 'error':   return &lt;Alert msg={result.error} /&gt;;
    default:
      const _exhaustive: never = result;                    // compile error if a case is added
      return _exhaustive;
  }
}</code></pre>
<p><strong>Ways to narrow a type:</strong></p>
<pre><code>if (typeof x === 'string')        // typeof guard
if (x instanceof Error)           // instanceof guard
if ('total' in obj)               // in operator
if (x !== null)                    // truthiness / equality
if (Array.isArray(x))

// Custom type guard — the 'is' predicate teaches the compiler
function isOrder(v: unknown): v is Order {
  return typeof v === 'object' &amp;&amp; v !== null &amp;&amp; 'id' in v &amp;&amp; 'total' in v;
}</code></pre>
<p><strong>Why discriminated unions are the most useful pattern in TypeScript:</strong> they make impossible states impossible to write. Compare <code>{ loading: boolean; data?: Order[]; error?: string }</code>, which allows nonsense like "loading and failed at the same time, with data". The union guarantees exactly one shape at a time, and the compiler makes you handle each one.</p>
<p>The <code>never</code> check finishes the job: when you add a new variant, every switch that does not handle it fails to compile, so a bug that would have appeared at runtime becomes a build error instead.</p>`
},
{
  q: "What is strict mode and what does strictNullChecks do?",
  level: "beginner", hot: true, tags: ["config"],
  a: `<pre><code>{
  "compilerOptions": {
    "strict": true,                         // enables all of the below
    "noUncheckedIndexedAccess": true,       // arr[0] is T | undefined — very valuable
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true,
    "noUnusedLocals": true
  }
}</code></pre>
<p><code>strict</code> turns on all of these: <code>strictNullChecks</code>, <code>noImplicitAny</code>, <code>strictFunctionTypes</code>, <code>strictBindCallApply</code>, <code>strictPropertyInitialization</code>, <code>alwaysStrict</code>, <code>useUnknownInCatchVariables</code>.</p>
<p><strong><code>strictNullChecks</code> is the one that matters most.</strong> Without it, <code>null</code> and <code>undefined</code> can be used as any type, so TypeScript cannot catch the most common runtime error in JavaScript. With it, whether something can be empty becomes part of its type:</p>
<pre><code>function find(id: string): Order | undefined { ... }

const order = find('1');
order.total;             // ✘ 'order' is possibly undefined
order?.total;            // ✔ optional chaining
if (order) order.total;  // ✔ narrowed
const total = order?.total ?? 0;   // ✔ nullish coalescing</code></pre>
<p><strong>Always turn on <code>strict</code> for a new project.</strong> Adding it later to a big codebase is painful, which is exactly why it should be on from the first day. When migrating, turn flags on one at a time and use <code>// @ts-expect-error</code> (not <code>@ts-ignore</code>), so the suppression itself becomes an error once the real problem is fixed.</p>`
},
{
  q: "Explain the JavaScript event loop",
  level: "advanced", hot: true, tags: ["javascript", "async"],
  a: `<p>JavaScript runs on a single thread. The event loop is what lets it juggle many tasks without getting stuck.</p>
<figure class="fig">
<svg viewBox="0 0 620 170" role="img" aria-label="JavaScript event loop">
  <rect class="dg-fill" x="20" y="30" width="140" height="100" rx="8"/>
  <text class="dg-t" x="90" y="52" text-anchor="middle">Call stack</text>
  <rect class="dg-fill2" x="34" y="62" width="112" height="20" rx="4"/><text class="dg-s" x="90" y="76" text-anchor="middle">foo()</text>
  <rect class="dg-fill2" x="34" y="86" width="112" height="20" rx="4"/><text class="dg-s" x="90" y="100" text-anchor="middle">main()</text>
  <path class="dg-line" d="M164 80 H210" marker-end="url(#el)"/>
  <rect class="dg-box" x="214" y="14" width="150" height="44" rx="8"/>
  <text class="dg-s" x="289" y="34" text-anchor="middle">Microtask queue</text><text class="dg-s" x="289" y="50" text-anchor="middle">promises — drained FIRST</text>
  <rect class="dg-box" x="214" y="66" width="150" height="44" rx="8"/>
  <text class="dg-s" x="289" y="86" text-anchor="middle">Macrotask queue</text><text class="dg-s" x="289" y="102" text-anchor="middle">setTimeout, I/O, events</text>
  <path class="dg-line" d="M368 60 H420" marker-end="url(#el)"/>
  <circle cx="480" cy="72" r="42" class="dg-fill" fill="none"/>
  <text class="dg-t" x="480" y="70" text-anchor="middle">Event</text><text class="dg-t" x="480" y="86" text-anchor="middle">loop</text>
  <path class="dg-line" d="M480 114 V140 H90 V130" marker-end="url(#el)"/>
  <text class="dg-s" x="290" y="156" text-anchor="middle">pushes the next callback onto the stack when it is empty</text>
  <defs><marker id="el" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
</figure>
<pre><code>console.log('1');
setTimeout(() =&gt; console.log('2'), 0);          // macrotask
Promise.resolve().then(() =&gt; console.log('3')); // microtask
queueMicrotask(() =&gt; console.log('4'));
console.log('5');

// Output: 1, 5, 3, 4, 2</code></pre>
<p>When the current code finishes, the event loop runs <strong>every waiting microtask</strong> before it takes even one macrotask. Promise callbacks are microtasks, and <code>setTimeout</code> is a macrotask, so <code>setTimeout(fn, 0)</code> always runs after every waiting promise callback.</p>
<p><strong>What this means in practice:</strong> a long loop of ordinary code blocks everything (drawing the page, clicks, timers), because nothing else can run until it finishes. And a chain of microtasks that keeps scheduling more microtasks starves the macrotasks completely and freezes the page. That is why heavy work belongs in a Web Worker, or must be split into pieces with <code>setTimeout</code>/<code>scheduler.yield()</code>.</p>`
},
{
  q: "Explain closures with a practical example",
  level: "beginner", hot: true, tags: ["javascript"],
  a: `<p>A closure is a function bundled with the variables that were around when it was created. It keeps access to those variables even after the outer function has finished.</p>
<pre><code>function createCounter() {
  let count = 0;                       // private — not reachable from outside
  return {
    increment: () =&gt; ++count,
    get value() { return count; }
  };
}
const c = createCounter();
c.increment(); c.increment();
c.value;        // 2
c.count;        // undefined — genuinely encapsulated</code></pre>
<pre><code>// Practical: debounce — the timer id is captured in the closure
function debounce(fn, delay = 300) {
  let timer;                                   // persists across calls
  return (...args) =&gt; {
    clearTimeout(timer);
    timer = setTimeout(() =&gt; fn(...args), delay);
  };
}

// The classic loop bug — and why 'let' fixes it
for (var i = 0; i &lt; 3; i++) setTimeout(() =&gt; console.log(i), 0);   // 3, 3, 3
for (let i = 0; i &lt; 3; i++) setTimeout(() =&gt; console.log(i), 0);   // 0, 1, 2</code></pre>
<p><strong>Why the <code>var</code> version prints 3, 3, 3:</strong> <code>var</code> belongs to the whole function, so all three callbacks share the <em>same</em> variable, and it is 3 by the time they run. <code>let</code> belongs to the block, so each loop round gets its own fresh copy.</p>
<p><strong>Where closures show up in real code:</strong> keeping module data private, React hooks (the setter from <code>useState</code> holds on to its component), event handlers, memo caches, currying, and every callback that uses variables from around it. The related trap, a callback holding on to an old value, is the "stale closure" bug in React.</p>`
},
{
  q: "What is the difference between var, let and const?",
  level: "beginner", hot: true, tags: ["javascript"],
  a: `<table>
<tr><th></th><th><code>var</code></th><th><code>let</code></th><th><code>const</code></th></tr>
<tr><td>Scope</td><td>Function</td><td>Block</td><td>Block</td></tr>
<tr><td>Hoisted</td><td>Yes, initialised to <code>undefined</code></td><td>Yes, but in the temporal dead zone</td><td>Same</td></tr>
<tr><td>Redeclare in same scope</td><td>Allowed</td><td>Error</td><td>Error</td></tr>
<tr><td>Reassign</td><td>Yes</td><td>Yes</td><td><strong>No</strong></td></tr>
<tr><td>Attaches to <code>window</code></td><td>Yes (at top level)</td><td>No</td><td>No</td></tr>
</table>
<pre><code>console.log(a);   // undefined — hoisted
var a = 1;

console.log(b);   // ✘ ReferenceError: Cannot access 'b' before initialization (TDZ)
let b = 1;

const o = { x: 1 };
o.x = 2;          // ✔ allowed — const freezes the BINDING, not the object
o = {};           // ✘ TypeError</code></pre>
<p><strong>Rule of thumb:</strong> use <code>const</code> by default, <code>let</code> when you really need to reassign, and never <code>var</code> in new code. Defaulting to <code>const</code> makes every reassignment stand out in code review, which catches a surprising number of bugs.</p>
<p>The <strong>temporal dead zone</strong> is worth naming. <code>let</code> and <code>const</code> <em>are</em> hoisted, but using them before their declaration throws an error instead of quietly giving <code>undefined</code>. That turns a sneaky bug into a clear error.</p>`
},
{
  q: "How does 'this' work in JavaScript?",
  level: "advanced", hot: true, tags: ["javascript", "gotcha"],
  a: `<p><code>this</code> depends on <strong>how a function is called</strong>, not where it was written. The one exception is arrow functions.</p>
<pre><code>// 1. Method call — 'this' is the object before the dot
obj.method();                  // this === obj

// 2. Plain function call — undefined in strict mode, globalThis otherwise
const fn = obj.method;
fn();                          // this === undefined  &lt;-- the classic bug

// 3. Explicit binding
fn.call(obj, a, b);
fn.apply(obj, [a, b]);
const bound = fn.bind(obj);    // permanently bound

// 4. Constructor — 'this' is the new object
new Person();

// 5. Arrow function — inherits 'this' LEXICALLY, from where it was written
class Timer {
  count = 0;
  start() {
    setInterval(() =&gt; { this.count++; }, 1000);   // ✔ 'this' is the Timer
    setInterval(function () { this.count++; }, 1000); // ✘ 'this' is undefined
  }
}</code></pre>
<p><strong>Losing <code>this</code></strong> is how this question shows up in practice. When you pass a method as a callback, it gets separated from its object:</p>
<pre><code>button.addEventListener('click', this.handleClick);          // ✘ 'this' lost
button.addEventListener('click', this.handleClick.bind(this)); // ✔
button.addEventListener('click', (e) =&gt; this.handleClick(e));  // ✔ arrow
handleClick = (e) =&gt; { ... };                                  // ✔ class field arrow</code></pre>
<p><strong>Arrow functions cannot</strong> be used as constructors, do not have their own <code>arguments</code>, and cannot be object methods that need <code>this</code> to mean the object. That last one catches people out: <code>{ name: 'x', greet: () =&gt; this.name }</code> does not work.</p>`
},
{
  q: "What are promises, async/await, and how do you handle errors?",
  level: "beginner", hot: true, tags: ["javascript", "async"],
  a: `<pre><code>// async/await — syntactic sugar over promises, far more readable
async function loadOrder(id) {
  try {
    const res = await fetch(\`/api/orders/\${id}\`);
    if (!res.ok) throw new ApiError(res.status);        // fetch does NOT reject on 4xx/5xx
    return await res.json();
  } catch (err) {
    logger.error('failed to load order', { id, err });
    throw err;                                          // rethrow — do not swallow
  } finally {
    setLoading(false);
  }
}</code></pre>
<pre><code>// Combinators — know all four
await Promise.all([a, b, c]);        // all succeed, or reject on the FIRST failure
await Promise.allSettled([a, b, c]); // never rejects; array of {status, value|reason}
await Promise.race([req, timeout]);  // first to SETTLE (resolve or reject)
await Promise.any([a, b, c]);        // first to SUCCEED; rejects only if all fail

// The most common performance mistake: sequential awaits in a loop
for (const id of ids) results.push(await fetchOne(id));      // ✘ N round trips, serial
const results = await Promise.all(ids.map(fetchOne));        // ✔ concurrent</code></pre>
<p><strong>Points worth making:</strong></p>
<ul>
<li><code>fetch</code> only rejects when the network fails. A 500 response still resolves, so you must check <code>res.ok</code> yourself.</li>
<li><code>Promise.all</code> rejects on the first failure, but the other promises keep running. Use <code>allSettled</code> when you want every result no matter what.</li>
<li>In modern Node versions, a promise rejection nobody handles crashes the process by default, so always attach a handler.</li>
<li><code>await</code> inside a loop runs one thing at a time. If the operations do not depend on each other, map them to promises and use <code>Promise.all</code>. If order matters or you need to limit how many run at once, use a small pool.</li>
</ul>`
},
{
  q: "What are the key ES6+ features you use daily?",
  level: "beginner", tags: ["javascript"],
  a: `<pre><code>// Destructuring with defaults and renaming
const { total, status = 'PENDING', customer: { name } = {} } = order;
const [first, ...rest] = items;

// Spread and rest
const updated = { ...order, status: 'PAID' };            // shallow copy + override
const merged = [...a, ...b];
function sum(...nums) { return nums.reduce((a, b) =&gt; a + b, 0); }

// Optional chaining and nullish coalescing
const city = order?.customer?.address?.city ?? 'unknown';
obj.method?.();                                          // call only if it exists
count ??= 0;                                             // assign only if null/undefined

// Template literals
const url = \`/api/orders/\${id}?status=\${status}\`;

// Modules
import { formatMoney } from './money';
export default OrderService;

// Useful built-ins
Object.entries(obj).map(([k, v]) =&gt; ...);
Object.fromEntries(pairs);
Object.groupBy(orders, o =&gt; o.status);      // ES2024
array.at(-1);                                // last element
array.flatMap(o =&gt; o.items);
structuredClone(obj);                        // real deep clone, handles Dates/Maps</code></pre>
<p><strong>The difference worth pointing out:</strong> <code>??</code> is not the same as <code>||</code>. <code>||</code> falls back on any falsy value, so <code>count || 10</code> gives 10 when count is <code>0</code>, which is a real bug. <code>??</code> only falls back on <code>null</code> and <code>undefined</code>, which is almost always what you meant.</p>
<p>Also note that spread only makes a <em>shallow</em> copy, so nested objects are still shared. <code>structuredClone</code> is the modern way to make a deep copy, and it copes with Dates, Maps, Sets and circular references, which <code>JSON.parse(JSON.stringify(x))</code> breaks.</p>`
},
{
  q: "What is the difference between == and ===, and how does type coercion work?",
  level: "beginner", tags: ["javascript", "gotcha"],
  a: `<ul>
<li><code>===</code>: strict equality. No conversion happens, so values of different types are never equal.</li>
<li><code>==</code>: loose equality. It converts the values first, using rules that almost nobody remembers correctly.</li>
</ul>
<pre><code>0 == '0'            // true
0 == []             // true
'0' == []           // false      &lt;-- non-transitive, which is why == is banned
null == undefined   // true
null == 0           // false
NaN == NaN          // false — NaN is not equal to anything, including itself
[] == ![]           // true

Object.is(NaN, NaN)      // true — the correct way to test for NaN
Number.isNaN(value)      // safe check (unlike the global isNaN, which coerces)</code></pre>
<p><strong>Rule: always use <code>===</code>.</strong> The one well-known exception is <code>x == null</code>, which handily checks for both <code>null</code> and <code>undefined</code>, though many teams ban even that to stay consistent. Turn on the <code>eqeqeq</code> lint rule.</p>
<p><strong>Falsy values</strong> are worth memorising, because they cause real bugs: <code>false</code>, <code>0</code>, <code>-0</code>, <code>0n</code>, <code>''</code>, <code>null</code>, <code>undefined</code>, <code>NaN</code>. Everything else is truthy, <em>including</em> <code>[]</code>, <code>{}</code> and <code>'0'</code>, which is why <code>if (array)</code> never tells you whether an array has anything in it.</p>`
},
{
  q: "What are decorators and how are they used in Angular/NestJS?",
  level: "advanced", tags: ["typescript", "angular"],
  a: `<p>A decorator is a function that adds information to, or changes, a class, method, property or parameter. The older experimental decorators that Angular and NestJS use need <code>experimentalDecorators</code> and <code>emitDecoratorMetadata</code> turned on.</p>
<pre><code>// Angular — decorators supply the metadata the framework compiles against
@Component({ selector: 'app-order', template: '...' })
export class OrderComponent {
  @Input() order!: Order;
  @Output() cancelled = new EventEmitter&lt;string&gt;();
  @ViewChild('form') formRef!: ElementRef;
  constructor(@Inject(API_URL) private apiUrl: string) {}
}

// NestJS — very close to Spring's model, which makes it approachable for a Java developer
@Controller('orders')
export class OrderController {
  constructor(private readonly service: OrderService) {}

  @Get(':id')
  @UseGuards(AuthGuard)
  findOne(@Param('id') id: string): Promise&lt;OrderDto&gt; {
    return this.service.findOne(id);
  }
}

// Writing your own method decorator
function LogTime(target: any, key: string, descriptor: PropertyDescriptor) {
  const original = descriptor.value;
  descriptor.value = function (...args: any[]) {
    const start = performance.now();
    const result = original.apply(this, args);
    console.log(\`\${key} took \${performance.now() - start}ms\`);
    return result;
  };
  return descriptor;
}</code></pre>
<p><strong>Note:</strong> standard decorators reached Stage 3 at TC39 and TypeScript 5 supports them, but their syntax and behaviour differ from the older experimental ones, and Angular and NestJS still use the older kind. If you come from Java, think of them as annotations plus a little AOP, which is a handy way to explain them.</p>`
}
]);
