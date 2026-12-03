appendTopic("graphql", [
{
  q: "How do you handle file uploads and large payloads in GraphQL?",
  level: "advanced", tags: ["design", "integration"],
  a: `<p>GraphQL has no built-in binary type, because it is JSON over HTTP. There are three approaches, and the third is usually the right one.</p>
<pre><code># 1. The GraphQL multipart request spec — an Upload scalar
scalar Upload
type Mutation { uploadAvatar(file: Upload!): User! }
# The client sends multipart/form-data with an operations map.
# Works, but: no resumability, the file transits your GraphQL server,
# and it complicates caching, logging and request-size limits.

# 2. Base64 in a variable — never do this for real files
# +33% payload size, the whole file is buffered in memory as a string.

# 3. PRE-SIGNED URLS — the file never touches your API at all
type Mutation {
  requestUploadUrl(filename: String!, contentType: String!, sizeBytes: Int!): UploadTicket!
  confirmUpload(ticketId: ID!): Document!
}
type UploadTicket { ticketId: ID!, uploadUrl: String!, expiresAt: DateTime! }</code></pre>
<pre><code>// The flow with pre-signed URLs
1. mutation requestUploadUrl -&gt; server validates type/size, returns an S3 PUT URL (5 min TTL)
2. client PUTs the bytes DIRECTLY to S3 — no load on your service
3. mutation confirmUpload    -&gt; server verifies the object exists, records metadata</code></pre>
<p><strong>Why pre-signed URLs win:</strong> your GraphQL server never touches the bytes, so it needs no big request limits, no streaming support and no extra memory. Uploads scale with S3, not with how many pods you run. Resumable multipart upload is available. And a slow client on a mobile connection cannot tie up a request thread for two minutes.</p>
<p><strong>Security details that matter:</strong> check the content type and size <em>before</em> handing out the URL, and put them in the signed policy so the client cannot upload something else. Give the URL a short expiry. Generate your own object key instead of trusting the filename (path traversal). And check that the object really exists in the confirm step, because a client can ask for a URL and never use it.</p>
<p><strong>For large <em>responses</em></strong>, mention the <code>@defer</code> and <code>@stream</code> directives. The server sends the fast fields straight away and streams slower or bigger sections afterwards, so one heavy field does not hold up the whole response.</p>`
},
{
  q: "What is DataLoader batching versus caching, and what are its limits?",
  level: "advanced", tags: ["performance", "dataloader"],
  a: `<p>DataLoader does two separate things, and mixing them up causes bugs.</p>
<ul>
<li><strong>Batching</strong>: it collects all the keys asked for during one event-loop tick and makes a single call. This is what solves N+1.</li>
<li><strong>Caching</strong>: it remembers results by key <em>within one request</em>, so asking for customer 5 three times in one query hits the data source only once.</li>
</ul>
<pre><code>@Bean
public BatchLoaderRegistry.Registration&lt;String, Customer&gt; customerLoader(
        BatchLoaderRegistry registry, CustomerService service) {

    return registry.forTypePair(String.class, Customer.class)
        .registerMappedBatchLoader((ids, env) -&gt;
            Mono.fromCallable(() -&gt; {
                var found = service.findAllById(ids);              // ONE query for all ids
                return found.stream().collect(toMap(Customer::getId, identity()));
            }).subscribeOn(Schedulers.boundedElastic()));
}</code></pre>
<p><strong>The three limits worth knowing:</strong></p>
<ol>
<li><strong>The cache must be per request, never shared.</strong> A shared cache would serve one user's data to another and return old values. Spring for GraphQL gives each request its own by default, so do not "optimise" that away.</li>
<li><strong>A batch loader must handle missing keys.</strong> If you ask for 100 ids and only 97 exist, a <em>list</em>-based loader that returns 97 items lines every result up with the wrong key. Use the <em>mapped</em> version (key to value), so missing keys correctly come back as null.</li>
<li><strong>Batching only works within one tick.</strong> If a resolver waits for something before calling <code>loader.load()</code>, the batch window has already closed and you are back to N calls. This is the sneaky failure: the code looks right and the query count quietly goes up.</li>
</ol>
<pre><code>// ✘ The await breaks batching — each resolver dispatches its own batch
const config = await fetchConfig();
return loader.load(order.customerId);

// ✔ Load first, then combine
const customer = loader.load(order.customerId);
return Promise.all([customer, fetchConfig()]).then(([c, cfg]) =&gt; enrich(c, cfg));</code></pre>
<p><strong>How to check it works:</strong> check query counts in tests. Fetching 100 orders with their customers should run 2 queries. A test that fails when it becomes 101 is the only reliable way to stop this breaking again.</p>`
},
{
  q: "How do you design mutations well in GraphQL?",
  level: "advanced", hot: true, tags: ["schema", "design"],
  a: `<pre><code># ✘ Poor: primitive arguments, no room to evolve, unclear failure
type Mutation {
  updateOrder(id: ID!, status: String, total: Float): Order
}

# ✔ Better: a single input type, a payload type, and typed errors
type Mutation {
  cancelOrder(input: CancelOrderInput!): CancelOrderPayload!
}

input CancelOrderInput {
  orderId: ID!
  reason: CancellationReason!
  clientMutationId: String        # echoed back — lets clients correlate responses
}

type CancelOrderPayload {
  order: Order                     # nullable: absent on failure
  errors: [CancelOrderError!]!     # EXPECTED business failures, typed
  clientMutationId: String
}

union CancelOrderError = OrderAlreadyShippedError | RefundFailedError | NotAuthorizedError

type OrderAlreadyShippedError { message: String!, shippedAt: DateTime! }</code></pre>
<p><strong>The four conventions, and why each one exists:</strong></p>
<ol>
<li><strong>A single <code>input</code> type</strong>: adding a field does not break anything, and clients can pass one whole variable object instead of reshaping their query.</li>
<li><strong>A payload type of its own</strong>: you can add fields later (an updated related entity, a new count) without changing the mutation's signature.</li>
<li><strong>Typed errors in the payload, not in the top-level <code>errors</code> array.</strong> This is the most valuable convention. Expected business failures ("already shipped") become part of the schema, so clients handle them in a type-safe way and cannot forget a case. Keep the top-level errors array for things that really are exceptional, like a resolver crashing.</li>
<li><strong>Name mutations after the business action</strong>: <code>cancelOrder</code>, <code>applyDiscount</code>, not <code>updateOrder</code>. A general update mutation cannot say which changes are allowed, and it pushes the state machine into the client.</li>
</ol>
<p><strong>Two more points:</strong> when several mutations appear in one document, they run <strong>one after another</strong> (queries run in parallel). But GraphQL has no idea of transactions: if the second fails, the first is not rolled back, so multi-step operations belong in a single mutation backed by one database transaction. And return the changed entity in the payload, so clients can update their normalised cache without another query.</p>`
},
{
  q: "How do you migrate an existing REST API to GraphQL incrementally?",
  level: "advanced", tags: ["migration", "architecture"],
  a: `<p>Rewriting everything at once is the wrong approach here. The step-by-step way is the strangler fig pattern, with GraphQL at the edge.</p>
<ol>
<li><strong>Add GraphQL next to REST</strong>: the same application, with a new <code>/graphql</code> endpoint. Nothing that exists changes, and REST keeps serving every current consumer.</li>
<li><strong>Start with one valuable read path</strong>: usually a screen that currently makes four or five REST calls, because the gain shows up straight away in latency and payload size.</li>
<li><strong>Resolvers call the service layer you already have</strong>, not new code. The GraphQL layer is a <em>view</em> over logic you already have and already trust.
<pre><code>@QueryMapping
public Order order(@Argument String id) {
    return orderService.findById(id);        // the SAME service the REST controller uses
}</code></pre></li>
<li><strong>Add batching from day one.</strong> Adding DataLoader after the graph has grown is far more painful than starting with it.</li>
<li><strong>Move one client screen across at a time</strong>, measuring request count and payload size before and after, so you can prove the benefit instead of just claiming it.</li>
<li><strong>Keep REST for what it does better</strong>: file upload and download, webhooks, third-party integrations, and anything that gains from HTTP caching and a CDN.</li>
</ol>
<p><strong>The design discipline that decides whether this works:</strong> do <em>not</em> copy your REST endpoints into the schema. If <code>Query.getOrderList</code> and <code>Query.getOrderById</code> appear, you have added a layer without adding value. Model the graph the way clients think about the domain, <code>order.customer.orders</code>, and let the resolvers map that onto whatever services sit behind it.</p>
<p><strong>What to warn about:</strong> a GraphQL layer in front of REST services multiplies calls unless batching is in place, so one client query can turn into fifty HTTP requests to the services behind it. You also need timeouts and circuit breakers for each of those services, so one slow service breaks one field instead of the whole response. That is where the GraphQL-in-front-of-REST pattern either works well or turns into a reliability problem.</p>`
}
]);
