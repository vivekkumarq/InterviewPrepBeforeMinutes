appendTopic("react", [
{
  q: "What are custom hooks and how do you design them well?",
  level: "beginner", hot: true, tags: ["hooks", "design"],
  a: `<pre><code>// A custom hook is just a function starting with 'use' that calls other hooks
function useLocalStorage&lt;T&gt;(key: string, initial: T) {
  const [value, setValue] = useState&lt;T&gt;(() =&gt; {
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? (JSON.parse(stored) as T) : initial;
    } catch {
      return initial;                       // private mode, quota, corrupt JSON
    }
  });

  useEffect(() =&gt; {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }, [key, value]);

  return [value, setValue] as const;        // 'as const' preserves the tuple types
}

// Composition — a hook built from other hooks
function useDebouncedSearch(delay = 300) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, delay);
  const { data, isLoading } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () =&gt; api.search(debounced),
    enabled: debounced.length &gt;= 2,
  });
  return { query, setQuery, results: data ?? [], isLoading };
}</code></pre>
<p><strong>Design advice:</strong></p>
<ul>
<li><strong>Pull out behaviour, not markup.</strong> A custom hook shares <em>stateful logic</em>; a component shares UI. If you find yourself returning JSX from a hook, it should be a component.</li>
<li><strong>Return an object once you have more than two values</strong>: a tuple is fine for <code>[value, setValue]</code>, where the names are obvious, but a five-item tuple is unreadable where it is used.</li>
<li><strong>Keep them focused.</strong> <code>useAuth</code>, <code>useDebounce</code>, <code>usePagination</code>: one job each, so they combine well.</li>
<li><strong>Handle the failure cases inside</strong>: the <code>try/catch</code> above matters because <code>localStorage</code> throws in private browsing and when storage is full, and otherwise every user of the hook would have to remember that.</li>
</ul>
<p>Each component that calls a hook gets its <em>own</em> state: hooks share logic, not data. Two components calling <code>useLocalStorage('theme', 'dark')</code> have separate state and will not stay in sync. Sharing <em>state</em> needs Context or a store. This catches people out all the time.</p>`
},
{
  q: "How do you handle routing and data loading in React?",
  level: "advanced", tags: ["routing", "data"],
  a: `<pre><code>// React Router v6.4+ — loaders fetch BEFORE the component renders
const router = createBrowserRouter([
  {
    path: '/orders',
    element: &lt;OrdersLayout /&gt;,
    errorElement: &lt;RouteError /&gt;,                  // catches loader AND render errors
    children: [
      {
        path: ':id',
        element: &lt;OrderDetail /&gt;,
        loader: async ({ params, request }) =&gt; {
          const res = await fetch(\`/api/orders/\${params.id}\`, { signal: request.signal });
          if (res.status === 404) throw new Response('Not found', { status: 404 });
          return res.json();
        },
        action: async ({ request, params }) =&gt; {   // handles form submissions
          const form = await request.formData();
          return api.cancelOrder(params.id, form.get('reason'));
        },
      },
    ],
  },
]);

function OrderDetail() {
  const order = useLoaderData() as Order;         // already loaded — no loading state here
  const navigation = useNavigation();             // global pending state
  return &lt;div&gt;{navigation.state === 'loading' &amp;&amp; &lt;Spinner /&gt;}{order.reference}&lt;/div&gt;;
}</code></pre>
<p><strong>Why loaders are better than fetching in <code>useEffect</code>:</strong> the classic pattern renders the component <em>first</em> and only then starts the fetch. So nested components create a <strong>request waterfall</strong>: the parent renders and fetches, then renders the child, which fetches, and so on. Loaders start every fetch for a route in parallel before rendering anything, which removes the waterfall completely. The router also cancels requests when the user navigates away, using the request signal.</p>
<p><strong>Other routing essentials:</strong> split code per route with <code>React.lazy</code> so the first download stays small; use <code>errorElement</code> so a failed load shows a proper error instead of a blank page; and keep filter and pagination state in the URL (<code>useSearchParams</code>) so the page can be shared, bookmarked and refreshed without losing anything. That is a real improvement people often miss.</p>
<p><strong>Where things stand now:</strong> React Router v7 and the Next.js App Router both move data loading to the route or the server for this reason. Fetching in <code>useEffect</code> is now the fallback for cases the framework does not cover, not the default.</p>`
},
{
  q: "What is the difference between client-side, server-side and static rendering in React?",
  level: "advanced", tags: ["rendering", "nextjs"],
  a: `<table>
<tr><th></th><th>CSR</th><th>SSR</th><th>SSG</th><th>ISR</th></tr>
<tr><td>HTML generated</td><td>In the browser</td><td>Per request, on the server</td><td>At build time</td><td>At build, revalidated on a schedule</td></tr>
<tr><td>Time to first content</td><td>Slow: blank until JS loads</td><td>Fast</td><td>Fastest</td><td>Fastest</td></tr>
<tr><td>SEO</td><td>Poor without prerendering</td><td>Good</td><td>Good</td><td>Good</td></tr>
<tr><td>Server cost</td><td>None</td><td>Per request</td><td>None</td><td>Occasional</td></tr>
<tr><td>Data freshness</td><td>Live</td><td>Live</td><td>Stale until rebuild</td><td>Bounded staleness</td></tr>
<tr><td>Fits</td><td>Dashboards behind login</td><td>Personalised pages</td><td>Docs, marketing, blogs</td><td>Product catalogues</td></tr>
</table>
<pre><code>// Next.js App Router — the rendering mode follows from the fetch options
export default async function ProductPage({ params }) {
  const product = await fetch(\`\${API}/products/\${params.id}\`, {
    next: { revalidate: 3600 }            // ISR: regenerate at most hourly
    // cache: 'no-store'                  // SSR: fresh on every request
    // cache: 'force-cache'               // SSG: built once
  }).then(r =&gt; r.json());

  return &lt;ProductDetail product={product} /&gt;;     // a Server Component: zero JS shipped
}</code></pre>
<p>Ask two questions: does this page need to be found by search engines or appear fast on first load, and how fresh must the data be? A marketing page: SSG. A product page updated a few times a day: ISR. A personalised feed: SSR. An internal dashboard behind a login: CSR is perfectly fine, and simplest.</p>
<p>SSR is not free. Every request costs server CPU, you now have a server to scale and monitor, and your code must run in both places, with no <code>window</code> or <code>localStorage</code> during render. Teams often adopt SSR for a dashboard that nobody will ever Google, paying real complexity for no benefit.</p>
<p><strong>Streaming SSR</strong> is worth mentioning as the modern improvement: with Suspense boundaries, the server sends the page shell straight away and streams in slower sections as they become ready, so a slow API call delays one widget instead of the whole page.</p>`
},
{
  q: "How do you structure a large React application?",
  level: "advanced", tags: ["architecture"],
  a: `<pre><code>src/
├── app/                       # routing, providers, global setup
│   ├── router.tsx
│   └── providers.tsx
├── features/                  # one folder per business capability
│   ├── orders/
│   │   ├── api/               # queries and mutations — the ONLY place fetch lives
│   │   ├── components/        # feature-specific UI
│   │   ├── hooks/
│   │   ├── types.ts
│   │   └── index.ts           # the PUBLIC surface of this feature
│   └── checkout/
├── shared/                    # cross-feature, zero business logic
│   ├── ui/                    # Button, Modal, Table — design system
│   ├── hooks/                 # useDebounce, useLocalStorage
│   └── lib/                   # api client, formatters, validators
└── types/</code></pre>
<p><strong>The rules for organising it:</strong></p>
<ol>
<li><strong>Group by feature, not by file type.</strong> A <code>components/</code> folder with 300 files is impossible to find your way around, and a change to "orders" should touch one folder, not five.</li>
<li><strong>Features must not reach into each other's insides.</strong> Using another feature goes through that feature's <code>index.ts</code>, or through the shared layer. Enforce it with ESLint boundary rules, so breaking it fails the build instead of becoming a code-review comment:
<pre><code>'import/no-restricted-paths': ['error', { zones: [
  { target: './src/features/orders', from: './src/features/checkout' }
]}]</code></pre></li>
<li><strong>Shared code holds no business logic</strong>: if a "shared" component knows what an Order is, it belongs in a feature.</li>
<li><strong>Keep things together</strong>: tests, styles and stories sit next to the component they describe.</li>
<li><strong>Keep server state separate from client state</strong>: TanStack Query for the first, a small store or Context for the second. Mixing them up is the single most common cause of over-complicated React state.</li>
</ol>
<p><strong>The rule that scales best:</strong> you should be able to delete a feature. If removing <code>features/checkout/</code> breaks six unrelated files, the boundaries have leaked, and that is a much more useful test than any argument about folder names.</p>
<p>For really large codebases, mention an Nx or Turborepo monorepo with a package per feature and enforced dependency rules. It builds only the projects a change affects, so CI only tests what changed.</p>`
}
]);
