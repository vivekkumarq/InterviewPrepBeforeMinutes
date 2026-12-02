appendTopic("java-collections", [
{
  q: "How would you remove duplicates from a list while preserving order?",
  level: "beginner", hot: true, tags: ["collections", "practice"],
  companies: ["TCS", "Infosys", "Cognizant", "Capgemini", "Zoho"],
  a: `<pre><code>List&lt;String&gt; input = List.of("b", "a", "c", "a", "b", "d");

// 1. LinkedHashSet — preserves insertion order, O(n)
List&lt;String&gt; unique = new ArrayList&lt;&gt;(new LinkedHashSet&lt;&gt;(input));   // [b, a, c, d]

// 2. Stream distinct() — same result, uses equals/hashCode
List&lt;String&gt; unique = input.stream().distinct().toList();

// 3. By a FIELD rather than the whole object — the follow-up they ask
List&lt;Employee&gt; byEmail = employees.stream()
    .collect(collectingAndThen(
        toCollection(() -&gt; new TreeSet&lt;&gt;(comparing(Employee::email))),
        ArrayList::new));

// 4. Stateful predicate — works for any key, keeps the FIRST occurrence
Set&lt;String&gt; seen = ConcurrentHashMap.newKeySet();
List&lt;Employee&gt; unique = employees.stream()
    .filter(e -&gt; seen.add(e.email()))          // add() returns false if already present
    .toList();</code></pre>
<p><strong>Why <code>HashSet</code> is the wrong answer here:</strong> it removes duplicates but scrambles the order, and the question says "preserving order". <code>LinkedHashSet</code> keeps a doubly linked list running through its entries, so looping follows the order items were added, with no extra lookup cost.</p>
<p><strong>The trap in option 4:</strong> a predicate inside <code>filter</code> that remembers things is warned against in the Stream documentation, because it breaks under <code>parallelStream()</code>. It is fine on a single thread, and it is worth saying you know the limit. That is what separates a memorised answer from an understood one.</p>
<p><strong>A follow-up they often add:</strong> "what if the objects have no <code>equals</code>?" Then <code>distinct()</code> falls back to identity and removes nothing. Either implement <code>equals</code>/<code>hashCode</code>, use a record, or remove duplicates by a key you choose, as in options 3 and 4.</p>`
},
{
  q: "How do you sort a HashMap by key and by value?",
  level: "beginner", hot: true, tags: ["map", "sorting"],
  companies: ["TCS", "Infosys", "Wipro", "Accenture", "HCL", "Tech Mahindra"],
  a: `<pre><code>Map&lt;String, Integer&gt; scores = Map.of("bob", 85, "alice", 92, "carol", 78);

// BY KEY — a TreeMap sorts on insertion
Map&lt;String, Integer&gt; byKey = new TreeMap&lt;&gt;(scores);

// BY KEY, stream form
Map&lt;String, Integer&gt; byKey2 = scores.entrySet().stream()
    .sorted(Map.Entry.comparingByKey())
    .collect(toMap(Entry::getKey, Entry::getValue, (a, b) -&gt; a, LinkedHashMap::new));

// BY VALUE descending, with a key tie-break for deterministic output
Map&lt;String, Integer&gt; byValue = scores.entrySet().stream()
    .sorted(Map.Entry.&lt;String, Integer&gt;comparingByValue().reversed()
              .thenComparing(Map.Entry.comparingByKey()))
    .collect(toMap(Entry::getKey, Entry::getValue,
                   (a, b) -&gt; a,
                   LinkedHashMap::new));       // &lt;-- WITHOUT this you get a HashMap
                                                //     and your ordering is thrown away</code></pre>
<p><strong>The two mistakes interviewers watch for:</strong></p>
<ol>
<li><strong>Forgetting <code>LinkedHashMap::new</code></strong>: <code>Collectors.toMap</code> returns a <code>HashMap</code> by default, so all that careful sorting is thrown away the moment you collect. This is the most common bug in this answer.</li>
<li><strong>Forgetting the merge function</strong>: the two-argument <code>toMap</code> throws <code>IllegalStateException</code> on duplicate keys. The keys are unique here, so it is safe, but using the four-argument form shows you know why.</li>
</ol>
<p><strong>The generics detail:</strong> <code>Map.Entry.comparingByValue().reversed()</code> on its own fails to compile, because Java cannot work out the type after <code>reversed()</code>. Stating the type yourself, <code>Map.Entry.&lt;String, Integer&gt;comparingByValue()</code>, fixes it. It is a really confusing error that catches people out in live coding rounds.</p>
<p><strong>If you only need the top N</strong>, a size-limited <code>PriorityQueue</code> is O(n log k), instead of sorting everything at O(n log n).</p>`
},
{
  q: "What is the internal working of ConcurrentHashMap in Java 8 vs Java 7?",
  level: "advanced", hot: true, tags: ["concurrency", "internals"],
  companies: ["Amazon", "Oracle", "Goldman Sachs", "Morgan Stanley", "Flipkart", "Walmart"],
  a: `<figure class="fig">
<svg viewBox="0 0 620 190" role="img" aria-label="ConcurrentHashMap Java 7 segments versus Java 8 bucket locking">
  <text class="dg-t" x="150" y="18" text-anchor="middle">Java 7 — segment locking</text>
  <rect class="dg-fill2" x="20" y="30" width="76" height="54" rx="7"/><text class="dg-s" x="58" y="52" text-anchor="middle">Segment 0</text><text class="dg-s" x="58" y="68" text-anchor="middle">🔒 lock</text>
  <rect class="dg-fill2" x="104" y="30" width="76" height="54" rx="7"/><text class="dg-s" x="142" y="52" text-anchor="middle">Segment 1</text><text class="dg-s" x="142" y="68" text-anchor="middle">🔒 lock</text>
  <rect class="dg-fill2" x="188" y="30" width="86" height="54" rx="7"/><text class="dg-s" x="231" y="52" text-anchor="middle">Segment 15</text><text class="dg-s" x="231" y="68" text-anchor="middle">🔒 lock</text>
  <text class="dg-s" x="150" y="102" text-anchor="middle">max 16 concurrent writers</text>
  <text class="dg-t" x="450" y="18" text-anchor="middle">Java 8 — per-bucket</text>
  <rect class="dg-box" x="330" y="30" width="46" height="24" rx="4"/><text class="dg-m" x="353" y="47" text-anchor="middle">[0]</text>
  <rect class="dg-box" x="330" y="58" width="46" height="24" rx="4"/><text class="dg-m" x="353" y="75" text-anchor="middle">[1]</text>
  <rect class="dg-box" x="330" y="86" width="46" height="24" rx="4"/><text class="dg-m" x="353" y="103" text-anchor="middle">[2]</text>
  <rect class="dg-box" x="330" y="114" width="46" height="24" rx="4"/><text class="dg-m" x="353" y="131" text-anchor="middle">[n]</text>
  <text class="dg-s" x="470" y="47" text-anchor="middle">empty → CAS, no lock</text>
  <text class="dg-s" x="480" y="75" text-anchor="middle">occupied → sync on head node</text>
  <text class="dg-s" x="452" y="103" text-anchor="middle">reads → fully lock-free</text>
  <text class="dg-s" x="470" y="131" text-anchor="middle">resize → threads cooperate</text>
  <text class="dg-s" x="450" y="160" text-anchor="middle">concurrency = number of buckets</text>
</svg>
</figure>
<table>
<tr><th></th><th>Java 7</th><th>Java 8+</th></tr>
<tr><td>Structure</td><td>Array of 16 <code>Segment</code>s, each a mini hash table</td><td>Single <code>Node[]</code> table, like <code>HashMap</code></td></tr>
<tr><td>Lock granularity</td><td>Per segment (<code>ReentrantLock</code>)</td><td>Per <strong>bucket</strong> (<code>synchronized</code> on the head node)</td></tr>
<tr><td>Write concurrency</td><td>Capped at the segment count</td><td>Effectively the bucket count</td></tr>
<tr><td>Empty bucket insert</td><td>Takes the segment lock</td><td><strong>CAS</strong>: no lock at all</td></tr>
<tr><td>Reads</td><td>Mostly lock-free</td><td>Fully lock-free (<code>volatile</code> table and nodes)</td></tr>
<tr><td>Collision handling</td><td>Linked list</td><td>List, converting to a <strong>red-black tree</strong> past 8 nodes</td></tr>
<tr><td><code>size()</code></td><td>Locks all segments if needed</td><td>Striped counters (<code>CounterCell</code>). An estimate</td></tr>
<tr><td>Resize</td><td>Per segment</td><td><strong>Cooperative</strong>: several threads help transfer</td></tr>
</table>
<p><strong>Why nulls are not allowed</strong> is a favourite follow-up: <code>map.get(k) == null</code> could mean "missing" or "there, with a null value". In a single-threaded map you can check with <code>containsKey</code>. In a concurrent map, another thread can change the answer between the two calls, so the API removes the doubt by banning nulls completely.</p>
<p><strong>Always use the atomic combined methods</strong> (<code>computeIfAbsent</code>, <code>merge</code>, <code>putIfAbsent</code>), because thread-safe <em>operations</em> do not add up to thread-safe <em>logic</em>. And never do I/O or call the same map inside <code>computeIfAbsent</code>: it holds the bucket lock and can deadlock.</p>`
},
{
  q: "Find the first non-repeating character in a string",
  level: "beginner", hot: true, tags: ["practice", "collections"],
  companies: ["Amazon", "Zoho", "Paytm", "TCS", "Infosys", "Adobe"],
  a: `<pre><code>// LinkedHashMap preserves insertion order, so the first entry with count 1
// is the answer — one pass to count, one pass to find. O(n).
public static Character firstNonRepeating(String s) {
    Map&lt;Character, Integer&gt; counts = new LinkedHashMap&lt;&gt;();
    for (char c : s.toCharArray()) {
        counts.merge(c, 1, Integer::sum);
    }
    return counts.entrySet().stream()
            .filter(e -&gt; e.getValue() == 1)
            .map(Map.Entry::getKey)
            .findFirst()
            .orElse(null);
}

// Array version for ASCII — faster, no boxing, no hashing
public static Character firstNonRepeatingFast(String s) {
    int[] freq = new int[256];
    for (int i = 0; i &lt; s.length(); i++) freq[s.charAt(i)]++;
    for (int i = 0; i &lt; s.length(); i++) {
        if (freq[s.charAt(i)] == 1) return s.charAt(i);   // scan the STRING, not the array
    }
    return null;
}</code></pre>
<p>A plain <code>HashMap</code> loses the order, so you cannot tell which matching character came <em>first</em>. Either use <code>LinkedHashMap</code>, or count into any map and then go through the original string again in order, which is what the array version does.</p>
<p><strong>Complexity:</strong> O(n) time and O(k) space, where k is the size of the alphabet. Two passes, not loops inside loops. The simple O(n²) version compares every character with every other one, and interviewers are checking that you avoid it.</p>
<p><strong>Edge cases to mention before coding:</strong> an empty string, every character repeating (return null or a placeholder, and ask which), upper versus lower case, and non-ASCII input. For real Unicode, <code>charAt</code> returns UTF-16 code units, so an emoji takes two. Use <code>codePoints()</code> if that matters.</p>`
},
{
  q: "What is the difference between Iterator and ListIterator, and when do you need ListIterator?",
  level: "beginner", tags: ["iterator", "collections"],
  companies: ["Infosys", "Capgemini", "HCL", "Mindtree", "IBM"],
  a: `<table>
<tr><th></th><th><code>Iterator</code></th><th><code>ListIterator</code></th></tr>
<tr><td>Applies to</td><td>Any <code>Collection</code></td><td><code>List</code> only</td></tr>
<tr><td>Direction</td><td>Forward only</td><td>Both: <code>hasPrevious()</code>, <code>previous()</code></td></tr>
<tr><td>Modify</td><td><code>remove()</code></td><td><code>remove()</code>, <code>set()</code>, <code>add()</code></td></tr>
<tr><td>Index access</td><td>No</td><td><code>nextIndex()</code>, <code>previousIndex()</code></td></tr>
<tr><td>Start position</td><td>Beginning</td><td>Any index: <code>list.listIterator(5)</code></td></tr>
</table>
<pre><code>// Replacing elements in place — Iterator CANNOT do this
ListIterator&lt;String&gt; it = list.listIterator();
while (it.hasNext()) {
    String value = it.next();
    if (value.startsWith("old")) {
        it.set(value.replace("old", "new"));      // replace the CURRENT element
    }
    if (value.equals("marker")) {
        it.add("inserted");                        // insert AFTER the current position
    }
}

// Iterating backwards
ListIterator&lt;String&gt; back = list.listIterator(list.size());
while (back.hasPrevious()) {
    process(back.previous());
}</code></pre>
<p><strong>When you really need <code>ListIterator</code>:</strong> replacing items while looping, inserting at a certain spot as you go, or walking backwards. A plain <code>Iterator</code> can do none of these. In practice most have cleaner alternatives (<code>replaceAll</code>, <code>removeIf</code>, a reversed stream), so <code>ListIterator</code> mostly appears in older code and in algorithms that must change a list by position.</p>
<p><strong>The <code>add()</code> detail</strong> that catches people out: it inserts <em>before</em> the hidden cursor, so the new item is <strong>not</strong> returned by the next <code>next()</code> call. The loop carries on past it. That is exactly what stops an endless loop when you add items while looping.</p>`
},
{
  q: "How does TreeMap handle null keys and a custom Comparator?",
  level: "advanced", tags: ["treemap", "gotcha"],
  companies: ["Oracle", "SAP", "Deloitte", "Persistent", "Societe Generale"],
  a: `<pre><code>TreeMap&lt;String, Integer&gt; map = new TreeMap&lt;&gt;();
map.put(null, 1);         // ✘ NullPointerException — it must COMPARE the key

HashMap&lt;String, Integer&gt; hm = new HashMap&lt;&gt;();
hm.put(null, 1);          // ✔ allowed — one null key, stored in bucket 0

// Null-tolerant TreeMap via a comparator
TreeMap&lt;String, Integer&gt; safe =
        new TreeMap&lt;&gt;(Comparator.nullsFirst(Comparator.naturalOrder()));
safe.put(null, 1);        // ✔ now fine</code></pre>
<p><strong>The deeper trap: <code>TreeMap</code> uses <code>compareTo</code>, not <code>equals</code>, to decide whether two keys are the same:</strong></p>
<pre><code>record Person(String name, int age) { }

TreeMap&lt;Person, String&gt; byAge = new TreeMap&lt;&gt;(comparing(Person::age));
byAge.put(new Person("Alice", 30), "first");
byAge.put(new Person("Bob",   30), "second");    // SAME age -> comparator returns 0

byAge.size();                                     // 1  — Bob OVERWROTE Alice
byAge.get(new Person("Carol", 30));               // "second" — matches by age alone!</code></pre>
<p>Two objects that are not <code>equals</code> are treated as the same key, because the comparator says they compare as zero. The <code>SortedMap</code> contract warns that a comparator that disagrees with <code>equals</code> makes the map behave "strangely". This is what that means in practice: it quietly loses data.</p>
<p><strong>The fix</strong> is always to add a tie-breaker, so the comparator never calls two different objects equal:</p>
<pre><code>new TreeMap&lt;&gt;(comparing(Person::age).thenComparing(Person::name));</code></pre>
<p><strong>Worth adding:</strong> <code>TreeMap</code>'s real value is the <code>NavigableMap</code> API: <code>floorEntry</code>, <code>ceilingKey</code>, <code>headMap</code>, <code>subMap</code>, <code>descendingMap</code>. <code>floorEntry(date)</code> on a map keyed by date is the clean answer to "which price, rate or config version applied at time T?", which no <code>HashMap</code> can do.</p>`
},
{
  q: "Which collection would you choose for each of these scenarios?",
  level: "beginner", hot: true, tags: ["design", "collections"],
  companies: ["TCS", "Infosys", "Cognizant", "Wipro", "Accenture", "LTIMindtree"],
  a: `<table>
<tr><th>Requirement</th><th>Choice</th><th>Why</th></tr>
<tr><td>Frequent index access, rare inserts</td><td><code>ArrayList</code></td><td>O(1) get, contiguous memory, great cache locality</td></tr>
<tr><td>Unique elements, order irrelevant</td><td><code>HashSet</code></td><td>O(1) add/contains</td></tr>
<tr><td>Unique, insertion order matters</td><td><code>LinkedHashSet</code></td><td>Hash speed + a linked list for order</td></tr>
<tr><td>Always need min/max, or range queries</td><td><code>TreeSet</code> / <code>TreeMap</code></td><td>Sorted, with <code>floor</code>/<code>ceiling</code>/<code>subSet</code></td></tr>
<tr><td>LRU cache</td><td><code>LinkedHashMap</code> (access order)</td><td>Override <code>removeEldestEntry</code></td></tr>
<tr><td>Enum keys</td><td><code>EnumMap</code> / <code>EnumSet</code></td><td>Array-backed by ordinal: extremely fast and compact</td></tr>
<tr><td>Stack or queue</td><td><code>ArrayDeque</code></td><td>Beats <code>Stack</code> (synchronised) and <code>LinkedList</code> (pointer chasing)</td></tr>
<tr><td>Producer/consumer with backpressure</td><td><code>ArrayBlockingQueue</code></td><td><strong>Bounded</strong>: blocks the producer instead of an OOM</td></tr>
<tr><td>Always pull the highest priority</td><td><code>PriorityQueue</code></td><td>Binary heap, O(log n) insert and poll</td></tr>
<tr><td>Shared map, many threads</td><td><code>ConcurrentHashMap</code></td><td>Lock-free reads, per-bucket write locking</td></tr>
<tr><td>Read-mostly shared list (listeners, config)</td><td><code>CopyOnWriteArrayList</code></td><td>Lock-free reads; writes copy, so keep it small</td></tr>
<tr><td>Never changes after construction</td><td><code>List.of()</code> / <code>Map.of()</code></td><td>Immutable, thread-safe, memory-optimised</td></tr>
</table>
<p><strong>Describe the way you decide</strong>, instead of reciting the table. First, <em>what shape is the data</em>: key and value, unique items, or an ordered list? Second, <em>do I need an order</em>: none, the order items were added, or sorted? Third, <em>is it shared between threads</em>? Those three questions land on the right answer almost every time.</p>
<p><strong>The honest default:</strong> <code>ArrayList</code> and <code>HashMap</code> are correct for most code. Picking something unusual without a measured reason is a warning sign in itself, and interviewers respect a candidate who says so, instead of reaching for <code>LinkedList</code> to sound clever.</p>`
},
{
  q: "How do you make an ArrayList thread-safe, and what are the trade-offs?",
  level: "advanced", tags: ["concurrency", "collections"],
  companies: ["Amazon", "Oracle", "Barclays", "JPMorgan", "Optum", "Maersk"],
  a: `<pre><code>// 1. Synchronized wrapper — one global lock
List&lt;String&gt; sync = Collections.synchronizedList(new ArrayList&lt;&gt;());
sync.add("x");                       // safe

synchronized (sync) {                // ITERATION STILL NEEDS MANUAL SYNC
    for (String s : sync) { ... }    // without this: ConcurrentModificationException
}

// 2. CopyOnWriteArrayList — lock-free reads, O(n) copy per write
List&lt;String&gt; cow = new CopyOnWriteArrayList&lt;&gt;();

// 3. Immutable — no synchronisation needed at all
List&lt;String&gt; frozen = List.copyOf(source);

// 4. Confinement — keep it inside one thread and never share it</code></pre>
<table>
<tr><th></th><th>synchronizedList</th><th>CopyOnWriteArrayList</th></tr>
<tr><td>Reads</td><td>Take the lock</td><td><strong>Lock-free</strong></td></tr>
<tr><td>Writes</td><td>Take the lock, O(1) amortised</td><td><strong>O(n)</strong>: copies the whole array</td></tr>
<tr><td>Iteration</td><td>Manual <code>synchronized</code> block required</td><td>Snapshot, never throws CME</td></tr>
<tr><td><code>iterator.remove()</code></td><td>Supported</td><td><strong>Unsupported</strong></td></tr>
<tr><td>Best for</td><td>Balanced read/write, small collections</td><td>Read-dominant: listeners, config, route tables</td></tr>
</table>
<p>Making each <em>operation</em> atomic does not make your <em>logic</em> atomic. This still has a race condition on every one of the above:</p>
<pre><code>if (!list.contains(x)) list.add(x);      // two threads can both pass the check</code></pre>
<p>You need a lock of your own around the combined operation, or a data structure with an atomic version of it (<code>ConcurrentHashMap.putIfAbsent</code>, or <code>CopyOnWriteArrayList.addIfAbsent</code>).</p>
<p><strong>What I would actually recommend:</strong> try immutability or keeping data to one thread first, because they remove the problem instead of managing it. Only use <code>CopyOnWriteArrayList</code> when reads far outnumber writes and the list is small, because one write to a list of 100,000 items copies 100,000 references.</p>`
},
{
  q: "What happens when two threads modify a HashMap concurrently?",
  level: "advanced", hot: true, tags: ["hashmap", "concurrency"],
  companies: ["Amazon", "Flipkart", "Walmart", "Goldman Sachs", "Paytm"],
  a: `<p><code>HashMap</code> is not thread-safe, and the ways it goes wrong go far beyond "you might lose an entry":</p>
<ol>
<li><strong>Lost updates</strong>: two threads write to the same bucket, and one overwrites the other's node.</li>
<li><strong>Out-of-date reads</strong>: the table reference is not <code>volatile</code>, so a thread may not see a resize done by another thread.</li>
<li><strong>A wrong size</strong>: <code>size++</code> is a read, then a change, then a write, so the count drifts away from the truth.</li>
<li><strong>An endless loop (Java 7)</strong>: a resize happening on two threads could create a <strong>linked list that loops back on itself</strong>, so a later <code>get()</code> spun forever at 100% CPU. A famous production hang, and still worth knowing, because it explains why the resize algorithm was changed.</li>
<li><strong>Lost data during a resize (Java 8)</strong>: the looping-list bug was fixed, but writes during a resize can still quietly drop entries. The failure is quieter, which is arguably worse.</li>
</ol>
<pre><code>// The fix — and note that ConcurrentHashMap ALSO needs atomic composites
Map&lt;String, Integer&gt; counts = new ConcurrentHashMap&lt;&gt;();

counts.put(k, counts.getOrDefault(k, 0) + 1);   // ✘ STILL a race: read-then-write
counts.merge(k, 1, Integer::sum);                // ✔ atomic
counts.computeIfAbsent(k, key -&gt; load(key));     // ✔ atomic, loads once per key</code></pre>
<p><strong>The Spring version of this bug</strong>, which is where it really bites: a <code>@Service</code> is a singleton shared by every request thread, so a plain <code>HashMap</code> stored as a field gets changed by many threads at once under load. It passes every test and corrupts data in production.</p>
<pre><code>@Service
public class RateCache {
    private final Map&lt;String, Rate&gt; cache = new HashMap&lt;&gt;();            // ✘ data race
    private final Map&lt;String, Rate&gt; cache = new ConcurrentHashMap&lt;&gt;();  // ✔
}</code></pre>
<p><strong>A good way to put it:</strong> "The dangerous part is that it usually <em>seems</em> to work. You get no exception, just the odd wrong answer under load, which is the hardest kind of bug to reproduce."</p>`
},
{
  q: "Explain time and space complexity of ArrayList vs LinkedList operations with real numbers",
  level: "advanced", tags: ["complexity", "performance"],
  companies: ["Amazon", "Microsoft", "Adobe", "EPAM", "Nagarro"],
  a: `<table>
<tr><th>Operation</th><th>ArrayList</th><th>LinkedList</th><th>Reality</th></tr>
<tr><td><code>get(i)</code></td><td>O(1)</td><td>O(n)</td><td>ArrayList wins decisively</td></tr>
<tr><td><code>add(e)</code> at end</td><td>O(1) amortised</td><td>O(1)</td><td>ArrayList still faster: no node allocation</td></tr>
<tr><td><code>add(0, e)</code></td><td>O(n)</td><td>O(1)</td><td>LinkedList wins on paper; <code>ArrayDeque</code> beats both</td></tr>
<tr><td><code>remove(i)</code></td><td>O(n) shift</td><td>O(n) traversal + O(1) unlink</td><td>Similar in practice</td></tr>
<tr><td><code>contains(e)</code></td><td>O(n)</td><td>O(n)</td><td>ArrayList much faster: cache locality</td></tr>
<tr><td>Memory per element</td><td>~4–8 bytes (reference)</td><td>~40 bytes (node + 2 pointers + header)</td><td>~5× overhead</td></tr>
</table>
<p><strong>Why the Big-O table is misleading.</strong> An <code>ArrayList</code> stores its references side by side in memory, so looping over it reads straight through cache lines, and the CPU can perfectly predict the next address. A <code>LinkedList</code> scatters its nodes across the heap, so every step may miss the cache, and a cache miss costs about 100 times as much as an L1 hit. In practice <code>ArrayList</code> often beats <code>LinkedList</code> even at operations where its Big-O is worse, because <em>n</em> has to get large before shifting memory that sits together (O(n)) loses to following scattered pointers (also O(n)).</p>
<pre><code>// ArrayList growth: oldCapacity + (oldCapacity >> 1)  == 1.5x
// 10 -> 15 -> 22 -> 33 -> 49 ...  each step is an Arrays.copyOf

// Pre-size when you know the count — avoids every intermediate copy
List&lt;Order&gt; orders = new ArrayList&lt;&gt;(expectedSize);</code></pre>
<p><strong>Something like:</strong> "I use <code>ArrayList</code> by default. <code>LinkedList</code>'s only real advantage is O(1) insertion when you already hold a <code>ListIterator</code> at the right spot, and for a queue or stack, <code>ArrayDeque</code> beats it in every way. I would only choose <code>LinkedList</code> after a benchmark showed it winning, which in my experience it does not."</p>
<p>Java's own maintainers agree: the <code>ArrayDeque</code> Javadoc says it is faster than <code>LinkedList</code> when used as a queue.</p>`
}
]);
