appendTopic("java-basics", [
{
  q: "What is the difference between primitive and reference types?",
  level: "beginner", hot: true, tags: ["basics", "memory"],
  a: `<table>
<tr><th></th><th>Primitive</th><th>Reference</th></tr>
<tr><td>Stores</td><td>The actual value</td><td>An address pointing to a heap object</td></tr>
<tr><td>Location</td><td>Stack (locals) or inline in an object</td><td>Variable on the stack, object on the heap</td></tr>
<tr><td>Default</td><td><code>0</code>, <code>false</code>, <code>'\\u0000'</code></td><td><code>null</code></td></tr>
<tr><td>Can be null</td><td>No</td><td>Yes</td></tr>
<tr><td>Comparison</td><td><code>==</code> compares value</td><td><code>==</code> compares identity</td></tr>
</table>
<p>The eight primitives and their sizes in bits: <code>byte</code> (8), <code>short</code> (16), <code>int</code> (32), <code>long</code> (64), <code>float</code> (32), <code>double</code> (64), <code>char</code> (16, unsigned), and <code>boolean</code> (depends on the JVM, usually one byte in arrays).</p>
<p><strong>Why primitives still matter:</strong> an <code>int[1_000_000]</code> is 4 MB of memory in one block. An <code>Integer[1_000_000]</code> is roughly 20 MB of pointers plus separate objects on the heap, and it uses the CPU cache far worse. That is why <code>IntStream</code> exists, and why boxing in a busy loop is a real performance problem.</p>
<p>Project Valhalla's value types aim to close this gap by letting you define types that behave like primitives. Worth mentioning as the direction Java is heading.</p>`
},
{
  q: "Explain widening, narrowing and implicit type conversion",
  level: "beginner", tags: ["basics", "gotcha"],
  a: `<p><strong>Widening</strong> (smaller to larger) happens automatically and is safe: <code>byte → short → int → long → float → double</code>, and <code>char → int</code>.</p>
<p><strong>Narrowing</strong> needs an explicit cast, and can quietly lose data:</p>
<pre><code>int i = 130;
byte b = (byte) i;        // -126  — overflow wraps around
double d = 9.99;
int n = (int) d;          // 9     — truncates, does NOT round

long big = 10_000_000_000L;
int truncated = (int) big;  // 1410065408 — silently wrong</code></pre>
<p><strong>The trap interviewers love</strong>: integer division and promotion:</p>
<pre><code>System.out.println(5 / 2);          // 2    — integer division
System.out.println(5 / 2.0);        // 2.5  — one operand is double
System.out.println('a' + 1);        // 98   — char promoted to int
System.out.println((char)('a' + 1));// b

byte a = 10, c = 20;
byte sum = a + c;          // ✘ compile error: a + c is promoted to int
byte sum = (byte)(a + c);  // ✔</code></pre>
<p>The rule behind all of it is <strong>binary numeric promotion</strong>: any arithmetic on types smaller than <code>int</code> turns both values into <code>int</code> first.</p>`
},
{
  q: "Why should you use BigDecimal for money instead of double?",
  level: "beginner", hot: true, tags: ["basics", "production"],
  a: `<p><code>float</code> and <code>double</code> are binary floating point (IEEE 754). Most decimal fractions cannot be stored exactly in binary, so arithmetic slowly builds up errors.</p>
<pre><code>System.out.println(0.1 + 0.2);            // 0.30000000000000004
System.out.println(0.1 + 0.2 == 0.3);     // false
System.out.println(1.03 - 0.42);          // 0.6100000000000001</code></pre>
<p>Over a million transactions, that error becomes a real accounting mismatch, and a comparison that should be true comes out false.</p>
<pre><code>BigDecimal a = new BigDecimal("0.1");     // ALWAYS the String constructor
BigDecimal b = new BigDecimal("0.2");
a.add(b);                                  // exactly 0.3

// new BigDecimal(0.1) takes the DOUBLE — it inherits the error you were avoiding
new BigDecimal(0.1);   // 0.1000000000000000055511151231257827...

// Division REQUIRES a scale and rounding mode, or it throws on a repeating decimal
BigDecimal share = total.divide(new BigDecimal("3"), 2, RoundingMode.HALF_UP);

// Compare with compareTo, not equals — equals also compares SCALE
new BigDecimal("1.0").equals(new BigDecimal("1.00"));      // false!
new BigDecimal("1.0").compareTo(new BigDecimal("1.00"));   // 0 — equal</code></pre>
<p><strong>The alternative worth naming:</strong> storing money as a <code>long</code> of the smallest unit (paise, cents) is fast and exact, and it is what many payment systems do. <code>BigDecimal</code> is the right default when you need any precision you like and clear rounding rules.</p>`
},
{
  q: "What is the difference between an interface constant, enum and static final field?",
  level: "beginner", tags: ["basics", "design"],
  a: `<pre><code>// ✘ Constant interface — an anti-pattern (Effective Java, Item 22)
interface Config { int MAX = 10; }        // pollutes the API of every implementer

// ✔ Utility class or a static final on the owning class
public final class Config {
    private Config() {}                    // prevent instantiation
    public static final int MAX_RETRIES = 10;
}

// ✔✔ Enum — when the constant is one of a fixed set
public enum OrderStatus {
    PENDING("Awaiting payment", false),
    SHIPPED("On its way", false),
    DELIVERED("Delivered", true);

    private final String label;
    private final boolean terminal;

    OrderStatus(String label, boolean terminal) { this.label = label; this.terminal = terminal; }
    public String label()   { return label; }
    public boolean terminal(){ return terminal; }
}</code></pre>
<p><strong>Why enums beat <code>static final int</code> constants:</strong> they are type-safe (you cannot pass <code>7</code> where a status is expected). They can have fields and behaviour. They work in <code>switch</code>, with a check that every case is covered. They give you <code>values()</code>, <code>name()</code> and <code>ordinal()</code> for free. They serialise safely. And <code>EnumMap</code>/<code>EnumSet</code> are extremely fast.</p>
<p>One warning: never save <code>ordinal()</code> to storage. Reordering the enum would quietly corrupt the saved data. Save <code>name()</code> or a code you choose yourself.</p>`
},
{
  q: "How does the switch statement work, and what changed with switch expressions?",
  level: "beginner", tags: ["basics", "modern-java"],
  a: `<pre><code>// Classic statement — fall-through is the default and the usual bug source
switch (status) {
    case PENDING:
        notify();
        // forgot break -> falls through to SHIPPED
    case SHIPPED:
        ship();
        break;
    default:
        log();
}

// Switch EXPRESSION (Java 14) — arrow form, no fall-through, returns a value
String label = switch (status) {
    case PENDING           -> "Awaiting payment";
    case SHIPPED, IN_TRANSIT -> "On its way";        // multiple labels
    case DELIVERED         -> {
        audit(status);
        yield "Delivered";                            // yield from a block
    }
};                                                    // note the semicolon

// Pattern matching for switch (Java 21)
String describe(Object o) {
    return switch (o) {
        case Integer i when i > 100 -> "large int";
        case Integer i              -> "int " + i;
        case String s               -> "string of length " + s.length();
        case null                   -> "null";
        default                     -> "other";
    };
}</code></pre>
<p><strong>Why the expression form is better:</strong> there is no accidental fall-through. It must cover every case (for an enum or sealed type the compiler <em>requires</em> every case, so adding a constant breaks the build instead of quietly landing in <code>default</code>). And it returns a value, so the variable can be <code>final</code>.</p>
<p>Switch works on <code>byte</code>, <code>short</code>, <code>char</code>, <code>int</code>, their wrappers, <code>String</code> and enums, and since Java 21 on any type using patterns. A <code>String</code> switch compiles to a <code>hashCode</code> lookup plus an equals check, so it is O(1), not a chain of comparisons.</p>`
},
{
  q: "What are varargs and what are the pitfalls?",
  level: "advanced", tags: ["basics", "gotcha"],
  a: `<pre><code>public static int sum(int... numbers) {     // numbers is an int[]
    int total = 0;
    for (int n : numbers) total += n;
    return total;
}
sum();            // 0  — an empty array, not null
sum(1, 2, 3);
sum(new int[]{1, 2, 3});   // also valid</code></pre>
<p><strong>Rules:</strong> at most one varargs parameter, and it must come last.</p>
<p><strong>Pitfalls:</strong></p>
<ul>
<li><strong>Ambiguous overloads.</strong> The compiler prefers a method with a fixed number of parameters over a varargs one, and widening over boxing. <code>f(1, 2)</code>, with both <code>f(int, int)</code> and <code>f(int...)</code> present, calls the fixed one.</li>
<li><strong>Passing <code>null</code></strong>: <code>sum(null)</code> passes a null <em>array</em>, not one null item, and throws an NPE when it loops.</li>
<li><strong>Generic varargs are unsafe</strong>: you cannot create a generic array, so the compiler warns about heap pollution. Only add <code>@SafeVarargs</code> when you really never write to the array.</li>
<li><strong>The cost of creating arrays</strong>: every call creates an array. On a busy path, add fixed-parameter overloads for the common cases, which is exactly what the JDK does for <code>List.of()</code> (overloads up to 10 items, then varargs).</li>
</ul>`
},
{
  q: "What is the difference between an Error, Exception and RuntimeException in practice?",
  level: "beginner", tags: ["exceptions"],
  a: `<ul>
<li><strong><code>Error</code></strong>: the JVM itself is in trouble: <code>OutOfMemoryError</code>, <code>StackOverflowError</code>, <code>NoClassDefFoundError</code>. You cannot really recover. Do not catch these, except at the very top level, just to log before the program dies.</li>
<li><strong>Checked <code>Exception</code></strong>: an expected problem from outside that you can recover from: <code>IOException</code>, <code>SQLException</code>. The caller can reasonably do something about it (retry, use a fallback, ask the user).</li>
<li><strong><code>RuntimeException</code></strong>: a programming mistake: <code>NullPointerException</code>, <code>IllegalArgumentException</code>, <code>IllegalStateException</code>, <code>IndexOutOfBoundsException</code>. The fix is a code change, not a catch block.</li>
</ul>
<pre><code>// Good practice at a service boundary
try {
    return client.fetch(id);
} catch (IOException e) {                       // expected: wrap with context
    throw new CustomerLookupException("customer " + id + " lookup failed", e);
} catch (RuntimeException e) {                  // programming error: let it surface
    throw e;
}</code></pre>
<p>Most modern APIs (Spring, Hibernate) prefer unchecked exceptions. Checked ones force every layer in between to either handle them or declare them, which clutters method signatures and leads to the worst result of all: <code>catch (Exception e) {}</code>. Use checked exceptions sparingly, for problems that really can be recovered from, at the edge of your system.</p>`
},
{
  q: "What is an immutable object and why are String, Integer and LocalDate immutable?",
  level: "beginner", tags: ["basics", "design"],
  a: `<p>An immutable object's state cannot change after it is created. The JDK made its most widely shared types immutable for four reasons:</p>
<ol>
<li><strong>Thread safety with no synchronisation</strong>: no writes means no race conditions, so an immutable object can be shared freely between threads.</li>
<li><strong>Safe caching and sharing</strong>: the String pool and the <code>Integer</code> cache (−128..127) only work because nobody holding a shared object can change it.</li>
<li><strong>Safe as map keys</strong>: the hash cannot change, so the entry never gets lost.</li>
<li><strong>Easier to reason about</strong>: once you have checked the value, it stays valid. Callers do not need to make defensive copies, and there are no bugs where a change in one place breaks something far away.</li>
</ol>
<p><strong>The cost:</strong> every "change" creates a new object. That is why <code>StringBuilder</code> exists for repeated joining, and why <code>java.time</code> operations return new objects.</p>
<pre><code>LocalDate d = LocalDate.of(2026, 9, 6);
d.plusDays(1);              // result DISCARDED — a common bug
d = d.plusDays(1);          // correct

String s = "hello";
s.toUpperCase();            // same mistake
s = s.toUpperCase();</code></pre>
<p>The old <code>Date</code>/<code>Calendar</code> API could be changed, and as a result <code>SimpleDateFormat</code> was not thread-safe. It is the clearest warning story in the JDK.</p>`
},
{
  q: "What is the difference between shallow and deep comparison, and how do you compare arrays?",
  level: "advanced", tags: ["basics", "gotcha"],
  a: `<pre><code>int[] a = {1, 2, 3};
int[] b = {1, 2, 3};

a == b                      // false — different objects
a.equals(b)                 // false — arrays inherit Object.equals (identity)
Arrays.equals(a, b)         // true  — element-wise

String[][] x = {{"a"},{"b"}};
String[][] y = {{"a"},{"b"}};
Arrays.equals(x, y)         // false — compares inner arrays by identity
Arrays.deepEquals(x, y)     // true

Arrays.toString(a)          // [1, 2, 3]
Arrays.deepToString(x)      // [[a], [b]]
Arrays.hashCode(a) / Arrays.deepHashCode(x)
Arrays.compare(a, b)        // Java 9 — lexicographic ordering
Arrays.mismatch(a, b)       // Java 9 — index of first difference, or -1</code></pre>
<p><strong>Why arrays behave this way:</strong> arrays are objects, but they do not override <code>equals</code>, <code>hashCode</code> or <code>toString</code>, so they use <code>Object</code>'s versions, which are based on identity. Printing an array directly gives you <code>[I@1b6d3586</code>: the type code and the identity hash.</p>
<p><strong>What this means in practice:</strong> never use an array as a <code>HashMap</code> key, or put arrays in a <code>HashSet</code> expecting them to be compared by contents. Use <code>List.of(...)</code> or a record, or wrap the array. This also catches people out when comparing <code>byte[]</code> hashes or tokens. Use <code>Arrays.equals</code>, or <code>MessageDigest.isEqual</code> to compare secrets in constant time.</p>`
},
{
  q: "What are annotations and how do you write a custom one?",
  level: "advanced", tags: ["annotations"],
  a: `<p>Annotations attach extra information to code. It is read at compile time by processors, or at runtime by reflection.</p>
<pre><code>@Target({ElementType.METHOD, ElementType.TYPE})   // where it may be applied
@Retention(RetentionPolicy.RUNTIME)               // SOURCE | CLASS | RUNTIME
@Inherited                                        // subclasses inherit it
@Documented
public @interface Auditable {
    String action();                              // no default -> required
    Severity level() default Severity.INFO;
    String[] tags() default {};
}

@Auditable(action = "DELETE_CUSTOMER", level = Severity.HIGH)
public void deleteCustomer(Long id) { ... }

// Read at runtime
Auditable a = method.getAnnotation(Auditable.class);
if (a != null) audit.record(a.action(), a.level());</code></pre>
<table>
<tr><th>Retention</th><th>Available</th><th>Example</th></tr>
<tr><td><code>SOURCE</code></td><td>Discarded after compilation</td><td><code>@Override</code>, Lombok</td></tr>
<tr><td><code>CLASS</code></td><td>In the .class file, not at runtime</td><td>Bytecode tools</td></tr>
<tr><td><code>RUNTIME</code></td><td>Readable by reflection</td><td>Spring, JPA, Jackson, JUnit</td></tr>
</table>
<p><strong>Built-in ones worth knowing:</strong> <code>@Override</code> (catches typos in signatures, so always use it), <code>@Deprecated(since, forRemoval)</code>, <code>@SuppressWarnings</code>, <code>@FunctionalInterface</code> and <code>@SafeVarargs</code>.</p>
<p>An annotation on its own does nothing. Something has to <em>read</em> it. That is the point interviewers dig into: Spring's <code>@Transactional</code> works because a <code>BeanPostProcessor</code> finds it and wraps the bean in a proxy, not because the annotation does anything itself.</p>`
},
{
  q: "What is reflection, when is it useful, and what does it cost?",
  level: "advanced", hot: true, tags: ["reflection"],
  a: `<p>Reflection lets code look at and call classes, methods and fields at runtime by name, without knowing about them at compile time.</p>
<pre><code>Class&lt;?&gt; clazz = Class.forName("com.acme.OrderService");
Object instance = clazz.getDeclaredConstructor().newInstance();

Method m = clazz.getDeclaredMethod("process", Order.class);
m.setAccessible(true);                    // bypass private
Object result = m.invoke(instance, order);

for (Field f : clazz.getDeclaredFields()) {
    if (f.isAnnotationPresent(Inject.class)) { ... }
}</code></pre>
<p><strong>Where it is essential:</strong> every framework you use. Spring's dependency injection, JPA/Hibernate entity mapping, Jackson serialisation, JUnit finding tests, mocking libraries and ORMs are all built on it. They have to work with classes that did not exist when they were compiled.</p>
<p><strong>The costs, which is what the question is really about:</strong></p>
<ul>
<li><strong>Performance</strong>: calling through reflection is slower than a direct call, and it stops JIT optimisations like inlining. Frameworks soften this by caching <code>Method</code> objects, or by generating bytecode instead.</li>
<li><strong>No compile-time safety</strong>: renaming a method turns into a runtime failure, and refactoring tools cannot see lookups done by string.</li>
<li><strong>It breaks encapsulation</strong>: <code>setAccessible(true)</code> gets around <code>private</code>. Since Java 9's module system, and the strict encapsulation enforced from Java 16, reaching into JDK internals now needs an explicit <code>--add-opens</code>.</li>
<li><strong>It does not get on with GraalVM native image</strong>: anything used through reflection must be listed in configuration, which is the main pain when compiling a Spring app to native code.</li>
</ul>
<p><strong>Modern alternatives:</strong> <code>MethodHandle</code>/<code>VarHandle</code> (faster, and the JIT can optimise them), annotation processors that generate code at compile time (MapStruct, Dagger), and Spring's AOT processing. All of them trade runtime flexibility for speed and safety.</p>`
},
{
  q: "Explain the Object class methods every Java developer should know",
  level: "beginner", tags: ["basics"],
  a: `<table>
<tr><th>Method</th><th>Purpose</th><th>Contract</th></tr>
<tr><td><code>equals(Object)</code></td><td>Logical equality</td><td>Reflexive, symmetric, transitive, consistent; <code>x.equals(null)</code> is false</td></tr>
<tr><td><code>hashCode()</code></td><td>Hash bucket</td><td>Equal objects <strong>must</strong> have equal hashes</td></tr>
<tr><td><code>toString()</code></td><td>Readable representation</td><td>Override it: the default is useless in logs</td></tr>
<tr><td><code>getClass()</code></td><td>Runtime type</td><td><code>final</code></td></tr>
<tr><td><code>clone()</code></td><td>Shallow copy</td><td>Protected; broken contract: prefer a copy constructor</td></tr>
<tr><td><code>wait/notify/notifyAll</code></td><td>Monitor coordination</td><td>Must hold the lock; use in a <code>while</code> loop</td></tr>
<tr><td><code>finalize()</code></td><td>—</td><td>Removed. Use <code>try-with-resources</code> or <code>Cleaner</code></td></tr>
</table>
<p><strong>A useful <code>toString()</code> matters more than people think</strong>: it is what shows up in every log line and exception message during an incident:</p>
<pre><code>@Override public String toString() {
    return "Order{id=" + id + ", status=" + status + ", total=" + total + "}";
}
// Never include secrets, tokens or full PII — toString output ends up in logs.</code></pre>
<p>Records generate correct <code>equals</code>, <code>hashCode</code> and <code>toString</code> for you, which is a strong reason to use them for value types. For entities, be careful: Lombok's <code>@Data</code> on a JPA entity generates a <code>toString</code> that triggers lazy loading, and can loop forever across a relationship that points both ways.</p>`
}
]);
