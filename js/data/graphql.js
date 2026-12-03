registerTopic("graphql", [
{
  q: "What is GraphQL and what problems does it solve?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<p>GraphQL is a query language and runtime for APIs. The client sends a query that describes exactly the data it wants, and the server sends back data in exactly that shape.</p>
<p><strong>The two problems it solves:</strong></p>
<ul>
<li><strong>Over-fetching</strong>: <code>GET /users/1</code> returns 40 fields when the mobile screen needs 3.</li>
<li><strong>Under-fetching</strong>: the client makes 5 REST calls one after another to build one screen (user, then orders, then items, then product, then reviews), and each round trip adds delay.</li>
</ul>
<pre><code>query {
  customer(id: "42") {
    name
    email
    orders(last: 5) {
      total
      items { sku, quantity, product { name } }
    }
  }
}</code></pre>
<p>One request, one response, and exactly the fields asked for. Other benefits: a strongly typed schema that doubles as documentation that is always up to date, tooling built on introspection (GraphiQL, code generation), and the ability to add fields without versioning.</p>`
},
{
  q: "What are the core building blocks of a GraphQL schema?",
  level: "beginner", hot: true, tags: ["schema"],
  a: `<pre><code>type Query {                       # entry point for reads
  order(id: ID!): Order
  orders(status: OrderStatus, first: Int = 20, after: String): OrderConnection!
}

type Mutation {                    # entry point for writes
  createOrder(input: CreateOrderInput!): CreateOrderPayload!
}

type Subscription {                # entry point for real-time push
  orderStatusChanged(orderId: ID!): Order!
}

type Order {
  id: ID!                          # ! means non-nullable
  reference: String!
  total: BigDecimal!
  status: OrderStatus!
  items: [OrderItem!]!             # non-null list of non-null items
  customer: Customer!
}

enum OrderStatus { PENDING PAID SHIPPED CANCELLED }

input CreateOrderInput {           # 'input' types are for arguments only
  customerId: ID!
  items: [OrderItemInput!]!
}

interface Node { id: ID! }
union SearchResult = Order | Customer | Product
scalar DateTime                    # custom scalar</code></pre>
<p><strong>Points worth making:</strong> <code>Query</code>, <code>Mutation</code> and <code>Subscription</code> are the three root types. Input types are kept separate from output types (they cannot contain interfaces or unions). And <code>[Order!]!</code> versus <code>[Order]</code> matters: whether something can be null is part of the contract, and it drives the code generated for clients.</p>`
},
{
  q: "How do queries, mutations and subscriptions differ?",
  level: "beginner", tags: ["basics"],
  a: `<table>
<tr><th></th><th>Query</th><th>Mutation</th><th>Subscription</th></tr>
<tr><td>Purpose</td><td>Read</td><td>Write</td><td>Real-time stream</td></tr>
<tr><td>Execution</td><td>Top-level fields run <strong>in parallel</strong></td><td>Top-level fields run <strong>sequentially</strong></td><td>Long-lived</td></tr>
<tr><td>Transport</td><td>HTTP POST (or GET)</td><td>HTTP POST</td><td>WebSocket / SSE</td></tr>
<tr><td>Idempotent</td><td>Should be</td><td>No</td><td>N/A</td></tr>
</table>
<p>Mutations run one after another on purpose, and that is worth knowing: if you send two mutations in one document, the second sees the effect of the first. Query fields run in parallel because they are not supposed to change anything.</p>
<pre><code>mutation {
  addItem(orderId: "1", sku: "A") { id }     # runs first
  checkout(orderId: "1") { status }          # then this, seeing the added item
}</code></pre>
<p>Note that GraphQL itself has <em>no</em> idea of transactions: if the second mutation fails, the first is not rolled back. Wrap multi-step operations in a single mutation backed by one database transaction, instead of relying on the client to put them together.</p>`
},
{
  q: "What is a resolver and how does execution work?",
  level: "advanced", hot: true, tags: ["resolvers"],
  a: `<p>A resolver is a function that produces the value for one field. GraphQL runs a query by walking down the tree and calling a resolver for each field, handing each one its parent's result.</p>
<pre><code>@Controller
public class OrderGraphQLController {

    @QueryMapping                                    // Query.order
    public Order order(@Argument String id) {
        return orderService.findById(id);
    }

    @SchemaMapping(typeName = "Order", field = "customer")   // Order.customer
    public Customer customer(Order order) {                  // parent is injected
        return customerService.findById(order.getCustomerId());
    }

    @MutationMapping
    public Order createOrder(@Argument @Valid CreateOrderInput input) {
        return orderService.create(input);
    }

    @SubscriptionMapping
    public Flux&lt;Order&gt; orderStatusChanged(@Argument String orderId) {
        return orderEventPublisher.streamFor(orderId);
    }
}</code></pre>
<p><strong>The order things happen in:</strong> parse, then check against the schema, then run the tree (level by level, with sibling fields in parallel), then put the response together. Every field has a default resolver: if you do not register one, it reads the property with the same name from the parent object, which is why simple scalar fields need no code.</p>
<p><strong>The performance consequence</strong> is the whole reason the next question exists: a nested field's resolver is called <em>once for every parent object</em>, so a list of 100 orders calls <code>Order.customer</code> 100 times.</p>`
},
{
  q: "What is the N+1 problem in GraphQL and how does DataLoader solve it?",
  level: "advanced", hot: true, tags: ["performance", "dataloader"],
  a: `<pre><code>query { orders(first: 100) { id customer { name } } }
// 1 query for orders + 100 queries for customers = 101</code></pre>
<p>The resolver for <code>customer</code> runs once for each order, and it cannot see that 99 other calls are happening at the same time.</p>
<p><strong>DataLoader</strong> fixes this by <em>batching</em> and <em>caching</em>. Instead of resolving straight away, it collects all the keys asked for during one tick, then calls your batch function once.</p>
<pre><code>@Configuration
public class DataLoaderConfig {

    @Bean
    public BatchLoaderRegistry.Registration&lt;String, Customer&gt; customerLoader(
            BatchLoaderRegistry registry, CustomerService service) {
        return registry.forTypePair(String.class, Customer.class)
            .registerMappedBatchLoader((customerIds, env) -&gt;
                Mono.fromCallable(() -&gt; service.findAllById(customerIds)   // ONE query
                        .stream().collect(toMap(Customer::getId, identity())))
                    .subscribeOn(Schedulers.boundedElastic()));
    }
}

@SchemaMapping(typeName = "Order", field = "customer")
public CompletableFuture&lt;Customer&gt; customer(Order order, DataLoader&lt;String, Customer&gt; loader) {
    return loader.load(order.getCustomerId());        // batched automatically
}</code></pre>
<p>The result: 101 queries become 2. The DataLoader cache only lasts for <strong>one request</strong>, not forever, which is correct, because caching across requests would serve old data or another user's data.</p>
<p>For simple cases, the alternative is to <strong>look ahead</strong>: check which fields were asked for (<code>DataFetchingFieldSelectionSet</code>) and JOIN FETCH only the relations the client actually wants, in the root query.</p>`
},
{
  q: "GraphQL vs REST: trade-offs and when would you choose each?",
  level: "advanced", hot: true, tags: ["architecture"],
  a: `<table>
<tr><th></th><th>REST</th><th>GraphQL</th></tr>
<tr><td>Endpoints</td><td>Many, one per resource</td><td>One (<code>/graphql</code>)</td></tr>
<tr><td>Data shape</td><td>Fixed by the server</td><td>Chosen by the client</td></tr>
<tr><td>Over/under-fetching</td><td>Common</td><td>Solved</td></tr>
<tr><td>HTTP caching</td><td><strong>Native</strong>: ETag, CDN, browser</td><td>Hard: everything is a POST to one URL</td></tr>
<tr><td>Versioning</td><td>Explicit versions</td><td>Evolve by adding fields and deprecating</td></tr>
<tr><td>Error handling</td><td>Status codes</td><td>Always 200 with an <code>errors</code> array</td></tr>
<tr><td>Monitoring</td><td>Per-endpoint metrics are natural</td><td>Needs per-operation instrumentation</td></tr>
<tr><td>File upload</td><td>Native multipart</td><td>Needs a spec extension</td></tr>
<tr><td>Security surface</td><td>Bounded per endpoint</td><td>Query complexity and depth attacks</td></tr>
</table>
<p><strong>Choose GraphQL when:</strong> you have several kinds of client that really need different data, your UI is built from many nested entities, mobile bandwidth matters, or you are building a layer that combines several backends (this is where I have used the GraphQL-in-front-of-REST pattern: GraphQL at the edge, with the existing REST services behind it).</p>
<p><strong>Choose REST when:</strong> the API is mostly create, read, update and delete, HTTP caching and CDNs are valuable, the consumers are simple, or the team does not want to take on the work of checking query costs and managing the schema.</p>
<p><strong>Do not present it as a replacement.</strong> The grown-up answer is that they solve different problems, and most large systems run both.</p>`
},
{
  q: "How do you handle errors in GraphQL?",
  level: "advanced", hot: true, tags: ["errors"],
  a: `<p>GraphQL returns <strong>HTTP 200</strong> even when things fail. Errors go in a top-level <code>errors</code> array, and some data may still come back:</p>
<pre><code>{
  "data": { "order": { "id": "42", "customer": null } },
  "errors": [{
    "message": "Customer service unavailable",
    "path": ["order", "customer"],
    "locations": [{ "line": 3, "column": 5 }],
    "extensions": { "code": "DOWNSTREAM_UNAVAILABLE", "traceId": "b7d3f1" }
  }]
}</code></pre>
<p><strong>How nulls spread matters:</strong> if the resolver for a field that cannot be null (<code>Customer!</code>) fails, the null moves <em>up</em> to the nearest parent that is allowed to be null, which could wipe out the whole <code>order</code>. So deciding what can be null in the schema is about how errors behave, not just about types.</p>
<pre><code>@Component
public class GraphQLExceptionResolver extends DataFetcherExceptionResolverAdapter {
    @Override
    protected GraphQLError resolveToSingleError(Throwable ex, DataFetchingEnvironment env) {
        if (ex instanceof EntityNotFoundException e) {
            return GraphqlErrorBuilder.newError(env)
                .message(e.getMessage())
                .errorType(ErrorType.NOT_FOUND)
                .extensions(Map.of("code", "NOT_FOUND"))
                .build();
        }
        return null;   // fall through to the default handler
    }
}</code></pre>
<p><strong>An advanced pattern worth mentioning:</strong> model <em>expected</em> business failures as part of the schema, using union or result types, and keep the <code>errors</code> array for things that really are exceptional:</p>
<pre><code>union CreateOrderResult = Order | InsufficientStockError | PaymentDeclinedError</code></pre>
<p>That makes failure handling type-safe and forces clients to deal with it, instead of reading error strings.</p>`
},
{
  q: "How do you secure a GraphQL API?",
  level: "advanced", hot: true, tags: ["security"],
  a: `<p>GraphQL's flexibility is also what makes it open to attack. The specific defences:</p>
<ol>
<li><strong>Limit query depth</strong>: a schema that refers back to itself lets an attacker nest <code>order → customer → orders → customer …</code> forever. Cap the depth (usually 10–15).</li>
<li><strong>Analyse query cost</strong>: give each field a cost, multiply for lists, and reject queries over a budget. Depth alone does not stop <code>orders(first: 10000)</code>.</li>
<li><strong>Pagination limits</strong>: enforce a maximum <code>first</code>/<code>last</code> value in the schema and in the resolver.</li>
<li><strong>Turn off introspection in production</strong>, or only allow it for logged-in internal users, because it hands an attacker your whole schema.</li>
<li><strong>Persisted queries</strong>: clients send a hash of a query registered in advance instead of any text they like. This is the strongest control, because the server only ever runs queries you have approved. It also improves caching and shrinks requests.</li>
<li><strong>Permission checks per field</strong>: one endpoint does not mean everyone has the same permissions. Check for each field or resolver, not just at the entry point.</li>
<li><strong>Rate limit by cost, not by number of requests</strong>: one GraphQL request can be as much work as a thousand REST requests.</li>
<li><strong>Batching limits</strong>: cap how many operations can go in one batched request, or an attacker multiplies the effect of a single HTTP call.</li>
<li><strong>Timeouts</strong> on resolvers and on the whole operation.</li>
</ol>
<pre><code>spring.graphql.schema.introspection.enabled: false

@Bean
Instrumentation complexityInstrumentation() {
    return new MaxQueryComplexityInstrumentation(200);
}
@Bean
Instrumentation depthInstrumentation() {
    return new MaxQueryDepthInstrumentation(12);
}</code></pre>`
},
{
  q: "How do you version and evolve a GraphQL schema?",
  level: "advanced", tags: ["schema", "design"],
  a: `<p>GraphQL's official position is that you <strong>do not version</strong>. Instead, you keep changing the schema bit by bit. That works because clients ask for specific fields, so adding a field breaks nobody.</p>
<table>
<tr><th>Change</th><th>Safe?</th></tr>
<tr><td>Add a field or type</td><td>✔ Always safe</td></tr>
<tr><td>Add an optional argument</td><td>✔ Safe</td></tr>
<tr><td>Add a required argument</td><td>✘ Breaking</td></tr>
<tr><td>Remove or rename a field</td><td>✘ Breaking</td></tr>
<tr><td>Change a field's type</td><td>✘ Breaking</td></tr>
<tr><td>Make a nullable field non-nullable</td><td>✔ Safe for clients (output); ✘ for inputs</td></tr>
<tr><td>Make a non-nullable field nullable</td><td>✘ Breaking (clients assumed a value)</td></tr>
<tr><td>Add an enum value</td><td>⚠ Breaking in practice: clients may not handle it</td></tr>
</table>
<pre><code>type Order {
  total: Float! @deprecated(reason: "Use totalAmount, which carries currency")
  totalAmount: Money!
}</code></pre>
<p><strong>The process that makes this work in practice:</strong> deprecate instead of deleting. Measure <strong>how often each field is used</strong>, so you know exactly which clients still ask for the deprecated field. Only remove it when usage reaches zero. And run schema-diff checks in CI (Apollo Rover, GraphQL Inspector), so a breaking change fails the build.</p>
<p>Also worth naming for large organisations: <strong>schema federation</strong> (Apollo Federation), where each team owns a subgraph and a gateway combines them into one supergraph. That is the microservices answer to "who owns the schema?"</p>`
},
{
  q: "How do you implement pagination in GraphQL?",
  level: "advanced", tags: ["pagination"],
  a: `<p>The standard the community uses is the <strong>Relay Cursor Connection specification</strong>:</p>
<pre><code>type OrderConnection {
  edges: [OrderEdge!]!
  pageInfo: PageInfo!
  totalCount: Int
}
type OrderEdge {
  node: Order!
  cursor: String!          # opaque, base64-encoded
}
type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}

type Query {
  orders(first: Int, after: String, last: Int, before: String): OrderConnection!
}</code></pre>
<pre><code>query {
  orders(first: 20, after: "eyJpZCI6OTF9") {
    edges { cursor node { id total } }
    pageInfo { hasNextPage endCursor }
  }
}</code></pre>
<p><strong>Why edges and cursors instead of page numbers:</strong> cursors are based on the sort keys, so they stay O(log n) however far you page, and they stay stable when rows are added or removed while you are paging. The <code>edge</code> wrapper exists so you can attach information about the <em>relationship</em> (a <code>role</code> on a membership edge, for example), not just about the node.</p>
<p><strong>Practical notes:</strong> make <code>totalCount</code> optional and only work it out when asked, because it forces an extra count query on every page. Set a maximum for <code>first</code>. And make cursors opaque (base64 of the sort keys), so you can change how they work without breaking clients.</p>`
},
{
  q: "What are fragments, variables and directives?",
  level: "beginner", tags: ["queries"],
  a: `<pre><code># Variables — never string-interpolate user input into a query
query GetOrder($id: ID!, $withItems: Boolean! = true) {
  order(id: $id) {
    ...OrderSummary
    items @include(if: $withItems) { sku quantity }
  }
}

# Fragment — reusable field selection, keeps queries DRY
fragment OrderSummary on Order {
  id
  reference
  total
  status
}

# Inline fragment — for unions and interfaces
query Search($q: String!) {
  search(query: $q) {
    __typename
    ... on Order    { reference total }
    ... on Customer { name email }
  }
}</code></pre>
<p><strong>Built-in directives:</strong> <code>@include(if:)</code> and <code>@skip(if:)</code> for fields that are only sometimes needed, and <code>@deprecated(reason:)</code> in the schema. You can define your own, like <code>@auth(requires: ADMIN)</code>, <code>@rateLimit</code> or <code>@cacheControl</code>, built with schema wiring or instrumentation.</p>
<p>The <code>__typename</code> meta-field is essential when working with unions and interfaces. Client caches like Apollo use it, together with <code>id</code>, to store each object only once.</p>`
},
{
  q: "How do you build a GraphQL-to-REST proxy layer?",
  level: "advanced", tags: ["architecture", "integration"],
  a: `<p>A common pattern when adding GraphQL to an existing system: the REST microservices stay as they are, and a GraphQL layer at the edge combines them into one graph for clients.</p>
<pre><code>@Controller
@RequiredArgsConstructor
public class CustomerGraphQLController {

    private final WebClient customerClient;
    private final WebClient orderClient;

    @QueryMapping
    public Mono&lt;Customer&gt; customer(@Argument String id) {
        return customerClient.get().uri("/customers/{id}", id)
                .retrieve().bodyToMono(Customer.class)
                .timeout(Duration.ofSeconds(2))
                .transformDeferred(CircuitBreakerOperator.of(breaker));
    }

    @SchemaMapping(typeName = "Customer", field = "orders")
    public Mono&lt;List&lt;Order&gt;&gt; orders(Customer customer,
                                    @Argument int first,
                                    DataLoader&lt;String, List&lt;Order&gt;&gt; loader) {
        return Mono.fromFuture(loader.load(customer.getId()));   // batched
    }
}</code></pre>
<p><strong>What you must get right:</strong></p>
<ul>
<li><strong>Batching</strong>: without DataLoader, one GraphQL query turns into a flood of HTTP calls to the services behind it. This is N+1, made worse by going over the network.</li>
<li><strong>Resilience</strong>: timeouts, circuit breakers and bulkheads for each service behind it, so one slow service breaks one field instead of the whole response. Return the data you have plus an error entry.</li>
<li><strong>Pass on identity and trace context</strong>: forward the bearer token and trace headers to every call to the services behind it.</li>
<li><strong>Do not copy the REST shape into the schema.</strong> The graph should model the domain the way clients think about it, not mirror the DTOs of three services. Otherwise you have added a layer without adding any value.</li>
<li><strong>Caching</strong>: you lose HTTP caching at the edge, so cache in the resolvers or in the clients that call the services instead.</li>
</ul>`
},
{
  q: "How do you set up GraphQL in Spring Boot?",
  level: "beginner", tags: ["spring"],
  a: `<pre><code>&lt;dependency&gt;
  &lt;groupId&gt;org.springframework.boot&lt;/groupId&gt;
  &lt;artifactId&gt;spring-boot-starter-graphql&lt;/artifactId&gt;
&lt;/dependency&gt;</code></pre>
<pre><code># src/main/resources/graphql/schema.graphqls  — schema-first is the default
type Query { order(id: ID!): Order }
type Order { id: ID!, reference: String!, total: Float! }</code></pre>
<pre><code>spring:
  graphql:
    graphiql.enabled: true          # dev UI at /graphiql
    schema.printer.enabled: true
    path: /graphql</code></pre>
<pre><code>@Controller
class OrderController {
    @QueryMapping Order order(@Argument String id) { ... }
    @SchemaMapping(typeName="Order", field="customer") Customer customer(Order o) { ... }
    @MutationMapping Order createOrder(@Argument @Valid CreateOrderInput in) { ... }
}

// Testing
@GraphQlTest(OrderController.class)
class OrderControllerTest {
    @Autowired GraphQlTester tester;

    @Test void fetchesOrder() {
        tester.document("{ order(id: \\"1\\") { reference total } }")
              .execute()
              .path("order.reference").entity(String.class).isEqualTo("ORD-1");
    }
}</code></pre>
<p>Spring for GraphQL is <strong>schema-first</strong>: the <code>.graphqls</code> file is the source of truth, and the annotations connect to it. That is the opposite of code-first frameworks. Mention <code>GraphQlTester</code>: it is the MockMvc of GraphQL, and it makes testing resolvers simple.</p>`
},
{
  q: "How do you monitor and debug a GraphQL API in production?",
  level: "advanced", tags: ["production", "observability"],
  a: `<p>The hard part is that every request goes to the same endpoint and gets the same status code, so ordinary HTTP metrics tell you nothing.</p>
<ol>
<li><strong>Name every operation</strong>, and require names: <code>query GetOrderDetails { ... }</code>. Then tag metrics and traces with the operation name, so you get latency and error rates for each operation instead of one meaningless <code>/graphql</code> total.</li>
<li><strong>Trace each field</strong>: an <code>Instrumentation</code> that records how long each resolver takes shows which field is slow. This is where you find the resolver quietly making 400 database calls.</li>
<li><strong>Count resolver calls per request</strong>: a sudden jump means a DataLoader has stopped batching.</li>
<li><strong>Log the errors array</strong>, not just the HTTP status, and alert on the error <em>rate for each operation</em>, because a 200 response can be nothing but errors.</li>
<li><strong>Record query cost and depth</strong> as metrics: rising values warn you of an incident before it happens.</li>
<li><strong>Field usage analytics</strong>: which fields does each client actually ask for? This lets you deprecate safely and shows parts of the schema nobody uses.</li>
<li><strong>Distributed tracing</strong>: pass the trace context into every call to the services behind it, so one tree of spans shows everything a request fanned out to.</li>
</ol>
<pre><code>@Component
public class TracingInstrumentation extends SimpleInstrumentation {
    @Override
    public InstrumentationContext&lt;ExecutionResult&gt; beginExecution(
            InstrumentationExecutionParameters params) {
        long start = System.nanoTime();
        String op = params.getOperation() == null ? "anonymous" : params.getOperation();
        return SimpleInstrumentationContext.whenCompleted((result, ex) -&gt;
            meterRegistry.timer("graphql.operation", "name", op,
                                "outcome", result.getErrors().isEmpty() ? "ok" : "error")
                         .record(System.nanoTime() - start, NANOSECONDS));
    }
}</code></pre>`
},
{
  q: "What are the downsides of GraphQL that you should be honest about?",
  level: "advanced", tags: ["architecture", "trade-offs"],
  a: `<ul>
<li><strong>Caching really is harder.</strong> You give up HTTP caching, CDNs and <code>304 Not Modified</code>. You replace them with normalised caches on the client (Apollo) and field caching on the server, which you have to build and think through yourself.</li>
<li><strong>Performance is something you have to opt into.</strong> The N+1 problem is what happens by default. Without DataLoader everywhere, a GraphQL API is usually slower than the REST API it replaced.</li>
<li><strong>No limit on query cost.</strong> A client can write an expensive query you never expected. Cost analysis and persisted queries are a must, not an extra.</li>
<li><strong>More to run and manage</strong>: schema governance, federation, discipline about changes, metrics for each field. It is a commitment to a platform, not just picking a library.</li>
<li><strong>Weaker HTTP meaning</strong>: everything is a 200 POST, so proxies, load balancers, retries and monitoring all need special handling.</li>
<li><strong>File uploads and binary data</strong> need separate solutions.</li>
<li><strong>Error handling is less standard</strong> than HTTP status codes, and every team makes up its own convention.</li>
<li><strong>It moves complexity around, it does not remove it.</strong> The joining and shaping the client used to do now happens in your resolvers, against your database.</li>
</ul>
<blockquote><p><strong>Why this answer scores well:</strong> anyone can list GraphQL's benefits from its homepage. Being able to explain when <em>not</em> to use it shows you have run it in production, not just built a prototype with it.</p></blockquote>`
}
]);
