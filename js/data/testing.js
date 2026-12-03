registerTopic("testing", [
{
  q: "What is the testing pyramid and why does it matter?",
  level: "beginner", hot: true, tags: ["strategy"],
  a: `<figure class="fig">
<svg viewBox="0 0 480 190" role="img" aria-label="Testing pyramid">
  <polygon points="240,10 300,60 180,60" class="dg-fill2"/>
  <text class="dg-s" x="240" y="45" text-anchor="middle">E2E</text>
  <polygon points="180,64 300,64 340,116 140,116" class="dg-fill"/>
  <text class="dg-s" x="240" y="96" text-anchor="middle">Integration / service tests</text>
  <polygon points="140,120 340,120 390,176 90,176" class="dg-fill"/>
  <text class="dg-s" x="240" y="153" text-anchor="middle">Unit tests</text>
  <text class="dg-s" x="424" y="40" text-anchor="middle">few</text>
  <text class="dg-s" x="424" y="96" text-anchor="middle">some</text>
  <text class="dg-s" x="424" y="153" text-anchor="middle">many</text>
  <text class="dg-s" x="52" y="40" text-anchor="middle">slow</text>
  <text class="dg-s" x="52" y="153" text-anchor="middle">fast</text>
</svg>
<figcaption>Cost, speed and brittleness all increase as you go up.</figcaption>
</figure>
<ul>
<li><strong>Unit tests</strong>: one class or method on its own. They take milliseconds, give the same result every time, and point straight at what broke. They should be most of your tests.</li>
<li><strong>Integration tests</strong>: several components together, with a real database or message broker. They take seconds, and catch wiring, mapping and query bugs that unit tests cannot.</li>
<li><strong>End-to-end tests</strong>: the whole system, driven through the UI or the API. They take minutes, fail randomly at times, and are expensive to maintain. Keep them to the most important user journeys.</li>
</ul>
<p><strong>The anti-pattern is the "ice cream cone"</strong>: few unit tests and many slow end-to-end tests. The signs: a 45-minute pipeline, random failures that people re-run instead of investigating, and failure messages that tell you something is broken but not what.</p>
<p>The pyramid is about <em>how fast you get feedback and how precisely a failure points to the cause</em>, not a strict rule about ratios. A test that fails in 50 ms and names the broken method is worth ten that fail after five minutes and say "checkout did not work".</p>`
},
{
  q: "What are the main JUnit 5 annotations and how does it differ from JUnit 4?",
  level: "beginner", hot: true, tags: ["junit"],
  a: `<pre><code>class OrderServiceTest {

    @BeforeAll  static void initAll()  { }      // once per class (must be static)
    @BeforeEach void setUp()           { }      // before every test
    @AfterEach  void tearDown()        { }
    @AfterAll   static void cleanUp()  { }

    @Test
    @DisplayName("rejects an order when stock is insufficient")
    void rejectsWhenOutOfStock() { }

    @ParameterizedTest
    @ValueSource(ints = { -1, 0 })
    void rejectsNonPositiveQuantity(int qty) { }

    @ParameterizedTest
    @CsvSource({ "100, 0.10, 90", "200, 0.25, 150" })
    void appliesDiscount(BigDecimal total, BigDecimal rate, BigDecimal expected) { }

    @ParameterizedTest @MethodSource("invalidOrders")
    void rejectsInvalid(Order o) { }
    static Stream&lt;Order&gt; invalidOrders() { return Stream.of(...); }

    @RepeatedTest(5) void isStable() { }
    @Disabled("flaky — see JIRA-421") void skipped() { }
    @Nested class WhenCustomerIsNew { @Test void appliesWelcomeDiscount() { } }
    @Tag("slow") void heavy() { }
    @Timeout(2) void mustBeFast() { }
}</code></pre>
<table>
<tr><th>JUnit 4</th><th>JUnit 5</th></tr>
<tr><td><code>@Before</code> / <code>@After</code></td><td><code>@BeforeEach</code> / <code>@AfterEach</code></td></tr>
<tr><td><code>@BeforeClass</code> / <code>@AfterClass</code></td><td><code>@BeforeAll</code> / <code>@AfterAll</code></td></tr>
<tr><td><code>@Ignore</code></td><td><code>@Disabled</code></td></tr>
<tr><td><code>@RunWith</code>, one runner only</td><td><code>@ExtendWith</code>, multiple extensions</td></tr>
<tr><td><code>@Test(expected = X.class)</code></td><td><code>assertThrows(X.class, () -&gt; ...)</code></td></tr>
<tr><td>Public test classes/methods required</td><td>Package-private is fine</td></tr>
</table>
<p>JUnit 5 is split into modules: Platform (the engine), Jupiter (the new API) and Vintage (runs JUnit 4 tests). That is what lets you migrate a bit at a time. Point out <code>@ParameterizedTest</code> and <code>@Nested</code>: they are the features that improve real test suites the most.</p>`
},
{
  q: "How do you use Mockito effectively?",
  level: "beginner", hot: true, tags: ["mockito"],
  a: `<pre><code>@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock  OrderRepository repo;
    @Mock  PaymentClient payment;
    @Spy   PricingCalculator calculator = new PricingCalculator();   // real object, partial stub
    @InjectMocks OrderService service;                                // constructor-injected

    @Captor ArgumentCaptor&lt;Order&gt; orderCaptor;

    @Test
    void savesOrderWithCalculatedTotal() {
        given(payment.charge(any())).willReturn(Receipt.ok("r-1"));
        given(repo.save(any(Order.class))).willAnswer(inv -&gt; inv.getArgument(0));

        service.place(new CreateOrderRequest("c-1", List.of(item)));

        then(repo).should().save(orderCaptor.capture());          // verify + capture
        assertThat(orderCaptor.getValue().total()).isEqualByComparingTo("199.00");
        then(payment).should(times(1)).charge(any());
        then(payment).shouldHaveNoMoreInteractions();
    }

    @Test
    void propagatesPaymentFailure() {
        given(payment.charge(any())).willThrow(new PaymentDeclinedException("insufficient"));

        assertThatThrownBy(() -&gt; service.place(request))
            .isInstanceOf(OrderFailedException.class)
            .hasCauseInstanceOf(PaymentDeclinedException.class);

        then(repo).should(never()).save(any());                   // nothing was persisted
    }
}</code></pre>
<p><strong>Points that show maturity:</strong></p>
<ul>
<li><strong>Only mock what you own, and what is slow or unpredictable</strong>: external clients, time, randomness. Do not mock value objects or the class you are testing.</li>
<li><strong>Prefer <code>@Mock</code> plus a constructor over <code>@InjectMocks</code></strong>; <code>@InjectMocks</code> fails silently when it cannot inject a dependency, leaving you with a confusing NullPointerException.</li>
<li><strong>Never mock code you do not own</strong> without wrapping it first. Mocking a third-party library just records your <em>assumptions</em> about it, and tests nothing when the library behaves differently.</li>
<li><strong>Too many mocks is a design smell.</strong> If a test needs eight mocks, the class has eight dependencies and should be split.</li>
<li>Static methods need <code>mockStatic</code> (mockito-inline), but needing it usually means the static call should have been injected instead.</li>
</ul>`
},
{
  q: "What are the Spring Boot test slices and when do you use each?",
  level: "advanced", hot: true, tags: ["spring", "integration"],
  a: `<table>
<tr><th>Annotation</th><th>Loads</th><th>Use for</th></tr>
<tr><td>None (plain JUnit)</td><td>Nothing</td><td>Business logic: fastest, should be most of your tests</td></tr>
<tr><td><code>@WebMvcTest</code></td><td>Controllers, filters, converters, <code>@ControllerAdvice</code></td><td>Request mapping, validation, serialisation, status codes</td></tr>
<tr><td><code>@DataJpaTest</code></td><td>JPA, repositories, an embedded DB; rolls back each test</td><td>Queries, mappings, constraints</td></tr>
<tr><td><code>@JsonTest</code></td><td>Jackson only</td><td>Serialisation contracts</td></tr>
<tr><td><code>@RestClientTest</code></td><td>RestTemplate/WebClient + MockRestServiceServer</td><td>Outbound HTTP clients</td></tr>
<tr><td><code>@DataRedisTest</code>, <code>@JdbcTest</code>, <code>@GraphQlTest</code></td><td>The matching slice</td><td>As named</td></tr>
<tr><td><code>@SpringBootTest</code></td><td>The whole context</td><td>End-to-end integration: use sparingly</td></tr>
</table>
<pre><code>@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService service;          // @MockBean before Boot 3.4

    @Test void returns400OnInvalidBody() throws Exception {
        mvc.perform(post("/api/v1/orders").contentType(APPLICATION_JSON).content("{}"))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.errors").isArray());
    }
}

@DataJpaTest
@AutoConfigureTestDatabase(replace = NONE)     // use the real DB (Testcontainers), not H2
class OrderRepositoryTest {
    @Autowired OrderRepository repo;
    @Autowired TestEntityManager em;
}</code></pre>
<p><strong>The performance point that matters in a real codebase:</strong> Spring <em>caches</em> the application context and reuses it across test classes that have the same configuration. Every different combination of annotations, properties and mocked beans creates a <em>new</em> context. So carelessly changing <code>@TestPropertySource</code>, or adding one extra <code>@MockitoBean</code> in each class, can multiply your build time. Keep your test configuration consistent, and you can cut a suite's run time dramatically.</p>
<p>Also: replace H2 with PostgreSQL in Testcontainers. H2 accepts SQL that PostgreSQL rejects, and behaves differently on locking, types and JSON. Tests that pass on H2 and fail in production are worse than no tests.</p>`
},
{
  q: "What is Testcontainers and why use it over an in-memory database?",
  level: "advanced", hot: true, tags: ["integration", "testcontainers"],
  a: `<p>Testcontainers starts real dependencies in Docker containers while your tests run: the same PostgreSQL, Kafka, Redis or Elasticsearch you run in production.</p>
<pre><code>@SpringBootTest
@Testcontainers
class OrderIntegrationTest {

    @Container
    static PostgreSQLContainer&lt;?&gt; postgres =
        new PostgreSQLContainer&lt;&gt;("postgres:16-alpine")
            .withReuse(true);                     // reuse across runs — big speedup locally

    @Container
    static KafkaContainer kafka =
        new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.6.0"));

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", postgres::getJdbcUrl);
        r.add("spring.datasource.username", postgres::getUsername);
        r.add("spring.datasource.password", postgres::getPassword);
        r.add("spring.kafka.bootstrap-servers", kafka::getBootstrapServers);
    }
}

// Spring Boot 3.1+: even simpler with @ServiceConnection — no @DynamicPropertySource needed
@Container @ServiceConnection
static PostgreSQLContainer&lt;?&gt; postgres = new PostgreSQLContainer&lt;&gt;("postgres:16-alpine");</code></pre>
<p><strong>Why it beats H2:</strong> H2's PostgreSQL mode is only an imitation. It differs on JSONB, arrays, edge cases in window functions, <code>ON CONFLICT</code>, locking, sequences and type conversion. Every difference is a bug that passes CI and fails in production, which is the worst way to fail. Testing against the real database also lets you test migrations, native queries and database-specific features.</p>
<p><strong>Practical notes:</strong> use <code>static</code> containers so one instance is shared by the whole class (a new container per test is very slow); turn on reuse when running locally; use the same image tag as production; and know the cost: Docker must be available in CI, and starting containers adds seconds, so keep these tests fewer than your unit tests. Singleton containers and <code>@ServiceConnection</code> make this manageable in a large suite.</p>`
},
{
  q: "What makes a good unit test?",
  level: "beginner", hot: true, tags: ["quality"],
  a: `<p><strong>The FIRST principles:</strong></p>
<ul>
<li><strong>Fast</strong>: milliseconds. Slow tests get skipped.</li>
<li><strong>Isolated / Independent</strong>: no shared state; they work in any order, and never rely on another test having run.</li>
<li><strong>Repeatable</strong>: the same result every time, on any machine. No real clock, randomness, network or file system.</li>
<li><strong>Self-validating</strong>: they pass or fail on their own; nobody has to read log output to decide.</li>
<li><strong>Timely</strong>: written with the code, or before it.</li>
</ul>
<p><strong>Structure: Arrange-Act-Assert</strong>, with a name that describes the behaviour:</p>
<pre><code>@Test
void rejectsOrderWhenStockIsInsufficient() {
    // Arrange
    given(inventory.available("SKU-1")).willReturn(2);
    var request = new CreateOrderRequest("c-1", List.of(new Item("SKU-1", 5)));

    // Act
    var thrown = catchThrowable(() -&gt; service.place(request));

    // Assert — ONE logical assertion about ONE behaviour
    assertThat(thrown).isInstanceOf(InsufficientStockException.class)
                      .hasMessageContaining("SKU-1");
}</code></pre>
<p><strong>The most important rule:</strong> <strong>test behaviour, not implementation.</strong> A test that checks "the service called <code>repository.save()</code> exactly once with these three fields" breaks every time you refactor, even though nothing is wrong. A test that checks "after placing an order, you can fetch it with status PENDING" survives refactoring and still catches real bugs. Fragile tests are worse than no tests, because they teach the team to distrust the suite.</p>
<p>Also: name tests as sentences (<code>rejectsOrderWhenStockIsInsufficient</code>, not <code>test1</code>), so a CI failure report reads like a description of what broke.</p>`
},
{
  q: "What is TDD and would you actually use it?",
  level: "advanced", tags: ["process"],
  a: `<p><strong>Red-Green-Refactor:</strong> write a failing test → write the least code that makes it pass → refactor, with the test as a safety net. Repeat in small cycles.</p>
<p><strong>What TDD really gives you:</strong></p>
<ul>
<li><strong>Pressure towards better design.</strong> Code that is hard to test is usually too tightly coupled, and TDD shows you that before you have written 500 lines.</li>
<li><strong>You actually write the tests.</strong> Tests left until "after" often never get written.</li>
<li><strong>The confidence to refactor</strong>, which is what keeps a codebase healthy over the years.</li>
<li><strong>Clear requirements</strong>: you cannot write the test without deciding what the behaviour should be.</li>
</ul>
<p><strong>An honest answer about where it fits:</strong></p>
<ul>
<li><strong>Excellent for:</strong> algorithms and business-rule code with clear inputs and outputs: pricing, validation, state machines, parsers. Also excellent for <em>fixing bugs</em>: write a failing test that reproduces the bug first, and you both prove the fix and stop the bug coming back.</li>
<li><strong>Awkward for:</strong> exploratory work where you do not know the design yet, UI layout, and thin glue code where the test would just repeat what the framework does.</li>
</ul>
<blockquote><p><strong>How I would answer:</strong> "I use TDD where it helps rather than everywhere: always for bug fixes and complex business logic, less for exploratory or integration code, where I write the tests straight after instead of before. What I insist on is that the code is tested and the tests mean something; the order is a tool, not a belief system."</p></blockquote>
<p>That answer is more believable than claiming 100% TDD, which few teams really practise.</p>`
},
{
  q: "How do you test asynchronous and time-dependent code?",
  level: "advanced", hot: true, tags: ["async", "quality"],
  a: `<p><strong>Never use <code>Thread.sleep()</code> in a test.</strong> It makes the suite slow and unreliable: too short and it fails at random, too long and the build crawls.</p>
<pre><code>// Awaitility — poll until a condition holds, with a timeout
await().atMost(5, SECONDS)
       .pollInterval(100, MILLISECONDS)
       .untilAsserted(() -&gt; assertThat(repo.findByRef("r-1")).isPresent());

// Kafka consumer test
kafkaTemplate.send("orders", event);
await().atMost(10, SECONDS)
       .until(() -&gt; processedRepo.existsById(event.id()));

// CompletableFuture — assert on the future, do not block indefinitely
assertThat(service.fetchAsync(id))
    .succeedsWithin(Duration.ofSeconds(2))
    .satisfies(c -&gt; assertThat(c.name()).isEqualTo("Vivek"));</code></pre>
<p><strong>For logic that depends on time, inject the clock.</strong> This is the key design decision, because code that calls <code>Instant.now()</code> directly cannot be tested:</p>
<pre><code>@Service
class TokenService {
    private final Clock clock;                              // injected

    boolean isExpired(Token t) { return Instant.now(clock).isAfter(t.expiresAt()); }
}

@Bean Clock clock() { return Clock.systemUTC(); }

// In the test — time is now deterministic and controllable
var fixed = Clock.fixed(Instant.parse("2026-09-06T10:00:00Z"), ZoneOffset.UTC);
var service = new TokenService(fixed);</code></pre>
<p><strong>Other techniques:</strong> for scheduled jobs, test the <em>method</em> directly instead of waiting for the scheduler; for concurrency, use <code>CountDownLatch</code> to control the order exactly; and treat any test that fails at random as a bug to fix or delete, never one to just re-run. A suite that people re-run whenever it fails is no longer a safety net.</p>`
},
{
  q: "What is code coverage and is it a useful metric?",
  level: "beginner", tags: ["metrics", "quality"],
  a: `<p>Coverage measures which lines and branches ran during the tests. JaCoCo is the standard tool for Java.</p>
<pre><code>&lt;plugin&gt;
  &lt;groupId&gt;org.jacoco&lt;/groupId&gt;&lt;artifactId&gt;jacoco-maven-plugin&lt;/artifactId&gt;
  &lt;executions&gt;
    &lt;execution&gt;&lt;goals&gt;&lt;goal&gt;prepare-agent&lt;/goal&gt;&lt;/goals&gt;&lt;/execution&gt;
    &lt;execution&gt;&lt;id&gt;check&lt;/id&gt;&lt;phase&gt;verify&lt;/phase&gt;
      &lt;goals&gt;&lt;goal&gt;check&lt;/goal&gt;&lt;/goals&gt;
      &lt;configuration&gt;&lt;rules&gt;&lt;rule&gt;&lt;limits&gt;&lt;limit&gt;
        &lt;counter&gt;BRANCH&lt;/counter&gt;&lt;minimum&gt;0.70&lt;/minimum&gt;
      &lt;/limit&gt;&lt;/limits&gt;&lt;/rule&gt;&lt;/rules&gt;&lt;/configuration&gt;
    &lt;/execution&gt;
  &lt;/executions&gt;
&lt;/plugin&gt;</code></pre>
<p><strong>The honest view, and the answer interviewers want:</strong></p>
<ul>
<li>Coverage tells you what is <strong>definitely not tested</strong>. That is really useful: 20% coverage is a real problem.</li>
<li>It does <strong>not</strong> tell you that the tested code is <em>correct</em>. A test with no assertions gives 100% coverage and checks nothing.</li>
<li><strong>Goodhart's law applies:</strong> once coverage becomes a target, people write pointless tests for getters to hit the number. The number goes up, and quality does not.</li>
</ul>
<p><strong>What I would actually do:</strong> track <strong>branch</strong> coverage rather than line coverage (it catches untested conditions); set a minimum rather than a target (say 70–80%); require that coverage does not <em>drop</em> in a pull request; focus coverage on business logic rather than DTOs and configuration; and run <strong>mutation testing</strong> (PIT) now and then. It deliberately plants bugs and checks whether any test fails, which measures how <em>good</em> the tests are, not just whether code ran.</p>`
},
{
  q: "What are contract tests and why do they matter in microservices?",
  level: "advanced", hot: true, tags: ["microservices", "contracts"],
  a: `<p><strong>The problem:</strong> a provider service renames a field; every test in the provider's repository still passes; and the consumer breaks in production. End-to-end tests would catch it, but they are slow, unreliable, and need every service running.</p>
<p><strong>Consumer-driven contract testing</strong> solves this: the consumer writes down what it expects, and the provider's CI checks that it meets every consumer's expectations <em>before</em> merging.</p>
<pre><code>// Spring Cloud Contract — the contract, written by/with the consumer
Contract.make {
    request {
        method 'GET'
        url '/api/v1/orders/42'
        headers { header('Authorization', anyNonBlankString()) }
    }
    response {
        status 200
        body([ id: 42, status: 'PAID', total: 199.00 ])
        headers { contentType(applicationJson()) }
    }
}</code></pre>
<p><strong>What happens then:</strong></p>
<ul>
<li>The <strong>provider</strong> gets tests generated from the contract; if a change breaks it, the provider's build fails straight away with a clear message.</li>
<li>The <strong>consumer</strong> gets a generated stub (WireMock) that behaves exactly like the contract, so its tests run fast and offline, but against a shape that has been checked.</li>
</ul>
<p><strong>Why this kind of test pays off most in microservices:</strong> it gives you most of the confidence of end-to-end testing at the speed of unit tests, without a full environment. It turns "will this break someone?" from a hope into a failing build, and it lets teams deploy on their own, which is the whole point of microservices.</p>
<p>Tools: Spring Cloud Contract (built for the JVM, and generates both sides) and Pact (works across languages, with a broker that tracks which consumer versions work with which provider versions: the "can-i-deploy" check).</p>`
},
{
  q: "How do you test a Kafka consumer and producer?",
  level: "advanced", tags: ["kafka", "integration"],
  a: `<pre><code>// 1. Unit — test the handler directly, no Kafka at all. Do this most.
@Test void marksOrderPaid() {
    handler.handle(new PaymentCompletedEvent("o-1", ...));
    then(orderService).should().markPaid("o-1");
}

// 2. Embedded Kafka — fast, no Docker
@SpringBootTest
@EmbeddedKafka(partitions = 1, topics = { "orders" })
class OrderListenerTest {
    @Autowired KafkaTemplate&lt;String, OrderEvent&gt; template;
    @Autowired OrderRepository repo;

    @Test void consumesAndPersists() {
        template.send("orders", "o-1", new OrderEvent("o-1", PAID));

        await().atMost(10, SECONDS)
               .untilAsserted(() -&gt; assertThat(repo.findById("o-1"))
                   .get().extracting(Order::status).isEqualTo(PAID));
    }
}

// 3. Testcontainers Kafka — the real broker, closest to production
@Container static KafkaContainer kafka =
    new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.6.0"));

// 4. Testing the PRODUCER — consume from the topic and assert
@Test void publishesOrderPlaced() {
    var consumer = createTestConsumer("orders");
    service.place(request);
    ConsumerRecord&lt;String, OrderEvent&gt; rec = KafkaTestUtils.getSingleRecord(consumer, "orders");
    assertThat(rec.key()).isEqualTo("o-1");
    assertThat(rec.value().status()).isEqualTo(PLACED);
}</code></pre>
<p><strong>What to test beyond the happy path</strong> (this is what makes the answer stand out):</p>
<ul>
<li><strong>Idempotency</strong>: send the same event twice, and check the effect happened once. This is the most important test for any consumer.</li>
<li><strong>Handling poison messages</strong>: send broken JSON, and check it ends up in the dead-letter topic instead of looping forever.</li>
<li><strong>Retries</strong>: a temporary failure is retried; a permanent one is not.</li>
<li><strong>Compatible serialisation</strong>: an event with an extra field the consumer does not know about still deserialises (a tolerant reader).</li>
</ul>
<p>Always use <code>Awaitility</code> instead of sleeping, and know that embedded Kafka is faster but less realistic than Testcontainers. I would use embedded Kafka for most tests, and Testcontainers for the critical paths.</p>`
},
{
  q: "What is the difference between a mock, a stub, a spy, a fake and a dummy?",
  level: "advanced", tags: ["mockito", "terminology"],
  a: `<table>
<tr><th>Type</th><th>Purpose</th><th>Example</th></tr>
<tr><td><strong>Dummy</strong></td><td>Fills a parameter slot; never actually used</td><td><code>null</code> or an empty object passed to satisfy a signature</td></tr>
<tr><td><strong>Stub</strong></td><td>Returns canned answers to calls made during the test</td><td><code>given(repo.findById(1)).willReturn(order)</code></td></tr>
<tr><td><strong>Spy</strong></td><td>A real object that records how it was called; can partially stub</td><td><code>@Spy</code> on a real calculator, verifying it was invoked</td></tr>
<tr><td><strong>Mock</strong></td><td>Pre-programmed with expectations; <em>verification</em> is the point</td><td><code>then(payment).should().charge(any())</code></td></tr>
<tr><td><strong>Fake</strong></td><td>A working lightweight implementation</td><td>An in-memory <code>Map</code>-backed repository</td></tr>
</table>
<p>Mockito blurs the terms, since everything is called a "mock", but the difference that matters in practice is <strong>checking state vs checking behaviour</strong>:</p>
<ul>
<li>A <strong>stub</strong> lets you assert on the <em>result</em> (state). This is usually what you want.</li>
<li>A <strong>mock</strong> lets you assert on the <em>interaction</em> (behaviour). You need it when there is no result to look at: checking that an email was sent, or that a repository was <em>not</em> called after validation failed.</li>
</ul>
<p>Prefer checking state, because checking interactions ties the test to the implementation. Only check interactions when the interaction <em>is</em> the requirement. And consider <strong>fakes</strong> for repositories: an in-memory version often makes tests both faster and far easier to read than fifteen lines of <code>given(...)</code> stubbing, and it runs real logic instead of your assumptions about it.</p>`
},
{
  q: "How do you test security: authentication and authorization?",
  level: "advanced", tags: ["security", "spring"],
  a: `<pre><code>@WebMvcTest(OrderController.class)
@Import(SecurityConfig.class)                    // slices exclude your security config by default
class OrderControllerSecurityTest {

    @Autowired MockMvc mvc;
    @MockitoBean OrderService service;

    @Test
    void rejectsAnonymous() throws Exception {
        mvc.perform(get("/api/v1/orders/1")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "USER")
    void forbidsUserFromAdminEndpoint() throws Exception {
        mvc.perform(delete("/api/v1/admin/orders/1")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void allowsAdmin() throws Exception {
        mvc.perform(delete("/api/v1/admin/orders/1")).andExpect(status().isNoContent());
    }

    @Test
    void rejectsAnotherUsersOrder() throws Exception {          // the IDOR test
        mvc.perform(get("/api/v1/orders/99")
                .with(jwt().jwt(j -&gt; j.claim("sub", "user-b"))))
           .andExpect(status().isNotFound());                    // 404, not 403 — do not leak existence
    }

    @Test
    void rejectsWriteWithoutCsrf() throws Exception {
        mvc.perform(post("/api/v1/orders").with(user("u")))      // no .with(csrf())
           .andExpect(status().isForbidden());
    }
}</code></pre>
<p><strong>What to cover, including the one people forget:</strong> no login returns 401; the wrong role returns 403; and <strong>ownership</strong>: a logged-in user cannot read or change another user's data. That last one is broken object-level authorization, the number one item in the OWASP API Top 10, and it is exactly the test that gets skipped because the endpoint "works".</p>
<p>Also test method-level security (<code>@WithMockUser</code> on service tests), expired tokens and invalid signatures, and add automatic dependency and container scanning to CI, so known CVEs fail the build.</p>`
}
]);
