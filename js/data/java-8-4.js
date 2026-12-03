appendTopic("java-8", [
{
  q: "Given a list of employees, group by department and find the highest paid in each",
  level: "advanced", hot: true, tags: ["collectors", "practice"],
  companies: ["Amazon", "TCS", "Infosys", "Cognizant", "Flipkart", "Walmart", "Adobe"],
  a: `<p>This is the Stream question asked most often in Java interviews. Build the answer up in stages, so the interviewer can follow your thinking.</p>
<pre><code>record Employee(String name, String dept, BigDecimal salary, int age) { }

// 1. Group only
Map&lt;String, List&lt;Employee&gt;&gt; byDept =
    emps.stream().collect(groupingBy(Employee::dept));

// 2. Highest paid per department — returns Optional
Map&lt;String, Optional&lt;Employee&gt;&gt; top =
    emps.stream().collect(groupingBy(Employee::dept,
                          maxBy(comparing(Employee::salary))));

// 3. Unwrap the Optional — this is the answer they want
Map&lt;String, Employee&gt; topClean = emps.stream().collect(
    groupingBy(Employee::dept,
        collectingAndThen(maxBy(comparing(Employee::salary)), Optional::get)));

// 4. Just the NAME of the highest paid
Map&lt;String, String&gt; topName = emps.stream().collect(
    groupingBy(Employee::dept,
        collectingAndThen(maxBy(comparing(Employee::salary)),
                          o -&gt; o.map(Employee::name).orElse("none"))));

// 5. Common follow-ups
Map&lt;String, Long&gt; headcount = emps.stream()
    .collect(groupingBy(Employee::dept, counting()));

Map&lt;String, Double&gt; avgSalary = emps.stream()
    .collect(groupingBy(Employee::dept, averagingDouble(e -&gt; e.salary().doubleValue())));

Map&lt;String, BigDecimal&gt; payroll = emps.stream()
    .collect(groupingBy(Employee::dept,
             reducing(BigDecimal.ZERO, Employee::salary, BigDecimal::add)));

// Sorted department keys
Map&lt;String, List&lt;String&gt;&gt; namesSorted = emps.stream().collect(
    groupingBy(Employee::dept, TreeMap::new,
               mapping(Employee::name, toList())));</code></pre>
<p><strong>The way to explain it:</strong> <code>groupingBy</code> takes a <em>classifier</em>, plus an optional <em>downstream collector</em> that decides what happens to each group. The default downstream is <code>toList()</code>. Once you see it that way, every version above just uses a different downstream, and downstreams can be nested as deep as you like. That is how you get multi-level totals without any loops.</p>
<p><strong>The two follow-ups to be ready for:</strong> "what if two employees have the same salary?" <code>maxBy</code> returns the first one it meets, so add a tie-break comparator if it matters. And "how would you do this without streams?" A <code>HashMap</code> with <code>merge(dept, emp, (a,b) -&gt; a.salary().compareTo(b.salary()) &gt;= 0 ? a : b)</code>. That is worth knowing, because it is often faster and always easy to debug.</p>`
},
{
  q: "What is the difference between Collection.stream().forEach() and Collection.forEach()?",
  level: "advanced", tags: ["streams", "gotcha"],
  companies: ["Oracle", "SAP", "EPAM", "Nagarro", "Persistent"],
  a: `<pre><code>list.forEach(System.out::println);              // Iterable.forEach — direct iteration
list.stream().forEach(System.out::println);    // builds a stream pipeline first</code></pre>
<table>
<tr><th></th><th><code>Collection.forEach()</code></th><th><code>stream().forEach()</code></th></tr>
<tr><td>Defined on</td><td><code>Iterable</code></td><td><code>Stream</code></td></tr>
<tr><td>Overhead</td><td>None: a plain loop</td><td>Creates a Spliterator and pipeline</td></tr>
<tr><td>Concurrent modification</td><td>Fail-fast (<code>modCount</code> checked)</td><td>Behaviour undefined</td></tr>
<tr><td>Ordering (parallel)</td><td>N/A</td><td><strong>Not guaranteed</strong>: use <code>forEachOrdered</code></td></tr>
<tr><td>Chaining</td><td>Cannot</td><td>Can filter/map first</td></tr>
</table>
<pre><code>// Use Collection.forEach when you just iterate — simpler and faster
orders.forEach(this::process);

// Use stream() when you actually transform or filter
orders.stream()
      .filter(Order::isPaid)
      .map(Order::id)
      .forEach(this::process);

// PARALLEL: forEach does not preserve encounter order
list.parallelStream().forEach(System.out::println);        // interleaved, any order
list.parallelStream().forEachOrdered(System.out::println); // ordered, but slower</code></pre>
<p><strong>The performance point:</strong> <code>stream().forEach()</code> with no steps in between is pure overhead. You build a pipeline to do what a for-each loop already does. It is a common code-review comment.</p>
<p><strong>The less obvious difference:</strong> <code>ArrayList.forEach</code> checks <code>modCount</code> and throws <code>ConcurrentModificationException</code> if the list's structure changes while looping. What the stream version does when the source changes is officially <em>undefined</em>. You might get an exception, a wrong result, or nothing at all. That unpredictability is worth mentioning.</p>
<p><strong>And the design note:</strong> <code>forEach</code> is a terminal operation for <em>side effects</em>. If you are adding things to a collection inside it, you almost certainly want <code>collect()</code> instead, because <code>forEach</code> with a shared, changeable result is a data race in parallel.</p>`
},
{
  q: "How do you flatten a list of lists and a Map of lists using Streams?",
  level: "beginner", hot: true, tags: ["streams", "practice"],
  companies: ["TCS", "Infosys", "Amazon", "Capgemini", "Zoho", "Paytm"],
  a: `<pre><code>// List of lists -> single list
List&lt;List&lt;String&gt;&gt; nested = List.of(List.of("a","b"), List.of("c"), List.of("d","e"));
List&lt;String&gt; flat = nested.stream()
        .flatMap(List::stream)
        .toList();                              // [a, b, c, d, e]

// Objects containing collections
List&lt;LineItem&gt; allItems = orders.stream()
        .flatMap(o -&gt; o.items().stream())
        .toList();

// Map&lt;String, List&lt;String&gt;&gt; -> flat list of values
Map&lt;String, List&lt;String&gt;&gt; deptToNames = ...;
List&lt;String&gt; everyone = deptToNames.values().stream()
        .flatMap(List::stream)
        .toList();

// Keep the key alongside each value — the follow-up they ask
List&lt;String&gt; labelled = deptToNames.entrySet().stream()
        .flatMap(e -&gt; e.getValue().stream().map(n -&gt; e.getKey() + ":" + n))
        .toList();

// Split a sentence list into words
List&lt;String&gt; words = lines.stream()
        .flatMap(l -&gt; Arrays.stream(l.split("\\\\s+")))
        .filter(w -&gt; !w.isBlank())
        .toList();

// Deeply nested — flatMap twice
List&lt;String&gt; deep = List.of(List.of(List.of("x","y")), List.of(List.of("z")))
        .stream().flatMap(List::stream).flatMap(List::stream).toList();

// Array of arrays
String[][] grid = {{"a","b"},{"c"}};
List&lt;String&gt; cells = Arrays.stream(grid).flatMap(Arrays::stream).toList();</code></pre>
<p><strong>The difference to state clearly:</strong> <code>map</code> is one-to-one: each item becomes exactly one item, so mapping over lists gives you a <code>Stream&lt;List&lt;T&gt;&gt;</code>. <code>flatMap</code> is one-to-many: each item becomes a <em>Stream</em>, and all those streams are joined into one.</p>
<p><strong>Point out the bigger pattern if you can:</strong> the same idea appears as <code>Optional.flatMap</code> (avoiding <code>Optional&lt;Optional&lt;T&gt;&gt;</code>) and <code>CompletableFuture.thenCompose</code> (avoiding a future inside a future). Making that link shows you understand the idea, not just one API.</p>
<p><strong>Java 16+ note:</strong> <code>mapMulti</code> creates fewer objects when each item produces only a few results, because it pushes them into a consumer instead of creating a Stream for each item.</p>`
},
{
  q: "What is the difference between Stream.map and Stream.peek in terms of guarantees?",
  level: "advanced", tags: ["streams", "gotcha"],
  companies: ["Oracle", "Amazon", "SAP", "ThoughtWorks"],
  a: `<pre><code>// map — a TRANSFORMATION. Its result is used, so it always runs for every
// element the pipeline consumes.
List&lt;String&gt; upper = names.stream().map(String::toUpperCase).toList();

// peek — a SIDE EFFECT. The specification does NOT guarantee it runs.
long count = names.stream().peek(System.out::println).count();
// Since Java 9 this may print NOTHING: if the source is SIZED and no operation
// changes the count, the pipeline computes count() without traversing at all.</code></pre>
<p><strong>The three ways <code>peek</code> can quietly not run:</strong></p>
<ol>
<li><strong>No terminal operation</strong>: the pipeline is lazy, so nothing runs:
<pre><code>list.stream().peek(this::save);      // does absolutely nothing</code></pre></li>
<li><strong>Skipped</strong>: <code>.peek(...).count()</code> on a source whose size is known skips walking the items completely.</li>
<li><strong>Stopping early</strong>: with <code>findFirst</code> or <code>limit</code>, peek only runs for the items actually used.</li>
</ol>
<pre><code>// ✘ Business logic in peek — the anti-pattern
orders.stream().peek(o -&gt; o.setStatus(PROCESSED)).toList();

// ✔ Be explicit about intent
orders.forEach(o -&gt; o.setStatus(PROCESSED));                    // side effect
List&lt;Order&gt; done = orders.stream().map(Order::processed).toList(); // transformation</code></pre>
<p><strong>What <code>peek</code> is really for:</strong> debugging a pipeline for a short while, to see what reaches each step. It also shows laziness nicely:</p>
<pre><code>names.stream()
     .peek(n -&gt; System.out.println("filter sees: " + n))
     .filter(n -&gt; n.length() == 4)
     .peek(n -&gt; System.out.println("map sees: " + n))
     .findFirst();
// Proves elements flow through VERTICALLY one at a time, and that the pipeline
// stops as soon as findFirst is satisfied.</code></pre>
<p><strong>A good way to put it:</strong> "<code>map</code> comes with a promise; <code>peek</code> comes with a warning. I use peek while investigating, and never leave code that depends on it running."</p>`
},
{
  q: "How do you convert a List to a Map and handle duplicate keys?",
  level: "beginner", hot: true, tags: ["collectors", "gotcha"],
  companies: ["TCS", "Infosys", "Wipro", "Accenture", "HCL", "IBM"],
  a: `<pre><code>List&lt;Employee&gt; emps = ...;

// ✘ Throws IllegalStateException: Duplicate key ... if two employees share an id
Map&lt;String, Employee&gt; byId = emps.stream()
        .collect(toMap(Employee::id, identity()));

// ✔ Merge function decides the winner
Map&lt;String, Employee&gt; keepFirst = emps.stream()
        .collect(toMap(Employee::id, identity(), (existing, replacement) -&gt; existing));

Map&lt;String, Employee&gt; keepHighestPaid = emps.stream()
        .collect(toMap(Employee::dept, identity(),
                 (a, b) -&gt; a.salary().compareTo(b.salary()) &gt;= 0 ? a : b));

// ✔ Keep ALL duplicates — this is usually what you actually wanted
Map&lt;String, List&lt;Employee&gt;&gt; byDept = emps.stream()
        .collect(groupingBy(Employee::dept));

// ✔ Preserve ordering — toMap returns a HashMap by default
Map&lt;String, Employee&gt; ordered = emps.stream()
        .collect(toMap(Employee::id, identity(), (a, b) -&gt; a, LinkedHashMap::new));</code></pre>
<p><strong>The second trap, which fewer people know:</strong> <code>Collectors.toMap</code> throws a <code>NullPointerException</code> if a <em>value</em> is null, unlike <code>HashMap.put</code>, which happily accepts nulls. This is a real surprise when mapping a field that can be null:</p>
<pre><code>// NPE if any employee has a null manager
emps.stream().collect(toMap(Employee::id, Employee::manager));

// Filter first, or use groupingBy which tolerates it
emps.stream().filter(e -&gt; e.manager() != null)
             .collect(toMap(Employee::id, Employee::manager));</code></pre>
<p><strong>Why <code>toMap</code> throws on duplicates on purpose:</strong> quietly overwriting would hide a data problem. Forcing you to pass a merge function makes the decision clear. It is the same thinking as <code>Optional</code> making "missing" clear.</p>
<p><strong>A follow-up in interviews:</strong> "flip a map round". <code>map.entrySet().stream().collect(toMap(Entry::getValue, Entry::getKey, (a,b) -&gt; a))</code>. The merge function is required here, because duplicate <em>values</em> become duplicate keys.</p>`
},
{
  q: "Explain lazy evaluation and short-circuiting in Streams with a measurable example",
  level: "advanced", tags: ["streams", "performance"],
  companies: ["Amazon", "Oracle", "Goldman Sachs", "Microsoft", "Adobe"],
  a: `<pre><code>// An infinite stream that terminates — only possible because of laziness
List&lt;Integer&gt; firstFivePrimes = Stream.iterate(2, n -&gt; n + 1)
        .filter(this::isPrime)
        .limit(5)                    // short-circuits: stops pulling after 5
        .toList();                    // [2, 3, 5, 7, 11]

// Order of operations changes the WORK done, not just the style
list.stream().map(this::expensive).filter(x -&gt; x &gt; 100).findFirst();   // maps until match
list.stream().filter(x -&gt; x &gt; 100).map(this::expensive).findFirst();   // filters first ✔</code></pre>
<figure class="fig">
<svg viewBox="0 0 620 140" role="img" aria-label="Vertical element-at-a-time stream processing">
  <text class="dg-s" x="46" y="20" text-anchor="middle">source</text>
  <rect class="dg-fill" x="14" y="30" width="64" height="24" rx="4"/><text class="dg-s" x="46" y="47" text-anchor="middle">"alpha"</text>
  <rect class="dg-fill" x="14" y="60" width="64" height="24" rx="4"/><text class="dg-s" x="46" y="77" text-anchor="middle">"beta"</text>
  <rect class="dg-box" x="14" y="90" width="64" height="24" rx="4"/><text class="dg-s" x="46" y="107" text-anchor="middle">"gamma"</text>
  <path class="dg-line" d="M82 42 H150 M82 72 H150" marker-end="url(#lz1)"/>
  <rect class="dg-fill2" x="154" y="30" width="90" height="54" rx="6"/><text class="dg-s" x="199" y="62" text-anchor="middle">filter len==4</text>
  <path class="dg-line" d="M248 72 H316" marker-end="url(#lz1)"/>
  <rect class="dg-fill2" x="320" y="58" width="90" height="28" rx="6"/><text class="dg-s" x="365" y="77" text-anchor="middle">map upper</text>
  <path class="dg-line" d="M414 72 H482" marker-end="url(#lz1)"/>
  <rect class="dg-fill" x="486" y="58" width="106" height="28" rx="6"/><text class="dg-s" x="539" y="77" text-anchor="middle">findFirst → BETA</text>
  <text class="dg-s" x="300" y="132" text-anchor="middle">"gamma" is never read — the pipeline stopped at the first match</text>
  <defs><marker id="lz1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
</figure>
<p><strong>Two properties that often get mixed up:</strong></p>
<ul>
<li><strong>Laziness</strong>: intermediate operations do nothing until a terminal operation runs, and items flow through the whole pipeline <em>one at a time</em>, not one step at a time.</li>
<li><strong>Stopping early</strong>: <code>findFirst</code>, <code>findAny</code>, <code>anyMatch</code>, <code>allMatch</code>, <code>noneMatch</code> and <code>limit</code> stop reading as soon as the answer is known.</li>
</ul>
<p><strong>The practical rules that follow:</strong> put the cheapest <code>filter</code> that removes the most items first, so you transform fewer items. And never put <code>sorted()</code> or <code>distinct()</code> before a <code>limit</code> on a large or infinite stream. They are <em>stateful</em> and have to hold everything, so they hang forever on an infinite source.</p>
<p><strong>Interview trap:</strong> <code>Stream.iterate(1, n -&gt; n + 1).sorted().limit(5)</code> never finishes. <code>.limit(5).sorted()</code> works fine. Being able to explain why shows you understand stateful versus stateless operations.</p>`
},
{
  q: "What are the Collectors you would actually use in production code?",
  level: "advanced", tags: ["collectors"],
  companies: ["Amazon", "Flipkart", "SAP", "Optum", "LTIMindtree"],
  a: `<pre><code>// The everyday ones
toList()  toSet()  toMap(k, v, merge, mapSupplier)  toUnmodifiableList()
joining(", ", "[", "]")
counting()  summingInt()  averagingDouble()  summarizingInt()
groupingBy(classifier, downstream)   partitioningBy(predicate)

// The ones that separate a fluent answer from a basic one
collectingAndThen(toList(), Collections::unmodifiableList);   // post-process the result
mapping(Employee::name, toList());                             // transform before collecting
filtering(e -&gt; e.active(), toList());                          // Java 9 — filter per GROUP
flatMapping(o -&gt; o.items().stream(), toList());                // Java 9
teeing(minBy(cmp), maxBy(cmp), Range::new);                    // Java 12 — TWO collectors, one pass
reducing(BigDecimal.ZERO, Employee::salary, BigDecimal::add);</code></pre>
<pre><code>// filtering vs a plain filter — a real difference people miss
// ✘ Departments with no active employees VANISH from the map
emps.stream().filter(Employee::active)
             .collect(groupingBy(Employee::dept));

// ✔ Every department appears, with an empty list where none are active
emps.stream().collect(groupingBy(Employee::dept,
                      filtering(Employee::active, toList())));</code></pre>
<pre><code>// teeing — min and max in ONE pass instead of two
record Range(BigDecimal min, BigDecimal max) { }
Range range = emps.stream().collect(teeing(
        minBy(comparing(Employee::salary)),
        maxBy(comparing(Employee::salary)),
        (lo, hi) -&gt; new Range(lo.get().salary(), hi.get().salary())));</code></pre>
<p><strong>The one that comes up most in reviews:</strong> <code>collectingAndThen</code>. It is how you return an unchangeable result from a collector that builds a changeable one, and how you unwrap the <code>Optional</code> that <code>maxBy</code>/<code>minBy</code> produce inside a <code>groupingBy</code>.</p>
<p><strong>An honest note on custom collectors:</strong> you rarely need to write a full <code>Collector.of(supplier, accumulator, combiner, finisher)</code>. Combining the ones above covers almost everything. And if you do write one, the combiner must be associative, or parallel results will be quietly wrong.</p>`
},
{
  q: "How does Optional help avoid NullPointerException, and where does it not?",
  level: "beginner", hot: true, tags: ["optional", "design"],
  companies: ["TCS", "Infosys", "Oracle", "Cognizant", "Deloitte", "Barclays"],
  a: `<pre><code>// The problem Optional solves: absence is invisible in the type
public Customer findByEmail(String email) { ... }    // can this return null? Read the source.
public Optional&lt;Customer&gt; findByEmail(String email); // now the compiler tells the caller

// Idiomatic chaining
String city = repo.findByEmail(email)
        .map(Customer::address)
        .map(Address::city)
        .filter(c -&gt; !c.isBlank())
        .orElse("UNKNOWN");

repo.findByEmail(email)
        .orElseThrow(() -&gt; new CustomerNotFoundException(email));

repo.findByEmail(email)
        .ifPresentOrElse(this::send, () -&gt; log.warn("no customer for {}", email));</code></pre>
<p><strong>Where Optional does NOT help. This is the important half of the answer:</strong></p>
<ul>
<li><strong>It does not prevent NPEs.</strong> <code>optional.get()</code> on an empty Optional throws <code>NoSuchElementException</code>: you swapped one runtime failure for another. Use <code>orElseThrow()</code> with a meaningful exception.</li>
<li><strong>An Optional can itself be null.</strong> <code>Optional&lt;X&gt; o = null;</code> compiles. Never return null from a method that returns Optional.</li>
<li><strong>It does nothing for fields or parameters.</strong> It is not <code>Serializable</code>, it costs an extra object for each field, and as a parameter it forces every caller to wrap things. Use overloads instead.</li>
<li><strong>It does not check data coming from outside</strong>: a JSON field missing from the payload still arrives as a null field on your DTO.</li>
</ul>
<pre><code>// The anti-patterns
if (opt.isPresent()) { use(opt.get()); }   // that IS the null check you removed
opt.orElse(expensive());                    // ALWAYS evaluated — use orElseGet
Optional&lt;List&lt;T&gt;&gt; results;                  // return an empty list instead</code></pre>
<p>Optional is meant to be a <em>return type</em> for methods where "nothing found" is a likely, meaningful result. Used as a field, a parameter or a wrapper around a collection, it adds extra code without the benefit, and being able to quote that intent makes a strong impression.</p>`
},
{
  q: "Write a custom functional interface and use it with a lambda and method reference",
  level: "beginner", tags: ["lambda", "practice"],
  companies: ["Infosys", "TCS", "Capgemini", "Mindtree", "Zoho"],
  a: `<pre><code>@FunctionalInterface
public interface Transformer&lt;T, R&gt; {
    R transform(T input);                                // the single abstract method

    default &lt;V&gt; Transformer&lt;T, V&gt; andThen(Transformer&lt;R, V&gt; next) {
        return input -&gt; next.transform(this.transform(input));
    }
    static &lt;T&gt; Transformer&lt;T, T&gt; identity() { return t -&gt; t; }
}

// 1. Lambda
Transformer&lt;String, Integer&gt; length = s -&gt; s.length();

// 2. Method reference — instance method of an arbitrary object
Transformer&lt;String, Integer&gt; length2 = String::length;

// 3. Static method reference
Transformer&lt;String, Integer&gt; parse = Integer::parseInt;

// 4. Constructor reference
Transformer&lt;String, StringBuilder&gt; build = StringBuilder::new;

// 5. Bound instance method reference
Formatter fmt = new Formatter();
Transformer&lt;Order, String&gt; render = fmt::format;

// Composition
Transformer&lt;String, String&gt; pipeline = ((Transformer&lt;String, String&gt;) String::trim)
        .andThen(String::toUpperCase)
        .andThen(s -&gt; s + "!");
pipeline.transform("  hello  ");        // "HELLO!"</code></pre>
<table>
<tr><th>Method reference kind</th><th>Syntax</th><th>Equivalent lambda</th></tr>
<tr><td>Static</td><td><code>Integer::parseInt</code></td><td><code>s -&gt; Integer.parseInt(s)</code></td></tr>
<tr><td>Bound instance</td><td><code>fmt::format</code></td><td><code>o -&gt; fmt.format(o)</code></td></tr>
<tr><td>Unbound instance</td><td><code>String::length</code></td><td><code>s -&gt; s.length()</code></td></tr>
<tr><td>Constructor</td><td><code>ArrayList::new</code></td><td><code>() -&gt; new ArrayList&lt;&gt;()</code></td></tr>
</table>
<p><strong>The kind that confuses people</strong> is the unbound instance reference: the object the method is called on becomes the <em>first parameter</em>, so <code>String::length</code> works as a <code>Function&lt;String,Integer&gt;</code>.</p>
<p><strong>Two design points to add:</strong> <code>@FunctionalInterface</code> is optional, but it makes the compiler check the one-abstract-method rule, so nobody breaks every lambda by adding a second method. And prefer the built-in <code>Function</code>/<code>Predicate</code>/<code>Supplier</code>/<code>Consumer</code> unless a name from your domain really adds meaning, because a custom interface does not work with the JDK's combining methods.</p>`
}
]);
