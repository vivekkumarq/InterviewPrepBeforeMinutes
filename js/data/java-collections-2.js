appendTopic("java-collections", [
{
  q: "How does HashSet guarantee uniqueness internally?",
  level: "beginner", hot: true, tags: ["set", "internals"],
  a: `<p><code>HashSet</code> is a thin wrapper around a <code>HashMap</code>. Your item becomes the <em>key</em>, and every value is the same shared dummy object.</p>
<pre><code>// Straight from the JDK source
private transient HashMap&lt;E, Object&gt; map;
private static final Object PRESENT = new Object();

public boolean add(E e) {
    return map.put(e, PRESENT) == null;   // put returns the OLD value: null means it was new
}
public boolean contains(Object o) { return map.containsKey(o); }</code></pre>
<p>So uniqueness comes entirely from how <code>HashMap</code> keys work: hash the item, find the bucket, then compare with <code>equals()</code> inside that bucket. A duplicate means "same bucket <em>and</em> <code>equals</code> returns true".</p>
<p><strong>The consequence interviewers dig into:</strong> a class with a broken or missing <code>hashCode()</code> will happily let duplicates into a <code>HashSet</code>, because two equal objects land in different buckets and are never compared:</p>
<pre><code>class Point { int x, y;
    @Override public boolean equals(Object o) { ... }   // hashCode NOT overridden
}
Set&lt;Point&gt; set = new HashSet&lt;&gt;();
set.add(new Point(1,1));
set.add(new Point(1,1));
System.out.println(set.size());     // 2 — both "unique"</code></pre>
<p><code>LinkedHashSet</code> and <code>TreeSet</code> work the same way, on top of <code>LinkedHashMap</code> and <code>TreeMap</code>. <code>TreeSet</code> is the exception to the rule above: it decides uniqueness by <code>compareTo</code>/<code>Comparator</code> returning 0, <em>not</em> by <code>equals</code>. That is why a comparator that disagrees with equals quietly drops items.</p>`
},
{
  q: "What happens when a HashMap resizes, and why was Java 8's change important?",
  level: "advanced", hot: true, tags: ["hashmap", "internals"],
  a: `<p>When <code>size &gt; capacity × loadFactor</code>, the table doubles in size and every entry is moved to its new spot.</p>
<p><strong>Java 7</strong> worked out each entry's hash again and put it at the <em>front</em> of the new bucket's list, which reversed the order. With several threads at once, this could create a <strong>linked list that loops back on itself</strong>, so a later <code>get()</code> would spin forever at 100% CPU. A famous production hang.</p>
<p><strong>Java 8</strong> uses the fact that the capacity is always a power of two. When the capacity doubles, exactly one more bit of the hash starts to matter, so each entry either stays at index <code>i</code> or moves to <code>i + oldCapacity</code>, and nowhere else. Each bucket is split into a "lo" and a "hi" list in one pass, the order is kept, and no hash is worked out again:</p>
<pre><code>if ((e.hash &amp; oldCapacity) == 0) {   // the newly significant bit
    // stays at index i
} else {
    // moves to index i + oldCapacity
}</code></pre>
<p><strong>Costs worth mentioning:</strong> a resize is O(n) and creates a new array. That means a latency spike on a busy path, and briefly double the memory. Set the size up front when you know how many items there will be (<code>HashMap.newHashMap(n)</code> in Java 19+).</p>
<p><strong>The right conclusion:</strong> Java 8 made the failure less disastrous, but <code>HashMap</code> is still <em>not</em> thread-safe. Writes from several threads can still lose entries and corrupt the map. Use <code>ConcurrentHashMap</code>.</p>`
},
{
  q: "How do you iterate and remove safely from a collection?",
  level: "beginner", hot: true, tags: ["iterator", "gotcha"],
  a: `<pre><code>List&lt;String&gt; list = new ArrayList&lt;&gt;(List.of("a","xb","c","xd"));

// ✘ ConcurrentModificationException
for (String s : list) if (s.startsWith("x")) list.remove(s);

// ✔ 1. removeIf — cleanest, Java 8+
list.removeIf(s -&gt; s.startsWith("x"));

// ✔ 2. Explicit iterator
Iterator&lt;String&gt; it = list.iterator();
while (it.hasNext()) if (it.next().startsWith("x")) it.remove();

// ✔ 3. Reverse index loop — indices after i are unaffected by the removal
for (int i = list.size() - 1; i &gt;= 0; i--) if (list.get(i).startsWith("x")) list.remove(i);

// ✔ 4. Collect what to keep (no mutation at all)
list = list.stream().filter(s -&gt; !s.startsWith("x")).collect(toCollection(ArrayList::new));

// Maps
map.entrySet().removeIf(e -&gt; e.getValue() == null);
map.values().removeIf(Objects::isNull);
Iterator&lt;Map.Entry&lt;K,V&gt;&gt; mi = map.entrySet().iterator();
while (mi.hasNext()) { var e = mi.next(); if (test(e)) mi.remove(); }</code></pre>
<p><strong>Two traps worth naming:</strong> a loop going forward by index skips items, because removing index <code>i</code> shifts everything left while <code>i</code> still goes up. And the lists from <code>List.of(...)</code>, <code>Arrays.asList(...)</code> and <code>Collectors.toList()</code> may not allow changes, or may have a fixed size, so <code>removeIf</code> on them throws <code>UnsupportedOperationException</code>.</p>
<p>Note that <code>ArrayList.removeIf</code> is also faster than calling <code>remove()</code> again and again: it closes all the gaps in one pass, instead of an O(n) shift for each removal.</p>`
},
{
  q: "What is the difference between Queue, Deque, Stack and their implementations?",
  level: "beginner", tags: ["queue"],
  a: `<table>
<tr><th>Operation</th><th>Throws exception</th><th>Returns special value</th></tr>
<tr><td>Insert</td><td><code>add(e)</code></td><td><code>offer(e)</code> → false</td></tr>
<tr><td>Remove</td><td><code>remove()</code></td><td><code>poll()</code> → null</td></tr>
<tr><td>Examine</td><td><code>element()</code></td><td><code>peek()</code> → null</td></tr>
</table>
<pre><code>Deque&lt;Integer&gt; d = new ArrayDeque&lt;&gt;();
// As a STACK (LIFO)
d.push(1); d.push(2); d.pop();       // 2   — push/pop work on the HEAD
// As a QUEUE (FIFO)
d.offer(1); d.offer(2); d.poll();    // 1   — offer adds to tail, poll takes from head

// Deque-specific, unambiguous names — prefer these
d.offerFirst(x); d.offerLast(x); d.pollFirst(); d.pollLast(); d.peekFirst(); d.peekLast();</code></pre>
<ul>
<li><strong><code>ArrayDeque</code></strong>: the default for both stacks and queues. A circular array, no object for each node, and excellent use of the CPU cache. It does not allow <code>null</code>.</li>
<li><strong><code>LinkedList</code></strong>: implements both <code>List</code> and <code>Deque</code>, but is slower in practice than <code>ArrayDeque</code>.</li>
<li><strong><code>PriorityQueue</code></strong>: a binary heap. <code>poll()</code> returns the smallest item, but looping over it is <em>not</em> in sorted order.</li>
<li><strong><code>Stack</code></strong>: old, synchronised, and extends <code>Vector</code>. Avoid it.</li>
<li><strong>Blocking versions</strong>: <code>ArrayBlockingQueue</code> and <code>LinkedBlockingDeque</code>, for producer/consumer setups.</li>
</ul>
<p><strong>A practical tip:</strong> in a real codebase, prefer the explicit <code>offerLast</code>/<code>pollFirst</code> style over <code>push</code>/<code>pop</code> on a <code>Deque</code>. The next reader cannot mistake what you meant.</p>`
},
{
  q: "How do you choose the right collection for a given problem?",
  level: "beginner", hot: true, tags: ["design"],
  a: `<p>Answer it as a decision tree. It shows structured thinking, not memorised trivia.</p>
<ol>
<li><strong>Key-value pairs?</strong> Use a <code>Map</code>.
  <ul>
  <li>Need an order? Insertion order: <code>LinkedHashMap</code>. Sorted, or range queries: <code>TreeMap</code>. Neither: <code>HashMap</code>.</li>
  <li>Several threads at once: <code>ConcurrentHashMap</code> (or <code>ConcurrentSkipListMap</code> if it must also be sorted).</li>
  <li>Enum keys: <code>EnumMap</code> (backed by an array, very fast).</li>
  </ul>
</li>
<li><strong>Must items be unique?</strong> Use a <code>Set</code>, with the same questions about order.</li>
<li><strong>Need access by position, or duplicates allowed?</strong> Use a <code>List</code>.
  <ul>
  <li>Almost always <code>ArrayList</code>. Mostly read and shared between threads: <code>CopyOnWriteArrayList</code>.</li>
  </ul>
</li>
<li><strong>First in first out, or last in first out?</strong> <code>ArrayDeque</code>. If you need waiting or backpressure, a <code>BlockingQueue</code>.</li>
<li><strong>Always need the smallest or largest?</strong> <code>PriorityQueue</code>.</li>
<li><strong>Never changes after it is built?</strong> <code>List.of</code> / <code>Map.of</code> / <code>Set.of</code>.</li>
</ol>
<p><strong>Then ask the sizing questions:</strong> how many items, how many reads compared with writes, and is it shared between threads? Those three usually settle any remaining doubt.</p>
<p><strong>The default answer if you are unsure:</strong> <code>ArrayList</code> and <code>HashMap</code>. They are right most of the time, and picking something unusual without a measured reason is a warning sign in itself.</p>`
},
{
  q: "What is the Iterator design pattern and how do you write a custom Iterable?",
  level: "advanced", tags: ["iterator", "patterns"],
  a: `<p>The Iterator pattern lets you go through items one by one without seeing how they are stored, which is why the same for-each loop works on an <code>ArrayList</code>, a <code>TreeSet</code> and your own class.</p>
<pre><code>public class Page&lt;T&gt; implements Iterable&lt;T&gt; {
    private final List&lt;T&gt; items;

    @Override public Iterator&lt;T&gt; iterator() {
        return new Iterator&lt;&gt;() {
            private int cursor = 0;
            public boolean hasNext() { return cursor &lt; items.size(); }
            public T next() {
                if (!hasNext()) throw new NoSuchElementException();
                return items.get(cursor++);
            }
        };
    }
}
for (T item : new Page&lt;&gt;(list)) { ... }          // for-each now works</code></pre>
<pre><code>// A lazy iterator over paginated API results — this is where it earns its keep
public class PagedResults&lt;T&gt; implements Iterable&lt;T&gt; {
    public Iterator&lt;T&gt; iterator() {
        return new Iterator&lt;&gt;() {
            private Iterator&lt;T&gt; current = fetchPage(0).iterator();
            private int page = 0;
            public boolean hasNext() {
                if (current.hasNext()) return true;
                var next = fetchPage(++page);          // fetch only when needed
                current = next.iterator();
                return current.hasNext();
            }
            public T next() { return current.next(); }
        };
    }
}</code></pre>
<p><strong>Why this matters in practice:</strong> the caller writes an ordinary loop, while pages are only fetched as they are needed. There is no need to load a million rows into memory. The same idea is behind <code>Files.lines()</code> and <code>Stream</code>.</p>
<p>For streams, implement <code>Spliterator</code> instead (or wrap it with <code>StreamSupport.stream(spliterator, false)</code>), so the source can also be split up for parallel processing.</p>`
},
{
  q: "What is the difference between Collections.emptyList(), new ArrayList<>() and null?",
  level: "beginner", hot: true, tags: ["design", "best-practice"],
  a: `<pre><code>// ✘ Never return null for a collection
public List&lt;Order&gt; findOrders(Long id) {
    if (none) return null;          // every caller must now null-check, and one will forget
}

// ✔ Return an empty collection
return List.of();                    // immutable, zero allocation (shared instance)
return Collections.emptyList();      // same idea, pre-Java 9
return new ArrayList&lt;&gt;();            // only if the CALLER is expected to mutate it</code></pre>
<table>
<tr><th></th><th><code>List.of()</code></th><th><code>Collections.emptyList()</code></th><th><code>new ArrayList&lt;&gt;()</code></th></tr>
<tr><td>Mutable</td><td>No</td><td>No</td><td>Yes</td></tr>
<tr><td>Allocation</td><td>None: shared singleton</td><td>None: shared singleton</td><td>New object each call</td></tr>
<tr><td>Nulls allowed</td><td>No</td><td>N/A</td><td>Yes</td></tr>
</table>
<p><strong>Why "never return null" is worth saying firmly:</strong> it removes a whole family of NullPointerExceptions at the source. The caller can write <code>for (Order o : findOrders(id))</code> or <code>findOrders(id).stream()</code> with no check at all. It is one of the most valuable habits in Java, and it costs nothing.</p>
<p>The same goes for method parameters: prefer an empty collection over a null argument, and check with <code>Objects.requireNonNull</code> at the edge. For a single value that may be missing, return <code>Optional&lt;T&gt;</code>. For a collection, return an empty one, never <code>Optional&lt;List&lt;T&gt;&gt;</code>.</p>`
},
{
  q: "How does Comparator.comparing work with nulls and multiple keys?",
  level: "advanced", tags: ["sorting"],
  a: `<pre><code>// Multi-key sort: department ascending, then salary descending, then name
Comparator&lt;Employee&gt; cmp = Comparator
        .comparing(Employee::dept)
        .thenComparing(Employee::salary, Comparator.reverseOrder())
        .thenComparing(Employee::name);

// Null-safe on the SORTED FIELD
Comparator&lt;Employee&gt; byManager = Comparator.comparing(
        Employee::manager,
        Comparator.nullsLast(Comparator.naturalOrder()));    // nulls sink to the bottom

// Null-safe on the ELEMENT itself
list.sort(Comparator.nullsFirst(cmp));

// Primitive specialisations avoid boxing in hot sorts
Comparator.comparingInt(Employee::age);
Comparator.comparingDouble(Employee::score);

// Reverse the WHOLE comparator vs one key — a common mix-up
cmp.reversed();                                    // reverses everything
Comparator.comparing(Employee::name).reversed();   // only the name</code></pre>
<p><strong>The generics gotcha</strong> that trips people up: when the first call is <code>reversed()</code>, or a method reference is ambiguous, Java cannot work out the type, and you must state it yourself:</p>
<pre><code>// ✘ does not compile
map.entrySet().stream().sorted(Map.Entry.comparingByValue().reversed())
// ✔
map.entrySet().stream().sorted(Map.Entry.&lt;String,Integer&gt;comparingByValue().reversed())</code></pre>
<p><strong>A reminder about the contract:</strong> a comparator must be transitive and consistent, or <code>Arrays.sort</code> throws <code>IllegalArgumentException: Comparison method violates its general contract!</code>. This is most often caused by <code>return a.score &gt; b.score ? 1 : -1</code>, which never returns 0 for equal values. Use <code>Integer.compare</code>/<code>Double.compare</code> instead of subtraction, which also avoids overflow.</p>`
},
{
  q: "What are the collection view methods and how do they behave?",
  level: "advanced", tags: ["collections", "gotcha"],
  a: `<p>Several methods return a <strong>view</strong>: a live window onto the original collection, not a copy. Changes show up in both directions.</p>
<pre><code>Map&lt;String,Integer&gt; map = new HashMap&lt;&gt;(Map.of("a",1,"b",2));

Set&lt;String&gt; keys = map.keySet();
keys.remove("a");               // REMOVES the entry from the map itself
map.containsKey("a");           // false

List&lt;Integer&gt; list = new ArrayList&lt;&gt;(List.of(1,2,3,4,5));
List&lt;Integer&gt; sub = list.subList(1, 3);   // [2, 3] — a VIEW
sub.set(0, 99);                            // list is now [1, 99, 3, 4, 5]
sub.clear();                               // removes that range FROM list

int[] arr = {1,2,3};
List&lt;Integer&gt; fixed = Arrays.asList(1,2,3);
fixed.set(0, 9);                // ✔ writes through to the backing array
fixed.add(4);                   // ✘ UnsupportedOperationException — fixed size</code></pre>
<p><strong>Views to know:</strong> <code>keySet()</code>, <code>values()</code>, <code>entrySet()</code>, <code>subList()</code>, <code>Arrays.asList()</code>, <code>Collections.unmodifiableXxx()</code>, <code>TreeMap.headMap/tailMap/subMap</code>, and <code>descendingMap()</code>.</p>
<p><strong>The dangerous behaviour:</strong> a <code>subList</code> view becomes <em>undefined</em> if the list behind it changes structure in any other way. You get a <code>ConcurrentModificationException</code> the next time you use it. And <code>unmodifiableList(x)</code> only blocks changes <em>through the view</em>. Whoever holds <code>x</code> can still change it, so it is not a defensive copy. Use <code>List.copyOf(x)</code> when you need a real snapshot.</p>
<p>The benefit is real, though: views avoid copying, so <code>map.values().removeIf(...)</code> and <code>list.subList(a,b).clear()</code> are efficient ways to do things.</p>`
},
{
  q: "What are the sequenced collections added in Java 21?",
  level: "advanced", tags: ["modern-java"],
  a: `<p>Before Java 21 there was no shared way to say "first item" or "last item" across ordered collections. You had <code>list.get(0)</code>, <code>deque.getFirst()</code> and <code>sortedSet.first()</code>, and <code>LinkedHashSet</code> had no way at all, short of looping through it.</p>
<p>Java 21 added three interfaces, <code>SequencedCollection</code>, <code>SequencedSet</code> and <code>SequencedMap</code>, and fitted them onto <code>List</code>, <code>Deque</code>, <code>LinkedHashSet</code>, <code>LinkedHashMap</code> and <code>SortedSet</code>/<code>SortedMap</code>.</p>
<pre><code>List&lt;String&gt; list = new ArrayList&lt;&gt;(List.of("a","b","c"));
list.getFirst();            // "a"    — was list.get(0)
list.getLast();             // "c"    — was list.get(list.size()-1)
list.addFirst("z");
list.removeLast();
list.reversed();            // a reversed VIEW, not a copy

LinkedHashSet&lt;String&gt; set = new LinkedHashSet&lt;&gt;(List.of("x","y"));
set.getFirst();             // previously required an iterator

LinkedHashMap&lt;String,Integer&gt; map = new LinkedHashMap&lt;&gt;();
map.firstEntry();
map.lastEntry();
map.putFirst("k", 1);
map.reversed();             // reversed view of the map</code></pre>
<p><strong>Why it is a real improvement:</strong> it fixes a long-standing inconsistency in the framework, makes "first" and "last" work the same way on every ordered type, and <code>reversed()</code> is a view, not an O(n) copy. Mentioning it shows you keep up with the language instead of stopping at Java 8.</p>`
},
{
  q: "How do you make a defensive copy correctly?",
  level: "advanced", hot: true, tags: ["immutability", "security"],
  a: `<p>A defensive copy protects your object's rules from callers who hold a reference to your internal data. Copy on the way <strong>in</strong> and on the way <strong>out</strong>.</p>
<pre><code>public final class Order {
    private final List&lt;LineItem&gt; items;
    private final Date placedAt;                 // legacy mutable type

    public Order(List&lt;LineItem&gt; items, Date placedAt) {
        this.items = List.copyOf(items);         // COPY IN — caller cannot mutate later
        this.placedAt = new Date(placedAt.getTime());
        validate(this.items);                    // validate the COPY, not the argument
    }

    public List&lt;LineItem&gt; items() { return items; }               // already immutable
    public Date placedAt() { return new Date(placedAt.getTime()); } // COPY OUT
}</code></pre>
<p><strong>The subtle rule:</strong> copy <em>before</em> you check. If you check the caller's object and then store a reference to it, a careless or malicious caller can change it between the check and the use. That is a "time of check, time of use" bug.</p>
<pre><code>// ✘ Broken: the copy is not deep enough
this.items = List.copyOf(items);   // list is immutable, but LineItem objects are shared
// If LineItem is mutable, callers can still change quantities.
// Make LineItem immutable (a record) rather than deep-copying every element.</code></pre>
<p><strong>When you can skip it:</strong> if the items themselves cannot change (<code>String</code>, boxed primitives, records of unchangeable values, <code>LocalDate</code>), a shallow copy of the collection is enough. That is a strong argument for making value types immutable: it makes defensive copying cheap and shallow everywhere else.</p>`
},
{
  q: "How would you implement a thread-safe bounded cache with expiry from scratch?",
  level: "advanced", tags: ["design", "concurrency"],
  a: `<pre><code>public class TtlCache&lt;K, V&gt; {
    private record Entry&lt;V&gt;(V value, long expiresAt) {
        boolean expired() { return System.nanoTime() &gt; expiresAt; }
    }

    private final ConcurrentHashMap&lt;K, Entry&lt;V&gt;&gt; map = new ConcurrentHashMap&lt;&gt;();
    private final long ttlNanos;
    private final int maxSize;

    public V get(K key, Function&lt;K, V&gt; loader) {
        Entry&lt;V&gt; e = map.get(key);
        if (e != null &amp;&amp; !e.expired()) return e.value();

        // compute() holds the bucket lock, so only ONE thread loads a given key
        return map.compute(key, (k, existing) -&gt; {
            if (existing != null &amp;&amp; !existing.expired()) return existing;  // another thread won
            return new Entry&lt;&gt;(loader.apply(k), System.nanoTime() + ttlNanos);
        }).value();
    }

    public void evictExpired() {                 // run from a scheduler
        map.values().removeIf(Entry::expired);
    }
}</code></pre>
<p><strong>Design points to raise:</strong></p>
<ul>
<li><strong>Protection against a stampede</strong>: the fast path is a <code>get</code> with no lock. Only on a miss does <code>compute</code> make loading happen one at a time <em>for that key</em>, so a thousand requests at once for a popular key cause one load, not a thousand.</li>
<li><strong>Be careful about I/O inside <code>compute</code></strong>: it holds the bucket lock. That is acceptable here because it only covers one key, but a slow loader blocks other keys in the same bucket. Say this, because it shows you know the trade-off.</li>
<li><strong>Limiting size</strong>: this sketch needs an eviction policy. LRU needs to know the order of access, which <code>ConcurrentHashMap</code> does not track, so you would add a <code>ConcurrentLinkedDeque</code> or use sampling when the size gets too big.</li>
<li><strong>Expiry</strong>: check on read, plus a regular clean-up, otherwise entries that expired but are never read again leak.</li>
</ul>
<p><strong>Then say the important part:</strong> "In production I would use <strong>Caffeine</strong> instead of this. It gives W-TinyLFU eviction, refresh after write, async loading and statistics, all of which I would otherwise have to build myself and probably get wrong."</p>`
}
]);
