registerTopic("java-oop", [
{
  q: "What are the four pillars of OOP? Give a one-line real example of each.",
  level: "beginner", hot: true, tags: ["oop", "fundamentals"],
  a: `<ol>
<li><strong>Encapsulation</strong>: keep data together with the methods that work on it, and hide the inner details. <em>Example:</em> a <code>BankAccount</code> with a private balance and a <code>withdraw()</code> that checks things before changing it.</li>
<li><strong>Abstraction</strong>: show <em>what</em> something does, and hide <em>how</em>. <em>Example:</em> <code>PaymentGateway.charge()</code>: the caller does not know whether Stripe or Razorpay is doing the work underneath.</li>
<li><strong>Inheritance</strong>: reuse something and make a more specific version. <em>Example:</em> <code>SavingsAccount extends Account</code>.</li>
<li><strong>Polymorphism</strong>: one interface, many behaviours at runtime. <em>Example:</em> a <code>List&lt;Shape&gt;</code> where each <code>draw()</code> call goes to the real type of the shape.</li>
</ol>
<blockquote><p><strong>What the interviewer is really testing:</strong> they want your own example from work, not the textbook animal-and-dog one. Have one ready from your own codebase.</p></blockquote>`
},
{
  q: "Encapsulation vs abstraction: they sound the same, what is the difference?",
  level: "beginner", hot: true, tags: ["oop"],
  a: `<table>
<tr><th></th><th>Abstraction</th><th>Encapsulation</th></tr>
<tr><td>Concern</td><td>Design: <em>what</em> to expose</td><td>Implementation: <em>how</em> to protect it</td></tr>
<tr><td>Solves</td><td>Complexity</td><td>Data integrity</td></tr>
<tr><td>Achieved with</td><td>Interfaces, abstract classes</td><td>Private fields + accessors, packages, modules</td></tr>
<tr><td>Stage</td><td>Design time</td><td>Compile/run time</td></tr>
</table>
<p>In one line: <strong>abstraction hides complexity; encapsulation hides data.</strong> You can have encapsulation without abstraction (a concrete class with private fields), and abstraction without encapsulation (an interface over a class with public fields, which is bad code, but possible).</p>`
},
{
  q: "Method overloading vs overriding",
  level: "beginner", hot: true, tags: ["oop", "polymorphism"],
  a: `<table>
<tr><th></th><th>Overloading</th><th>Overriding</th></tr>
<tr><td>Also called</td><td>Compile-time / static polymorphism</td><td>Runtime / dynamic polymorphism</td></tr>
<tr><td>Where</td><td>Same class (or inherited)</td><td>Subclass redefines parent method</td></tr>
<tr><td>Signature</td><td>Must differ in parameters</td><td>Must be identical</td></tr>
<tr><td>Return type</td><td>Can differ freely</td><td>Same or covariant (subtype)</td></tr>
<tr><td>Access</td><td>Any</td><td>Cannot be more restrictive</td></tr>
<tr><td>Exceptions</td><td>Any</td><td>No new or broader <em>checked</em> exceptions</td></tr>
<tr><td>Resolved</td><td>By the compiler, from the declared type</td><td>By the JVM, from the actual object</td></tr>
</table>
<pre><code>class Parent { Object get() { return "p"; } }
class Child extends Parent {
    @Override String get() { return "c"; }   // covariant return: legal
}
Parent p = new Child();
p.get();   // "c"  -> runtime dispatch</code></pre>`
},
{
  q: "What is dynamic method dispatch and how does the JVM implement it?",
  level: "advanced", tags: ["polymorphism", "jvm"],
  a: `<p>Dynamic dispatch means choosing which overridden method to run based on the object's <em>actual type at runtime</em>, not the type the variable was declared with.</p>
<p>The JVM does it with a <strong>virtual method table (vtable)</strong> for each class: an array of method pointers, where each overriding method sits in the same slot as the parent's version. <code>invokevirtual</code> looks up the slot through the object's class pointer. That is O(1), with no searching. Interface calls use <code>invokeinterface</code> with an itable, which is slightly slower.</p>
<p>The JIT then speeds things up further:</p>
<ul>
<li><strong>Monomorphic inline caching</strong>: if a call site only ever sees one type, the call is inlined, with a quick check to guard it.</li>
<li><strong>Class hierarchy analysis</strong>: if only one implementation is loaded right now, the JIT turns the call into a direct one, and can undo that later if a second class loads.</li>
</ul>
<p>This is why "interfaces are slow" is a myth in modern HotSpot, for typical code with a single implementation.</p>`
},
{
  q: "Explain each SOLID principle with a concrete violation and fix",
  level: "advanced", hot: true, tags: ["solid", "design"],
  a: `<ul>
<li><strong>S: Single Responsibility.</strong> A class should have only one reason to change. <em>Breaking it:</em> a <code>UserService</code> that checks input, saves to the database and sends the welcome email. <em>Fix:</em> split it into <code>UserValidator</code>, <code>UserRepository</code> and <code>NotificationService</code>.</li>
<li><strong>O: Open/Closed.</strong> Open for extension, closed for modification. <em>Breaking it:</em> a <code>switch</code> on payment type that you edit for every new provider. <em>Fix:</em> a <code>PaymentProcessor</code> interface plus a map of strategies, so a new provider means only a new class.</li>
<li><strong>L: Liskov Substitution.</strong> You must be able to use a subtype anywhere the parent is used. <em>Breaking it:</em> <code>Square extends Rectangle</code>, where <code>setWidth</code> also changes the height, which breaks what callers expect. <em>Fix:</em> use composition, or model both as an unchangeable <code>Shape</code>.</li>
<li><strong>I: Interface Segregation.</strong> No client should depend on methods it does not use. <em>Breaking it:</em> a fat <code>Repository</code> interface where read-only users have to write a dummy <code>delete()</code>. <em>Fix:</em> split it into <code>ReadRepository</code> and <code>WriteRepository</code>.</li>
<li><strong>D: Dependency Inversion.</strong> Depend on abstractions, not concrete classes. <em>Breaking it:</em> an <code>OrderService</code> that does <code>new MySqlOrderDao()</code>. <em>Fix:</em> inject an <code>OrderRepository</code> interface, which is exactly what Spring's constructor injection gives you.</li>
</ul>
<pre><code>// Open/Closed with a strategy map — the Spring-idiomatic version
public interface PaymentProcessor {
    PaymentType type();
    Receipt charge(Order order);
}

@Service
class PaymentRouter {
    private final Map&lt;PaymentType, PaymentProcessor&gt; byType;

    PaymentRouter(List&lt;PaymentProcessor&gt; processors) {   // Spring injects ALL beans
        this.byType = processors.stream()
            .collect(toMap(PaymentProcessor::type, identity()));
    }
    Receipt charge(Order o) { return byType.get(o.paymentType()).charge(o); }
}</code></pre>`
},
{
  q: "Composition vs inheritance. Which should you prefer and why?",
  level: "beginner", hot: true, tags: ["oop", "design"],
  a: `<p><strong>Prefer composition</strong> ("has-a") over inheritance ("is-a"). The reasons:</p>
<ul>
<li>Inheritance is the tightest coupling in OOP. A subclass depends on the parent's <em>inner details</em>, so a harmless change to the parent can break it (the fragile base class problem).</li>
<li>Java only allows one superclass, so inheritance is something you can only spend once.</li>
<li>Composition can be decided at runtime, and is easy to mock in tests.</li>
</ul>
<pre><code>// Fragile: HashSet.addAll internally calls add(), so the count double-counts
class CountingSet&lt;E&gt; extends HashSet&lt;E&gt; {
    int count;
    @Override public boolean add(E e) { count++; return super.add(e); }
    @Override public boolean addAll(Collection&lt;? extends E&gt; c) { count += c.size(); return super.addAll(c); }
}

// Robust: composition + delegation
class CountingSet&lt;E&gt; implements Set&lt;E&gt; {
    private final Set&lt;E&gt; delegate = new HashSet&lt;&gt;();
    private int count;
    public boolean add(E e) { count++; return delegate.add(e); }
    // ...delegate the rest
}</code></pre>
<p>Only use inheritance when there is a real, stable "is-a" relationship <em>and</em> the parent was designed to be extended (documented as such, or made sealed/final where it was not).</p>`
},
{
  q: "What is an association, aggregation and composition relationship?",
  level: "beginner", tags: ["oop", "uml"],
  a: `<ul>
<li><strong>Association</strong>: a general "uses" link. A <code>Teacher</code> and a <code>Student</code> know about each other, and both live on their own.</li>
<li><strong>Aggregation</strong>: a weak "has-a", where the part can outlive the whole. A <code>Department</code> has <code>Professor</code>s; delete the department and the professors still exist. Shown as a hollow diamond in UML.</li>
<li><strong>Composition</strong>: a strong "has-a", where the part <em>cannot</em> exist without the whole. An <code>Order</code> has <code>OrderLine</code>s; delete the order and the lines mean nothing. Shown as a filled diamond in UML, and in JPA it is exactly <code>cascade = ALL, orphanRemoval = true</code>.</li>
</ul>`
},
{
  q: "What is polymorphism in practice? Where have you actually used it?",
  level: "beginner", tags: ["polymorphism"],
  a: `<p>Answer with a real pattern instead of a definition. Strong examples:</p>
<ul>
<li><strong>Strategy for pricing or discount rules</strong>: one interface, one implementation for each rule, injected as a <code>List</code> and applied in order.</li>
<li><strong>Notification channels</strong>: <code>EmailNotifier</code>, <code>SmsNotifier</code> and <code>PushNotifier</code> behind a <code>Notifier</code> interface, chosen by the user's preference.</li>
<li><strong>Spring itself</strong>: <code>DataSource</code>, <code>CacheManager</code> and <code>MessageConverter</code> are all interfaces whose implementation is swapped through configuration. That is polymorphism doing real production work.</li>
</ul>
<p>The two kinds: <em>compile-time</em> (overloading, generics) and <em>runtime</em> (overriding, interface calls). Interviewers want you to name both.</p>`
},
{
  q: "What is the Liskov Substitution Principle really testing?",
  level: "advanced", tags: ["solid", "design"],
  a: `<p>LSP is about <strong>behaviour contracts</strong>, not just types that compile. A subtype must:</p>
<ul>
<li>Not <strong>demand more from its input</strong>: if the parent accepts any int, the child cannot reject negative numbers.</li>
<li>Not <strong>promise less about its output</strong>: if the parent guarantees a sorted result, the child must too.</li>
<li>Keep the parent's <strong>invariants</strong> (the rules that are always true).</li>
<li>Not throw new checked exceptions the caller was not ready for.</li>
</ul>
<p>The warning sign that shows a violation: a client that has to write <code>if (x instanceof Square)</code>, or a subclass that overrides a method just to <code>throw new UnsupportedOperationException()</code>. That is exactly what <code>Arrays.asList().add()</code> does: an LSP violation in the JDK itself.</p>`
},
{
  q: "How do you design a class as thread-safe and immutable at the same time?",
  level: "advanced", tags: ["design", "concurrency"],
  a: `<p>Immutability <em>is</em> the cheapest way to be thread-safe: with no state that can change, there are no races and no locks. The design steps:</p>
<ol>
<li>Make every field <code>private final</code>, set only in the constructor.</li>
<li>Make the class <code>final</code>, so no subclass can add changeable state or leak <code>this</code>.</li>
<li>Never let <code>this</code> escape while the object is being built (no registering listeners in the constructor, because another thread could see a half-built object).</li>
<li>Make defensive copies of changeable collections and dates, both coming in and going out.</li>
<li>Methods that "change" something return a new object instead: the withers pattern.</li>
</ol>
<pre><code>public record Money(BigDecimal amount, Currency currency) {
    public Money {
        Objects.requireNonNull(amount);
        if (amount.scale() &gt; 2) amount = amount.setScale(2, RoundingMode.HALF_UP);
    }
    public Money plus(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("currency mismatch");
        return new Money(amount.add(other.amount), currency);  // new instance
    }
}</code></pre>
<p><code>final</code> fields also come with a memory-model guarantee: once the object is properly built, their values are visible to other threads without any synchronisation.</p>`
},
{
  q: "What is loose coupling and high cohesion?",
  level: "beginner", tags: ["design"],
  a: `<ul>
<li><strong>Cohesion</strong>: how focused one module is. High cohesion means everything in the class serves one purpose. A <code>UserService</code> that also parses CSV and sends emails has low cohesion.</li>
<li><strong>Coupling</strong>: how much one module depends on the insides of others. Loose coupling means it depends on interfaces and data, not on concrete classes and how they are built inside.</li>
</ul>
<p>The goal: <strong>high cohesion, loose coupling.</strong> The practical tools are dependency injection, coding against interfaces, events instead of direct calls, and DTOs at boundaries, so renaming a database column does not ripple through three services.</p>`
},
{
  q: "What is the difference between IS-A and HAS-A, and when does 'is-a' mislead you?",
  level: "beginner", tags: ["oop"],
  a: `<p>IS-A is inheritance (<code>Car extends Vehicle</code>). HAS-A is composition (<code>Car has an Engine</code>).</p>
<p>"Is-a" misleads you when the relationship is true in <em>English</em> but not in <em>behaviour</em>. The classic traps:</p>
<ul>
<li>A Square "is a" Rectangle, but you cannot swap one for the other, because the setters break.</li>
<li>A <code>Stack</code> "is a" <code>Vector</code>: the JDK's own mistake, which exposes <code>insertElementAt</code> on a stack.</li>
<li>A <code>Manager</code> "is an" <code>Employee</code>: true today, but a promotion would mean an object changing its class, which Java cannot do. Model the role with composition instead.</li>
</ul>
<p>The reliable test is not the sentence. It is: <em>can every caller of the parent use the child without knowing the difference?</em></p>`
},
{
  q: "What are constructors, constructor chaining and constructor overloading?",
  level: "beginner", tags: ["oop"],
  a: `<p>A constructor sets up a new object. It has the same name as the class, has no return type, and is not inherited (although it is called through <code>super()</code>).</p>
<pre><code>class Employee {
    private final String name;
    private final String dept;
    private final BigDecimal salary;

    Employee(String name) { this(name, "UNASSIGNED", BigDecimal.ZERO); }   // chaining
    Employee(String name, String dept) { this(name, dept, BigDecimal.ZERO); }
    Employee(String name, String dept, BigDecimal salary) {                // canonical
        this.name = name; this.dept = dept; this.salary = salary;
    }
}</code></pre>
<p>What runs, in order, when you call <code>new Child()</code>: static blocks (once, when the class is set up), then the <code>super()</code> chain up to <code>Object</code>, then instance initialiser blocks and field initialisers in source order, then the constructor body.</p>
<p>If a class has any constructor written by you, the compiler does <strong>not</strong> add the default no-argument one. That is what breaks Hibernate entities and Jackson deserialization until you add it back.</p>`
},
{
  q: "When would you use an abstract class over an interface in real design?",
  level: "advanced", tags: ["oop", "design"],
  a: `<p>Use an <strong>abstract class</strong> when:</p>
<ul>
<li>The subtypes share <strong>state</strong>: an <code>AbstractJobProcessor</code> holding a retry counter, a clock and a metrics registry.</li>
<li>You want a <strong>template method</strong>: the outline of the algorithm is fixed, and each subclass fills in the steps.</li>
<li>You need members that are not public, or a constructor that enforces rules.</li>
</ul>
<p>Use an <strong>interface</strong> when the capability crosses unrelated class families, when you want to inherit behaviour from more than one place, or when the type is a public API that must be free to be implemented in many ways.</p>
<pre><code>public abstract class AbstractImportJob {
    public final ImportResult run(Path file) {   // final: skeleton is fixed
        validate(file);
        var rows = parse(file);                  // subclass decides
        var saved = persist(rows);               // subclass decides
        return new ImportResult(saved, Instant.now());
    }
    protected void validate(Path f) { /* shared default */ }
    protected abstract List&lt;Row&gt; parse(Path f);
    protected abstract int persist(List&lt;Row&gt; rows);
}</code></pre>
<p>The modern mix is common: an interface for the contract, plus an <code>AbstractXxx</code> partial implementation for convenience. That is exactly how the JDK does <code>List</code> / <code>AbstractList</code>.</p>`
},
{
  q: "What are covariance, contravariance and invariance in Java?",
  level: "advanced", tags: ["generics", "oop"],
  a: `<ul>
<li><strong>Arrays are covariant:</strong> <code>Object[] a = new String[2];</code> compiles, and <code>a[0] = 1;</code> throws <code>ArrayStoreException</code> at runtime. It is a known design flaw in the language.</li>
<li><strong>Generics are invariant:</strong> <code>List&lt;Object&gt; l = new ArrayList&lt;String&gt;()</code> does not compile, so errors are caught at compile time instead.</li>
<li><strong>Wildcards bring variance back safely:</strong> <code>? extends T</code> gives covariance (read-only), and <code>? super T</code> gives contravariance (write-only).</li>
<li><strong>Return types are covariant</strong> when overriding: an override may return a subtype.</li>
<li><strong>Parameter types are invariant</strong> when overriding: changing the parameter type creates an overload, not an override. That is why <code>@Override</code> is always worth writing: it catches that mistake.</li>
</ul>`
},
{
  q: "Explain the Law of Demeter (principle of least knowledge)",
  level: "advanced", tags: ["design"],
  a: `<p>A method should only talk to its direct collaborators: its own fields, its parameters, and objects it creates. Not the neighbours of its neighbours.</p>
<pre><code>// Violation — a "train wreck". Three classes' internals leak into this line.
BigDecimal limit = order.getCustomer().getAccount().getPlan().getCreditLimit();

// Better — the object you own answers the question
BigDecimal limit = order.creditLimit();</code></pre>
<p>Why it matters: the long chain ties this code to every object in it, so a refactor anywhere along the chain breaks compilation here, and every step could throw an NPE. The fix is <strong>"tell, don't ask"</strong>: move the behaviour into the object that holds the data.</p>
<p>Fluent builders and streams are the accepted exceptions, because they return <code>this</code>, or a new step of the same thing, not unrelated objects.</p>`
},
{
  q: "What is method hiding vs method overriding. Predict the output",
  level: "advanced", tags: ["oop", "gotcha"],
  a: `<pre><code>class Parent {
    static  String who()  { return "Parent static"; }
    String  name()        { return "Parent instance"; }
}
class Child extends Parent {
    static  String who()  { return "Child static"; }     // HIDES
    @Override String name(){ return "Child instance"; }  // OVERRIDES
}

Parent p = new Child();
System.out.println(p.who());   // "Parent static"    &lt;- compile-time type
System.out.println(p.name());  // "Child instance"   &lt;- runtime type</code></pre>
<p>Static methods are chosen by the <strong>declared</strong> type, because there is no object whose vtable you could look in. Instance fields behave the same way. Fields are never polymorphic; they are <em>shadowed</em>:</p>
<pre><code>class A { String x = "A"; }
class B extends A { String x = "B"; }
A a = new B();
System.out.println(a.x);  // "A"</code></pre>`
},
{
  q: "How do you achieve multiple inheritance of behaviour in Java?",
  level: "beginner", tags: ["oop"],
  a: `<p>Java does not allow extending more than one class (to avoid the diamond problem), but it does support:</p>
<ul>
<li><strong>Implementing several interfaces</strong>: a class can implement as many interfaces as it likes.</li>
<li><strong>Default methods (Java 8)</strong>: so those interfaces can carry behaviour, which gives you multiple inheritance of <em>behaviour</em> (though never of <em>state</em>).</li>
<li><strong>Composition plus delegation</strong>: hold an instance of each helper and pass calls on to them. This is the design most senior engineers reach for.</li>
</ul>
<p>State is left out on purpose. Interfaces cannot have instance fields, which is exactly what lets three simple priority rules settle the diamond problem.</p>`
},
{
  q: "What is the Template Method pattern and where does Spring use it?",
  level: "advanced", tags: ["patterns", "spring"],
  a: `<p>Define the outline of an algorithm in a base class, and leave certain steps for subclasses to fill in, without letting them change the overall structure. The outline method is <code>final</code>, and the steps are <code>abstract</code> or <code>protected</code> hooks.</p>
<p><strong>Spring is built on it:</strong></p>
<ul>
<li><code>JdbcTemplate</code>: handles getting a connection, creating the statement, translating exceptions and cleaning up. You only supply the SQL and the <code>RowMapper</code>.</li>
<li><code>TransactionTemplate</code>, <code>RestTemplate</code>, <code>KafkaTemplate</code> and <code>RedisTemplate</code> all have the same shape.</li>
<li><code>AbstractApplicationContext.refresh()</code>: a 12-step template method that every context implementation follows.</li>
</ul>
<pre><code>List&lt;Customer&gt; all = jdbcTemplate.query(
    "SELECT id, name FROM customer WHERE status = ?",
    (rs, rowNum) -&gt; new Customer(rs.getLong("id"), rs.getString("name")),
    "ACTIVE");
// You wrote the variable part. The template did resource handling, exception
// translation to DataAccessException, and closing — correctly, every time.</code></pre>`
},
{
  q: "What is 'programming to an interface' and what problem does it solve?",
  level: "beginner", tags: ["design"],
  a: `<p>Declare variables, parameters and return types using the most general type that does the job.</p>
<pre><code>// Rigid — the caller is now locked to an implementation
public ArrayList&lt;Order&gt; findOrders() { ... }

// Flexible — you can switch to LinkedList, an immutable list, or a lazy view
public List&lt;Order&gt; findOrders() { ... }</code></pre>
<p>It solves three things at once: you can swap implementations without touching the callers, you can inject test doubles, and your public API stops leaking internal decisions. It is the practical form of the Dependency Inversion Principle.</p>
<p>A counterpoint worth mentioning: do not over-abstract. An interface with exactly one implementation, and no realistic second one, is guessing at a future that may never come. The YAGNI cost is real.</p>`
},
{
  q: "How do you design an extensible class hierarchy that will not rot in two years?",
  level: "advanced", tags: ["design", "architecture"],
  a: `<ol>
<li><strong>Design for inheritance, or forbid it.</strong> Mark classes <code>final</code> by default. If a class is meant to be extended, document exactly which overridable methods it calls on itself (Effective Java, Item 19). Java 17's <code>sealed</code> lets you allow a specific list of subclasses.</li>
<li><strong>Keep class families shallow.</strong> Two levels is usually plenty; depth is where fragility builds up.</li>
<li><strong>Never call an overridable method from a constructor</strong>: the subclass's fields have not been set yet, so it sees nulls.</li>
<li><strong>Extend by adding types, not by editing switches.</strong> A new requirement should mean a new class plus a registration, not a changed condition in five places.</li>
<li><strong>Keep the data model separate from the behaviour.</strong> Records and DTOs for data, services and strategies for behaviour, so changes to storage do not force you to rewrite behaviour.</li>
<li><strong>Push variation to the edges.</strong> Keep the core domain free of framework annotations, and let adapters handle HTTP, Kafka and JPA. That is hexagonal (or clean) architecture in one line.</li>
</ol>`
},
{
  q: "What is object cloning and why do experienced developers avoid Cloneable?",
  level: "advanced", tags: ["oop", "design"],
  a: `<p><code>Cloneable</code> is a marker interface with no <code>clone()</code> method in it. <code>clone()</code> lives on <code>Object</code>, and it is <code>protected</code>. The problems:</p>
<ul>
<li>The contract is vague and nothing enforces it: you are supposed to call <code>super.clone()</code>, but nothing checks that you do.</li>
<li><code>clone()</code> skips constructors, so rules and <code>final</code> fields cannot be enforced.</li>
<li>By default it makes a shallow copy, which quietly shares changeable state.</li>
<li>It throws a checked <code>CloneNotSupportedException</code> that can never actually happen if you implemented the interface.</li>
</ul>
<p><strong>Better alternatives:</strong> a copy constructor <code>new Order(other)</code>, a static factory <code>Order.copyOf(other)</code>, a <code>toBuilder()</code> method, or the withers pattern for records. All of them run real constructors and are easy to read.</p>`
},
{
  q: "Explain the Strategy vs State vs Command patterns. They look identical",
  level: "advanced", tags: ["patterns"],
  a: `<p>They look alike (an interface with implementations you can swap), but they differ in <em>purpose</em>:</p>
<table>
<tr><th>Pattern</th><th>Intent</th><th>Who switches</th><th>Example</th></tr>
<tr><td><strong>Strategy</strong></td><td>Interchangeable algorithms for one task</td><td>The client picks up front</td><td>Sorting comparator, discount rule, compression codec</td></tr>
<tr><td><strong>State</strong></td><td>Behaviour changes as internal state changes</td><td>The states transition <em>themselves</em></td><td>Order: NEW → PAID → SHIPPED, each allowing different operations</td></tr>
<tr><td><strong>Command</strong></td><td>Encapsulate a request as an object</td><td>Nobody switches: you queue, log, undo or retry it</td><td>Kafka message handler, undo stack, job queue</td></tr>
</table>
<p>The giveaway: if the object knows what comes next, it is State. If someone hands it to you, it is Strategy. If you store it to run later, or to undo, it is Command.</p>`
},
{
  q: "What is the difference between an object's identity, state and behaviour?",
  level: "beginner", tags: ["oop"],
  a: `<ul>
<li><strong>Identity</strong>: what makes this object <em>this</em> one. In Java that is the reference; in the domain, it is the entity ID. Two orders with identical data are still two different orders.</li>
<li><strong>State</strong>: the current values of its fields.</li>
<li><strong>Behaviour</strong>: what it can do, meaning its methods.</li>
</ul>
<p>This maps straight onto Domain-Driven Design. An <strong>Entity</strong> is defined by its identity (an <code>Order</code> with an ID: its state changes, but it stays the same order). A <strong>Value Object</strong> is defined entirely by its state (₹500 of <code>Money</code> can be swapped for any other ₹500). Getting this right is what decides whether <code>equals()</code> compares IDs or all the fields.</p>`
},
{
  q: "What is an anti-pattern? Name the ones you have removed from real code.",
  level: "advanced", tags: ["design", "production"],
  a: `<ul>
<li><strong>God class</strong>: a 3,000-line service that does everything. Split it by responsibility, guided by which methods use which fields.</li>
<li><strong>Anemic domain model</strong>: entities are nothing but getters and setters, and all the logic sits in services. Move the rules into the entity.</li>
<li><strong>Primitive obsession</strong>: passing <code>String customerId, String orderId</code> everywhere, until someone swaps the arguments. Wrap them in value types.</li>
<li><strong>The boolean trap</strong>: <code>process(order, true, false)</code>. Use enums, or a parameter object with named fields.</li>
<li><strong>Singleton abuse</strong>: global changeable state that makes tests depend on the order they run in. Use singletons managed by dependency injection instead.</li>
<li><strong>Swallowing exceptions</strong>: <code>catch (Exception e) {}</code>, the reason production incidents leave no evidence.</li>
<li><strong>Shotgun surgery</strong>: one change in requirements forces edits in 12 files. It is a sign your boundaries are in the wrong place.</li>
</ul>
<blockquote><p><strong>Tip:</strong> pick one, describe the actual refactor you did, and say what got better (fewer bugs, faster tests, easier onboarding). Naming bad patterns is common; having actually removed one is not.</p></blockquote>`
}
]);
