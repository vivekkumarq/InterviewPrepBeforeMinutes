appendTopic("spring-core", [
{
  q: "Why is constructor injection preferred over field injection? Give four concrete reasons",
  level: "beginner", hot: true, tags: ["di", "best-practice"],
  companies: ["TCS", "Infosys", "Accenture", "Cognizant", "Capgemini", "LTIMindtree"],
  a: `<pre><code>// ✘ Field injection
@Service
public class OrderService {
    @Autowired private OrderRepository repo;
    @Autowired private PaymentClient payment;
    @Autowired private NotificationService notifier;
    // ... and eight more, none of them visible from outside
}

// ✔ Constructor injection (@Autowired unnecessary since Spring 4.3)
@Service
public class OrderService {
    private final OrderRepository repo;
    private final PaymentClient payment;

    public OrderService(OrderRepository repo, PaymentClient payment) {
        this.repo = repo;
        this.payment = payment;
    }
}
// With Lombok: @RequiredArgsConstructor + final fields</code></pre>
<ol>
<li><strong>Immutability.</strong> Fields can be <code>final</code>, so a dependency cannot be swapped while running, and the object is safely visible to all threads.</li>
<li><strong>You can test without Spring.</strong> <code>new OrderService(mockRepo, mockClient)</code> works in a plain unit test. Field injection needs reflection or a container, which is why those tests end up as slow <code>@SpringBootTest</code> runs.</li>
<li><strong>The compiler enforces required dependencies.</strong> You cannot build a half-wired object. With field injection, a missing bean shows up as a <code>NullPointerException</code> the first time it is used.</li>
<li><strong>It shows design problems.</strong> A constructor with twelve parameters looks obviously wrong and pushes you to refactor. Twelve <code>@Autowired</code> fields look tidy and hide the problem.</li>
</ol>
<p><strong>A fifth reason worth adding:</strong> with constructor injection, circular dependencies <strong>fail fast at startup</strong>. Field injection lets Spring get around the cycle by handing out a half-built bean, which works until it does not. Spring Boot 2.6+ rejects circular references by default for exactly this reason.</p>
<p><strong>When setter injection is fine:</strong> a dependency that really is optional and has a sensible default. Even then, <code>Optional&lt;T&gt;</code> or <code>ObjectProvider&lt;T&gt;</code> in the constructor is usually clearer.</p>`
},
{
  q: "What are the different ways to define a bean in Spring?",
  level: "beginner", hot: true, tags: ["beans", "configuration"],
  companies: ["TCS", "Infosys", "Wipro", "HCL", "Tech Mahindra", "IBM"],
  a: `<pre><code>// 1. Stereotype annotation + component scanning — for YOUR classes
@Service          // or @Component, @Repository, @Controller, @RestController
public class OrderService { }

// 2. @Bean method in a @Configuration class — for THIRD-PARTY classes
@Configuration
public class ClientConfig {
    @Bean
    public WebClient paymentClient(WebClient.Builder builder) {
        return builder.baseUrl("https://pay.acme.com").build();
    }
}

// 3. @Import — pull in configuration explicitly
@Import({SecurityConfig.class, KafkaConfig.class})

// 4. Auto-configuration — a starter registers beans conditionally
// META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports

// 5. Programmatic registration — for dynamic sets of beans
@Component
class TenantRegistrar implements BeanDefinitionRegistryPostProcessor {
    public void postProcessBeanDefinitionRegistry(BeanDefinitionRegistry registry) {
        for (String tenant : discoverTenants()) {
            registry.registerBeanDefinition("ds-" + tenant,
                BeanDefinitionBuilder.genericBeanDefinition(TenantDataSource.class)
                    .addConstructorArgValue(tenant).getBeanDefinition());
        }
    }
}

// 6. Functional registration — AOT-friendly, no reflection
new SpringApplicationBuilder(App.class)
    .initializers((GenericApplicationContext ctx) -&gt;
        ctx.registerBean(AuditService.class, () -&gt; new AuditService(ctx.getBean(Clock.class))))
    .run(args);

// 7. XML — legacy, still found in older enterprise codebases
// &lt;bean id="orderService" class="com.acme.OrderService"/&gt;</code></pre>
<p>Use stereotype annotations for classes you own, <code>@Bean</code> for classes you do not own (or that need construction logic), and register beans in code only when the <em>set</em> of beans really is dynamic: datasources per tenant, plugins.</p>
<p><strong>The follow-up to expect:</strong> "what is the difference between <code>@Component</code> and <code>@Bean</code>?" <code>@Component</code> goes on the class and is found by scanning, so you cannot use it for a third-party type you cannot annotate. <code>@Bean</code> is a factory method you control, which also lets you register several beans of the same type with different settings.</p>`
},
{
  q: "How does Spring resolve a bean when there are multiple implementations of an interface?",
  level: "beginner", hot: true, tags: ["di", "beans"],
  companies: ["Infosys", "TCS", "Accenture", "Cognizant", "Mindtree", "Zoho"],
  a: `<pre><code>public interface PaymentGateway { }

@Component                 class StripeGateway   implements PaymentGateway { }
@Component @Primary        class RazorpayGateway implements PaymentGateway { }
@Component("payuGateway")  class PayuGateway     implements PaymentGateway { }</code></pre>
<p><strong>The order Spring decides in, highest priority first:</strong></p>
<ol>
<li><strong><code>@Qualifier</code> where it is injected</strong>: explicit, and beats everything.</li>
<li><strong><code>@Primary</code> on a bean</strong>: the default winner when nothing else says otherwise.</li>
<li><strong>Matching the parameter name</strong>: a parameter called <code>payuGateway</code> matches the bean with that name.</li>
<li>Otherwise → <code>NoUniqueBeanDefinitionException</code> at startup.</li>
</ol>
<pre><code>// Explicit selection
public OrderService(@Qualifier("payuGateway") PaymentGateway gateway) { }

// Custom qualifier — type-safe, survives refactoring, unlike a string
@Qualifier @Retention(RUNTIME) public @interface Razorpay { }
@Component @Razorpay class RazorpayGateway implements PaymentGateway { }
public OrderService(@Razorpay PaymentGateway gateway) { }

// Inject them ALL — the strategy-registry pattern
@Service
public class PaymentRouter {
    private final Map&lt;String, PaymentGateway&gt; byName;   // bean name -> bean
    private final List&lt;PaymentGateway&gt; all;             // in @Order sequence

    public PaymentRouter(Map&lt;String, PaymentGateway&gt; byName, List&lt;PaymentGateway&gt; all) { }
}</code></pre>
<p><strong>The pattern worth showing off:</strong> injecting a <code>List&lt;T&gt;</code> or <code>Map&lt;String,T&gt;</code> of every implementation is how you build a registry of strategies that is easy to extend: adding a gateway means adding a class, without editing any existing file. That is the Open/Closed Principle, done through the container.</p>
<p><strong>Why a custom qualifier annotation beats <code>@Qualifier("string")</code>:</strong> a typo in a string only fails at startup, and renaming the bean quietly breaks the injection. A custom annotation is checked by the compiler and follows a rename.</p>`
},
{
  q: "What is the Spring IoC container's role and how does it differ from a factory?",
  level: "beginner", tags: ["ioc", "container"],
  companies: ["TCS", "Infosys", "Capgemini", "Wipro", "Deloitte"],
  a: `<p>A factory <em>creates</em> objects when asked. An IoC container also <strong>owns their whole lifecycle and wiring</strong>.</p>
<table>
<tr><th></th><th>Factory</th><th>IoC container</th></tr>
<tr><td>Creation</td><td>You call it</td><td>It calls you: dependencies are pushed in</td></tr>
<tr><td>Wiring</td><td>You pass collaborators</td><td>Resolved automatically from the graph</td></tr>
<tr><td>Lifecycle</td><td>None</td><td><code>@PostConstruct</code>, <code>@PreDestroy</code>, scopes</td></tr>
<tr><td>Cross-cutting concerns</td><td>None</td><td>AOP proxies for transactions, security, caching</td></tr>
<tr><td>Configuration</td><td>Hard-coded</td><td>Externalised, profile-aware, conditional</td></tr>
</table>
<pre><code>// What the container actually does for one bean
1. Read the bean DEFINITION (from scanning, @Bean, or XML)
2. Resolve constructor arguments from the dependency graph
3. Instantiate
4. Inject fields and setters
5. Call *Aware callbacks
6. BeanPostProcessor.postProcessBeforeInitialization  -&gt; @PostConstruct runs here
7. Initialise (afterPropertiesSet, initMethod)
8. BeanPostProcessor.postProcessAfterInitialization   -&gt; AOP PROXY created here
9. Bean is ready and cached in the singleton registry
10. On shutdown: @PreDestroy, destroy(), destroyMethod</code></pre>
<p>Step 8 is why Spring is more than a factory. The object your code receives is often <em>not</em> the object the constructor produced. It is a proxy wrapped around it, which is how <code>@Transactional</code>, <code>@Cacheable</code>, <code>@Async</code> and <code>@PreAuthorize</code> work without any of that logic appearing in your class.</p>
<p><strong>The practical consequence</strong> follows directly: because the behaviour lives in the proxy, calling an annotated method from <em>inside the same class</em> (<code>this.method()</code>) skips it completely. That is the single most common Spring trap, and it falls straight out of understanding the container.</p>
<p><strong>Interviewers also ask "BeanFactory vs ApplicationContext":</strong> <code>BeanFactory</code> is the bare DI container, which creates beans lazily. <code>ApplicationContext</code> adds creating singletons up front (so bad configuration fails at startup, not at 2am), events, i18n, resource loading, and registering post-processors automatically.</p>`
},
{
  q: "Explain @Transactional propagation with a real nested-service example",
  level: "advanced", hot: true, tags: ["transactions", "scenario"],
  companies: ["Amazon", "Oracle", "JPMorgan", "Barclays", "Optum", "Societe Generale"],
  a: `<pre><code>@Service
public class OrderService {

    @Transactional                                   // REQUIRED (default)
    public void placeOrder(Order order) {
        orderRepo.save(order);                       // transaction T1
        auditService.record("ORDER_PLACED", order);  // joins T1 or starts T2?
        paymentService.charge(order);                // if this throws, what rolls back?
    }
}

@Service
public class AuditService {

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String event, Order order) {
        auditRepo.save(new AuditEntry(event, order.id()));
        // Runs in its OWN transaction T2. T1 is SUSPENDED.
        // T2 commits independently -> the audit survives even if the order rolls back.
    }
}</code></pre>
<figure class="fig">
<svg viewBox="0 0 620 150" role="img" aria-label="REQUIRED versus REQUIRES_NEW transaction propagation">
  <text class="dg-t" x="150" y="18" text-anchor="middle">REQUIRED — one transaction</text>
  <rect class="dg-fill" x="20" y="30" width="260" height="34" rx="7"/><text class="dg-s" x="150" y="52" text-anchor="middle">T1: order + audit + payment</text>
  <text class="dg-s" x="150" y="82" text-anchor="middle">payment fails → EVERYTHING rolls back</text>
  <text class="dg-s" x="150" y="100" text-anchor="middle">including the audit record</text>
  <text class="dg-t" x="460" y="18" text-anchor="middle">REQUIRES_NEW — independent</text>
  <rect class="dg-fill" x="330" y="30" width="90" height="34" rx="7"/><text class="dg-s" x="375" y="52" text-anchor="middle">T1 order</text>
  <rect class="dg-fill2" x="426" y="30" width="86" height="34" rx="7"/><text class="dg-s" x="469" y="52" text-anchor="middle">T2 audit</text>
  <rect class="dg-fill" x="518" y="30" width="86" height="34" rx="7"/><text class="dg-s" x="561" y="52" text-anchor="middle">T1 payment</text>
  <text class="dg-s" x="460" y="82" text-anchor="middle">payment fails → T1 rolls back</text>
  <text class="dg-s" x="460" y="100" text-anchor="middle">T2 audit SURVIVES (already committed)</text>
</svg>
</figure>
<table>
<tr><th>Propagation</th><th>Existing transaction</th><th>No transaction</th></tr>
<tr><td><code>REQUIRED</code> (default)</td><td>Join it</td><td>Start one</td></tr>
<tr><td><code>REQUIRES_NEW</code></td><td>Suspend it, start a new one</td><td>Start one</td></tr>
<tr><td><code>SUPPORTS</code></td><td>Join it</td><td>Run without one</td></tr>
<tr><td><code>NOT_SUPPORTED</code></td><td>Suspend it</td><td>Run without one</td></tr>
<tr><td><code>MANDATORY</code></td><td>Join it</td><td><strong>Throw</strong></td></tr>
<tr><td><code>NEVER</code></td><td><strong>Throw</strong></td><td>Run without one</td></tr>
<tr><td><code>NESTED</code></td><td>Savepoint: partial rollback</td><td>Start one</td></tr>
</table>
<p><strong>The trap to raise without being asked:</strong> <code>REQUIRES_NEW</code> uses a <em>second database connection</em> while the first one is paused. With a pool of 10, and 10 outer transactions running at once that each call a <code>REQUIRES_NEW</code> method, the outer transactions hold all 10 connections, and all 10 inner ones wait for a connection that will never be freed. It is a deadlock you caused yourself. Size the pool with this in mind, or avoid nesting.</p>
<p><strong>And the classic:</strong> because this works through a proxy, calling <code>this.record(...)</code> from inside <code>OrderService</code> would skip the proxy completely and run in T1, whatever the annotation says.</p>`
},
{
  q: "What is the difference between @Component and @Configuration, and what is proxyBeanMethods?",
  level: "advanced", hot: true, tags: ["configuration", "internals"],
  companies: ["Amazon", "Oracle", "SAP", "EPAM", "Publicis Sapient"],
  a: `<pre><code>@Configuration                       // "FULL" mode — CGLIB-proxied
public class AppConfig {
    @Bean DataSource dataSource() { return new HikariDataSource(); }

    @Bean OrderRepository orderRepo() {
        return new JdbcOrderRepository(dataSource());   // returns THE singleton
    }
    @Bean AuditRepository auditRepo() {
        return new JdbcAuditRepository(dataSource());   // the SAME singleton
    }
}

@Component                           // "LITE" mode — NOT proxied
public class BadConfig {
    @Bean DataSource dataSource() { return new HikariDataSource(); }
    @Bean OrderRepository orderRepo() {
        return new JdbcOrderRepository(dataSource());   // ✘ a PLAIN Java call
    }                                                    //   -> a SECOND HikariDataSource
}                                                        //   -> two connection pools</code></pre>
<p><strong>How the proxy works:</strong> Spring makes a CGLIB subclass of a <code>@Configuration</code> class and intercepts every <code>@Bean</code> method. When one bean method calls another, it checks the singleton registry first and returns the existing instance instead of running the method again. In lite mode there is no proxy, so <code>dataSource()</code> is an ordinary method call that builds a new object every time.</p>
<pre><code>@Configuration(proxyBeanMethods = false)     // opt out of the proxy deliberately
public class FastConfig {
    @Bean DataSource dataSource() { return new HikariDataSource(); }

    @Bean OrderRepository orderRepo(DataSource ds) {    // ✔ take it as a PARAMETER
        return new JdbcOrderRepository(ds);              //   works in BOTH modes
    }
}</code></pre>
<p><strong>Why <code>proxyBeanMethods = false</code> matters:</strong> it skips generating the CGLIB subclass at startup, which noticeably cuts boot time and works better with GraalVM native image. Every Spring Boot auto-configuration class uses it. It is safe whenever your <code>@Bean</code> methods never call each other.</p>
<p>Pass dependencies in as <strong>method parameters</strong> instead of calling sibling <code>@Bean</code> methods. That works the same way in full and lite mode, makes the dependency obvious, and does not rely on proxies at all, so the configuration is correct whichever mode is used.</p>`
},
{
  q: "How would you implement a custom BeanPostProcessor and what would you use it for?",
  level: "advanced", tags: ["extension", "aop"],
  companies: ["Oracle", "SAP", "Amazon", "ThoughtWorks", "Nagarro"],
  a: `<pre><code>@Component
public class TimingBeanPostProcessor implements BeanPostProcessor, Ordered {

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        Class&lt;?&gt; type = bean.getClass();
        if (!type.isAnnotationPresent(Timed.class)) return bean;

        // Wrap the bean in a proxy that times every method call
        return Proxy.newProxyInstance(
                type.getClassLoader(),
                type.getInterfaces(),
                (proxy, method, args) -&gt; {
                    long start = System.nanoTime();
                    try {
                        return method.invoke(bean, args);
                    } finally {
                        registry.timer("bean.method",
                                "class", type.getSimpleName(),
                                "method", method.getName())
                                .record(System.nanoTime() - start, NANOSECONDS);
                    }
                });
    }

    @Override public int getOrder() { return Ordered.LOWEST_PRECEDENCE; }
}</code></pre>
<p><strong>What Spring itself uses this mechanism for</strong> is the real answer to "what would you use it for?":</p>
<ul>
<li><code>AutowiredAnnotationBeanPostProcessor</code>: handles <code>@Autowired</code> and <code>@Value</code>.</li>
<li><code>CommonAnnotationBeanPostProcessor</code>: <code>@PostConstruct</code>, <code>@PreDestroy</code>, <code>@Resource</code>.</li>
<li><code>AnnotationAwareAspectJAutoProxyCreator</code>: creates every AOP proxy, so <code>@Transactional</code>, <code>@Cacheable</code> and <code>@Async</code> all go through here.</li>
<li><code>ConfigurationPropertiesBindingPostProcessor</code>: fills in <code>@ConfigurationProperties</code>.</li>
</ul>
<p><strong>The trap you must mention:</strong> a <code>BeanPostProcessor</code> is itself a bean, and it must exist <em>before</em> the beans it processes. So anything it depends on is created very early (before the other post-processors are registered), and so is <strong>not</strong> post-processed itself. Spring logs a warning: <em>"is not eligible for getting processed by all BeanPostProcessors"</em>. In practice, that bean will not be proxied, so <code>@Transactional</code> on it quietly does nothing.</p>
<p>Keep <code>BeanPostProcessor</code>s free of dependencies, or inject lazily through <code>ObjectProvider</code>. And prefer plain AOP (<code>@Aspect</code>) when it can do what you need, because a post-processor is a much lower-level tool.</p>`
},
{
  q: "How do Spring profiles work with configuration properties in a multi-environment setup?",
  level: "beginner", hot: true, tags: ["configuration", "production"],
  companies: ["TCS", "Infosys", "Capgemini", "Accenture", "Deloitte", "Cognizant"],
  a: `<pre><code># application.yml — shared defaults, always loaded
spring:
  application.name: order-service
  jpa.open-in-view: false
app:
  retry.max: 3

---
spring:
  config.activate.on-profile: dev
  datasource.url: jdbc:h2:mem:orders
logging.level.com.acme: DEBUG

---
spring:
  config.activate.on-profile: prod
  datasource:
    url: \${DB_URL}
    password: \${DB_PASSWORD}          # from a secret manager, never committed
  jpa.hibernate.ddl-auto: validate
logging.level.root: WARN</code></pre>
<pre><code>// Profile-scoped beans
@Configuration @Profile("prod")
class ProdConfig { @Bean MeterRegistry registry() { return prometheusRegistry(); } }

@Configuration @Profile("!prod")     // everything EXCEPT prod
class DevSeedData { }

@Configuration @Profile({"dev", "test"})
class MockPaymentGateway implements PaymentGateway { }</code></pre>
<pre><code># Activation, in increasing precedence
spring.profiles.active: dev           # in application.yml
SPRING_PROFILES_ACTIVE=prod           # environment variable  (what containers use)
java -Dspring.profiles.active=prod -jar app.jar
java -jar app.jar --spring.profiles.active=prod   # command line wins</code></pre>
<p><strong>Order of priority for properties (highest first)</strong>, which is the part interviewers dig into: command-line arguments → <code>SPRING_APPLICATION_JSON</code> → OS environment variables → profile-specific YAML → <code>application.yml</code> → defaults. Environment variables winning over files is exactly what makes twelve-factor configuration in containers work.</p>
<p><strong>Relaxed binding</strong> means <code>app.retry-max</code>, <code>app.retryMax</code> and <code>APP_RETRYMAX</code> all fill the same property, which is why a Kubernetes environment variable can override a YAML key without any translation.</p>
<p><strong>Advice worth giving:</strong> keep profiles few, and shaped like environments (<code>dev</code>, <code>test</code>, <code>prod</code>). Using them as feature switches creates so many combinations that nobody can follow the configuration; use real feature flags for that. And never put secrets in any profile file; pass them in from the environment.</p>`
}
]);
