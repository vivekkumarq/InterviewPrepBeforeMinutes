registerTopic("design-patterns", [
{
  q: "What are the categories of design patterns?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<p>The Gang of Four sorted 23 patterns into three groups:</p>
<ul>
<li><strong>Creational (5)</strong>, about how objects are created: Singleton, Factory Method, Abstract Factory, Builder, Prototype.</li>
<li><strong>Structural (7)</strong>, about how objects are put together: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy.</li>
<li><strong>Behavioural (11)</strong>, about how objects work with each other: Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor.</li>
</ul>
<blockquote><p>Do not recite the list. Interviewers want to hear which ones you have <em>used</em>, and why. A strong answer names three or four you use often (Strategy, Builder, Factory, Template Method), gives a real example from your work, and shows you know that patterns are shared words for describing solutions, not a checklist to work through.</p></blockquote>`
},
{
  q: "Explain the Singleton pattern and its problems",
  level: "beginner", hot: true, tags: ["creational"],
  a: `<p>A Singleton makes sure a class has only one instance, reachable from anywhere. It is covered in detail under concurrency, but the design criticism matters here.</p>
<pre><code>// Best implementation — enum. Serialization- and reflection-safe by construction.
public enum ConfigService {
    INSTANCE;
    public String get(String key) { ... }
}

// Second best — holder idiom: lazy, thread-safe, no synchronisation
public class ConfigService {
    private ConfigService() {}
    private static class Holder { static final ConfigService INSTANCE = new ConfigService(); }
    public static ConfigService getInstance() { return Holder.INSTANCE; }
}</code></pre>
<p><strong>Why it is often seen as an anti-pattern:</strong></p>
<ul>
<li><strong>Global state that can change</strong>: any code anywhere can change it, so behaviour depends on things far away and is hard to reason about.</li>
<li><strong>Hard to test</strong>: you cannot swap in a test double, and state leaks from one test into the next, so tests depend on the order they run in.</li>
<li><strong>Hidden dependencies</strong>: a class that calls <code>ConfigService.getInstance()</code> does not list that dependency in its constructor, so you cannot see what it needs.</li>
<li><strong>Breaks SRP</strong>: the class handles both its own job and its own lifecycle.</li>
</ul>
<p><strong>The modern answer:</strong> use a dependency injection container. A Spring <code>@Component</code> is a single <em>instance</em> without being the Singleton <em>pattern</em>: one object, but injected, swappable and testable. That difference is exactly what interviewers are listening for.</p>`
},
{
  q: "Factory Method vs Abstract Factory vs Builder",
  level: "advanced", hot: true, tags: ["creational"],
  a: `<pre><code>// FACTORY METHOD — one product, subclass/impl decides which
public interface PaymentProcessor { Receipt charge(Order o); }

@Component
public class PaymentProcessorFactory {
    private final Map&lt;PaymentType, PaymentProcessor&gt; processors;

    public PaymentProcessorFactory(List&lt;PaymentProcessor&gt; all) {   // Spring injects all
        this.processors = all.stream().collect(toMap(PaymentProcessor::type, identity()));
    }
    public PaymentProcessor forType(PaymentType t) {
        return Optional.ofNullable(processors.get(t))
                       .orElseThrow(() -&gt; new UnsupportedPaymentException(t));
    }
}

// ABSTRACT FACTORY — a FAMILY of related products that must match
public interface CloudFactory {
    ObjectStore   objectStore();
    MessageQueue  messageQueue();
    SecretManager secrets();
}
class AwsFactory implements CloudFactory { ... }    // S3 + SQS + Secrets Manager
class GcpFactory implements CloudFactory { ... }    // GCS + PubSub + Secret Manager

// BUILDER — one complex product with many optional parameters
Order order = Order.builder()
        .customerId("c-1")
        .addItem("SKU-9", 2)
        .discount(TEN_PERCENT)
        .expedited(true)
        .build();                      // validate invariants here</code></pre>
<table>
<tr><th></th><th>Intent</th><th>Signal you need it</th></tr>
<tr><td>Factory Method</td><td>Defer <em>which</em> implementation to create</td><td>A <code>switch</code> on a type enum keeps growing</td></tr>
<tr><td>Abstract Factory</td><td>Create families of products that belong together</td><td>Swapping one implementation requires swapping three others consistently</td></tr>
<tr><td>Builder</td><td>Construct a complex object step by step</td><td>A constructor with 6+ parameters, or many optional ones (telescoping constructors)</td></tr>
</table>
<p>In Java, mention that records plus a builder (or Lombok's <code>@Builder</code>) cover most needs, and that a builder's <code>build()</code> is the right place to check the rules, so an invalid object can never exist.</p>`
},
{
  q: "Explain the Strategy pattern with a real example",
  level: "beginner", hot: true, tags: ["behavioural"],
  a: `<p>Strategy puts a family of interchangeable algorithms behind one shared interface, so the algorithm can change without changing the code that uses it. It is the textbook way to follow the Open/Closed Principle.</p>
<pre><code>public interface DiscountStrategy {
    String code();
    BigDecimal apply(Order order);
}

@Component class NoDiscount      implements DiscountStrategy { ... }
@Component class PercentDiscount implements DiscountStrategy { ... }
@Component class LoyaltyDiscount implements DiscountStrategy { ... }
@Component class SeasonalDiscount implements DiscountStrategy { ... }

@Service
@RequiredArgsConstructor
public class PricingService {
    private final Map&lt;String, DiscountStrategy&gt; strategies;   // Spring injects by bean name

    public BigDecimal priceFor(Order order, String discountCode) {
        return strategies.getOrDefault(discountCode, strategies.get("none"))
                         .apply(order);
    }
}</code></pre>
<p><strong>The before and after that makes the point:</strong> without Strategy you have an ever-growing <code>switch (discountType)</code> that has to be <em>edited</em> for every new rule. Every change risks breaking the existing cases, and the method cannot be tested piece by piece. With Strategy, a new rule is a new class plus a <code>@Component</code> annotation, and nothing that already exists is touched.</p>
<p><strong>In modern Java</strong>, a simple strategy is often just a lambda or a <code>Function</code>. <code>Comparator</code> is the most-used Strategy in the JDK. Use a full interface when the strategy needs a name, settings, or several methods.</p>`
},
{
  q: "What is the Observer pattern and where is it used in Java/Spring?",
  level: "beginner", tags: ["behavioural"],
  a: `<p>In Observer, a subject keeps a list of the objects that depend on it and tells them automatically when its state changes. It is one-to-many, and loosely coupled, because the subject only knows about the observer interface.</p>
<pre><code>// Spring's implementation — the idiomatic version
public record OrderPlacedEvent(String orderId, BigDecimal total) { }

@Service @RequiredArgsConstructor
class OrderService {
    private final ApplicationEventPublisher publisher;
    @Transactional public void place(Order o) {
        repo.save(o);
        publisher.publishEvent(new OrderPlacedEvent(o.id(), o.total()));
    }
}

@Component
class InventoryListener {
    @TransactionalEventListener(phase = AFTER_COMMIT)   // only if the tx committed
    @Async
    void on(OrderPlacedEvent e) { inventory.reserve(e.orderId()); }
}</code></pre>
<p><strong>Where you find it:</strong> Spring's <code>ApplicationEvent</code>. Java's old <code>Observable</code>/<code>Observer</code>, deprecated in Java 9 because the API was broken, with no type safety and no guaranteed order. Every UI listener API. RxJava and Project Reactor, which take Observer all the way, with backpressure. And message brokers, which are Observer across a network.</p>
<p><strong>Pitfalls to mention:</strong> memory leaks when observers are never removed (a real cause of leaks in production), unclear order of notifications, and chains of updates that are hard to trace, which is exactly why event-driven code needs good tracing.</p>`
},
{
  q: "Explain Decorator vs Proxy vs Adapter: they all wrap an object",
  level: "advanced", hot: true, tags: ["structural"],
  a: `<p>They are built the same way (all wrap another object and implement the same or a related interface), but the <em>purpose</em> is completely different, and that is the whole point of the question.</p>
<table>
<tr><th>Pattern</th><th>Intent</th><th>Interface</th><th>Example</th></tr>
<tr><td><strong>Adapter</strong></td><td>Make an <em>incompatible</em> interface usable</td><td><strong>Changes</strong> it</td><td>Wrapping a legacy SOAP client behind your <code>PaymentGateway</code> interface</td></tr>
<tr><td><strong>Decorator</strong></td><td><em>Add behaviour</em> dynamically</td><td>Same</td><td><code>new BufferedInputStream(new FileInputStream(f))</code></td></tr>
<tr><td><strong>Proxy</strong></td><td><em>Control access</em> to the object</td><td>Same</td><td>Spring AOP, lazy loading, remote stubs, caching</td></tr>
<tr><td><strong>Facade</strong></td><td><em>Simplify</em> a complex subsystem</td><td>New, simpler</td><td>A service class hiding five repositories</td></tr>
</table>
<pre><code>// Decorator — stacked, each adds a responsibility
InputStream in = new GZIPInputStream(
                   new BufferedInputStream(
                     new FileInputStream("data.gz")));

// Decorator in your own code
public class CachingProductRepository implements ProductRepository {
    private final ProductRepository delegate;
    private final Cache cache;
    public Product findById(Long id) {
        return cache.get(id, () -&gt; delegate.findById(id));
    }
}</code></pre>
<p><strong>The question that tells them apart:</strong> <em>why</em> are you wrapping? To translate one interface into another: Adapter. To add a feature the caller chose to add: Decorator. To step in and control access (lazily, remotely, or for security), usually without the caller knowing: Proxy. To hide something complicated behind something simpler: Facade.</p>`
},
{
  q: "What is the Builder pattern and when do you need it?",
  level: "beginner", hot: true, tags: ["creational"],
  a: `<p><strong>The problem it solves:</strong> long chains of constructors. With eight parameters, four of them optional, you either write sixteen constructors or make callers pass nulls. And <code>new Pizza(12, true, false, true, null, false)</code> is unreadable and easy to get wrong.</p>
<pre><code>public final class HttpRequest {
    private final String url, method, body;
    private final Map&lt;String,String&gt; headers;
    private final Duration timeout;

    private HttpRequest(Builder b) { ... }

    public static Builder builder(String url) { return new Builder(url); }

    public static final class Builder {
        private final String url;                       // required: in the constructor
        private String method = "GET";                  // optional: with defaults
        private Duration timeout = Duration.ofSeconds(30);
        private final Map&lt;String,String&gt; headers = new LinkedHashMap&lt;&gt;();

        private Builder(String url) { this.url = Objects.requireNonNull(url); }

        public Builder method(String m)              { this.method = m; return this; }
        public Builder header(String k, String v)    { headers.put(k, v); return this; }
        public Builder timeout(Duration d)           { this.timeout = d; return this; }

        public HttpRequest build() {
            if (body != null &amp;&amp; method.equals("GET"))
                throw new IllegalStateException("GET cannot have a body");   // validate here
            return new HttpRequest(this);
        }
    }
}</code></pre>
<p><strong>Key design points:</strong> required parameters go in the builder's constructor so they cannot be forgotten, and optional ones get defaults. <code>build()</code> is where you check rules that involve several fields, so an invalid object can never be built. And the result should be immutable.</p>
<p><strong>In practice:</strong> Lombok's <code>@Builder</code> generates all of this, and records plus a builder are the modern combination. Examples in the JDK: <code>StringBuilder</code>, <code>Stream.Builder</code>, <code>HttpRequest.newBuilder()</code> and <code>Calendar.Builder</code>.</p>`
},
{
  q: "What is the Repository pattern and how does it relate to DAO?",
  level: "advanced", tags: ["architecture", "patterns"],
  a: `<table>
<tr><th></th><th>DAO</th><th>Repository</th></tr>
<tr><td>Origin</td><td>J2EE patterns</td><td>Domain-Driven Design</td></tr>
<tr><td>Abstraction level</td><td>Close to the database: one per table</td><td>Domain-oriented: one per <em>aggregate root</em></td></tr>
<tr><td>Mental model</td><td>"Persist this row"</td><td>"A collection of domain objects"</td></tr>
<tr><td>Granularity</td><td>CRUD per table</td><td>Business-meaningful queries</td></tr>
</table>
<pre><code>// DAO-flavoured — mirrors the schema
interface OrderDao { void insert(Order o); Order selectById(Long id); void update(Order o); }

// Repository-flavoured — speaks the domain's language, per aggregate
public interface OrderRepository {
    Optional&lt;Order&gt; findById(OrderId id);
    List&lt;Order&gt; findUnfulfilledOlderThan(Duration age);
    void save(Order order);                 // saves the whole aggregate: order + lines
}</code></pre>
<p><strong>Why the abstraction is worth it:</strong> the business logic depends on an interface, not on JPA. So you can test it with an in-memory version, and you can change how data is stored without touching the domain code. That is Dependency Inversion in practice.</p>
<p><strong>The honest counterpoint worth saying:</strong> Spring Data JPA already gives you a repository interface, so wrapping it in another interface is often done "just in case". It is a layer that adds indirection without making any decision. I would add my own interface when the domain must stay free of frameworks (hexagonal architecture), or when I really expect to swap the database, and use Spring Data directly otherwise. Knowing when <em>not</em> to add a layer is a design skill in itself.</p>`
},
{
  q: "Explain the Chain of Responsibility pattern",
  level: "advanced", tags: ["behavioural"],
  a: `<p>Chain of Responsibility passes a request along a line of handlers. Each one either deals with it or passes it on. The sender does not know which handler will deal with it, and handlers can be added, removed or reordered on their own.</p>
<pre><code>public interface ValidationHandler {
    void handle(Order order, ValidationChain chain);
}

@Component @Order(1)
class StockValidator implements ValidationHandler {
    public void handle(Order o, ValidationChain chain) {
        if (!inventory.hasStock(o)) throw new OutOfStockException(o);
        chain.next(o);                       // pass it on
    }
}

@Component @Order(2)
class CreditLimitValidator implements ValidationHandler { ... }

@Component @Order(3)
class FraudCheckValidator implements ValidationHandler { ... }</code></pre>
<p><strong>Where you already use it:</strong> the <strong>Spring Security filter chain</strong> is the textbook example: each filter looks at the request and either handles it or calls <code>chain.doFilter()</code>. Others: servlet filters, Spring MVC interceptors, OkHttp and Netty pipelines, and logging handlers.</p>
<p><strong>Why it is valuable:</strong> each handler has one job and can be tested on its own, and the pipeline is set up by configuration instead of being written as code. Adding an audit step means adding a class, not editing a 200-line method.</p>
<p><strong>Things to watch:</strong> the request may reach the end without anyone handling it (decide whether that is an error). Long chains are hard to debug, so log which handler acted. And the order becomes a hidden dependency, so make it explicit with <code>@Order</code> instead of relying on the order classes happen to be scanned.</p>`
},
{
  q: "What is Dependency Injection and how is it a pattern?",
  level: "beginner", hot: true, tags: ["patterns", "spring"],
  a: `<p>DI is the pattern that puts the Dependency Inversion Principle into practice: a class is given the objects it works with from outside, instead of creating them itself.</p>
<pre><code>// Without DI: OrderService is welded to a concrete implementation
class OrderService {
    private final EmailNotifier notifier = new EmailNotifier();   // cannot test, cannot swap
}

// With DI: depends on an abstraction, supplied by the caller/container
class OrderService {
    private final Notifier notifier;
    OrderService(Notifier notifier) { this.notifier = notifier; }
}

// In a test — no framework needed at all
var service = new OrderService(mock(Notifier.class));</code></pre>
<p><strong>Three forms:</strong> constructor injection (preferred, because it forces required dependencies and allows <code>final</code> fields), setter injection (for dependencies that really are optional), and interface injection (rare).</p>
<p><strong>What it gives you:</strong> easy testing, swappable implementations, dependencies you can see in the constructor, and lifecycle handled in one place.</p>
<p>DI is a pattern you can apply by hand: passing collaborators into constructors is dependency injection, and no framework is needed. Spring is an <em>IoC container</em> that does it for you automatically. Being clear that the pattern does not depend on the framework shows real understanding, not just familiarity.</p>`
},
{
  q: "What is the Command pattern and where is it useful?",
  level: "advanced", tags: ["behavioural"],
  a: `<p>Command wraps a request up as an object, so you can pass it around, queue it, log it, schedule it, retry it or undo it.</p>
<pre><code>public interface Command {
    void execute();
    default void undo() { throw new UnsupportedOperationException(); }
}

public record TransferCommand(String from, String to, BigDecimal amount,
                              AccountService service) implements Command {
    public void execute() { service.transfer(from, to, amount); }
    public void undo()    { service.transfer(to, from, amount); }   // compensation
}

// Because it is an object, you can do all of this:
history.push(cmd);                     // undo stack
queue.offer(cmd);                      // defer execution
auditLog.record(cmd);                  // log the intent, not just the effect
scheduler.schedule(cmd, delay);        // schedule
retryTemplate.execute(ctx -&gt; cmd);     // retry</code></pre>
<p><strong>Where it shows up in systems you know:</strong> every message read from a Kafka topic is really a Command. The write side of CQRS is literally command objects. A saga's compensating transactions are Commands with an <code>undo</code> step. <code>Runnable</code> and <code>Callable</code> handed to an executor are Commands. And so is any undo/redo feature in an editor.</p>
<p>Turning a method call into an object separates <em>what</em> to do from <em>when</em> and <em>where</em> it happens. That separation is what makes queuing, auditing and retrying possible, and it is exactly why distributed systems are full of this pattern, even when nobody calls it "Command".</p>`
},
{
  q: "How would you design a parking lot system? (LLD)",
  level: "advanced", hot: true, tags: ["lld", "design-question"],
  a: `<p>A classic low-level design question. Lead with questions about the requirements first, then the classes, then the tricky parts.</p>
<pre><code>enum VehicleType { MOTORCYCLE, CAR, TRUCK }
enum SpotType    { SMALL, MEDIUM, LARGE }

abstract class Vehicle { String plate; VehicleType type; }

class ParkingSpot {
    String id; SpotType type; Level level;
    String occupiedByTicketId;              // null = free
    boolean canFit(VehicleType v) { ... }
}

class Ticket {
    String id; String plate; String spotId;
    Instant entryTime, exitTime;
    TicketStatus status;                    // ACTIVE, PAID, CLOSED
}

interface PricingStrategy { BigDecimal calculate(Ticket t); }   // Strategy
class HourlyPricing implements PricingStrategy { ... }          // with daily cap, grace period

interface SpotAllocationStrategy { Optional&lt;ParkingSpot&gt; allocate(VehicleType t); }
class NearestFirstAllocation implements SpotAllocationStrategy { ... }

class ParkingLot {                          // the aggregate/facade
    Ticket park(Vehicle v);
    Receipt exit(String ticketId, PaymentMethod pm);
}</code></pre>
<p><strong>The part interviewers really dig into is concurrency.</strong> Two cars must never get the same spot. Do not lock the whole car park in code (it does not scale and does not work across several app instances). Use an atomic <strong>compare-and-set</strong> in the database:</p>
<pre><code>UPDATE parking_spot
   SET occupied_by = :ticketId, status = 'OCCUPIED'
 WHERE id = :spotId AND status = 'FREE';     -- 0 rows updated = someone won the race
-- retry with the next candidate spot</code></pre>
<p>This avoids table locks completely and works correctly with several app instances. Mention the alternative too: a pessimistic <code>SELECT ... FOR UPDATE SKIP LOCKED</code> is also excellent here.</p>
<p><strong>Patterns used:</strong> Strategy (pricing, choosing a spot), Factory (creating vehicles and spots), State (the ticket's lifecycle), and Observer (telling people when the car park is full). <strong>Extensions to offer:</strong> reservations that expire, spots with electric-vehicle charging, monthly passes, and reports on occupancy and revenue.</p>`
},
{
  q: "Design an elevator system (LLD)",
  level: "advanced", tags: ["lld", "design-question"],
  a: `<pre><code>enum Direction { UP, DOWN, IDLE }
enum DoorState { OPEN, CLOSED }

class Request {                                  // two kinds, deliberately distinguished
    int floor; Direction direction;              // external (hall call)
    // internal (car call) has only a target floor
}

class Elevator {
    int id, currentFloor;
    Direction direction = IDLE;
    DoorState door = CLOSED;
    // the key data structure: two sorted sets
    NavigableSet&lt;Integer&gt; up   = new TreeSet&lt;&gt;();            // stops above, ascending
    NavigableSet&lt;Integer&gt; down = new TreeSet&lt;&gt;(reverseOrder()); // stops below, descending

    void step() {                                 // called each tick
        if (direction == UP &amp;&amp; !up.isEmpty()) { moveTo(up.first()); }
        else if (direction == DOWN &amp;&amp; !down.isEmpty()) { moveTo(down.first()); }
        else { switchDirectionOrIdle(); }
    }
}

interface SchedulingStrategy {                    // Strategy — the interesting part
    Elevator select(List&lt;Elevator&gt; elevators, Request r);
}
class ScanStrategy implements SchedulingStrategy { ... }   // "elevator algorithm"

class ElevatorController {                        // Mediator over all cars
    void requestElevator(int floor, Direction d);
    void selectFloor(int elevatorId, int floor);
}</code></pre>
<p><strong>The algorithm is the real content of the answer.</strong> Simple first-come-first-served is terrible. A lift at floor 1 going up should not detour to floor 10 just because that request came first. The standard solution is <strong>SCAN (the elevator algorithm)</strong>: keep going in the current direction, stopping at every requested floor on the way, then turn around. That is why there are two sorted sets: <code>up</code> in rising order and <code>down</code> in falling order, so the next stop is always <code>first()</code>.</p>
<p><strong>Choosing which lift</strong> answers a call from a floor: prefer a lift already heading towards that floor in the same direction, then an idle one close by, then the one with the lightest load. Give each candidate a score instead of using a single rule.</p>
<p><strong>Points that earn credit:</strong> tell apart calls from a floor and calls from inside the lift. Handle weight limits, door timings and emergency or maintenance modes. Make the controller thread-safe, because requests arrive at the same time. And mention that this is a real-time system, where a step-by-step simulation is easier to test than timers driven by events.</p>`
},
{
  q: "What is the State pattern? Design an order state machine",
  level: "advanced", tags: ["behavioural", "lld"],
  a: `<p>The State pattern lets an object change how it behaves when its internal state changes, so it looks as if the object changed class. It replaces sprawling if statements with one class for each state.</p>
<pre><code>public enum OrderStatus {
    CREATED   { public Set&lt;OrderStatus&gt; next() { return Set.of(PAID, CANCELLED); } },
    PAID      { public Set&lt;OrderStatus&gt; next() { return Set.of(SHIPPED, REFUNDED); } },
    SHIPPED   { public Set&lt;OrderStatus&gt; next() { return Set.of(DELIVERED, RETURNED); } },
    DELIVERED { public Set&lt;OrderStatus&gt; next() { return Set.of(RETURNED); } },
    CANCELLED { public Set&lt;OrderStatus&gt; next() { return Set.of(); } },   // terminal
    REFUNDED  { public Set&lt;OrderStatus&gt; next() { return Set.of(); } },
    RETURNED  { public Set&lt;OrderStatus&gt; next() { return Set.of(REFUNDED); } };

    public abstract Set&lt;OrderStatus&gt; next();
    public boolean canTransitionTo(OrderStatus target) { return next().contains(target); }
}

@Entity
public class Order {
    private OrderStatus status = CREATED;

    public void transitionTo(OrderStatus target) {
        if (!status.canTransitionTo(target))
            throw new IllegalStateTransitionException(status, target);   // guard the invariant
        this.status = target;
        registerEvent(new OrderStatusChanged(id, status, target));
    }
}</code></pre>
<p><strong>Why this beats <code>if (status == ...)</code> spread across services:</strong> the rules for moving between states live in exactly one place, illegal moves become impossible instead of just unlikely, and adding a state is a local change. It also <em>documents</em> the state machine: a new team member can read the whole lifecycle in one enum.</p>
<p><strong>Extensions worth mentioning:</strong> save every change as an audit trail (who, when and why). Publish a domain event on each change so other services can react. Add checks and side effects to each move. And for really complicated workflows, use a state machine library (Spring State Machine) or a workflow engine (Temporal, Camunda) instead of writing your own.</p>`
},
{
  q: "What is the Facade pattern and when do you use it?",
  level: "beginner", tags: ["structural"],
  a: `<p>A Facade gives a simple, single interface to a complicated subsystem. The subsystem still exists and can still be used directly. The facade just gives clients an easier default way in.</p>
<pre><code>// Without a facade, the controller must orchestrate five collaborators
@RestController
class CheckoutController {
    // inventory, pricing, payment, shipping, notification, audit... all injected here
}

// With a facade — the controller has one dependency and one call
@Service
@RequiredArgsConstructor
public class CheckoutFacade {
    private final InventoryService inventory;
    private final PricingService pricing;
    private final PaymentService payment;
    private final ShippingService shipping;

    @Transactional
    public CheckoutResult checkout(CheckoutRequest req) {
        inventory.reserve(req.items());
        var total = pricing.calculate(req);
        var receipt = payment.charge(req.paymentMethod(), total);
        shipping.schedule(req.address(), req.items());
        return new CheckoutResult(receipt.id(), total);
    }
}</code></pre>
<p><strong>Where you see it:</strong> a Spring <code>@Service</code> that coordinates several repositories is a facade. <code>JdbcTemplate</code> is a facade over raw JDBC. SLF4J is a facade over logging libraries (it is in the name). And an API gateway is a facade over microservices.</p>
<p><strong>Facade vs Adapter:</strong> a facade <em>simplifies</em> an interface you control, and an adapter <em>translates</em> an interface you do not control. <strong>A warning:</strong> a facade that keeps picking up more jobs turns into a god class. If it grows past a few operations that belong together, split it.</p>`
},
{
  q: "Which patterns do you actually use day to day, and which do you avoid?",
  level: "advanced", hot: true, tags: ["experience", "judgement"],
  a: `<p><strong>Used all the time:</strong></p>
<ul>
<li><strong>Dependency Injection</strong>: in every class.</li>
<li><strong>Strategy</strong>: anywhere a <code>switch</code> on a type would otherwise keep growing: payment providers, discount rules, export formats, notification channels.</li>
<li><strong>Builder</strong>: complicated requests, builders for test data, and immutable value objects.</li>
<li><strong>Factory</strong>: usually as a map of implementations, injected by Spring and keyed by an enum.</li>
<li><strong>Template Method</strong>: mostly by <em>using</em> Spring's templates instead of writing my own.</li>
<li><strong>Observer</strong>: domain events to keep parts separate, then Kafka between services.</li>
<li><strong>Adapter</strong>: every connection to a third-party API gets one, so their model never leaks into my domain.</li>
</ul>
<p><strong>Used rarely, or avoided:</strong></p>
<ul>
<li><strong>Singleton</strong> (the classic static version): replaced by beans managed by the container.</li>
<li><strong>Visitor</strong>: powerful but hard to read. Pattern matching in Java 21 now covers most of what it was used for.</li>
<li><strong>Flyweight, Interpreter, Memento, Bridge</strong>: valid, but I have rarely met the problem they solve.</li>
<li><strong>Abstract Factory</strong>: usually over-engineering, unless you really do swap whole families of implementations.</li>
</ul>
<blockquote><p><strong>A good way to put it:</strong> "Patterns are names for solutions that grow out of real problems, not a design to force on code up front. I use one when I notice the problem it solves: an if statement that keeps growing, a constructor with too many arguments, a class that changes for three different reasons. Using a pattern before the pain exists usually adds indirection without adding value, and the next developer pays for it."</p></blockquote>`
}
]);
