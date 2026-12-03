appendTopic("graphql", [
{
  q: "How do you implement authentication and authorization in GraphQL resolvers?",
  level: "advanced", hot: true, tags: ["security"],
  a: `<p>Authentication happens <em>before</em> GraphQL, in a servlet filter or the Spring Security chain, exactly as it does for REST. Authorization happens <em>inside</em> GraphQL, because one endpoint can return anything.</p>
<pre><code>// 1. Authenticate in the filter chain (the /graphql endpoint itself)
http.authorizeHttpRequests(a -&gt; a.requestMatchers("/graphql").authenticated());

// 2. Authorize per field or per resolver
@Controller
public class OrderGraphQLController {

    @QueryMapping
    @PreAuthorize("hasAuthority('orders:read')")
    public Order order(@Argument String id, @AuthenticationPrincipal Jwt jwt) {
        return service.findForUser(id, jwt.getSubject());   // ownership enforced in the service
    }

    @SchemaMapping(typeName = "Customer", field = "email")
    @PreAuthorize("hasRole('ADMIN') or #customer.id == authentication.name")
    public String email(Customer customer) { return customer.getEmail(); }
}</code></pre>
<pre><code># A schema directive is the declarative alternative
directive @auth(requires: Role!) on FIELD_DEFINITION | OBJECT

type Customer {
  id: ID!
  name: String!
  email: String! @auth(requires: ADMIN)      # enforced by instrumentation
  ssn: String!   @auth(requires: COMPLIANCE)
}</code></pre>
<p><strong>What makes GraphQL authorization different from REST:</strong> one query can reach deeply nested data through paths you never planned for. <code>order → customer → orders → customer → email</code> may expose a field the caller could not reach by any intended route. So permissions must be checked <strong>at every field that returns sensitive data</strong>, not just at the entry point.</p>
<p><strong>Two practical points:</strong> field-level checks run once for every parent object, so an expensive permission lookup inside a resolver turns into N calls. Cache the decision for the length of the request. And permission errors should not reveal that something exists: return <code>null</code> with an error entry, not "you are not allowed to see order 42", which confirms that order 42 exists.</p>`
},
{
  q: "How do GraphQL subscriptions work?",
  level: "advanced", tags: ["subscriptions", "realtime"],
  a: `<pre><code>type Subscription {
  orderStatusChanged(orderId: ID!): Order!
  notifications: Notification!
}</code></pre>
<pre><code>@Controller
public class OrderSubscriptionController {

    private final Sinks.Many&lt;Order&gt; sink = Sinks.many().multicast().onBackpressureBuffer();

    @SubscriptionMapping
    public Flux&lt;Order&gt; orderStatusChanged(@Argument String orderId) {
        return sink.asFlux()
                   .filter(o -&gt; o.getId().equals(orderId))
                   .timeout(Duration.ofMinutes(30))
                   .onBackpressureLatest();        // slow client: drop, do not buffer forever
    }

    @EventListener                                  // fed by domain events or Kafka
    public void on(OrderStatusChangedEvent e) {
        sink.tryEmitNext(e.order());
    }
}</code></pre>
<pre><code>spring.graphql:
  websocket.path: /graphql          # subscriptions use WebSocket (graphql-transport-ws)
  websocket.connection-init-timeout: 60s</code></pre>
<p><strong>The scaling problem, which is the real point of this question:</strong> WebSocket connections hold state and are tied to one server instance. With three copies of the server, a client connected to instance A will not get an event published on instance B. You need a shared channel behind them, <strong>Redis pub/sub or Kafka</strong>, which every instance listens to and passes on to its own connections.</p>
<p><strong>Other production concerns:</strong> check who the user is in the WebSocket <em>connection init</em> message, not just during the HTTP upgrade. Limit how many subscriptions one connection can have. Apply backpressure, so a slow client cannot use up all the server's memory. Handle reconnecting with a resume cursor if missed events matter. And remember that load balancers need sticky sessions and long idle timeouts.</p>
<p><strong>Worth saying:</strong> for simple one-way push, Server-Sent Events over plain HTTP is often the better engineering choice: it is simpler, reconnects by itself and works well with proxies. Save subscriptions for features that really are interactive.</p>`
},
{
  q: "What is schema stitching versus federation?",
  level: "advanced", tags: ["architecture", "federation"],
  a: `<table>
<tr><th></th><th>Schema stitching</th><th>Federation (Apollo)</th></tr>
<tr><td>Approach</td><td>A gateway merges remote schemas, with manual conflict resolution</td><td>Each subgraph declares how it extends shared types</td></tr>
<tr><td>Ownership</td><td>Gateway holds the joining logic</td><td>Subgraph teams own their part of the graph</td></tr>
<tr><td>Cross-service references</td><td>Manual resolvers on the gateway</td><td>Declarative via <code>@key</code> and reference resolvers</td></tr>
<tr><td>Status</td><td>Largely superseded</td><td>The standard approach</td></tr>
</table>
<pre><code># Orders subgraph — owns Order, references Customer by key
type Order @key(fields: "id") {
  id: ID!
  total: Money!
  customer: Customer!
}
type Customer @key(fields: "id") @extends {
  id: ID! @external            # owned by the customers subgraph
}

# Customers subgraph — owns Customer
type Customer @key(fields: "id") {
  id: ID!
  name: String!
  email: String!
}</code></pre>
<p>One client query for <code>order { total customer { name } }</code> is split by the gateway into two subgraph calls, and the gateway joins the results using the <code>@key</code>. Neither team had to know about the other team's fields.</p>
<p><strong>Why federation is the microservices answer:</strong> it settles who owns what. Without it, either one team owns a giant schema that everyone has to go through (a bottleneck), or clients call several GraphQL endpoints (which defeats the point). Federation gives clients one graph while letting each team deploy on its own.</p>
<p>The gateway is now critical infrastructure and a single point of failure. Planning the query adds delay. Debugging spans several services. And you need schema composition checks in CI, because one subgraph can break the whole supergraph. For two or three services, a single GraphQL service in front of REST backends is simpler and works perfectly well.</p>`
},
{
  q: "How do you optimise GraphQL query performance beyond DataLoader?",
  level: "advanced", tags: ["performance"],
  a: `<ol>
<li><strong>Look ahead at the selection set</strong>: read what the client actually asked for and fetch exactly that in the root query, instead of resolving one field at a time:
<pre><code>@QueryMapping
public List&lt;Order&gt; orders(DataFetchingFieldSelectionSet selection) {
    if (selection.contains("customer")) {
        return repo.findAllWithCustomer();      // JOIN FETCH only when requested
    }
    return repo.findAll();
}</code></pre></li>
<li><strong>Projections to the database</strong>: turn the fields asked for into the SQL select list, so you never fetch columns nobody wanted. Libraries exist for JPA and jOOQ.</li>
<li><strong>Persisted queries</strong>: clients send a hash instead of the query text. Requests get smaller, and because the server only runs queries registered in advance, you can plan and tune each one ahead of time.</li>
<li><strong>Per-request caching</strong> beyond DataLoader: cache permission decisions and expensive calculated fields for the life of the request.</li>
<li><strong>Field-level caching with <code>@cacheControl</code></strong>: mark fields with a max age and let a caching gateway (Apollo Router, Stellate) cache parts of responses.</li>
<li><strong>Defer and stream directives</strong>: send the fast fields straight away and stream the slow ones later, so the page shows up sooner:
<pre><code>query { order(id: "1") { total ... @defer { recommendations { name } } } }</code></pre></li>
<li><strong>Cost budgets</strong>: reject expensive queries instead of serving them slowly.</li>
<li><strong>Async resolvers</strong>: return <code>CompletableFuture</code> so sibling fields are resolved at the same time instead of one after another.</li>
</ol>
<p><strong>The measurement point:</strong> record how long each resolver takes and how many data-source calls each request makes. The problem is almost always "one field quietly makes 400 calls", and only per-field metrics show which one.</p>`
},
{
  q: "How do you test a GraphQL API?",
  level: "advanced", tags: ["testing"],
  a: `<pre><code>@GraphQlTest(OrderGraphQLController.class)          // slice test — no database, no web server
class OrderGraphQLControllerTest {

    @Autowired GraphQlTester tester;
    @MockitoBean OrderService service;

    @Test
    void returnsOrderWithCustomer() {
        given(service.findById("1")).willReturn(sampleOrder());

        tester.document("""
                query { order(id: "1") { reference total customer { name } } }
                """)
              .execute()
              .path("order.reference").entity(String.class).isEqualTo("ORD-1")
              .path("order.customer.name").entity(String.class).isEqualTo("Vivek");
    }

    @Test
    void returnsNotFoundError() {
        given(service.findById("9")).willThrow(new EntityNotFoundException("no such order"));

        tester.document("{ order(id: \\"9\\") { reference } }")
              .execute()
              .errors()
              .expectSingleError()                       // assert on the errors array
              .satisfies(e -&gt; assertThat(e.getExtensions()).containsEntry("code", "NOT_FOUND"));
    }

    @Test
    void rejectsDeeplyNestedQuery() {
        tester.document(deeplyNested(20)).execute()
              .errors().satisfy(errs -&gt; assertThat(errs).anyMatch(
                  e -&gt; e.getMessage().contains("maximum query depth")));
    }
}</code></pre>
<p><strong>What to test that is specific to GraphQL:</strong></p>
<ul>
<li><strong>Errors, not just data</strong>: a GraphQL failure returns HTTP 200, so a test that checks the status proves nothing. Check the <code>errors</code> array and its <code>extensions.code</code>.</li>
<li><strong>Partial responses</strong>: when one field fails, the rest should still come back. Check that nulls spread the way the schema's nullability says they should.</li>
<li><strong>Query count</strong>: check that fetching 100 orders with their customers runs 2 queries, not 101. This is the test that protects your DataLoader setup from breaking later.</li>
<li><strong>Depth and cost limits</strong> really do reject hostile queries.</li>
<li><strong>Schema compatibility</strong>: diff the schema in CI, so a removed field fails the build.</li>
<li><strong>Permissions per field</strong>: a non-admin asking for a restricted field gets an error, not the value.</li>
</ul>
<p>Keep queries as <code>.graphql</code> files under <code>src/test/resources/graphql-test/</code> and refer to them with <code>tester.documentName("orderWithCustomer")</code>. That is cleaner than putting long strings in the test code.</p>`
},
{
  q: "What are GraphQL scalars and how do you add a custom one?",
  level: "beginner", tags: ["schema"],
  a: `<p>The built-in scalars are kept to a minimum on purpose: <code>Int</code>, <code>Float</code>, <code>String</code>, <code>Boolean</code>, <code>ID</code>. Anything else (dates, money, UUIDs) needs a custom scalar or a mapped type.</p>
<pre><code>scalar DateTime
scalar BigDecimal
scalar UUID

type Order {
  id: UUID!
  total: BigDecimal!          # NOT Float — Float loses precision for money
  placedAt: DateTime!
}</code></pre>
<pre><code>@Configuration
public class ScalarConfig {
    @Bean
    RuntimeWiringConfigurer scalars() {
        GraphQLScalarType dateTime = GraphQLScalarType.newScalar()
            .name("DateTime")
            .coercing(new Coercing&lt;Instant, String&gt;() {
                public String serialize(Object o) {            // Java -&gt; JSON
                    return ((Instant) o).toString();
                }
                public Instant parseValue(Object input) {      // JSON variable -&gt; Java
                    try { return Instant.parse(input.toString()); }
                    catch (DateTimeParseException e) {
                        throw new CoercingParseValueException("invalid DateTime: " + input);
                    }
                }
                public Instant parseLiteral(Object literal) {  // inline query literal -&gt; Java
                    return Instant.parse(((StringValue) literal).getValue());
                }
            }).build();

        return wiring -&gt; wiring.scalar(dateTime)
                               .scalar(ExtendedScalars.GraphQLBigDecimal)
                               .scalar(ExtendedScalars.UUID);
    }
}</code></pre>
<p><strong>Why <code>Int</code> and <code>Float</code> are traps:</strong> GraphQL's <code>Int</code> is a signed <strong>32-bit</strong> integer, so a database <code>bigint</code> ID or a timestamp in epoch milliseconds overflows it. Use <code>ID</code> (a string) or a custom <code>Long</code> scalar instead. And <code>Float</code> is an IEEE 754 double, so using it for money brings back every rounding problem that <code>BigDecimal</code> exists to avoid.</p>
<p>The <code>graphql-java-extended-scalars</code> library gives you ready-made <code>DateTime</code>, <code>Date</code>, <code>BigDecimal</code>, <code>Long</code>, <code>UUID</code>, <code>URL</code>, and restricted scalars like <code>PositiveInt</code>. It is worth using instead of writing your own.</p>`
}
]);
