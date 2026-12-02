appendTopic("dsa", [
{
  q: "Explain backtracking with the classic problems",
  level: "advanced", hot: true, tags: ["backtracking", "recursion"],
  a: `<p>Backtracking builds possible answers step by step, and gives up on a half-built answer as soon as it cannot lead to a solution. The template is always the same: <em>choose, explore, then undo the choice</em>.</p>
<pre><code>// SUBSETS — the simplest backtracking shape
void backtrack(int[] nums, int start, List&lt;Integer&gt; path, List&lt;List&lt;Integer&gt;&gt; result) {
    result.add(new ArrayList&lt;&gt;(path));           // every path is a valid subset
    for (int i = start; i &lt; nums.length; i++) {
        path.add(nums[i]);                        // CHOOSE
        backtrack(nums, i + 1, path, result);     // EXPLORE
        path.remove(path.size() - 1);             // UN-CHOOSE  &lt;- the "backtrack"
    }
}

// PERMUTATIONS — needs a 'used' marker instead of a start index
void permute(int[] nums, boolean[] used, List&lt;Integer&gt; path, List&lt;List&lt;Integer&gt;&gt; out) {
    if (path.size() == nums.length) { out.add(new ArrayList&lt;&gt;(path)); return; }
    for (int i = 0; i &lt; nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;  path.add(nums[i]);
        permute(nums, used, path, out);
        used[i] = false; path.remove(path.size() - 1);
    }
}

// N-QUEENS — the PRUNING is what makes it tractable
boolean isSafe(int[] queens, int row, int col) {
    for (int r = 0; r &lt; row; r++) {
        if (queens[r] == col) return false;                       // same column
        if (Math.abs(queens[r] - col) == row - r) return false;    // same diagonal
    }
    return true;
}</code></pre>
<p><strong>What separates backtracking from brute force is pruning.</strong> N-Queens has 8⁸, about 16 million, simple placements. Checking that a square is safe before recursing cuts that to a few thousand. Always state the pruning rule clearly, because it is the real algorithm in the answer.</p>
<p><strong>The problems in this family:</strong> subsets, subsets with duplicates, permutations, combination sum, palindrome partitioning, word search in a grid, N-Queens, the Sudoku solver, and generating balanced brackets.</p>
<p><strong>Two implementation details interviewers watch for:</strong> copying the path when adding it to the result (<code>new ArrayList&lt;&gt;(path)</code>), because adding the reference means every result changes together. And handling duplicates by sorting first, then skipping when <code>i &gt; start &amp;&amp; nums[i] == nums[i-1]</code>.</p>`
},
{
  q: "What are bit manipulation tricks worth knowing?",
  level: "advanced", tags: ["bits", "techniques"],
  a: `<pre><code>// The essential operations
n &amp; 1                    // is n odd?
n &gt;&gt; 1                    // divide by 2
n &lt;&lt; 1                    // multiply by 2
n &amp; (1 &lt;&lt; i)              // is bit i set?
n | (1 &lt;&lt; i)              // set bit i
n &amp; ~(1 &lt;&lt; i)             // clear bit i
n ^ (1 &lt;&lt; i)              // toggle bit i

// The two most useful identities
n &amp; (n - 1)               // clears the LOWEST set bit
n &amp; (-n)                  // isolates the lowest set bit

// Is n a power of two? (exactly one bit set)
boolean isPowerOfTwo(int n) { return n &gt; 0 &amp;&amp; (n &amp; (n - 1)) == 0; }

// Count set bits — Brian Kernighan: loops once per SET bit, not per bit
int countBits(int n) {
    int count = 0;
    while (n != 0) { n &amp;= (n - 1); count++; }
    return count;
}
// Or just: Integer.bitCount(n)  — compiles to a single CPU instruction

// XOR: the single-number trick. a^a = 0, a^0 = a, and XOR is commutative.
int singleNumber(int[] nums) {
    int result = 0;
    for (int n : nums) result ^= n;     // every pair cancels; the loner survives
    return result;                       // O(n) time, O(1) space
}

// Swap without a temp (a party trick, not production code)
a ^= b; b ^= a; a ^= b;</code></pre>
<p><strong>Where bit manipulation really earns its place</strong>, beyond puzzle questions:</p>
<ul>
<li><strong>Bitmask DP</strong>: storing a subset of up to about 20 items as one integer, which is how the travelling salesman DP works.</li>
<li><strong>Flags and permissions</strong>: <code>READ | WRITE | DELETE</code> in one integer. Java's <code>EnumSet</code> is a bitset inside, which is why it is so fast.</li>
<li><strong>Bloom filters and bitsets</strong> for checking membership compactly at scale.</li>
<li><strong>Hash functions</strong>: <code>h ^ (h &gt;&gt;&gt; 16)</code> in <code>HashMap</code> mixes the high bits into the low bits that pick the bucket.</li>
</ul>
<p><strong>The Java catch worth mentioning:</strong> Java has no unsigned integers, so use <code>&gt;&gt;&gt;</code> (unsigned right shift) instead of <code>&gt;&gt;</code> when the sign bit should not be copied: <code>-1 &gt;&gt; 1</code> is <code>-1</code>, while <code>-1 &gt;&gt;&gt; 1</code> is <code>Integer.MAX_VALUE</code>. That difference causes real bugs in hashing and when working out midpoints.</p>`
},
{
  q: "How do you approach a problem you have never seen before?",
  level: "advanced", hot: true, tags: ["strategy", "process"],
  a: `<p>Interviewers ask unfamiliar questions on purpose, to watch <em>how</em> you work. Having a method is worth more than having memorised solutions.</p>
<ol>
<li><strong>Say it back and ask questions.</strong> Input size, types, duplicates, negative numbers, empty input, sorted or not, memory limits. The problem is usually left vague on purpose.</li>
<li><strong>Work a small example by hand.</strong> This is the most valuable step, and the one people skip. Solving n=4 on paper usually shows you the pattern, and it exposes misunderstandings before you write code.</li>
<li><strong>Give the brute force and its complexity.</strong> "I could check every pair, which is O(n²)." Now you have a working starting point, and you have shown you can work out complexity.</li>
<li><strong>Ask where the wasted work is.</strong> This is the real optimisation step:
  <ul>
  <li>Working out the same thing again and again: <strong>memoise</strong> (DP).</li>
  <li>Looking things up again and again: a <strong>hash map</strong> for O(1).</li>
  <li>Asking "is it there?" again and again on sorted data: <strong>binary search</strong>.</li>
  <li>Recalculating over a range that moves: a <strong>sliding window</strong> or <strong>prefix sums</strong>.</li>
  <li>Needing the min or max again and again: a <strong>heap</strong>.</li>
  <li>Sorting would allow a two-pointer sweep: <strong>sort first</strong>.</li>
  </ul>
</li>
<li><strong>Match it to a known pattern.</strong> Most interview problems are a variation of about a dozen patterns. Say which one you think it is, and why.</li>
<li><strong>Agree the approach before coding.</strong> "I will use a sliding window with a count map. Does that sound reasonable?" This saves twenty wasted minutes.</li>
<li><strong>Write clean code, then trace it</strong> with your example.</li>
<li><strong>Discuss complexity and edge cases</strong> without being asked.</li>
</ol>
<p><strong>When you really are stuck, say so in a useful way:</strong> "I do not see the best approach straight away. Let me start with the brute force and look for the wasted work." That says far more than silence, and interviewers will usually offer a hint once you have shown a direction.</p>
<blockquote><p><strong>The bigger point:</strong> they are hiring someone to solve problems they have not met yet. Showing a method you can repeat matters more than producing the best solution in silence.</p></blockquote>`
},
{
  q: "What are the string algorithms and problems worth knowing?",
  level: "advanced", tags: ["strings", "algorithms"],
  a: `<pre><code>// Frequency map — the workhorse for anagram and character-count problems
int[] freq = new int[26];
for (char c : s.toCharArray()) freq[c - 'a']++;      // faster than a HashMap for ASCII

// Anagram check — O(n) with counting, not O(n log n) with sorting
boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i &lt; a.length(); i++) { count[a.charAt(i)-'a']++; count[b.charAt(i)-'a']--; }
    for (int c : count) if (c != 0) return false;
    return true;
}

// Group anagrams — the sorted string (or the count signature) is the key
Map&lt;String, List&lt;String&gt;&gt; groups = new HashMap&lt;&gt;();
for (String w : words) {
    char[] chars = w.toCharArray(); Arrays.sort(chars);
    groups.computeIfAbsent(new String(chars), k -&gt; new ArrayList&lt;&gt;()).add(w);
}

// Palindrome — two pointers from the ends
boolean isPalindrome(String s) {
    int lo = 0, hi = s.length() - 1;
    while (lo &lt; hi) {
        while (lo &lt; hi &amp;&amp; !Character.isLetterOrDigit(s.charAt(lo))) lo++;
        while (lo &lt; hi &amp;&amp; !Character.isLetterOrDigit(s.charAt(hi))) hi--;
        if (Character.toLowerCase(s.charAt(lo++)) != Character.toLowerCase(s.charAt(hi--)))
            return false;
    }
    return true;
}

// Longest palindromic substring — EXPAND AROUND CENTRE, O(n^2) time, O(1) space
// (2n-1 centres: n single characters + n-1 gaps between them)</code></pre>
<p><strong>Algorithms worth naming if the problem needs them:</strong> <strong>KMP</strong> for finding a substring in O(n+m) using a prefix table (the JDK's <code>indexOf</code> uses the simple O(n·m) method). <strong>Rabin-Karp</strong> with rolling hashes for searching for several patterns at once and for plagiarism detection. And a <strong>Trie</strong> for prefix problems, autocomplete and word dictionaries.</p>
<p><strong>The Java detail that catches people:</strong> <code>String</code> cannot be changed, so joining strings in a loop is O(n²). Build with <code>StringBuilder</code> instead. And <code>s.charAt(i)</code> returns a UTF-16 code unit, not a character. Emoji and many Chinese, Japanese and Korean characters take two units, so <code>length()</code> is not the number of visible characters. Use <code>s.codePoints()</code> when you must handle real user input correctly. That answer stands out.</p>`
}
]);
