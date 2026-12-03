appendTopic("testing", [
{
  q: "What is WireMock and how do you test integrations with external APIs?",
  level: "advanced", hot: true, tags: ["integration", "mocking"],
  a: `<pre><code>@SpringBootTest
@AutoConfigureWireMock(port = 0)                    // random port, injected as wiremock.server.port
class PaymentClientTest {

    @Autowired PaymentClient client;

    @Test
    void retriesOnServerErrorThenSucceeds() {
        stubFor(post(urlEqualTo("/v1/charges"))
                .inScenario("retry").whenScenarioStateIs(STARTED)
                .willReturn(aResponse().withStatus(503))
                .willSetStateTo("second"));

        stubFor(post(urlEqualTo("/v1/charges"))
                .inScenario("retry").whenScenarioStateIs("second")
                .willReturn(okJson("""
                        { "id": "ch_1", "status": "succeeded" }
                        """)));

        var result = client.charge(request);

        assertThat(result.status()).isEqualTo(SUCCEEDED);
        verify(2, postRequestedFor(urlEqualTo("/v1/charges"))
                .withHeader("Idempotency-Key", matching(".+")));   // assert we SENT the key
    }

    @Test
    void handlesTimeout() {
        stubFor(post(urlEqualTo("/v1/charges"))
                .willReturn(aResponse().withFixedDelay(5000)));    // simulate a slow provider

        assertThatThrownBy(() -&gt; client.charge(request))
                .isInstanceOf(PaymentTimeoutException.class);
    }
}</code></pre>
<p><strong>Why WireMock, rather than mocking your own client class:</strong> mocking <code>PaymentClient</code> tests nothing about the real HTTP layer. Serialisation, headers, handling of status codes, timeouts, retry settings and error mapping all go untested. WireMock runs the real client code against a server you control, so all of those are covered.</p>
<p><strong>The cases worth testing that people skip:</strong> a 500 followed by a success (does the retry work?), a timeout (is the timeout really set?), a 429 with <code>Retry-After</code>, a broken body, and a connection reset. Those are the failures that happen in production, and they are easy to fake here and nearly impossible to trigger against a real sandbox.</p>
<p><strong>Related tools:</strong> <code>MockRestServiceServer</code> (<code>@RestClientTest</code>) is lighter for pure client tests; <strong>MSW</strong> is the frontend equivalent; and WireMock's <strong>record and playback</strong> mode captures real responses from a sandbox and replays them, which gives you realistic fixtures without writing JSON by hand.</p>`
},
{
  q: "How do you organise tests and keep a large suite fast?",
  level: "advanced", tags: ["strategy", "performance"],
  a: `<pre><code>// Tag tests so you can run subsets
@Tag("unit")        class PricingCalculatorTest { }
@Tag("integration") class OrderRepositoryTest { }
@Tag("slow")        class FullImportTest { }</code></pre>
<pre><code>&lt;!-- Maven: fast tests on every push, slow ones on merge --&gt;
&lt;plugin&gt;&lt;artifactId&gt;maven-surefire-plugin&lt;/artifactId&gt;
  &lt;configuration&gt;
    &lt;excludedGroups&gt;integration,slow&lt;/excludedGroups&gt;
    &lt;parallel&gt;classes&lt;/parallel&gt;
    &lt;threadCount&gt;4&lt;/threadCount&gt;
  &lt;/configuration&gt;
&lt;/plugin&gt;
&lt;plugin&gt;&lt;artifactId&gt;maven-failsafe-plugin&lt;/artifactId&gt;   &lt;!-- *IT.java, runs at verify --&gt;
&lt;/plugin&gt;</code></pre>
<p><strong>The biggest win in a Spring codebase is context caching.</strong> Spring caches the application context and reuses it across test classes with <em>exactly the same</em> configuration. Every different combination of annotations, properties and mocked beans creates a new context, and each one costs seconds.</p>
<pre><code>// ✘ Three different contexts = three startups
@SpringBootTest                                       class A { }
@SpringBootTest @MockitoBean(OrderService.class)      class B { }
@SpringBootTest @TestPropertySource(properties="x=1") class C { }

// ✔ One shared configuration, one context, reused by every test class
@SpringBootTest
@ActiveProfiles("test")
public abstract class IntegrationTestBase {
    @Container @ServiceConnection
    static final PostgreSQLContainer&lt;?&gt; DB = new PostgreSQLContainer&lt;&gt;("postgres:16-alpine");
    static { DB.start(); }                            // singleton container, started once
}</code></pre>
<p><strong>Other things to change, roughly in order of impact:</strong></p>
<ol>
<li><strong>Fewer <code>@SpringBootTest</code> classes</strong>: prefer plain unit tests and slice tests. Most logic needs no container at all.</li>
<li><strong>One shared Testcontainer</strong> for the whole suite instead of one per class, plus <code>withReuse(true)</code> when running locally.</li>
<li><strong>Running tests in parallel</strong>, but only if they really are independent; shared database state will show up straight away.</li>
<li><strong>Split the pipeline</strong>: unit tests on every push, integration tests on merge, full end-to-end tests nightly.</li>
<li><strong>Measure</strong>: surefire reports show the slowest classes, and usually a handful of them take most of the time.</li>
</ol>
<p><strong>The target:</strong> first feedback in under ten minutes. Beyond that, people bundle up commits and stop running tests locally, which defeats the point of having them.</p>`
},
{
  q: "What is the difference between verification and validation, and what is a test double taxonomy?",
  level: "beginner", tags: ["terminology", "quality"],
  a: `<ul>
<li><strong>Verification</strong>: "are we building the product <em>right</em>?" Does the code meet its specification? Unit tests, integration tests, static analysis.</li>
<li><strong>Validation</strong>: "are we building the <em>right</em> product?" Does it solve the user's real problem? User acceptance testing, usability testing, A/B tests, and talking to users.</li>
</ul>
<p>A system can be perfectly verified and still completely wrong: a flawless version of a feature nobody wanted. That difference is why "all tests pass" is not the same as "this works".</p>
<p><strong>The kinds of test double</strong> (Meszaros), from simplest to most capable:</p>
<table>
<tr><th>Double</th><th>Behaviour</th><th>Example</th></tr>
<tr><td><strong>Dummy</strong></td><td>Passed but never used</td><td><code>null</code> to satisfy a signature</td></tr>
<tr><td><strong>Stub</strong></td><td>Returns canned answers</td><td><code>given(repo.findById(1)).willReturn(order)</code></td></tr>
<tr><td><strong>Spy</strong></td><td>A real object that records calls</td><td><code>@Spy</code> on a real calculator</td></tr>
<tr><td><strong>Mock</strong></td><td>Pre-programmed with expectations; verification is the point</td><td><code>then(email).should().send(any())</code></td></tr>
<tr><td><strong>Fake</strong></td><td>A working lightweight implementation</td><td>In-memory repository, H2, a <code>Map</code>-backed cache</td></tr>
</table>
<pre><code>// A FAKE is often more readable than a pile of stubbing
class InMemoryOrderRepository implements OrderRepository {
    private final Map&lt;String, Order&gt; store = new ConcurrentHashMap&lt;&gt;();
    public Optional&lt;Order&gt; findById(String id) { return Optional.ofNullable(store.get(id)); }
    public Order save(Order o) { store.put(o.id(), o); return o; }
}
// The test reads like the real thing, and it exercises real logic
// instead of your assumptions about what the repository returns.</code></pre>
<p><strong>The practical advice:</strong> the difference that matters day to day is checking <em>state</em> (assert on the result; prefer this) versus checking <em>behaviour</em> (assert on the interaction; use it when there is no result to look at, such as an email being sent). Using too many mocks ties tests to the implementation, so a perfectly good refactor breaks a hundred tests that were never checking anything real.</p>`
},
{
  q: "How do you test error handling, retries and resilience patterns?",
  level: "advanced", tags: ["resilience", "integration"],
  a: `<pre><code>// 1. Retry — verify it retries the right number of times, on the right exceptions
@Test
void retriesTransientFailuresThenSucceeds() {
    given(client.charge(any()))
            .willThrow(new SocketTimeoutException())
            .willThrow(new SocketTimeoutException())
            .willReturn(Receipt.ok("r-1"));           // succeeds on the third attempt

    var result = service.pay(order);

    assertThat(result.reference()).isEqualTo("r-1");
    then(client).should(times(3)).charge(any());
}

@Test
void doesNotRetryPermanentFailures() {
    given(client.charge(any())).willThrow(new CardDeclinedException());

    assertThatThrownBy(() -&gt; service.pay(order)).isInstanceOf(PaymentDeclinedException.class);
    then(client).should(times(1)).charge(any());       // NOT retried — this is the real test
}

// 2. Circuit breaker — drive it into the OPEN state and assert fail-fast
@Test
void opensCircuitAfterRepeatedFailures() {
    given(client.charge(any())).willThrow(new ServiceUnavailableException());

    for (int i = 0; i &lt; 10; i++) {
        try { service.pay(order); } catch (Exception ignored) { }
    }
    assertThat(registry.circuitBreaker("payment").getState()).isEqualTo(State.OPEN);

    // Once open, calls must fail immediately WITHOUT touching the downstream
    clearInvocations(client);
    assertThatThrownBy(() -&gt; service.pay(order)).isInstanceOf(CallNotPermittedException.class);
    then(client).shouldHaveNoInteractions();
}

// 3. Timeout — WireMock with a fixed delay proves the timeout is configured
stubFor(post("/v1/charges").willReturn(aResponse().withFixedDelay(5000)));</code></pre>
<p>Check that temporary failures <em>are</em> retried and permanent ones are <em>not</em>. Retrying a card decline eleven times is a real bug: it wastes time, may set off fraud detection, and delays the error the user sees. That test is the one that catches a wrong <code>retryOn</code> list.</p>
<p><strong>Why testing resilience settings matters:</strong> circuit breakers, retries and timeouts are usually set in YAML and never exercised until a real outage. Then you discover the timeout was never applied, or the breaker's threshold could never be reached. A setting you have never seen work is a guess.</p>
<p>For the whole-system version, mention <strong>chaos testing</strong>: deliberately adding delays and failures (Chaos Monkey, Litmus, or a Toxiproxy sidecar) in a staging environment, to check the behaviour end to end instead of one unit at a time.</p>`
},
{
  q: "What is snapshot testing and approval testing?",
  level: "advanced", tags: ["techniques"],
  a: `<p><strong>Approval (golden master) testing</strong> compares output with a file that was approved earlier, instead of hand-written assertions. It shines when the expected output is large, or tedious to check field by field.</p>
<pre><code>@Test
void generatesInvoicePdfContent() {
    String rendered = invoiceRenderer.renderText(sampleInvoice());
    Approvals.verify(rendered);          // compares against InvoiceTest.approved.txt
    // First run: writes a .received.txt and FAILS.
    // You inspect it, and if correct, rename it to .approved.txt and commit it.
}

// JSON contract snapshot
@Test
void orderResponseShapeIsStable() throws Exception {
    String json = mvc.perform(get("/api/v1/orders/1"))
                     .andReturn().getResponse().getContentAsString();
    Approvals.verifyJson(json);          // any field added/removed/renamed fails the test
}</code></pre>
<p><strong>Where it is really valuable:</strong></p>
<ul>
<li><strong>API response contracts</strong>: a snapshot fails as soon as a field is renamed or removed, which is exactly the change that quietly breaks consumers.</li>
<li><strong>Generated output</strong>: reports, emails, CSV exports, SQL produced by a query builder.</li>
<li><strong>Characterisation tests on legacy code</strong>: capture what the code does now before refactoring it, without needing to understand it first. This is probably its best use.</li>
</ul>
<p><strong>The dangers, which you must mention:</strong></p>
<ul>
<li><strong>Approving without looking.</strong> If the routine is "test failed, run <code>--update-snapshots</code>, commit", the test checks nothing. Approval must be a real human review, and the diff must show up in the pull request.</li>
<li><strong>Unpredictable values</strong>: timestamps, UUIDs, map ordering and locale-dependent formatting make snapshots fail at random. Remove them: inject a fixed <code>Clock</code>, use predictable IDs, and normalise before comparing.</li>
<li><strong>Snapshots that cover too much</strong>: snapshotting a whole page means every unrelated change fails the test, and people stop reading the diffs.</li>
</ul>
<p><strong>The balanced position:</strong> "I use it for the shape of contracts, and to pin down legacy behaviour before a refactor. I would not use it instead of explicit assertions about business rules. A snapshot tells you something changed, not whether the result is <em>correct</em>."</p>`
},
{
  q: "How do you test observability: logs, metrics and traces?",
  level: "advanced", tags: ["observability", "production"],
  a: `<p>Observability code is production code, and it fails silently. A metric with the wrong tag, or a log missing its correlation ID, is only noticed during an incident, which is the worst possible time.</p>
<pre><code>// Metrics — assert the meter exists with the right name and tags
@Test
void recordsOrderPlacedMetric() {
    var registry = new SimpleMeterRegistry();
    var service = new OrderService(registry, repo);

    service.place(orderFor("web", "INR"));

    assertThat(registry.get("orders.placed")
                       .tags("channel", "web", "currency", "INR")
                       .counter().count()).isEqualTo(1.0);
}

@Test
void doesNotUseUnboundedTagValues() {          // guards against cardinality explosion
    service.place(order);
    var tags = registry.get("orders.placed").counter().getId().getTags();
    assertThat(tags).noneMatch(t -&gt; t.getKey().equals("orderId"));   // NEVER tag by id
}</code></pre>
<pre><code>// Logs — capture with a list appender and assert on structure, not prose
@Test
void logsFailureWithCorrelationId() {
    var appender = new ListAppender&lt;ILoggingEvent&gt;();
    ((Logger) LoggerFactory.getLogger(OrderService.class)).addAppender(appender);
    appender.start();

    MDC.put("traceId", "b7d3f1");
    assertThatThrownBy(() -&gt; service.place(invalid));

    assertThat(appender.list)
            .anySatisfy(e -&gt; {
                assertThat(e.getLevel()).isEqualTo(Level.ERROR);
                assertThat(e.getMDCPropertyMap()).containsEntry("traceId", "b7d3f1");
            });
}

// And the negative test that actually matters
@Test
void neverLogsTheCardNumber() {
    service.pay(paymentWith("4111111111111111"));
    assertThat(appender.list).noneMatch(e -&gt; e.getFormattedMessage().contains("4111"));
}</code></pre>
<p><strong>What is worth testing, and why:</strong> metric names and tags (a renamed metric quietly breaks every dashboard and alert); the number of tag values (a tag with unlimited values can take Prometheus down, not just slow it); correlation IDs reaching the MDC and downstream calls; and (the test people never write) that secrets and personal data are <em>not</em> logged.</p>
<p><strong>A good way to put it:</strong> "Dashboards and alerts depend on an interface my code publishes. If I could not rename a public API field without a test failing, I should not be able to quietly rename a metric either."</p>`
}
]);
