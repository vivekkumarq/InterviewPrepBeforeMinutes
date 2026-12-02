registerTopic("java-collections", [
{
  q: "Draw the Java Collections hierarchy",
  level: "beginner", hot: true, tags: ["collections"],
  a: `<figure class="fig">
<svg viewBox="0 0 660 250" role="img" aria-label="Java collections hierarchy">
  <rect class="dg-fill" x="150" y="6" width="130" height="30" rx="7"/><text class="dg-t" x="215" y="26" text-anchor="middle">Iterable</text>
  <rect class="dg-fill" x="440" y="6" width="130" height="30" rx="7"/><text class="dg-t" x="505" y="26" text-anchor="middle">Map</text>
  <path class="dg-line" d="M215 36 V52"/>
  <rect class="dg-fill2" x="150" y="52" width="130" height="30" rx="7"/><text class="dg-t" x="215" y="72" text-anchor="middle">Collection</text>
  <path class="dg-line" d="M215 82 V96 M60 96 H370 M60 96 V112 M215 96 V112 M370 96 V112"/>
  <rect class="dg-box" x="10" y="112" width="100" height="28" rx="6"/><text class="dg-t" x="60" y="131" text-anchor="middle">List</text>
  <rect class="dg-box" x="165" y="112" width="100" height="28" rx="6"/><text class="dg-t" x="215" y="131" text-anchor="middle">Set</text>
  <rect class="dg-box" x="320" y="112" width="100" height="28" rx="6"/><text class="dg-t" x="370" y="131" text-anchor="middle">Queue</text>
  <text class="dg-s" x="60" y="162" text-anchor="middle">ArrayList</text>
  <text class="dg-s" x="60" y="178" text-anchor="middle">LinkedList</text>
  <text class="dg-s" x="60" y="194" text-anchor="middle">Vector / Stack</text>
  <text class="dg-s" x="60" y="210" text-anchor="middle">CopyOnWriteArrayList</text>
  <text class="dg-s" x="215" y="162" text-anchor="middle">HashSet</text>
  <text class="dg-s" x="215" y="178" text-anchor="middle">LinkedHashSet</text>
  <text class="dg-s" x="215" y="194" text-anchor="middle">TreeSet</text>
  <text class="dg-s" x="370" y="162" text-anchor="middle">ArrayDeque</text>
  <text class="dg-s" x="370" y="178" text-anchor="middle">PriorityQueue</text>
  <text class="dg-s" x="370" y="194" text-anchor="middle">LinkedBlockingQueue</text>
  <path class="dg-line" d="M505 36 V52"/>
  <text class="dg-s" x="505" y="70" text-anchor="middle">HashMap</text>
  <text class="dg-s" x="505" y="86" text-anchor="middle">LinkedHashMap</text>
  <text class="dg-s" x="505" y="102" text-anchor="middle">TreeMap (SortedMap)</text>
  <text class="dg-s" x="505" y="118" text-anchor="middle">Hashtable</text>
  <text class="dg-s" x="505" y="134" text-anchor="middle">ConcurrentHashMap</text>
  <text class="dg-s" x="505" y="150" text-anchor="middle">EnumMap / WeakHashMap</text>
</svg>
<figcaption>Map is deliberately NOT a Collection: it stores pairs, not elements.</figcaption>
</figure>
<p>A key point to say out loud: <strong><code>Map</code> does not extend <code>Collection</code></strong>, because a Map holds key-value pairs, not single items. Instead it gives you collection <em>views</em>: <code>keySet()</code>, <code>values()</code> and <code>entrySet()</code>.</p>`
},
{
  q: "ArrayList vs LinkedList. When is LinkedList actually better?",
  level: "beginner", hot: true, tags: ["list"],
  a: `<table>
<tr><th>Operation</th><th>ArrayList</th><th>LinkedList</th></tr>
<tr><td><code>get(i)</code></td><td>O(1)</td><td>O(n)</td></tr>
<tr><td><code>add()</code> at end</td><td>O(1) amortised</td><td>O(1)</td></tr>
<tr><td><code>add(0, x)</code> / remove first</td><td>O(n)</td><td>O(1)</td></tr>
<tr><td>Memory per element</td><td>Just the reference</td><td>Node object + 2 pointers (~3× overhead)</td></tr>
<tr><td>Cache locality</td><td>Excellent (contiguous)</td><td>Poor (pointer chasing)</td></tr>
</table>
<p><strong>The honest answer:</strong> almost never. Even for adding at the front, <code>ArrayDeque</code> beats <code>LinkedList</code>, because it uses the CPU cache well and does not create an object for every node. <code>LinkedList</code>'s only real use is when you already hold a <code>ListIterator</code> at the right spot and are doing lots of inserts and removals there. Even then, measure.</p>
<p>A growth detail worth knowing: <code>ArrayList</code> grows by <strong>1.5×</strong> (<code>oldCapacity + (oldCapacity &gt;&gt; 1)</code>), copying with <code>Arrays.copyOf</code>. If you know how many items there will be, set the size up front with <code>new ArrayList&lt;&gt;(expectedSize)</code>.</p>`
},
{
  q: "How does HashMap work internally?",
  level: "beginner", hot: true, tags: ["hashmap", "internals"],
  a: `<p>A <code>HashMap</code> is an array of buckets. Each bucket holds a linked list (or, from Java 8, a red-black tree).</p>
<ol>
<li><code>hash(key)</code> = <code>h = key.hashCode(); h ^ (h &gt;&gt;&gt; 16)</code>. The XOR mixes the high bits down, because the index only uses the low bits.</li>
<li><code>index = hash &amp; (n - 1)</code>: a bitmask instead of a modulo, which is why the capacity is always a power of two.</li>
<li>If the bucket is empty, store the node there. If not, walk the chain, comparing <code>hash</code> first and then <code>equals()</code>. A match replaces the value; no match adds a new node at the end.</li>
<li>When a chain reaches <strong>8</strong> nodes <em>and</em> the table has at least <strong>64</strong> buckets, it turns into a red-black tree, so the worst-case lookup is O(log n) instead of O(n). It turns back into a list below 6.</li>
<li>When <code>size &gt; capacity × loadFactor</code> (0.75 by default), the table <strong>doubles in size</strong> and every entry is moved. Java 8 splits each bucket into a "lo" and a "hi" list without working out the hashes again.</li>
</ol>
<figure class="fig">
<svg viewBox="0 0 620 190" role="img" aria-label="HashMap bucket array with chaining and treeify">
  <text class="dg-s" x="46" y="16" text-anchor="middle">buckets</text>
  <rect class="dg-box" x="10" y="24" width="72" height="26" rx="5"/><text class="dg-m" x="46" y="42" text-anchor="middle">[0]</text>
  <rect class="dg-box" x="10" y="54" width="72" height="26" rx="5"/><text class="dg-m" x="46" y="72" text-anchor="middle">[1]</text>
  <rect class="dg-box" x="10" y="84" width="72" height="26" rx="5"/><text class="dg-m" x="46" y="102" text-anchor="middle">[2]</text>
  <rect class="dg-box" x="10" y="114" width="72" height="26" rx="5"/><text class="dg-m" x="46" y="132" text-anchor="middle">[3]</text>
  <text class="dg-s" x="46" y="158" text-anchor="middle">n = 2^k</text>
  <path class="dg-line" d="M84 67 H120" marker-end="url(#h1)"/>
  <rect class="dg-fill" x="124" y="54" width="86" height="26" rx="5"/><text class="dg-s" x="167" y="72" text-anchor="middle">k1 → v1</text>
  <path class="dg-line" d="M212 67 H240" marker-end="url(#h1)"/>
  <rect class="dg-fill" x="244" y="54" width="86" height="26" rx="5"/><text class="dg-s" x="287" y="72" text-anchor="middle">k9 → v9</text>
  <text class="dg-s" x="420" y="72">collision chain (≤ 8 nodes)</text>
  <path class="dg-line" d="M84 127 H120" marker-end="url(#h1)"/>
  <rect class="dg-fill2" x="124" y="112" width="206" height="30" rx="5"/>
  <text class="dg-s" x="227" y="131" text-anchor="middle">red-black tree — after 8 collisions</text>
  <text class="dg-s" x="420" y="131">lookup degrades to O(log n), not O(n)</text>
  <defs><marker id="h1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="currentColor" stroke="none" class="dg-line"/></marker></defs>
</svg>
<figcaption>Bucket array → chain → tree, the three states of a HashMap bucket.</figcaption>
</figure>`
},
{
  q: "What happens if two keys have the same hashCode? And if hashCode is broken?",
  level: "beginner", hot: true, tags: ["hashmap", "gotcha"],
  a: `<p><strong>The same hashCode is allowed</strong>: it is called a collision. Both entries land in the same bucket and are told apart with <code>equals()</code>. Getting a value still returns the right one; it is just slower.</p>
<p><strong>If <code>hashCode()</code> always returns the same number</strong> (say <code>return 1;</code>), the map still works correctly, but everything ends up in one bucket: O(n) lookups, or O(log n) once it becomes a tree. Correct, but useless as a hash map.</p>
<p><strong>If you change a key after putting it in</strong>, its hash changes, the map looks in a different bucket, and the entry can never be reached again. A real memory leak:</p>
<pre><code>var key = new ArrayList&lt;String&gt;(List.of("a"));
Map&lt;List&lt;String&gt;, String&gt; map = new HashMap&lt;&gt;();
map.put(key, "value");
key.add("b");                    // hashCode changed!
System.out.println(map.get(key));  // null — but it IS in the map
System.out.println(map.size());    // 1</code></pre>
<p><strong>The rule:</strong> hash map keys must not change, or at least the fields used by <code>hashCode</code>/<code>equals</code> must never change. That is why <code>String</code>, boxed primitives and records make good keys.</p>`
},
{
  q: "HashMap vs Hashtable vs ConcurrentHashMap",
  level: "beginner", hot: true, tags: ["hashmap", "concurrency"],
  a: `<table>
<tr><th></th><th>HashMap</th><th>Hashtable</th><th>ConcurrentHashMap</th></tr>
<tr><td>Thread-safe</td><td>No</td><td>Yes: whole-map <code>synchronized</code></td><td>Yes: fine-grained</td></tr>
<tr><td>Null key/value</td><td>1 null key, many null values</td><td>Neither</td><td>Neither</td></tr>
<tr><td>Locking</td><td>—</td><td>One lock for everything</td><td>CAS + per-bucket <code>synchronized</code> (Java 8+; segments before that)</td></tr>
<tr><td>Iterator</td><td>Fail-fast</td><td>Fail-fast (Enumeration is not)</td><td>Weakly consistent, never throws CME</td></tr>
<tr><td>Performance under contention</td><td>N/A</td><td>Poor</td><td>Excellent</td></tr>
<tr><td>Status</td><td>Standard choice</td><td>Legacy since 1.2</td><td>The concurrent choice</td></tr>
</table>
<p><strong>Why does ConcurrentHashMap not allow nulls?</strong> Because <code>map.get(k) == null</code> would be ambiguous: is the key missing, or is it there with a null value? In a single-threaded map you can check with <code>containsKey</code>, but in a concurrent map another thread could change the answer between the two calls. Use <code>Optional</code> or a special placeholder value instead.</p>
<p><code>Collections.synchronizedMap()</code> is a third option. It is a wrapper with one lock, so it behaves like Hashtable and should not be your first choice.</p>`
},
{
  q: "HashSet vs LinkedHashSet vs TreeSet",
  level: "beginner", hot: true, tags: ["set"],
  a: `<table>
<tr><th></th><th>HashSet</th><th>LinkedHashSet</th><th>TreeSet</th></tr>
<tr><td>Ordering</td><td>None (unpredictable)</td><td>Insertion order</td><td>Sorted (natural or Comparator)</td></tr>
<tr><td>add/remove/contains</td><td>O(1)</td><td>O(1)</td><td>O(log n)</td></tr>
<tr><td>Backed by</td><td>HashMap</td><td>LinkedHashMap</td><td>TreeMap (red-black tree)</td></tr>
<tr><td>Nulls</td><td>One allowed</td><td>One allowed</td><td>Not allowed (needs comparison)</td></tr>
<tr><td>Extra API</td><td>—</td><td>—</td><td><code>first()</code>, <code>last()</code>, <code>headSet</code>, <code>ceiling</code>, <code>floor</code></td></tr>
</table>
<p>Every <code>HashSet</code> is literally a <code>HashMap</code> that uses one shared dummy <code>PRESENT</code> object as every value. Worth saying, because it shows you have read the source.</p>
<p>Only choose <code>TreeSet</code> when you need ordering or range queries. The O(log n) and the cost of comparing are not free.</p>`
},
{
  q: "Fail-fast vs fail-safe iterators. What is ConcurrentModificationException?",
  level: "beginner", hot: true, tags: ["iterator", "gotcha"],
  a: `<p><strong>Fail-fast</strong> iterators (<code>ArrayList</code>, <code>HashMap</code>, <code>HashSet</code>) keep a <code>modCount</code>. If anything other than the iterator itself changes the collection's structure during the loop, the next <code>next()</code> throws <code>ConcurrentModificationException</code>. It is a best-effort bug detector, not a guarantee.</p>
<pre><code>// Throws CME
for (String s : list) if (s.startsWith("x")) list.remove(s);

// Correct options
list.removeIf(s -&gt; s.startsWith("x"));                  // best, Java 8+

Iterator&lt;String&gt; it = list.iterator();                  // classic
while (it.hasNext()) if (it.next().startsWith("x")) it.remove();</code></pre>
<p><strong>Fail-safe</strong> (more accurately, <em>weakly consistent</em>) iterators, in <code>ConcurrentHashMap</code> and <code>CopyOnWriteArrayList</code>, loop over a snapshot or put up with changes happening at the same time. They never throw CME, but they may not show the very latest state.</p>
<blockquote><p><strong>Trick question:</strong> removing the second-to-last item in a for-each over an <code>ArrayList</code> does <em>not</em> throw. <code>hasNext()</code> returns false early, and the loop quietly ends. That proves fail-fast is only best effort.</p></blockquote>`
},
{
  q: "Comparable vs Comparator",
  level: "beginner", hot: true, tags: ["sorting"],
  a: `<table>
<tr><th></th><th>Comparable</th><th>Comparator</th></tr>
<tr><td>Package</td><td><code>java.lang</code></td><td><code>java.util</code></td></tr>
<tr><td>Method</td><td><code>compareTo(T o)</code></td><td><code>compare(T a, T b)</code></td></tr>
<tr><td>Where</td><td>Inside the class being sorted</td><td>External: any number of them</td></tr>
<tr><td>Meaning</td><td>The one <em>natural</em> ordering</td><td>Any alternative ordering</td></tr>
</table>
<pre><code>// Natural order lives with the class
record Employee(String name, BigDecimal salary, LocalDate joined)
        implements Comparable&lt;Employee&gt; {
    public int compareTo(Employee o) { return name.compareTo(o.name); }
}

// Alternative orderings, composed fluently
var bySalaryDescThenName = Comparator
        .comparing(Employee::salary).reversed()
        .thenComparing(Employee::name);

list.sort(bySalaryDescThenName);
list.sort(Comparator.comparing(Employee::joined, Comparator.nullsLast(naturalOrder())));</code></pre>
<p>Both must agree with <code>equals()</code> if the objects go into a <code>TreeSet</code>/<code>TreeMap</code>. Otherwise the set treats objects the comparator calls equal as duplicates, and drops them.</p>`
},
{
  q: "What is the load factor and initial capacity? How do you size a HashMap correctly?",
  level: "advanced", tags: ["hashmap", "performance"],
  a: `<ul>
<li><strong>Initial capacity</strong>: the number of buckets, always rounded up to a power of two (16 by default).</li>
<li><strong>Load factor</strong>: how full the table gets before it grows (0.75 by default). It is the classic trade-off between time and space: lower means fewer collisions but more wasted memory; higher means a fuller table and longer chains.</li>
<li><strong>Threshold</strong> = capacity × loadFactor. Going past it makes the table double in size and move every entry, which is an O(n) pause.</li>
</ul>
<p>To hold <em>n</em> entries without ever resizing:</p>
<pre><code>int capacity = (int) (expectedSize / 0.75f) + 1;
Map&lt;String,User&gt; map = new HashMap&lt;&gt;(capacity);

// Java 19+ does the arithmetic for you:
Map&lt;String,User&gt; map = HashMap.newHashMap(expectedSize);</code></pre>
<p>Why 0.75? With a good, even hash, that is the point where a chain of 8 becomes extremely unlikely (about 6×10⁻⁸, based on a Poisson distribution), which is exactly why the tree threshold is 8.</p>`
},
{
  q: "How does ConcurrentHashMap achieve thread safety without locking the whole map?",
  level: "advanced", hot: true, tags: ["concurrency", "internals"],
  a: `<p><strong>Java 7</strong> used <em>segment locking</em>: the map was split into 16 segments, each with its own <code>ReentrantLock</code>, so up to 16 writers could work at the same time.</p>
<p><strong>Java 8 rewrote it completely</strong> and dropped segments:</p>
<ul>
<li><strong>Reads take no locks.</strong> The table is a <code>volatile Node[]</code>, and node values and next pointers are volatile, so readers see a consistent view without any locking.</li>
<li><strong>Writing into an empty bucket</strong> uses a <code>CAS</code> (compare-and-swap). No lock.</li>
<li><strong>Writing into a bucket that already has entries</strong> locks <em>only the first node of that bucket</em>. So a lock now covers one bucket instead of a whole segment.</li>
<li><strong>Resizing is shared</strong>: several threads help move buckets, each taking a range, so a resize does not stop all the writers.</li>
<li><strong><code>size()</code></strong> uses a counter split into parts (<code>LongAdder</code>-style <code>CounterCell</code>s) to avoid one heavily fought-over counter, which is why it is only an estimate.</li>
</ul>
<p>The atomic combined operations you should name: <code>putIfAbsent</code>, <code>computeIfAbsent</code>, <code>compute</code> and <code>merge</code>. Using them is the difference between a correct counter and one with a race condition:</p>
<pre><code>// RACY — check-then-act
if (!map.containsKey(k)) map.put(k, expensive());

// CORRECT — atomic
map.computeIfAbsent(k, key -&gt; expensive());
map.merge(word, 1, Integer::sum);   // atomic word count</code></pre>
<blockquote><p><strong>A warning:</strong> the function you pass to <code>computeIfAbsent</code> runs while the bucket lock is held. Do not do I/O, call another map operation, or block inside it. That causes real deadlocks in production.</p></blockquote>`
},
{
  q: "What is CopyOnWriteArrayList and when is it the right choice?",
  level: "advanced", tags: ["concurrency", "list"],
  a: `<p>Every change copies the whole underlying array while holding a lock, then swaps in the new one. Readers work on the old array, which never changes, with no synchronisation at all.</p>
<ul>
<li><strong>Reads:</strong> no locks at all, and fast.</li>
<li><strong>Writes:</strong> an O(n) copy, which is painful if it happens often.</li>
<li><strong>Iterators:</strong> a snapshot of the array from when the iterator was created. They never throw <code>ConcurrentModificationException</code>, never see later writes, and do not support <code>iterator.remove()</code>.</li>
</ul>
<p><strong>A good fit when:</strong> a small collection that rarely changes is read constantly by many threads, like event listener lists, configuration or route tables, feature-flag lists, and cached allow-lists. <strong>A bad fit when:</strong> the list is large, or writes are more than occasional.</p>
<p><code>CopyOnWriteArraySet</code> is the same idea for sets.</p>`
},
{
  q: "Explain LinkedHashMap and how to build an LRU cache with it",
  level: "advanced", hot: true, tags: ["map", "cache"],
  a: `<p><code>LinkedHashMap</code> is a <code>HashMap</code> plus a doubly-linked list running through all the entries, which gives a predictable iteration order. It has two modes:</p>
<ul>
<li><strong>Insertion order</strong> (the default).</li>
<li><strong>Access order</strong> (<code>accessOrder = true</code>). Every <code>get</code>/<code>put</code> moves the entry to the end. That is exactly how LRU works.</li>
</ul>
<p>Override <code>removeEldestEntry</code>, and you have a size-limited LRU cache in six lines:</p>
<pre><code>public class LruCache&lt;K, V&gt; extends LinkedHashMap&lt;K, V&gt; {
    private final int capacity;

    public LruCache(int capacity) {
        super(capacity, 0.75f, true);   // true = access order
        this.capacity = capacity;
    }
    @Override protected boolean removeEldestEntry(Map.Entry&lt;K, V&gt; eldest) {
        return size() &gt; capacity;
    }
}
// Thread-safe wrapper if needed:
Map&lt;K,V&gt; cache = Collections.synchronizedMap(new LruCache&lt;&gt;(1000));</code></pre>
<p>For production, prefer <strong>Caffeine</strong>. It adds TTL, refresh after write, eviction by weight, async loading, and a W-TinyLFU policy that gets more cache hits than plain LRU. Mentioning that separates a textbook answer from an engineering one.</p>`
},
{
  q: "How do you make a collection thread-safe? Compare the options.",
  level: "advanced", tags: ["concurrency"],
  a: `<ol>
<li><strong>Concurrent collections (best)</strong>: <code>ConcurrentHashMap</code>, <code>ConcurrentLinkedQueue</code>, <code>CopyOnWriteArrayList</code>, <code>ConcurrentSkipListMap</code> (sorted and concurrent). Built for the job, with fine-grained locking.</li>
<li><strong>Synchronized wrappers</strong>: <code>Collections.synchronizedList(list)</code>. One lock for everything, and <em>looping over it still needs you to lock the wrapper yourself</em>, which people forget:
<pre><code>List&lt;String&gt; sync = Collections.synchronizedList(new ArrayList&lt;&gt;());
synchronized (sync) {              // required!
    for (String s : sync) { ... }
}</code></pre></li>
<li><strong>Immutable collections</strong>: <code>List.of()</code>, <code>Map.of()</code>, <code>List.copyOf()</code>. Thread-safe by design, and the cheapest correct answer when the data does not change.</li>
<li><strong>Keeping it to one thread</strong>: keep the collection inside a single thread (for example, one request) and never share it. Then no synchronisation is needed at all.</li>
</ol>
<p>A critical point: making each operation atomic does <em>not</em> make combined operations atomic. <code>if (!list.contains(x)) list.add(x)</code> has a race condition on every one of these.</p>`
},
{
  q: "What are BlockingQueues and where would you use one?",
  level: "advanced", tags: ["concurrency", "queue"],
  a: `<p>A <code>BlockingQueue</code> makes the consumer wait when it is empty and, if it has a size limit, makes the producer wait when it is full. It gives you the producer/consumer pattern without a single <code>wait()</code>/<code>notify()</code>.</p>
<table>
<tr><th>Implementation</th><th>Characteristic</th></tr>
<tr><td><code>ArrayBlockingQueue</code></td><td>Bounded, array-backed, single lock, optional fairness</td></tr>
<tr><td><code>LinkedBlockingQueue</code></td><td>Optionally bounded, separate head/tail locks → better throughput</td></tr>
<tr><td><code>SynchronousQueue</code></td><td>Zero capacity: a handoff. Used by <code>Executors.newCachedThreadPool</code></td></tr>
<tr><td><code>PriorityBlockingQueue</code></td><td>Unbounded, ordered by comparator</td></tr>
<tr><td><code>DelayQueue</code></td><td>Elements become available only after their delay expires: scheduled retries</td></tr>
</table>
<pre><code>BlockingQueue&lt;Task&gt; queue = new ArrayBlockingQueue&lt;&gt;(1000);

// producer — blocks if full, applying natural backpressure
queue.put(task);
// or bounded wait:
if (!queue.offer(task, 100, MILLISECONDS)) metrics.increment("queue.full");

// consumer
Task t = queue.take();   // blocks until an element arrives</code></pre>
<p><strong>Always prefer a queue with a size limit in production.</strong> An unlimited one turns a slow consumer into an <code>OutOfMemoryError</code>, instead of visible backpressure. It is a lesson every team learns once.</p>`
},
{
  q: "What is the difference between Iterator, ListIterator and Enumeration?",
  level: "beginner", tags: ["iterator"],
  a: `<table>
<tr><th></th><th>Enumeration</th><th>Iterator</th><th>ListIterator</th></tr>
<tr><td>Since</td><td>1.0 (legacy)</td><td>1.2</td><td>1.2</td></tr>
<tr><td>Direction</td><td>Forward</td><td>Forward</td><td>Both</td></tr>
<tr><td>Remove</td><td>No</td><td><code>remove()</code></td><td><code>remove()</code>, <code>set()</code>, <code>add()</code></td></tr>
<tr><td>Applies to</td><td>Vector, Hashtable</td><td>All collections</td><td><code>List</code> only</td></tr>
<tr><td>Fail-fast</td><td>No</td><td>Yes</td><td>Yes</td></tr>
</table>
<p>Since Java 8 you also have <code>Iterable.forEach(Consumer)</code> and <code>Spliterator</code>. Spliterator is what powers parallel streams: its <code>trySplit()</code> method divides the source up between threads.</p>`
},
{
  q: "How would you sort a Map by its values?",
  level: "advanced", tags: ["map", "streams"],
  a: `<p>A <code>HashMap</code> cannot be sorted where it is. Instead, you produce a sorted copy. Use a <code>LinkedHashMap</code> as the collector's target to <em>keep</em> the sorted order:</p>
<pre><code>Map&lt;String, Integer&gt; scores = ...;

Map&lt;String, Integer&gt; sorted = scores.entrySet().stream()
    .sorted(Map.Entry.&lt;String,Integer&gt;comparingByValue().reversed()
              .thenComparing(Map.Entry.comparingByKey()))   // tie-break, stable output
    .collect(Collectors.toMap(
        Map.Entry::getKey,
        Map.Entry::getValue,
        (a, b) -&gt; a,
        LinkedHashMap::new));      // &lt;-- without this you get an unordered HashMap</code></pre>
<p>Two things interviewers check: that you know a plain <code>Collectors.toMap</code> returns a <code>HashMap</code> and throws your ordering away, and that you pass the merge function (the 3-argument version) to avoid an <code>IllegalStateException</code> on duplicate keys.</p>
<p>Getting the top N without sorting everything is a good bonus answer. A size-limited <code>PriorityQueue</code> gives O(n log k) instead of O(n log n).</p>`
},
{
  q: "What are WeakHashMap, IdentityHashMap and EnumMap for?",
  level: "advanced", tags: ["map", "memory"],
  a: `<ul>
<li><strong><code>WeakHashMap</code></strong>: keys are held by weak references, so an entry disappears once nothing else refers to its key. Use it for caches and extra data attached to objects, where you must not stop garbage collection. Note: the <em>value</em> is held strongly, so a value that points back at its key breaks the whole idea.</li>
<li><strong><code>IdentityHashMap</code></strong>: compares keys with <code>==</code>, not <code>equals()</code>. Serialization frameworks and code that walks object graphs use it to track "have I already visited this exact object?"</li>
<li><strong><code>EnumMap</code></strong>: backed by a plain array indexed by <code>ordinal()</code>. Extremely fast and compact, and it loops in the order the enum was declared. Always prefer it over <code>HashMap&lt;MyEnum, V&gt;</code>. <code>EnumSet</code> is the matching bitset version.</li>
</ul>
<pre><code>Map&lt;OrderStatus, Handler&gt; handlers = new EnumMap&lt;&gt;(OrderStatus.class);
EnumSet&lt;OrderStatus&gt; terminal = EnumSet.of(DELIVERED, CANCELLED);</code></pre>`
},
{
  q: "Explain time complexity of the main collection operations",
  level: "advanced", hot: true, tags: ["complexity"],
  a: `<table>
<tr><th>Structure</th><th>get / contains</th><th>add</th><th>remove</th><th>Notes</th></tr>
<tr><td>ArrayList</td><td>O(1) index, O(n) search</td><td>O(1)*</td><td>O(n)</td><td>* amortised; resize is O(n)</td></tr>
<tr><td>LinkedList</td><td>O(n)</td><td>O(1) ends</td><td>O(1) with iterator</td><td>High constant factor</td></tr>
<tr><td>HashMap / HashSet</td><td>O(1) avg, O(log n) worst</td><td>O(1) avg</td><td>O(1) avg</td><td>Worst case after treeify</td></tr>
<tr><td>TreeMap / TreeSet</td><td>O(log n)</td><td>O(log n)</td><td>O(log n)</td><td>Sorted, range queries</td></tr>
<tr><td>ArrayDeque</td><td>O(n) search</td><td>O(1) both ends</td><td>O(1) both ends</td><td>Best stack/queue</td></tr>
<tr><td>PriorityQueue</td><td>O(1) peek, O(n) contains</td><td>O(log n)</td><td>O(log n) poll</td><td>Binary heap, not sorted on iteration</td></tr>
<tr><td>CopyOnWriteArrayList</td><td>O(1) index</td><td>O(n)</td><td>O(n)</td><td>Read-dominant only</td></tr>
</table>
<p>Note the deliberate trap: looping over a <code>PriorityQueue</code>, or its <code>toString()</code>, is <strong>not</strong> in sorted order. Only <code>poll()</code> gives you items in order. That question catches a lot of candidates.</p>`
},
{
  q: "Why should you use ArrayDeque instead of Stack?",
  level: "advanced", tags: ["queue", "legacy"],
  a: `<p><code>Stack</code> extends <code>Vector</code>, which causes three problems:</p>
<ul>
<li>Every method is <code>synchronized</code>, so you pay for locking you almost never need.</li>
<li>It inherits <code>Vector</code>'s list methods, so <code>stack.get(0)</code> and <code>insertElementAt</code> are available. That breaks the Liskov principle and lets callers break the stack's rules.</li>
<li>Looping goes from the bottom to the top, the opposite of what a stack should give you.</li>
</ul>
<pre><code>Deque&lt;Integer&gt; stack = new ArrayDeque&lt;&gt;();
stack.push(1); stack.push(2);
stack.pop();     // 2

Deque&lt;Integer&gt; queue = new ArrayDeque&lt;&gt;();
queue.offer(1);  queue.poll();</code></pre>
<p>The JDK's own Javadoc says: "A more complete and consistent set of LIFO stack operations is provided by <code>Deque</code>... <code>ArrayDeque</code> is likely to be faster than <code>Stack</code> when used as a stack, and faster than <code>LinkedList</code> when used as a queue." Quote that, and you are done.</p>
<p><code>ArrayDeque</code> does not allow <code>null</code> items, because <code>null</code> is what <code>poll()</code>/<code>peek()</code> return to say it is empty.</p>`
},
{
  q: "What is the difference between Collection and Collections?",
  level: "beginner", tags: ["basics"],
  a: `<ul>
<li><code>Collection</code> (singular): the root <strong>interface</strong> of the framework, with <code>add</code>, <code>remove</code>, <code>size</code> and <code>iterator</code>.</li>
<li><code>Collections</code> (plural): a <strong>utility class</strong> full of static helpers: <code>sort</code>, <code>reverse</code>, <code>shuffle</code>, <code>unmodifiableList</code>, <code>synchronizedMap</code>, <code>emptyList</code>, <code>frequency</code>, <code>binarySearch</code>.</li>
</ul>
<p>The modern versions: <code>Collections.unmodifiableList(l)</code> gives a read-only <em>view</em> (the list underneath can still change), while <code>List.copyOf(l)</code> makes a copy that really cannot change. That difference is a common follow-up.</p>`
},
{
  q: "How do immutable collections (List.of, Map.of) differ from Collections.unmodifiableList?",
  level: "advanced", tags: ["immutability"],
  a: `<table>
<tr><th></th><th><code>List.of()</code> (Java 9+)</th><th><code>Collections.unmodifiableList()</code></th></tr>
<tr><td>Nature</td><td>Truly immutable copy</td><td>Unmodifiable <em>view</em> of a mutable list</td></tr>
<tr><td>Backing list changes</td><td>Impossible</td><td>Visible through the view</td></tr>
<tr><td>Nulls</td><td>Rejected (<code>NullPointerException</code>)</td><td>Allowed</td></tr>
<tr><td>Duplicates in <code>Set.of</code>/<code>Map.of</code></td><td>Rejected (<code>IllegalArgumentException</code>)</td><td>N/A</td></tr>
<tr><td>Memory</td><td>Optimised (specialised classes for 0, 1, 2 elements)</td><td>Wrapper object</td></tr>
<tr><td>Iteration order</td><td><code>Set.of</code>/<code>Map.of</code> deliberately randomised per JVM run</td><td>Underlying order</td></tr>
</table>
<p>That last row matters: <code>Set.of(...)</code> shuffles its iteration order on purpose, so nobody writes code that depends on it. Tests that check the order will pass on your machine and fail in CI.</p>
<p><code>List.copyOf(existing)</code> is the bridge between the two: an unchangeable snapshot of a changeable source.</p>`
},
{
  q: "How does TreeMap maintain order and what is a red-black tree?",
  level: "advanced", tags: ["treemap", "internals"],
  a: `<p><code>TreeMap</code> is a <strong>red-black tree</strong>: a binary search tree that keeps itself balanced using five rules (the root is black, two reds never sit next to each other, every path from a node down to its leaves has the same number of black nodes, and so on). Those rules keep the tree's height within 2·log(n+1), so every operation is O(log n).</p>
<p>The order comes from the key's <code>compareTo</code> or the <code>Comparator</code> you supply. Because of that, <code>TreeMap</code> decides whether two keys are the same <strong>by comparing them, not with equals</strong>, so a comparator that disagrees with <code>equals</code> quietly merges different keys.</p>
<p>The navigation methods are the real reason to choose it:</p>
<pre><code>NavigableMap&lt;LocalDate, Rate&gt; rates = new TreeMap&lt;&gt;();
rates.floorEntry(date);          // latest rate effective on or before date
rates.ceilingKey(date);
rates.headMap(date, true);       // range view
rates.subMap(from, true, to, false);
rates.descendingMap();</code></pre>
<p><code>floorEntry</code> on a TreeMap keyed by date is the classic clean answer to "find the price, rate or config version that applied at time T".</p>`
},
{
  q: "What is a Spliterator and how do parallel streams use it?",
  level: "advanced", tags: ["streams", "internals"],
  a: `<p><code>Spliterator</code> ("splittable iterator", Java 8) is the source behind streams. As well as <code>tryAdvance</code> (one item at a time), it offers <code>trySplit()</code>, which hands back a second Spliterator for part of the data, so the fork/join pool can work on the halves in parallel.</p>
<p>It also reports <strong>characteristics</strong> (<code>SIZED</code>, <code>ORDERED</code>, <code>DISTINCT</code>, <code>SORTED</code>, <code>IMMUTABLE</code>, <code>NONNULL</code>, <code>CONCURRENT</code>) that the stream pipeline uses to speed things up, for example skipping a <code>distinct()</code> on a source that is already <code>DISTINCT</code>, or making the output array exactly the right size.</p>
<p><strong>Why it matters in practice:</strong> how well a source splits decides how much faster parallel gets. <code>ArrayList</code> and arrays split perfectly in half (O(1), SIZED). <code>LinkedList</code> and <code>Stream.iterate</code> split badly or not at all, so <code>.parallelStream()</code> on them is usually slower than sequential. That is the answer to "why did my parallel stream get slower?"</p>`
},
{
  q: "You need to count word frequencies in a 10 GB file. Which collections and approach?",
  level: "advanced", tags: ["design", "performance"],
  a: `<p>Talk through the limits first. This is a design question dressed up as a collections one.</p>
<ol>
<li><strong>Stream the file; never load it all.</strong> Use <code>Files.lines(path)</code> in a try-with-resources. It is lazy and reads through a buffer.</li>
<li><strong>Count into a <code>HashMap&lt;String,Integer&gt;</code></strong> using <code>merge(word, 1, Integer::sum)</code>: one hash lookup, and none of the extra boxing that a get/put pair causes.</li>
<li><strong>Memory depends on the number of different words, not the file size.</strong> Natural language tops out at a few million different words, which is a few hundred MB. Fine.</li>
<li><strong>If the different words do not fit</strong>: split them by <code>hash(word) % N</code> into N temporary files, count each file separately, then combine. This is the classic external map-reduce.</li>
<li><strong>Top-K results</strong>: a <code>PriorityQueue</code> limited to K items, O(n log k), instead of sorting the whole map.</li>
<li><strong>Parallel</strong>: <code>ConcurrentHashMap</code> with <code>merge</code>, or better, one map per thread, combined at the end, so the threads never compete at all.</li>
</ol>
<pre><code>try (var lines = Files.lines(path)) {
    Map&lt;String, Long&gt; counts = lines
        .flatMap(l -&gt; Arrays.stream(l.toLowerCase().split("\\\\W+")))
        .filter(w -&gt; !w.isBlank())
        .collect(Collectors.groupingBy(identity(), Collectors.counting()));

    counts.entrySet().stream()
        .sorted(Map.Entry.&lt;String,Long&gt;comparingByValue().reversed())
        .limit(20)
        .forEach(e -&gt; System.out.println(e.getKey() + " " + e.getValue()));
}</code></pre>`
}
]);
