registerTopic("react", [
{
  q: "What is React and what is the virtual DOM?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<p>React is a library for building user interfaces out of components that fit together. You describe <em>what</em> the UI should look like for a given state, and React works out the DOM changes needed to get there.</p>
<p><strong>The virtual DOM</strong> is a lightweight JavaScript copy of the UI tree. When state changes, React builds a new tree, <strong>compares</strong> it with the previous one (this is called reconciliation), and makes the smallest set of real DOM changes.</p>
<pre><code>// You write this — declarative
function OrderList({ orders }) {
  return (
    &lt;ul&gt;
      {orders.map(o =&gt; &lt;li key={o.id}&gt;{o.reference}&lt;/li&gt;)}
    &lt;/ul&gt;
  );
}
// React works out that only item 3's text changed, and updates one text node.</code></pre>
<p><strong>Why it matters:</strong> changing the DOM directly is slow, and code that spells out <em>how</em> to update the page step by step is where bugs live. Batching changes and applying only the difference is both faster and much easier to think about.</p>
<p><strong>An honest point worth adding:</strong> the virtual DOM is not automatically faster than well-written hand-made DOM code. Svelte and SolidJS skip it completely and are faster. Its real value is the <em>way of programming</em> it gives you: you stop thinking about transitions and only describe states.</p>`
},
{
  q: "What are the rules of hooks and why do they exist?",
  level: "beginner", hot: true, tags: ["hooks"],
  a: `<p><strong>Two rules:</strong></p>
<ol>
<li><strong>Only call hooks at the top level</strong>: never inside conditions, loops or nested functions.</li>
<li><strong>Only call hooks from React function components or custom hooks.</strong></li>
</ol>
<pre><code>// ✘ BREAKS — the hook order changes between renders
function Bad({ show }) {
  if (show) { const [x, setX] = useState(0); }   // conditional hook
}

// ✔ Correct
function Good({ show }) {
  const [x, setX] = useState(0);
  if (!show) return null;
}</code></pre>
<p><strong>Why:</strong> React stores each component's hook state in an <em>ordered list</em>, not by name. It depends completely on hooks being called in the same order on every render. Skip one inside a condition, and every hook after it reads the wrong slot. You silently get another hook's state.</p>
<p><strong>Custom hooks</strong> are just functions whose names start with <code>use</code> and that call other hooks. They are the way to share stateful logic, replacing the old higher-order component and render-prop patterns:</p>
<pre><code>function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() =&gt; {
    const t = setTimeout(() =&gt; setDebounced(value), delay);
    return () =&gt; clearTimeout(t);        // cleanup — cancels the previous timer
  }, [value, delay]);
  return debounced;
}</code></pre>
<p>Enforce the rules with the <code>eslint-plugin-react-hooks</code> lint rule. Mention it, because it catches these mistakes automatically.</p>`
},
{
  q: "Explain useState, useEffect and useRef",
  level: "beginner", hot: true, tags: ["hooks"],
  a: `<pre><code>// useState — local state; setting it triggers a re-render
const [count, setCount] = useState(0);
setCount(c =&gt; c + 1);            // functional update — use when based on the previous value
const [state] = useState(() =&gt; expensiveInit());   // lazy initialiser, runs once

// useEffect — synchronise with something OUTSIDE React
useEffect(() =&gt; {
  const controller = new AbortController();
  fetch(\`/api/orders/\${id}\`, { signal: controller.signal })
    .then(r =&gt; r.json())
    .then(setOrder)
    .catch(e =&gt; { if (e.name !== 'AbortError') setError(e); });

  return () =&gt; controller.abort();      // CLEANUP — runs before the next effect and on unmount
}, [id]);                                // dependency array

// useRef — a mutable box that does NOT trigger re-renders
const inputRef = useRef(null);           // DOM access
const renderCount = useRef(0);           // instance variable across renders
renderCount.current++;                   // changing .current re-renders nothing</code></pre>
<table>
<tr><th>Dependency array</th><th>Effect runs</th></tr>
<tr><td>omitted</td><td>After <em>every</em> render, usually a bug</td></tr>
<tr><td><code>[]</code></td><td>Once after mount (plus cleanup on unmount)</td></tr>
<tr><td><code>[a, b]</code></td><td>On mount and whenever <code>a</code> or <code>b</code> changes by <code>Object.is</code></td></tr>
</table>
<p><strong>The most important modern advice:</strong> <code>useEffect</code> is for <em>keeping in sync with things outside React</em>: subscriptions, timers, DOM APIs, analytics. It is <strong>not</strong> for transforming data (work it out during render), not for reacting to user events (do that in the handler), and more and more not for fetching data either (use a framework loader or TanStack Query, which handle caching, races and errors properly).</p>`
},
{
  q: "What is the dependency array and what goes wrong with it?",
  level: "advanced", hot: true, tags: ["hooks", "gotcha"],
  a: `<pre><code>// ✘ Infinite loop: the object is recreated every render, so the effect reruns forever
const filters = { status: 'PAID' };
useEffect(() =&gt; { fetchOrders(filters); }, [filters]);

// ✔ Fix 1 — depend on primitives
useEffect(() =&gt; { fetchOrders({ status }); }, [status]);
// ✔ Fix 2 — memoise the object
const filters = useMemo(() =&gt; ({ status }), [status]);

// ✘ Stale closure: the effect captured count === 0 forever
useEffect(() =&gt; {
  const id = setInterval(() =&gt; setCount(count + 1), 1000);   // always 0 + 1
  return () =&gt; clearInterval(id);
}, []);

// ✔ Functional update — no dependency on count at all
useEffect(() =&gt; {
  const id = setInterval(() =&gt; setCount(c =&gt; c + 1), 1000);
  return () =&gt; clearInterval(id);
}, []);</code></pre>
<p><strong>The two ways this goes wrong:</strong></p>
<ul>
<li><strong>Missing dependencies → stale closures.</strong> The effect captured old values and quietly keeps using them forever. You cannot see the bug until someone notices a wrong number.</li>
<li><strong>Dependencies that change every time → infinite loops.</strong> Objects, arrays and functions are created fresh on every render, so a dependency on one is always "different".</li>
</ul>
<p><strong>Advice:</strong> never switch off the <code>exhaustive-deps</code> lint rule to "fix" a loop, because that hides the real problem. Instead, remove the need for the dependency: use functional state updates, move the function inside the effect, memoise with <code>useCallback</code>/<code>useMemo</code>, or move the value out of the component completely if it never changes.</p>
<p>Note that React 19's compiler memoises much of this for you, which will reduce (but not remove) the need to manage dependencies by hand.</p>`
},
{
  q: "What is reconciliation and why do list keys matter?",
  level: "advanced", hot: true, tags: ["internals", "performance"],
  a: `<p>Reconciliation is React's comparing algorithm. To keep it O(n) instead of O(n³), it makes two assumptions:</p>
<ol>
<li><strong>Different element types give different trees.</strong> If a <code>&lt;div&gt;</code> becomes a <code>&lt;span&gt;</code>, React throws away the whole subtree and rebuilds it, losing all of its state.</li>
<li><strong>Keys tell React which items are the same from one render to the next.</strong></li>
</ol>
<pre><code>// ✘ Index as key — breaks on insert, delete or reorder
{items.map((item, i) =&gt; &lt;Row key={i} item={item} /&gt;)}

// ✔ Stable, unique identity
{items.map(item =&gt; &lt;Row key={item.id} item={item} /&gt;)}</code></pre>
<p><strong>Why index keys are a real bug, not a matter of style:</strong> insert an item at the top of the list and every index moves along by one. React thinks item 0's <em>content</em> changed, not that a new item appeared, so it reuses the existing DOM node and its component state. What you see is a ticked checkbox, a focused input or a half-finished edit attached to the wrong row. That is a really confusing bug to track down.</p>
<p><strong>Keys are also a tool:</strong> changing a component's <code>key</code> on purpose makes React unmount it and mount it again, which resets all its state. That is the usual way to reset a form when the selected record changes:</p>
<pre><code>&lt;EditForm key={selectedId} record={record} /&gt;   // fresh state per record</code></pre>
<p>Also worth mentioning: keys only need to be unique among <em>siblings</em>, not across the whole app, and they are never passed to the component as a prop.</p>`
},
{
  q: "useMemo, useCallback and React.memo. When should you actually use them?",
  level: "advanced", hot: true, tags: ["performance"],
  a: `<pre><code>// React.memo — skip re-render if props are shallowly equal
const Row = React.memo(function Row({ item, onSelect }) { ... });

// useCallback — stable function identity across renders
const onSelect = useCallback((id) =&gt; setSelected(id), []);

// useMemo — cache an expensive computation
const sorted = useMemo(
  () =&gt; items.slice().sort((a, b) =&gt; b.total - a.total),
  [items]
);</code></pre>
<p><strong>The key point most candidates miss:</strong> <code>React.memo</code> does nothing if you pass a new object or function on every render. That is <em>why</em> <code>useCallback</code> and <code>useMemo</code> exist: they keep the same reference from render to render so memoisation can work. They are not mainly about making a calculation faster.</p>
<pre><code>// React.memo does nothing here — the arrow function is new every render
&lt;Row item={item} onSelect={(id) =&gt; setSelected(id)} /&gt;</code></pre>
<p><strong>When to use them:</strong></p>
<ul>
<li>A calculation that really is expensive (sorting thousands of rows, parsing).</li>
<li>A value used as a dependency of an effect, where a new value each time would cause loops.</li>
<li>A prop passed to a memoised child that renders often.</li>
</ul>
<p><strong>When not to:</strong> everywhere, by default. Memoisation is not free: it uses memory, adds a comparison on every render, and clutters the code. Memoising too early often makes an app <em>slower</em>, and always makes it harder to read. Profile with React DevTools first, and memoise the component that actually shows up.</p>
<p><strong>Worth mentioning:</strong> the React Compiler (React 19) memoises for you, which is expected to make most hand-written <code>useMemo</code>/<code>useCallback</code> unnecessary. Saying so shows you are up to date.</p>`
},
{
  q: "How do you manage state in React: local, context, or a library?",
  level: "advanced", hot: true, tags: ["state", "architecture"],
  a: `<ol>
<li><strong><code>useState</code> / <code>useReducer</code></strong>: state that belongs to one component. Most state belongs here. Use <code>useReducer</code> when the next state depends on the previous one in complicated ways, or several values change together.</li>
<li><strong>Lift state up</strong>: move it to the nearest shared parent when sibling components need it.</li>
<li><strong>Context</strong>: for values that really are global and <em>rarely change</em>: theme, current user, language, feature flags.</li>
<li><strong>A state library</strong> (Zustand (minimal), Redux Toolkit (structured, great devtools), Jotai/Recoil (atom-based)) when many components far apart share state that changes often.</li>
<li><strong>Server state is different</strong>: use TanStack Query or SWR. This is the most valuable distinction to make.</li>
</ol>
<pre><code>// Context has a real performance caveat: EVERY consumer re-renders when the value changes
const value = useMemo(() =&gt; ({ user, login, logout }), [user]);   // memoise the value
return &lt;AuthContext.Provider value={value}&gt;{children}&lt;/AuthContext.Provider&gt;;
// and split contexts so a fast-changing value does not re-render theme consumers</code></pre>
<blockquote><p>Most "state management" problems are really <em>server cache</em> problems. Data fetched from an API is not application state. It is a cache of someone else's state, and it needs duplicate requests merged, background refreshing, a sense of when it is stale, and a way to throw it away. Redux was never designed for that; TanStack Query is. Separating the two usually removes 80% of a Redux store.</p></blockquote>`
},
{
  q: "What is the difference between controlled and uncontrolled components?",
  level: "beginner", tags: ["forms"],
  a: `<pre><code>// Controlled — React state is the single source of truth
function ControlledInput() {
  const [value, setValue] = useState('');
  return &lt;input value={value} onChange={e =&gt; setValue(e.target.value)} /&gt;;
}

// Uncontrolled — the DOM holds the value; read it when you need it
function UncontrolledInput() {
  const ref = useRef(null);
  const submit = () =&gt; console.log(ref.current.value);
  return &lt;input ref={ref} defaultValue="" /&gt;;
}</code></pre>
<table>
<tr><th></th><th>Controlled</th><th>Uncontrolled</th></tr>
<tr><td>Source of truth</td><td>React state</td><td>The DOM</td></tr>
<tr><td>Validation as you type</td><td>Easy</td><td>Awkward</td></tr>
<tr><td>Conditional formatting/masking</td><td>Easy</td><td>Hard</td></tr>
<tr><td>Re-renders</td><td>On every keystroke</td><td>None</td></tr>
<tr><td>File inputs</td><td>Not possible</td><td>Required</td></tr>
</table>
<p><strong>Default to controlled</strong>: it makes the form's state explicit and easy to test. Use uncontrolled when speed matters on a very large form (re-rendering 60 fields on every keystroke is noticeable), or for file inputs, which are always uncontrolled.</p>
<p><strong>The common bug to mention:</strong> switching between the two gives React's "A component is changing an uncontrolled input to be controlled" warning. It happens when <code>value</code> starts as <code>undefined</code>. Always start it as <code>''</code>, never <code>undefined</code> or <code>null</code>.</p>
<p>In practice, libraries like React Hook Form use the uncontrolled approach on purpose for speed, while still giving you validation and typed values.</p>`
},
{
  q: "How do you fetch data in React properly?",
  level: "advanced", hot: true, tags: ["data-fetching"],
  a: `<pre><code>// The naive useEffect version — and everything wrong with it
useEffect(() =&gt; {
  fetch(\`/api/orders/\${id}\`).then(r =&gt; r.json()).then(setData);
}, [id]);
// Missing: loading state, error handling, race conditions (a slow earlier request can
// resolve last and overwrite newer data), cleanup, caching, refetch on focus, retries.

// Minimum correct version with plain hooks
useEffect(() =&gt; {
  const controller = new AbortController();
  setLoading(true);
  fetch(\`/api/orders/\${id}\`, { signal: controller.signal })
    .then(r =&gt; { if (!r.ok) throw new Error(r.statusText); return r.json(); })
    .then(setData)
    .catch(e =&gt; { if (e.name !== 'AbortError') setError(e); })
    .finally(() =&gt; setLoading(false));
  return () =&gt; controller.abort();      // cancels on unmount AND when id changes
}, [id]);

// What you should actually use
const { data, isLoading, error, refetch } = useQuery({
  queryKey: ['order', id],
  queryFn: () =&gt; api.getOrder(id),
  staleTime: 30_000,
  retry: 2,
});</code></pre>
<p>Fetching by hand in <code>useEffect</code> is a well-known source of bugs: race conditions, missing cleanup, the same request repeated by several components, and no cache. <strong>TanStack Query</strong> (or SWR) solves all of that: it merges duplicate requests, caches with a staleness time you choose, refreshes in the background, retries with backoff, and handles optimistic updates and pagination.</p>
<p>Inside a framework (Next.js, React Router v7, Remix), loading data moves to <strong>server components or route loaders</strong>, which fetch before rendering and avoid chains of requests in the browser altogether. This is worth naming as the direction the ecosystem is heading.</p>`
},
{
  q: "What are React Server Components and what changed in React 19?",
  level: "advanced", tags: ["modern", "react19"],
  a: `<p><strong>Server Components</strong> render on the server, never send their JavaScript to the browser, and can read the database or filesystem directly. Client Components (marked <code>'use client'</code>) hydrate in the browser and handle interaction.</p>
<pre><code>// Server Component — the default in Next.js App Router. No bundle cost.
async function OrderPage({ params }) {
  const order = await db.order.findUnique({ where: { id: params.id } });  // direct DB access
  return &lt;&gt;&lt;OrderDetails order={order} /&gt;&lt;CancelButton id={order.id} /&gt;&lt;/&gt;;
}

'use client';                                    // this one needs interactivity
function CancelButton({ id }) {
  const [pending, startTransition] = useTransition();
  return &lt;button onClick={() =&gt; startTransition(() =&gt; cancelOrder(id))}&gt;Cancel&lt;/button&gt;;
}</code></pre>
<p><strong>What you gain:</strong> less JavaScript sent to the browser (a markdown renderer or date library used only on the server is never sent), no chain of requests between browser and server, and secrets stay on the server. <strong>What you give up:</strong> no state, effects or browser APIs in server components, and a really new way of thinking about where code runs.</p>
<p><strong>React 19 additions worth naming:</strong></p>
<ul>
<li><strong>Actions</strong>: async functions inside transitions, with pending, error and optimistic state built in; <code>useActionState</code>, <code>useFormStatus</code>, <code>useOptimistic</code>.</li>
<li><strong><code>use()</code></strong>: read a promise or context inside a condition, working together with Suspense.</li>
<li><strong>The React Compiler</strong>: automatic memoisation, which removes most hand-written <code>useMemo</code>/<code>useCallback</code>.</li>
<li><strong>Ref as a prop</strong>: <code>forwardRef</code> is no longer needed.</li>
<li>Built-in support for document metadata, stylesheets and async scripts inside components.</li>
</ul>`
},
{
  q: "How do you optimise React performance?",
  level: "advanced", hot: true, tags: ["performance"],
  a: `<ol>
<li><strong>Profile first.</strong> The React DevTools Profiler shows which components re-render and why. Optimising without it is guesswork.</li>
<li><strong>Fix the reason for the re-renders</strong>: usually state that lives too high up the tree. Moving state <em>down</em> to the component that needs it is often a bigger win than any memoisation.</li>
<li><strong>Stable keys</strong> in lists; never the index for lists that change.</li>
<li><strong><code>React.memo</code> + <code>useCallback</code>/<code>useMemo</code></strong> for expensive children, but only where you have measured a problem.</li>
<li><strong>Code splitting</strong>: <code>React.lazy</code> + <code>Suspense</code> per route, so the first download is small.</li>
<li><strong>Virtualise long lists</strong>: <code>react-window</code> / TanStack Virtual only renders the rows you can see.</li>
<li><strong>Debounce expensive handlers</strong>: search boxes, resize, scroll.</li>
<li><strong>Split contexts</strong>, so a value that changes often does not re-render everything that uses a stable one.</li>
<li><strong><code>useTransition</code> / <code>useDeferredValue</code></strong> to keep typing smooth while an expensive list filters in the background.</li>
<li><strong>Trim the bundle</strong>: analyse it, avoid importing a whole library for one function, and use modern image formats with lazy loading.</li>
</ol>
<pre><code>const Reports = React.lazy(() =&gt; import('./Reports'));

&lt;Suspense fallback={&lt;Spinner /&gt;}&gt;
  &lt;Reports /&gt;
&lt;/Suspense&gt;

// Keep the input responsive while a big list re-filters
const deferredQuery = useDeferredValue(query);
const results = useMemo(() =&gt; filter(items, deferredQuery), [items, deferredQuery]);</code></pre>
<p>Most React performance problems come down to "too many components re-rendering too often", and the cheapest fix is usually reorganising state, not adding memoisation.</p>`
},
{
  q: "What is prop drilling and how do you avoid it?",
  level: "beginner", tags: ["patterns"],
  a: `<p><strong>Prop drilling</strong> means passing a prop through several components in the middle that do not use it, just so it reaches a child deep down. It ties unrelated components to data they do not care about, and makes refactoring painful.</p>
<pre><code>// Drilling: App -&gt; Layout -&gt; Sidebar -&gt; UserMenu, only UserMenu uses 'user'
&lt;Layout user={user}&gt;&lt;Sidebar user={user}&gt;&lt;UserMenu user={user} /&gt;&lt;/Sidebar&gt;&lt;/Layout&gt;</code></pre>
<p><strong>Solutions, ordered by how often they are the right answer:</strong></p>
<ol>
<li><strong>Component composition</strong>: pass elements as <code>children</code> instead of passing data. This is the underrated fix, and it needs no library:
<pre><code>&lt;Layout sidebar={&lt;Sidebar&gt;&lt;UserMenu user={user} /&gt;&lt;/Sidebar&gt;}&gt;
  &lt;Content /&gt;
&lt;/Layout&gt;
// Layout no longer knows about 'user' at all</code></pre></li>
<li><strong>Context</strong>: for values that really are used everywhere: current user, theme, language.</li>
<li><strong>A state library</strong> (Zustand, Redux, Jotai) when many components far apart read and write shared state.</li>
<li><strong>A server-cache library</strong>: with TanStack Query, any component can call <code>useQuery(['user'])</code> and get the cached value with no prop passing at all.</li>
</ol>
<p><strong>The point worth making:</strong> passing a prop down two or three levels is not a problem. It is explicit and easy to follow. Using context or Redux to avoid it swaps clarity for indirection. Fix it when it really hurts, not on principle.</p>`
},
{
  q: "How do you test React components?",
  level: "advanced", tags: ["testing"],
  a: `<pre><code>import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('shows an error when the order cannot be cancelled', async () =&gt; {
  const user = userEvent.setup();
  server.use(http.post('/api/orders/1/cancel', () =&gt; HttpResponse.error()));

  render(&lt;OrderCard order={sampleOrder} /&gt;);

  // Query the way a USER would — by role and accessible name
  await user.click(screen.getByRole('button', { name: /cancel order/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not cancel/i);
  expect(screen.getByRole('button', { name: /cancel order/i })).toBeEnabled();
});</code></pre>
<p><strong>The React Testing Library idea:</strong> "the more your tests resemble the way your software is used, the more confidence they give you." So:</p>
<ul>
<li><strong>Find elements by role, label and text</strong>, not by class name or component internals. This keeps tests working through refactors <em>and</em> doubles as an accessibility check, since an element with no accessible role is one a screen reader cannot find either.</li>
<li><strong>Never test implementation details</strong>: state variables, method names, whether a hook was called. Test what the user sees and can do.</li>
<li><strong>Use <code>userEvent</code> rather than <code>fireEvent</code></strong>: it plays out the whole interaction (focus, keydown, input, change) instead of sending one synthetic event.</li>
<li><strong>Mock the network, not your modules</strong>: <strong>MSW</strong> intercepts requests at the network layer, so you test your real fetching code against realistic responses, instead of stubbing your own API client.</li>
<li><strong><code>findBy*</code> for things that appear later</strong>, <code>getBy*</code> for things there right now, and <code>queryBy*</code> to check something is absent.</li>
</ul>
<p>Finish off with Playwright or Cypress for a handful of end-to-end journeys, and Storybook plus visual regression testing if the UI library is shared.</p>`
}
]);
