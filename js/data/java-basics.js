registerTopic("java-basics", [
{
  q: "What makes Java platform independent?",
  level: "beginner", hot: true, tags: ["jvm", "basics"],
  a: `<p>The compiler (<code>javac</code>) does <strong>not</strong> produce machine code. It produces <strong>bytecode</strong>: an in-between set of instructions stored in <code>.class</code> files. Bytecode is the same on every operating system.</p>
<p>Each platform then has its own <strong>JVM</strong>, which reads that bytecode and turns it into native instructions for that particular CPU and operating system. So the <em>bytecode</em> is portable, but the <em>JVM</em> is not.</p>
<figure class="fig">
<svg viewBox="0 0 640 150" role="img" aria-label="Java compilation and execution flow">
  <rect class="dg-fill" x="8" y="52" width="112" height="46" rx="8"/>
  <text class="dg-t" x="64" y="72" text-anchor="middle">Hello.java</text>
  <text class="dg-s" x="64" y="88" text-anchor="middle">source</text>
  <path class="dg-line" d="M124 75 H176" marker-end="url(#a1)"/>
  <text class="dg-m" x="150" y="66" text-anchor="middle">javac</text>
  <rect class="dg-fill2" x="180" y="52" width="120" height="46" rx="8"/>
  <text class="dg-t" x="240" y="72" text-anchor="middle">Hello.class</text>
  <text class="dg-s" x="240" y="88" text-anchor="middle">bytecode</text>
  <path class="dg-line" d="M304 75 H356" marker-end="url(#a1)"/>
  <rect class="dg-box" x="360" y="12" width="130" height="38" rx="8"/>
  <text class="dg-t" x="425" y="36" text-anchor="middle">JVM (Windows)</text>
  <rect class="dg-box" x="360" y="56" width="130" height="38" rx="8"/>
  <text class="dg-t" x="425" y="80" text-anchor="middle">JVM (Linux)</text>
  <rect class="dg-box" x="360" y="100" width="130" height="38" rx="8"/>
  <text class="dg-t" x="425" y="124" text-anchor="middle">JVM (macOS)</text>
  <path class="dg-line" d="M494 31 H556 M494 75 H556 M494 119 H556" marker-end="url(#a1)"/>
  <text class="dg-s" x="600" y="35" text-anchor="middle">native</text>
  <text class="dg-s" x="600" y="79" text-anchor="middle">native</text>
  <text class="dg-s" x="600" y="123" text-anchor="middle">native</text>
  <defs><marker id="a1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>Write once, run anywhere. One bytecode, many JVMs.</figcaption>
</figure>
<blockquote><p><strong>The follow-up they always ask:</strong> "So Java is platform independent, but the JVM is platform dependent?" Yes, exactly. That is the whole trick.</p></blockquote>`
},
{
  q: "Difference between JDK, JRE and JVM",
  level: "beginner", hot: true, tags: ["jvm", "basics"],
  a: `<table>
<tr><th>Term</th><th>What it is</th><th>Contains</th><th>Use it when</th></tr>
<tr><td><strong>JVM</strong></td><td>Java Virtual Machine: the abstract engine that executes bytecode</td><td>Class loader, memory areas, execution engine, JIT, GC</td><td>Nothing to install separately; it is a specification + implementation</td></tr>
<tr><td><strong>JRE</strong></td><td>Java Runtime Environment: everything needed to <em>run</em> a Java app</td><td>JVM + core libraries (<code>java.lang</code>, <code>java.util</code>, …)</td><td>You only need to run a jar</td></tr>
<tr><td><strong>JDK</strong></td><td>Java Development Kit: everything needed to <em>develop</em></td><td>JRE + <code>javac</code>, <code>jdb</code>, <code>javadoc</code>, <code>jar</code>, <code>jshell</code></td><td>You are writing and compiling code</td></tr>
</table>
<p>Put simply, one contains the other: <strong>JDK ⊃ JRE ⊃ JVM</strong>.</p>
<p>Note that since Java 11, Oracle no longer ships a separate JRE. You use <code>jlink</code> to build a cut-down runtime image instead, which is exactly what small Docker images do.</p>`
},
{
  q: "Explain the main() method signature: why is every keyword there?",
  level: "beginner", tags: ["basics"],
  a: `<pre><code>public static void main(String[] args)</code></pre>
<ul>
<li><code>public</code>: the JVM calls it from outside the class, so it must be visible everywhere.</li>
<li><code>static</code>: the JVM has to call it <em>without creating an object</em>, because no object exists yet.</li>
<li><code>void</code>: there is nothing useful to return to the JVM. The exit status comes from <code>System.exit()</code>.</li>
<li><code>String[] args</code>: the command-line arguments. <code>String... args</code> works just as well, and so does <code>String args[]</code>.</li>
<li>The name <code>main</code> is fixed by the launcher specification.</li>
</ul>
<p>You <em>can</em> overload <code>main</code>, but the JVM only ever calls the <code>String[]</code> version. Since Java 21 (preview) and 25 (final), a simpler <code>void main()</code> without <code>public static</code> is allowed in unnamed classes, for small script-like programs.</p>`
},
{
  q: "Why are Java Strings immutable?",
  level: "beginner", hot: true, tags: ["string", "memory"],
  a: `<p><code>String</code> keeps its data in a <code>private final byte[]</code> that is never handed out or changed. Why it was designed this way:</p>
<ol>
<li><strong>Sharing through the String pool.</strong> Literals are stored once and shared across the whole JVM. If one reference could change the value, everyone else holding it would quietly see the change.</li>
<li><strong>Security.</strong> Usernames, file paths, JDBC URLs and class names are passed around as Strings. If they could change, an attacker could change the value <em>after</em> a security check passed (a "time of check, time of use" attack).</li>
<li><strong>Thread safety for free.</strong> Objects that cannot change need no synchronisation.</li>
<li><strong>A cached hashCode.</strong> <code>String</code> remembers its hash, which makes it a fast, safe <code>HashMap</code> key. A key that could change would get lost in its bucket.</li>
</ol>
<pre><code>String a = "java";
String b = "java";          // same pooled object
String c = new String("java"); // new heap object
System.out.println(a == b);          // true
System.out.println(a == c);          // false
System.out.println(a.equals(c));     // true
System.out.println(a == c.intern()); // true</code></pre>`
},
{
  q: "String vs StringBuilder vs StringBuffer",
  level: "beginner", hot: true, tags: ["string"],
  a: `<table>
<tr><th></th><th>String</th><th>StringBuilder</th><th>StringBuffer</th></tr>
<tr><td>Mutable</td><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Thread-safe</td><td>Yes (immutable)</td><td>No</td><td>Yes (synchronized methods)</td></tr>
<tr><td>Speed</td><td>Slow for concatenation in loops</td><td>Fastest</td><td>Slower than StringBuilder</td></tr>
<tr><td>Since</td><td>1.0</td><td>1.5</td><td>1.0</td></tr>
</table>
<p><strong>Rule of thumb:</strong> building a string on one thread, use <code>StringBuilder</code>. A shared, changeable buffer across threads usually means you need a different design, not <code>StringBuffer</code>.</p>
<p>Joining with <code>+</code> inside a loop creates a new object on every pass, which means O(n²) copying:</p>
<pre><code>// Bad: allocates a new String on every iteration
String s = "";
for (int i = 0; i &lt; 10000; i++) s += i;

// Good
StringBuilder sb = new StringBuilder();
for (int i = 0; i &lt; 10000; i++) sb.append(i);
String s = sb.toString();</code></pre>
<p>Outside a loop, <code>"a" + b + "c"</code> is fine. Since Java 9 the compiler turns it into an <code>invokedynamic</code> call to <code>StringConcatFactory</code>, which is at least as fast as StringBuilder.</p>`
},
{
  q: "== vs equals(), and the contract with hashCode()",
  level: "beginner", hot: true, tags: ["equals", "basics"],
  a: `<p><code>==</code> compares <strong>references</strong> for objects and <strong>values</strong> for primitives. <code>equals()</code> compares <strong>whether two objects mean the same thing</strong>, as the class defines it. The default <code>Object.equals()</code> is just <code>==</code>.</p>
<p><strong>The contract:</strong> if <code>a.equals(b)</code> is true, then <code>a.hashCode() == b.hashCode()</code> <em>must</em> be true. The reverse is not required (two different objects may share a hash).</p>
<p>Break it, and hash-based collections quietly go wrong:</p>
<pre><code>class Point {
    int x, y;
    // equals overridden, hashCode NOT overridden  &lt;-- bug
}
Set&lt;Point&gt; set = new HashSet&lt;&gt;();
set.add(new Point(1,1));
set.contains(new Point(1,1)); // false — wrong bucket</code></pre>
<p>The correct version:</p>
<pre><code>@Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Point p)) return false;   // pattern matching, Java 16+
    return x == p.x &amp;&amp; y == p.y;
}
@Override public int hashCode() { return Objects.hash(x, y); }</code></pre>
<p>A <code>record</code> writes both correctly for you. Mention that, and you sound up to date.</p>`
},
{
  q: "What is autoboxing, and what is the Integer cache gotcha?",
  level: "beginner", tags: ["basics", "gotcha"],
  a: `<p>Autoboxing is the compiler automatically turning a primitive into its wrapper (<code>int</code> to <code>Integer</code> using <code>Integer.valueOf</code>). Unboxing is the reverse (<code>intValue()</code>).</p>
<pre><code>Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b); // true
System.out.println(c == d); // false  &lt;-- the classic trap</code></pre>
<p><code>Integer.valueOf</code> keeps ready-made objects for values from <strong>-128 to 127</strong>, so small values give back the same object. Outside that range a new object is created. Always compare wrappers with <code>equals()</code>.</p>
<p>Two more traps: unboxing a <code>null</code> Integer throws <code>NullPointerException</code>, and autoboxing inside a busy loop creates millions of objects (use <code>IntStream</code> or primitive arrays instead).</p>`
},
{
  q: "Checked vs unchecked exceptions. When do you use each?",
  level: "beginner", hot: true, tags: ["exceptions"],
  a: `<figure class="fig">
<svg viewBox="0 0 620 200" role="img" aria-label="Java exception hierarchy">
  <rect class="dg-fill" x="240" y="8" width="130" height="34" rx="7"/><text class="dg-t" x="305" y="30" text-anchor="middle">Throwable</text>
  <path class="dg-line" d="M305 42 V60 M150 60 H460 M150 60 V78 M460 60 V78"/>
  <rect class="dg-box" x="80" y="78" width="140" height="34" rx="7"/><text class="dg-t" x="150" y="100" text-anchor="middle">Error</text>
  <rect class="dg-fill2" x="390" y="78" width="140" height="34" rx="7"/><text class="dg-t" x="460" y="100" text-anchor="middle">Exception</text>
  <text class="dg-s" x="150" y="128" text-anchor="middle">OutOfMemoryError</text>
  <text class="dg-s" x="150" y="144" text-anchor="middle">StackOverflowError</text>
  <text class="dg-s" x="150" y="160" text-anchor="middle">(never catch)</text>
  <path class="dg-line" d="M460 112 V128 M360 128 H560 M360 128 V146 M560 128 V146"/>
  <rect class="dg-box" x="292" y="146" width="136" height="32" rx="7"/><text class="dg-t" x="360" y="167" text-anchor="middle">IOException…</text>
  <rect class="dg-box" x="482" y="146" width="150" height="32" rx="7"/><text class="dg-t" x="557" y="167" text-anchor="middle">RuntimeException</text>
  <text class="dg-s" x="360" y="194" text-anchor="middle">CHECKED — must handle</text>
  <text class="dg-s" x="557" y="194" text-anchor="middle">UNCHECKED</text>
</svg>
<figcaption>Everything under RuntimeException and Error is unchecked.</figcaption>
</figure>
<ul>
<li><strong>Checked</strong> (<code>IOException</code>, <code>SQLException</code>): the compiler forces you to <code>catch</code> it or declare <code>throws</code>. Use these for expected problems the caller can really do something about.</li>
<li><strong>Unchecked</strong> (<code>NullPointerException</code>, <code>IllegalArgumentException</code>): programming mistakes. The compiler does not force you to handle them.</li>
<li><strong>Error</strong> (<code>OutOfMemoryError</code>): problems in the JVM itself. Do not catch them.</li>
</ul>
<p>Modern frameworks prefer unchecked exceptions. Spring wraps every <code>SQLException</code> in its unchecked <code>DataAccessException</code> family, exactly because checked exceptions leak database details into business code and clutter method signatures.</p>`
},
{
  q: "try-catch-finally: does finally always run? What does try-with-resources add?",
  level: "beginner", hot: true, tags: ["exceptions"],
  a: `<p><code>finally</code> runs in almost every case, including when the try block returns. It does <strong>not</strong> run if the JVM exits (<code>System.exit()</code>), the thread is killed, or the machine dies.</p>
<p>A <code>return</code> inside <code>finally</code> quietly swallows exceptions and replaces the earlier return value. Never do it:</p>
<pre><code>int f() {
    try { return 1; }
    finally { return 2; }   // returns 2, hides everything. Bad.
}</code></pre>
<p><strong>try-with-resources</strong> (Java 7) closes anything that implements <code>AutoCloseable</code>, in reverse order, even when there is an exception. It keeps the original exception as the main one, and attaches any failure from closing as a <em>suppressed</em> exception. Hand-written finally blocks get that the wrong way round.</p>
<pre><code>try (var conn = dataSource.getConnection();
     var ps = conn.prepareStatement(SQL)) {
    ps.setLong(1, id);
    return ps.executeQuery();
}   // both closed automatically, ps first</code></pre>`
},
{
  q: "What is the difference between final, finally and finalize()?",
  level: "beginner", tags: ["basics"],
  a: `<ul>
<li><code>final</code>: a modifier. On a variable: it can only be assigned once. On a method: it cannot be overridden. On a class: it cannot be extended.</li>
<li><code>finally</code>: a block that always runs after try/catch.</li>
<li><code>finalize()</code>: an <code>Object</code> method the GC <em>might</em> call before collecting an object. <strong>Deprecated since Java 9, and marked for removal in Java 18.</strong> It was unpredictable, could bring objects back to life, and delayed collection. Use <code>try-with-resources</code> or <code>java.lang.ref.Cleaner</code> instead.</li>
</ul>
<p>Note that <code>final</code> on a reference only stops the <em>reference</em> from changing, not the object: <code>final List&lt;String&gt; l = new ArrayList&lt;&gt;(); l.add("x");</code> compiles fine.</p>`
},
{
  q: "Pass by value or pass by reference. Which is Java?",
  level: "beginner", hot: true, tags: ["basics", "gotcha"],
  a: `<p>Java is <strong>always pass by value</strong>. For objects, the <em>value that gets copied is the reference</em>, which is why people find it confusing.</p>
<pre><code>void mutate(StringBuilder sb) { sb.append(" world"); }  // caller SEES this
void reassign(StringBuilder sb) { sb = new StringBuilder("bye"); } // caller does NOT

var sb = new StringBuilder("hello");
mutate(sb);    // sb -> "hello world"
reassign(sb);  // sb still "hello world"</code></pre>
<p>You can change the object the copied reference points to, but giving the parameter a new value only changes the local copy. That is exactly the answer to give.</p>`
},
{
  q: "Explain static keyword: variables, methods, blocks and nested classes",
  level: "beginner", tags: ["basics"],
  a: `<p><code>static</code> ties a member to the <strong>class</strong> instead of to any one object.</p>
<ul>
<li><strong>Static variable</strong>: one copy per class loader, shared by every object. It lives with the class, not inside each object on the heap.</li>
<li><strong>Static method</strong>: can be called without an object. It cannot use <code>this</code> or reach instance members directly, and it cannot be overridden (it is <em>hidden</em> instead, and chosen at compile time).</li>
<li><strong>Static block</strong>: runs once when the class is set up, in the order it appears in the source, before any object is created.</li>
<li><strong>Static nested class</strong>: does not hold a hidden reference to the outer object (an inner class does, which is a classic cause of memory leaks).</li>
</ul>
<pre><code>class A {
    static int count;
    static { count = 10; System.out.println("class init"); }
    static void hello() { }
}</code></pre>
<p><strong>The method hiding trap:</strong> calling a static method through a reference uses the <em>declared</em> type, not the actual type at runtime.</p>`
},
{
  q: "What are access modifiers and their visibility?",
  level: "beginner", tags: ["basics", "oop"],
  a: `<table>
<tr><th>Modifier</th><th>Same class</th><th>Same package</th><th>Subclass (other pkg)</th><th>Everywhere</th></tr>
<tr><td><code>private</code></td><td>✔</td><td>✗</td><td>✗</td><td>✗</td></tr>
<tr><td><em>default</em> (package-private)</td><td>✔</td><td>✔</td><td>✗</td><td>✗</td></tr>
<tr><td><code>protected</code></td><td>✔</td><td>✔</td><td>✔</td><td>✗</td></tr>
<tr><td><code>public</code></td><td>✔</td><td>✔</td><td>✔</td><td>✔</td></tr>
</table>
<p>Two details worth mentioning: a top-level class can only be <code>public</code> or package-private. And <code>protected</code> access from another package only works <em>through a reference of your own subclass type</em>, not on any parent object.</p>`
},
{
  q: "Can you override a static or private method? What about main()?",
  level: "beginner", tags: ["oop", "gotcha"],
  a: `<p><strong>No to all three</strong>, but for different reasons:</p>
<ul>
<li><strong>Static</strong>: declaring it again in a subclass is <em>method hiding</em>, not overriding. The method is chosen by the compile-time type, so there is no polymorphism.</li>
<li><strong>Private</strong>: the subclass cannot see it at all. A method with the same name is a completely new, unrelated method.</li>
<li><strong><code>main</code></strong>: it is static, so the same as above. You can overload it, and a subclass can hide it, but it is never overridden.</li>
<li><strong><code>final</code></strong> methods are simply not allowed to be overridden.</li>
</ul>`
},
{
  q: "What is the difference between an array and an ArrayList?",
  level: "beginner", tags: ["collections", "basics"],
  a: `<table>
<tr><th></th><th>Array</th><th>ArrayList</th></tr>
<tr><td>Size</td><td>Fixed at creation</td><td>Grows (typically 1.5×) automatically</td></tr>
<tr><td>Type</td><td>Primitives or objects</td><td>Objects only (autoboxes primitives)</td></tr>
<tr><td>Type safety</td><td>Covariant: <code>Object[] o = new String[1]</code> compiles and can fail at runtime with <code>ArrayStoreException</code></td><td>Invariant generics: caught at compile time</td></tr>
<tr><td>Length</td><td><code>arr.length</code> (field)</td><td><code>list.size()</code> (method)</td></tr>
<tr><td>Performance</td><td>No boxing overhead, contiguous</td><td>Slight overhead, resizing copies</td></tr>
</table>
<p>The interviewer's follow-up: "what does <code>Arrays.asList()</code> return?" A <em>fixed-size</em> view backed by the array. <code>add()</code> throws <code>UnsupportedOperationException</code>, and <code>set()</code> writes straight through to the original array. Use <code>new ArrayList&lt;&gt;(Arrays.asList(...))</code>, or <code>List.of()</code> (which cannot be changed at all), as needed.</p>`
},
{
  q: "Explain the this and super keywords",
  level: "beginner", tags: ["oop"],
  a: `<ul>
<li><code>this</code>: a reference to the current object. Used when a parameter hides a field with the same name, to pass the current object along, or to call another constructor with <code>this(...)</code>.</li>
<li><code>super</code>: a reference to the parent. Used to call the parent's version of an overridden method (<code>super.save()</code>), a parent field, or the parent constructor with <code>super(...)</code>.</li>
</ul>
<p>Both <code>this(...)</code> and <code>super(...)</code> must be the <em>first statement</em> in a constructor, so you can only use one of them. If you write neither, the compiler adds a hidden <code>super()</code>. That is exactly why a parent without a no-argument constructor forces every child to call <code>super(args)</code> itself.</p>`
},
{
  q: "What is a marker interface? Are they still used?",
  level: "beginner", tags: ["oop"],
  a: `<p>An interface with no methods, used only to tag a class so that the JVM or a library treats it specially: <code>Serializable</code>, <code>Cloneable</code>, <code>RandomAccess</code>, <code>Remote</code>.</p>
<p>Modern Java mostly uses <strong>annotations</strong> for this instead, because they can carry extra information and parameters. But markers still have one advantage: they create a <em>type</em>, so the compiler can make sure a method only accepts tagged objects. An annotation cannot do that.</p>
<p>Java 17's <code>sealed</code> interfaces are the modern way to "limit who can implement this".</p>`
},
{
  q: "What is the difference between deep copy and shallow copy?",
  level: "beginner", tags: ["basics", "memory"],
  a: `<p>A <strong>shallow copy</strong> duplicates the top-level object but only copies the references to nested objects, so both copies share the same children. <code>Object.clone()</code> is shallow by default.</p>
<p>A <strong>deep copy</strong> duplicates the whole tree of objects, all the way down, so the copies are completely independent.</p>
<pre><code>class Order implements Cloneable {
    String id;
    List&lt;Item&gt; items;

    @Override protected Order clone() throws CloneNotSupportedException {
        Order copy = (Order) super.clone();          // shallow
        copy.items = new ArrayList&lt;&gt;(this.items);    // now deep-ish
        return copy;
    }
}</code></pre>
<p>In real projects people avoid <code>Cloneable</code> completely (its contract is broken by design) and use a copy constructor, a static factory, a mapper like MapStruct, or serialising and deserialising instead. Say that. It shows real-world judgement.</p>`
},
{
  q: "What are var, records, sealed classes and text blocks?",
  level: "beginner", tags: ["modern-java"],
  a: `<ul>
<li><strong><code>var</code></strong> (Java 10): the compiler works out a local variable's type. It is still statically typed; you just type less. Not allowed for fields, parameters or return types.</li>
<li><strong>Records</strong> (Java 16): simple holders for data that does not change. The compiler writes the constructor, accessors, <code>equals</code>, <code>hashCode</code> and <code>toString</code>. Perfect for DTOs and API responses.</li>
<li><strong>Sealed classes</strong> (Java 17): limit which types may extend or implement them, so a switch can cover every case without a default branch.</li>
<li><strong>Text blocks</strong> (Java 15): multi-line strings written with <code>"""</code>, great for SQL, JSON and GraphQL inside code.</li>
</ul>
<pre><code>public record CustomerDto(Long id, String name, String email) { }

sealed interface Shape permits Circle, Square { }

String query = """
    SELECT id, name
    FROM customer
    WHERE status = ?
    """;</code></pre>`
},
{
  q: "What is the difference between an abstract class and an interface (Java 8+)?",
  level: "beginner", hot: true, tags: ["oop"],
  a: `<table>
<tr><th></th><th>Abstract class</th><th>Interface</th></tr>
<tr><td>State (instance fields)</td><td>Yes</td><td>No, only <code>public static final</code> constants</td></tr>
<tr><td>Constructors</td><td>Yes</td><td>No</td></tr>
<tr><td>Multiple inheritance</td><td>Single only</td><td>A class may implement many</td></tr>
<tr><td>Method bodies</td><td>Concrete + abstract</td><td><code>default</code> and <code>static</code> (Java 8), <code>private</code> (Java 9)</td></tr>
<tr><td>Access modifiers</td><td>Any</td><td>Members implicitly public</td></tr>
</table>
<p><strong>Choose by what you mean:</strong> an abstract class models an "is-a" relationship with shared <em>state and some shared code</em>. An interface models a <em>capability</em> or contract ("can-do") that unrelated types can take on.</p>
<p>Why were <code>default</code> methods added? To let existing interfaces grow without breaking every class that implements them. That is how <code>Collection.stream()</code> could be added in Java 8.</p>`
},
{
  q: "Explain the diamond problem and how Java handles it",
  level: "advanced", tags: ["oop"],
  a: `<p>Java does not allow a class to extend more than one class, so the classic diamond cannot happen with classes. Java 8 default methods brought the possibility back through interfaces, and the compiler settles it with three rules:</p>
<ol>
<li><strong>Classes beat interfaces.</strong> A real method inherited from a superclass beats any interface default.</li>
<li><strong>The more specific interface wins.</strong> If <code>B extends A</code>, B's default beats A's.</li>
<li><strong>Otherwise it is ambiguous, and that is a compile error</strong>: you must override the method and say which one you mean.</li>
</ol>
<pre><code>interface A { default String hi() { return "A"; } }
interface B { default String hi() { return "B"; } }

class C implements A, B {
    @Override public String hi() {
        return A.super.hi();   // explicit qualification
    }
}</code></pre>`
},
{
  q: "How does the String pool work, and what does intern() do?",
  level: "advanced", tags: ["string", "memory"],
  a: `<p>The string pool is a table, managed by the JVM, that holds one copy of each unique String. Since Java 7 it lives on the <strong>heap</strong> (before that it was in PermGen), which means pooled strings can be garbage collected, and the pool's size can be set with <code>-XX:StringTableSize</code>.</p>
<ul>
<li>String <em>literals</em> are added to the pool automatically when the class loads.</li>
<li>Constant expressions the compiler can work out (<code>"ja" + "va"</code>) are joined up front and pooled.</li>
<li>Joining strings at runtime produces a <em>new</em> object that is not in the pool.</li>
<li><code>intern()</code> returns the single pooled copy, adding it first if it is not there.</li>
</ul>
<pre><code>String s1 = "java";
String s2 = "ja" + "va";              // constant-folded  -> pooled
String part = "ja";
String s3 = part + "va";              // runtime -> new object
System.out.println(s1 == s2);         // true
System.out.println(s1 == s3);         // false
System.out.println(s1 == s3.intern());// true</code></pre>
<p>Also worth mentioning: <strong>compact strings</strong> (Java 9) store Latin-1 text in a <code>byte[]</code> with a flag, instead of a <code>char[]</code>, which roughly halves the memory used by typical applications with mostly ASCII text.</p>`
},
{
  q: "What is the object creation flow? What happens on 'new'?",
  level: "advanced", tags: ["jvm", "memory"],
  a: `<ol>
<li><strong>Is the class loaded?</strong> If not: load it, link it (verify, prepare, resolve), then initialise it (static fields and static blocks run once).</li>
<li><strong>Memory is set aside</strong> in the heap's Eden space, usually just by moving a pointer forward inside a buffer that belongs to the thread (a TLAB), so no locking is needed.</li>
<li><strong>Default values</strong>: every field is set to zero (<code>0</code>, <code>false</code>, <code>null</code>).</li>
<li><strong>The object header is filled in</strong>: the mark word (hash, GC age, lock state) plus a pointer to the class.</li>
<li><strong>The constructor chain runs</strong>: <code>super()</code> first, then instance initialiser blocks and field initialisers in source order, then the constructor body.</li>
<li><strong>The reference is assigned</strong> to the variable.</li>
</ol>
<p>Escape analysis can skip step 2 completely: if the JIT proves an object never leaves the method, it may break it into plain local values and never put it on the heap at all.</p>`
},
{
  q: "What is serialization? What role does serialVersionUID play?",
  level: "advanced", tags: ["serialization"],
  a: `<p>Serialization turns a tree of objects into a stream of bytes (<code>ObjectOutputStream</code>) so it can be saved or sent somewhere. Deserialization builds it back. The class must implement <code>Serializable</code>.</p>
<ul>
<li><code>serialVersionUID</code> is a version stamp. If it is different in the class that wrote the data and the class reading it, deserialization fails with <code>InvalidClassException</code>. Declare it yourself, because the automatic value changes with almost any edit to the class.</li>
<li><code>transient</code> fields are skipped (passwords, caches, connections). They come back with default values.</li>
<li><code>static</code> fields belong to the class, not the object, so they are never serialized.</li>
<li>The constructor is <strong>not</strong> called during deserialization. The constructor of the first parent class that is not serializable is.</li>
</ul>
<blockquote><p><strong>What happens in real systems:</strong> Java's built-in serialization is a well-known security risk (deserialization gadget chains) and is being phased out. Modern systems use JSON (Jackson), Protobuf or Avro. Saying this earns points.</p></blockquote>`
},
{
  q: "Explain shallow immutability vs true immutability. How do you write a truly immutable class?",
  level: "advanced", tags: ["oop", "design"],
  a: `<p>A checklist for a class that really cannot be changed:</p>
<ol>
<li>Make the class <code>final</code> (or make every constructor private), so nobody can override its behaviour.</li>
<li>Make every field <code>private final</code>.</li>
<li>No setters, and no method that changes state.</li>
<li><strong>Copy any changeable inputs in the constructor.</strong></li>
<li><strong>Copy any changeable state in the getters</strong>, otherwise the caller can change your insides.</li>
</ol>
<pre><code>public final class Invoice {
    private final String id;
    private final List&lt;LineItem&gt; items;
    private final Date issuedAt;

    public Invoice(String id, List&lt;LineItem&gt; items, Date issuedAt) {
        this.id = id;
        this.items = List.copyOf(items);            // defensive copy in
        this.issuedAt = new Date(issuedAt.getTime());
    }
    public List&lt;LineItem&gt; getItems() { return items; }        // already unmodifiable
    public Date getIssuedAt() { return new Date(issuedAt.getTime()); } // copy out
}</code></pre>
<p>Note that a <code>record</code> gives you 1–3 for free, but <strong>not</strong> 4 and 5. A record holding a <code>List</code> can still have its list changed, unless you copy it in the compact constructor.</p>`
},
{
  q: "What is the difference between throw and throws, and how do you design exceptions well?",
  level: "advanced", tags: ["exceptions", "design"],
  a: `<p><code>throw</code> is a statement that raises one exception. <code>throws</code> is part of a method signature that says which exceptions may come out of it.</p>
<p><strong>Design advice interviewers look for:</strong></p>
<ul>
<li>Throw the most <em>specific</em> exception you can, and catch the most specific one you can handle.</li>
<li>Never write <code>catch (Exception e) { }</code>. Swallowing exceptions is how production incidents become impossible to solve.</li>
<li>Always keep the cause: <code>throw new OrderFailedException("order " + id, e);</code> Losing the stack trace is the most common code-review comment.</li>
<li>Do not use exceptions to control normal flow. They are expensive, because filling in the stack trace is expensive.</li>
<li>In a REST service, turn exceptions into HTTP responses in one place (<code>@RestControllerAdvice</code>) and return an RFC 7807 problem detail.</li>
</ul>
<pre><code>@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(EntityNotFoundException.class)
    ResponseEntity&lt;ProblemDetail&gt; notFound(EntityNotFoundException e) {
        var pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        pd.setTitle("Resource not found");
        return ResponseEntity.of(pd).build();
    }
}</code></pre>`
},
{
  q: "What are generics, type erasure, and PECS?",
  level: "advanced", hot: true, tags: ["generics"],
  a: `<p>Generics give you type safety at compile time and remove casts. At runtime the type parameters are <strong>erased</strong>: <code>List&lt;String&gt;</code> and <code>List&lt;Integer&gt;</code> are both just <code>List</code>. That is why you cannot write <code>new T[]</code> or <code>instanceof List&lt;String&gt;</code>, or overload a method on <code>List&lt;String&gt;</code> versus <code>List&lt;Integer&gt;</code>.</p>
<p><strong>PECS: Producer Extends, Consumer Super:</strong></p>
<pre><code>// producer: you only READ Ts out of it
void printAll(List&lt;? extends Number&gt; src) {
    for (Number n : src) System.out.println(n);   // read OK, add() forbidden
}

// consumer: you only WRITE Ts into it
void addInts(List&lt;? super Integer&gt; dst) {
    dst.add(1);            // write OK, read gives Object
}

// Collections.copy is the canonical example
static &lt;T&gt; void copy(List&lt;? super T&gt; dest, List&lt;? extends T&gt; src)</code></pre>
<p><code>&lt;?&gt;</code> (an unbounded wildcard) means "some type we do not know". You can read items as <code>Object</code>, and the only thing you can add is <code>null</code>.</p>`
},
{
  q: "How does the ternary operator's unboxing cause a surprise NullPointerException?",
  level: "advanced", tags: ["gotcha"],
  a: `<pre><code>Integer value = condition ? 1 : getNullableInteger();   // may throw NPE!</code></pre>
<p>When one side of a conditional (ternary) expression is a primitive <code>int</code> and the other is an <code>Integer</code>, Java's number promotion rules kick in: the compiler <strong>unboxes both sides to int</strong>. If the side that gets picked is <code>null</code>, you get an NPE on a line that only seems to assign a value that may be null.</p>
<p>Fix it by making both sides the same reference type:</p>
<pre><code>Integer value = condition ? Integer.valueOf(1) : getNullableInteger();</code></pre>
<p>This is a favourite "spot the bug" question, because the NPE stack trace points at an assignment with no visible method call or field access.</p>`
},
{
  q: "What is the difference between an inner class, static nested class, local class and anonymous class?",
  level: "advanced", tags: ["oop", "memory"],
  a: `<table>
<tr><th>Type</th><th>Holds outer reference?</th><th>Typical use</th></tr>
<tr><td>Static nested</td><td>No</td><td>Helper/builder tied to the outer type conceptually</td></tr>
<tr><td>Inner (non-static)</td><td><strong>Yes</strong>: implicit <code>Outer.this</code></td><td>Needs outer state; e.g. iterator over the outer collection</td></tr>
<tr><td>Local</td><td>Yes + captured effectively-final locals</td><td>One method's private helper</td></tr>
<tr><td>Anonymous</td><td>Yes</td><td>One-off listener/callback (mostly replaced by lambdas)</td></tr>
</table>
<blockquote><p><strong>The memory-leak angle they are hoping you mention:</strong> an object of a non-static inner class keeps the whole outer object alive. Register such a listener somewhere long-lived, and the outer object, with all its fields, can never be collected. Prefer <code>static</code> nested classes unless you really need the outer object.</p></blockquote>
<p>Note that lambdas are <em>not</em> anonymous classes. They compile to <code>invokedynamic</code> with a method handle, do not create a <code>.class</code> file for each lambda, and <code>this</code> inside a lambda means the surrounding object, not the lambda itself.</p>`
},
{
  q: "What does 'effectively final' mean and why do lambdas require it?",
  level: "advanced", tags: ["lambda", "concurrency"],
  a: `<p>A local variable is <em>effectively final</em> if it is never given a new value after it is first set, even without the <code>final</code> keyword. Lambdas and anonymous classes can only capture variables like that.</p>
<p><strong>Why:</strong> local variables live on the thread's stack, which disappears when the method returns. So the lambda captures a <em>copy</em> of the value. If the original could change afterwards, the copy and the original would quietly drift apart, and if the lambda runs on another thread, you would have a data race with no synchronisation.</p>
<pre><code>int counter = 0;
list.forEach(x -&gt; counter++);   // compile error

// Workarounds, in order of preference:
long counter = list.stream().filter(...).count();   // best — no mutation
AtomicInteger c = new AtomicInteger();              // if you truly need mutation
list.forEach(x -&gt; c.incrementAndGet());</code></pre>
<p>Instance and static fields have no such limit, because they live on the heap. That is also why it is easy to capture <code>this</code> by accident.</p>`
},
{
  q: "How would you debug a production NullPointerException with no obvious cause?",
  level: "advanced", tags: ["debugging", "production"],
  a: `<ol>
<li><strong>Turn on helpful NPE messages</strong>: on by default since Java 15 (<code>-XX:+ShowCodeDetailsInExceptionMessages</code> in 14). Instead of just "NullPointerException", you get: <em>"Cannot invoke String.length() because the return value of Map.get(Object) is null"</em>. This one flag solves most of these tickets.</li>
<li><strong>Read the whole trace and find your own code</strong>: the first line from <em>your</em> package is usually the real culprit, not the framework line at the top.</li>
<li><strong>Check the edges of your system</strong>: an external API returning null, a JSON field that was missing so Jackson left the field null, an <code>Optional</code> that someone called <code>.get()</code> on, a <code>Map.get</code> that found nothing, or an <code>@Autowired</code> field that is empty because the object was created with <code>new</code>.</li>
<li><strong>Reproduce it with the real payload</strong> from the request log or the DLQ message.</li>
<li><strong>Prevent it by design</strong>: <code>Objects.requireNonNull</code> in constructors, <code>@NotNull</code> bean validation on request DTOs, <code>Optional</code> as the return type for "may be missing", and never returning <code>null</code> collections: return <code>List.of()</code> instead.</li>
</ol>`
}
]);
