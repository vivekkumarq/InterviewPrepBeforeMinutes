appendTopic("java-oop", [
{
  q: "What is the Open/Closed Principle in practice. Show a refactor",
  level: "beginner", hot: true, tags: ["solid", "design"],
  a: `<p>Software should be open for extension but closed for modification. The sign that the rule is being broken: a condition you have to edit every time a new requirement comes in.</p>
<pre><code>// Before — every new format means editing this method and re-testing everything
public byte[] export(Report r, String format) {
    if ("PDF".equals(format))       return toPdf(r);
    else if ("CSV".equals(format))  return toCsv(r);
    else if ("XLSX".equals(format)) return toXlsx(r);
    throw new IllegalArgumentException(format);
}

// After — a new format is a new class; nothing existing is touched
public interface ReportExporter {
    String format();
    byte[] export(Report r);
}

@Service
public class ExportService {
    private final Map&lt;String, ReportExporter&gt; exporters;

    public ExportService(List&lt;ReportExporter&gt; all) {          // Spring injects every bean
        this.exporters = all.stream().collect(toMap(ReportExporter::format, identity()));
    }
    public byte[] export(Report r, String format) {
        return Optional.ofNullable(exporters.get(format))
                .orElseThrow(() -&gt; new UnsupportedFormatException(format))
                .export(r);
    }
}</code></pre>
<p><strong>What you gain:</strong> adding XML export cannot break PDF export, each exporter can be tested on its own, and the change only adds code, so the code review is easy.</p>
<p>Do not build this abstraction for a condition with two branches that never change. Apply OCP where you have proof that things vary. The third time you edit the same switch is the signal.</p>`
},
{
  q: "What is the difference between association and dependency? Explain coupling types",
  level: "advanced", tags: ["design"],
  a: `<p><strong>Association</strong> is a structural relationship: one object holds a reference to another in a field. <strong>Dependency</strong> is weaker and temporary: one class uses another as a method parameter, a local variable or a return type, without keeping it.</p>
<p><strong>Kinds of coupling, from worst to best:</strong></p>
<ol>
<li><strong>Content coupling</strong>: one module changes another's insides directly. The worst.</li>
<li><strong>Common coupling</strong>: modules share global state that can change.</li>
<li><strong>Control coupling</strong>: passing a flag that tells the method <em>how</em> to behave: <code>process(order, true)</code>. Split the method instead.</li>
<li><strong>Stamp coupling</strong>: passing a whole object when only two of its fields are needed.</li>
<li><strong>Data coupling</strong>: passing only the data that is needed. Good.</li>
<li><strong>Message coupling</strong>: talking through events or messages, with no direct reference at all. The loosest.</li>
</ol>
<pre><code>// Control coupling — the boolean trap
void notify(User u, boolean sms) { ... }
notify(user, true);              // unreadable at the call site

// Better
void notifyBySms(User u) { ... }
void notifyByEmail(User u) { ... }
// or an enum: notify(user, Channel.SMS)</code></pre>
<p><strong>Why it matters in interviews:</strong> "loose coupling" is easy to say. Being able to name <em>which kind</em> of coupling a piece of code has, and the exact refactor that reduces it, is what shows you really use the idea.</p>`
},
{
  q: "What is the Interface Segregation Principle and how does it show up in real code?",
  level: "advanced", tags: ["solid"],
  a: `<p>No client should be forced to depend on methods it does not use. The warning sign is an implementation full of <code>throw new UnsupportedOperationException()</code> or empty method bodies.</p>
<pre><code>// Violation — a "fat" interface
interface Employee {
    void work();
    void takeBreak();
    void submitTimesheet();
    void attendStandup();
    void reviewCode();          // a contractor doing data entry cannot do this
}

// Segregated — compose the roles a given type actually has
interface Worker      { void work(); void takeBreak(); }
interface Reviewer    { void reviewCode(); }
interface TeamMember  { void attendStandup(); }

class Engineer  implements Worker, Reviewer, TeamMember { }
class DataEntry implements Worker { }</code></pre>
<p><strong>Where it shows up in real systems:</strong></p>
<ul>
<li>One <code>Repository</code> interface with 20 methods, where a read-only user still sees <code>deleteAll()</code>. Split it into <code>ReadRepository</code> and <code>WriteRepository</code>, which also makes the CQRS boundary clear.</li>
<li><strong>Interfaces shaped by the consumer</strong>: define the small interface in the <em>consumer's</em> package, describing exactly what it needs, and let the provider implement it. Testing gets much easier, because the test double has three methods, not twenty.</li>
</ul>
<p><code>Arrays.asList().add()</code> throwing <code>UnsupportedOperationException</code> is the JDK breaking ISP itself: <code>List</code> puts changing methods into an interface that fixed-size views cannot support. That example makes the point stick.</p>`
},
{
  q: "What is a value object versus an entity in domain modelling?",
  level: "advanced", hot: true, tags: ["ddd", "design"],
  a: `<table>
<tr><th></th><th>Entity</th><th>Value Object</th></tr>
<tr><td>Identity</td><td>Has an ID; identity persists through change</td><td>Defined entirely by its attributes</td></tr>
<tr><td>Equality</td><td>Compare IDs</td><td>Compare all fields</td></tr>
<tr><td>Mutability</td><td>State changes over time</td><td>Immutable: "change" creates a new one</td></tr>
<tr><td>Examples</td><td><code>Order</code>, <code>Customer</code>, <code>Account</code></td><td><code>Money</code>, <code>Address</code>, <code>DateRange</code>, <code>Email</code></td></tr>
</table>
<pre><code>// Value object — a record is the perfect fit
public record Money(BigDecimal amount, Currency currency) {
    public Money {
        if (amount.scale() &gt; currency.getDefaultFractionDigits())
            throw new IllegalArgumentException("too many decimal places");
    }
    public Money plus(Money o) {
        requireSameCurrency(o);
        return new Money(amount.add(o.amount), currency);   // new instance
    }
}

// Entity — identity survives every field change
@Entity
public class Order {
    @Id private OrderId id;
    private OrderStatus status;
    @Embedded private Money total;          // a value object inside an entity
    // equals/hashCode on id only
}</code></pre>
<p><strong>Why this difference is worth making:</strong> it decides how you write <code>equals</code>, whether the object needs a database table, and whether it can be shared freely between threads. It also cures <strong>primitive obsession</strong>: <code>transfer(String from, String to, BigDecimal amount)</code> lets you swap the accounts without anyone noticing, while <code>transfer(AccountId from, AccountId to, Money amount)</code> turns that mistake into a compile error.</p>`
},
{
  q: "How do you refactor a god class?",
  level: "advanced", hot: true, tags: ["refactoring", "design"],
  a: `<p>A god class does too much: thousands of lines, dozens of dependencies, and every feature changes it. The refactor must be done step by step, because rewriting in one go the class that everything depends on is how you cause an outage.</p>
<ol>
<li><strong>Get it under test first.</strong> Write tests that pin down what it does today, even if that behaviour is odd. Without them you are guessing.</li>
<li><strong>Find the natural split points.</strong> Group methods by the fields they use. Clusters of methods that use the same set of fields are the classes hiding inside. Tools can draw this for you, but going through it by hand usually shows it.</li>
<li><strong>Pull out the clearest cluster</strong> into a new class, and have the god class pass calls on to it. Nothing outside changes.</li>
<li><strong>Move the callers over bit by bit</strong> to the new class, then remove the pass-through.</li>
<li><strong>Repeat.</strong> Each step can be shipped, and undone, on its own.</li>
</ol>
<pre><code>// Before: OrderService — 2,400 lines, 14 dependencies
// Step 1: extract the clearest responsibility, delegate
public class OrderService {
    private final OrderPricing pricing;                 // extracted
    public Money price(Order o) { return pricing.price(o); }   // delegation kept temporarily
}
// Step 2: callers move to OrderPricing directly
// Step 3: delete the delegating method</code></pre>
<p><strong>Common things to pull out:</strong> checks into a validator, price and tax rules into a calculator, outside calls into a client or adapter, mapping into a mapper, storage into a repository, and notifications into a publisher.</p>
<p><strong>What to say about scope:</strong> "I would not stop feature work to rewrite it. I would follow the boy-scout rule: every time I touch that class for a feature, I pull out one responsibility. That way it keeps shrinking without a risky all-at-once change."</p>`
},
{
  q: "What is the difference between inheritance of implementation and inheritance of interface?",
  level: "advanced", tags: ["oop"],
  a: `<ul>
<li><strong>Interface inheritance (subtyping)</strong>: inheriting a <em>contract</em>. The subtype promises to behave like the supertype. This is what polymorphism needs, and it is almost always safe.</li>
<li><strong>Implementation inheritance</strong>: inheriting <em>code</em>. The subclass depends on how the parent works inside, which is the tightest coupling in OOP.</li>
</ul>
<p>Java's <code>extends</code> mixes both together, which is where most inheritance problems come from. <code>implements</code> gives you only the first.</p>
<pre><code>// Implementation inheritance gone wrong — the fragile base class problem
class InstrumentedSet&lt;E&gt; extends HashSet&lt;E&gt; {
    private int added;
    @Override public boolean add(E e) { added++; return super.add(e); }
    @Override public boolean addAll(Collection&lt;? extends E&gt; c) {
        added += c.size();
        return super.addAll(c);      // HashSet.addAll internally calls add() -> double count
    }
}
// The bug depends entirely on an UNDOCUMENTED implementation detail of the parent.</code></pre>
<p>Inherit interfaces freely. Inherit implementation rarely, and only from a class that was clearly designed and documented to be extended. Otherwise, compose and delegate.</p>
<p>Java 17's <code>sealed</code> classes are the modern middle ground: you get a closed family of classes with pattern matching that covers every case, and you control exactly which types may extend it. Extension is by permission, not by default.</p>`
},
{
  q: "What is method chaining and the fluent interface pattern?",
  level: "beginner", tags: ["patterns", "design"],
  a: `<p>Each method returns an object (usually <code>this</code>, or a new unchangeable object), so calls can be chained into one readable expression.</p>
<pre><code>// Mutable fluent builder
String result = new StringBuilder()
        .append("SELECT * FROM orders")
        .append(" WHERE status = ?")
        .toString();

// Immutable fluent — each step returns a NEW object (safer)
LocalDate due = LocalDate.now()
        .plusMonths(1)
        .withDayOfMonth(1)
        .minusDays(1);

// Fluent API you might design
Query.from("orders")
     .where("status").eq("PAID")
     .and("total").greaterThan(100)
     .orderBy("created_at").desc()
     .limit(20)
     .build();</code></pre>
<p><strong>Where the JDK and Spring use it:</strong> <code>Stream</code>, <code>Optional</code>, <code>Comparator.comparing().thenComparing()</code>, <code>HttpRequest.newBuilder()</code>, <code>WebClient</code>, <code>MockMvc</code>, and Spring Security's <code>HttpSecurity</code> configuration.</p>
<p><strong>Trade-offs to mention:</strong> chaining reads beautifully, but debugging a chain of 12 calls is harder (you cannot easily look at the values in between), stack traces point at one line, and a changeable fluent object shared between threads is unsafe. Prefer the unchangeable form, and break very long chains into named variables. Readability is the goal, not the chain itself.</p>`
},
{
  q: "How would you design a class to be extensible without inheritance?",
  level: "advanced", tags: ["design", "patterns"],
  a: `<p>There are several ways, each suited to a different kind of variation:</p>
<ol>
<li><strong>Inject a strategy</strong>: take the behaviour that varies as a constructor parameter.
<pre><code>public final class PriceCalculator {
    private final List&lt;PricingRule&gt; rules;      // extend by adding a rule
    public PriceCalculator(List&lt;PricingRule&gt; rules) { this.rules = List.copyOf(rules); }
}</code></pre></li>
<li><strong>Callbacks and higher-order functions</strong>: pass a <code>Function</code> or <code>Consumer</code> for the step that varies. Lightweight, with no new type needed.</li>
<li><strong>Events</strong>: publish domain events and let anyone subscribe. No coupling at all to the code that extends you.</li>
<li><strong>Composition plus delegation</strong>: wrap the class, pass calls on, and add behaviour (the Decorator pattern).</li>
<li><strong>Configuration and feature flags</strong>: for variation that is about how things run, not how they are built.</li>
<li><strong>Plugins and SPI</strong>: <code>ServiceLoader</code> or a registry, for extension by third parties.</li>
</ol>
<pre><code>// Extension by decoration — no inheritance of the original class
public class CachingPriceCalculator implements PriceCalculator {
    private final PriceCalculator delegate;
    private final Cache cache;
    public Money price(Order o) { return cache.get(o.id(), () -&gt; delegate.price(o)); }
}</code></pre>
<p><strong>Why prefer these:</strong> they keep the base class <code>final</code> and its rules intact. They stack (you can add a cache and a metrics decorator on top of each other). And they can be configured at runtime instead of being fixed at compile time. Effective Java's advice ("design for inheritance or forbid it") is exactly this: if you are not going to document and maintain an extension contract, close the class and offer these extension points instead.</p>`
},
{
  q: "What are the common OOP mistakes you see in code review?",
  level: "advanced", hot: true, tags: ["design", "review"],
  a: `<ul>
<li><strong>Anemic domain model</strong>: entities with nothing but getters and setters, and all the logic in services. Move the rules into the object that owns the data.</li>
<li><strong>Exposing changeable insides</strong>: <code>return this.items;</code> hands the caller your state. Return a read-only view or a copy.</li>
<li><strong>Setters on everything</strong>, out of habit, which makes every rule impossible to enforce. Prefer setting state through the constructor, and methods with meaning (<code>order.cancel()</code>, not <code>order.setStatus(CANCELLED)</code>).</li>
<li><strong>Using inheritance to reuse code</strong> where composition was the right answer.</li>
<li><strong>Deep class families</strong>: more than two or three levels, and nobody can predict what will happen.</li>
<li><strong>Calling overridable methods from a constructor</strong>: the subclass's fields have not been set yet, so it sees nulls.</li>
<li><strong>Primitive obsession</strong>: using <code>String</code> for IDs, emails and currencies. Wrap them in types.</li>
<li><strong>Static utility classes that hold state</strong>, which is just global changeable state with extra steps.</li>
<li><strong>Interfaces with one implementation and no chance of a second</strong>: abstraction for a future that may never come, which only adds another file to dig through.</li>
<li><strong>Letting storage or transport concerns leak into the domain</strong>: JPA and Jackson annotations on the same class that holds the business rules, so renaming a column becomes an API change.</li>
</ul>
<blockquote><p><strong>A good closing line:</strong> "Most of these come from the same root: treating objects as bags of data instead of things with behaviour and rules."</p></blockquote>`
},
{
  q: "Explain the Builder vs Factory vs Prototype decision",
  level: "advanced", tags: ["patterns"],
  a: `<table>
<tr><th>Pattern</th><th>Question it answers</th><th>Reach for it when</th></tr>
<tr><td><strong>Factory</strong></td><td><em>Which</em> type do I create?</td><td>The concrete class depends on input or configuration</td></tr>
<tr><td><strong>Builder</strong></td><td><em>How</em> do I construct this complex object?</td><td>Many parameters, several optional, invariants to validate</td></tr>
<tr><td><strong>Prototype</strong></td><td>Can I copy an existing one?</td><td>Construction is expensive and an existing instance is close to what you need</td></tr>
</table>
<pre><code>// Prototype — clone a configured template rather than rebuilding it
public class ReportTemplate {
    private final Map&lt;String, String&gt; settings;   // expensive to assemble

    public ReportTemplate withTitle(String title) {   // "copy with change"
        var copy = new LinkedHashMap&lt;&gt;(settings);
        copy.put("title", title);
        return new ReportTemplate(copy);
    }
}

// Records give you the prototype shape for free via a wither
public record HttpConfig(String baseUrl, Duration timeout, int retries) {
    public HttpConfig withTimeout(Duration t) { return new HttpConfig(baseUrl, t, retries); }
}</code></pre>
<p><strong>They work well together:</strong> a factory that returns a builder, or a builder whose <code>build()</code> picks one of several concrete types based on what was configured. Spring's <code>WebClient.builder()</code> is a builder that produces an object whose real implementation depends on what is on the classpath: a factory and a builder together.</p>`
},
{
  q: "What is composition over inheritance in a Spring application specifically?",
  level: "advanced", tags: ["spring", "design"],
  a: `<p>In Spring, the choice is usually between an abstract base service and injected collaborators, and injection almost always wins.</p>
<pre><code>// ✘ Inheritance for reuse — common but problematic
public abstract class BaseService {
    @Autowired protected AuditService audit;      // field injection, forced on every child
    @Autowired protected MetricsService metrics;
    protected void logAction(String a) { audit.record(a); }
}
public class OrderService extends BaseService { }
// Every subclass now depends on audit and metrics whether it needs them or not,
// the constructor cannot be used in tests, and one base-class change touches everything.

// ✔ Composition — explicit, testable, per-service dependencies
@Service
@RequiredArgsConstructor
public class OrderService {
    private final AuditService audit;             // only what this service needs
    private final OrderRepository repo;
}</code></pre>
<p><strong>Where shared behaviour that cuts across classes really belongs in Spring:</strong> not in a base class, but in the tools the framework already gives you. <strong>AOP aspects</strong> for auditing and timing, <strong>interceptors and filters</strong> for request concerns, <strong>events</strong> for reactions, and <strong>decorator beans</strong> for wrapping. Those apply without forcing an inheritance relationship.</p>
<p><strong>The one good case for an abstract base</strong> is a real template method: a fixed algorithm with steps that depend on the subclass, such as an <code>AbstractImportJob</code> where every importer checks, parses and saves, in that order. Even then, keep injected fields out of the base class, and pass collaborators in through the constructor.</p>`
}
]);
