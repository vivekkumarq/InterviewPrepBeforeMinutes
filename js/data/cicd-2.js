appendTopic("cicd", [
{
  q: "How do you resolve a merge conflict and what causes them?",
  level: "beginner", hot: true, tags: ["git"],
  a: `<pre><code>git merge main
# CONFLICT (content): Merge conflict in src/main/java/OrderService.java

git status                       # list conflicted files
git diff                         # see the conflict markers

# In the file:
&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD
    int timeout = 30;            # your branch
=======
    int timeout = 60;            # incoming (main)
&gt;&gt;&gt;&gt;&gt;&gt;&gt; main

# Edit to the correct result, remove ALL markers, then:
git add src/main/java/OrderService.java
git merge --continue             # or: git rebase --continue

# Escape hatches
git merge --abort                # back to before the merge
git checkout --ours   file       # keep your version entirely
git checkout --theirs file       # keep theirs entirely
git rerere                       # REuse REcorded REsolution — replays past resolutions</code></pre>
<p><strong>What really causes them:</strong> two branches changing the same lines, or one branch deleting a file the other changed. The root cause is nearly always <strong>long-lived branches</strong>. A branch that lives for three weeks drifts so far from main that merging it is like digging through old ruins.</p>
<p><strong>Prevention is the real answer:</strong> short-lived branches merged every day, small pull requests, rebasing on main often (<code>git pull --rebase</code>), and agreeing on formatting so one reformatting commit does not clash with everything. <code>git rerere</code> is really useful during a long rebase, because it remembers how you resolved a conflict and repeats it.</p>
<p><strong>Two things worth saying in an interview:</strong> during a <em>rebase</em> with conflicts, "ours" and "theirs" are the other way round compared with a merge. The rebase replays your commits on top of the other branch, so "ours" is the upstream. And after resolving, <strong>run the tests</strong>. A merge with no conflicts can still be wrong when both sides changed related logic in different files, and no merge tool can catch that.</p>`
},
{
  q: "What is trunk-based development and how do feature flags support it?",
  level: "advanced", hot: true, tags: ["process"],
  a: `<p><strong>Trunk-based development:</strong> everyone commits to main at least once a day, branches live for hours instead of weeks, and main is always ready to release. Of all branching models, it is the one most closely linked to strong DORA results.</p>
<p><strong>The obvious objection is "how do you merge unfinished work?", and the answer is feature flags:</strong></p>
<pre><code>@Service
@RequiredArgsConstructor
public class CheckoutService {
    private final FeatureFlags flags;

    public Receipt checkout(Order order) {
        if (flags.isEnabled("new-pricing-engine", order.customerId())) {
            return newPricingEngine.price(order);      // merged, deployed, off for most users
        }
        return legacyPricing.price(order);
    }
}</code></pre>
<p><strong>What this separates:</strong> <em>deployment</em> (the code reaches production) from <em>release</em> (users see the new behaviour). You can merge unfinished work safely, switch it on for your own staff first, then 1% of users, then everyone, and switch it off in seconds without a rollback if the metrics get worse. That off switch is often worth more than the gradual rollout.</p>
<p><strong>Techniques that make trunk-based development work for bigger changes:</strong></p>
<ul>
<li><strong>Branch by abstraction</strong>: put an interface in front of the old code, add the new code behind it, move the callers over bit by bit, then delete the old code. Every step can be merged.</li>
<li><strong>Expand and contract</strong> for database and API changes.</li>
<li><strong>Dark launching</strong>: run the new code in production without using its result, and compare it with the old code to check it is correct at real scale.</li>
</ul>
<p>Flags are technical debt with an expiry date. Every flag doubles the number of code paths to test, and a codebase with 200 forgotten flags cannot be maintained. Give each flag an owner and a removal date, track how old flags are, and make removing the flag part of being "done". Tools: Unleash, Flagsmith, LaunchDarkly, or a simple database table for a small team.</p>`
},
{
  q: "How do you structure a monorepo pipeline?",
  level: "advanced", tags: ["pipeline", "monorepo"],
  a: `<p>The main problem: a simple monorepo pipeline builds and tests <em>everything</em> on every commit, so a README change takes forty minutes. The solution is <strong>working out which projects a change affects</strong>.</p>
<pre><code># GitHub Actions — path filters decide which jobs run
jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      order-service: \${{ steps.filter.outputs.order-service }}
      shared-lib:    \${{ steps.filter.outputs.shared-lib }}
    steps:
      - uses: dorny/paths-filter@v3
        id: filter
        with:
          filters: |
            order-service:
              - 'services/order-service/**'
              - 'libs/shared/**'          # a shared lib change affects its consumers
            shared-lib:
              - 'libs/shared/**'

  build-order-service:
    needs: changes
    if: needs.changes.outputs.order-service == 'true'
    runs-on: ubuntu-latest
    steps: [ ... ]</code></pre>
<p><strong>Going beyond path filters</strong>, build tools that understand how projects depend on each other do this properly: Nx, Bazel, Gradle with build caching, or Turborepo. They work out exactly which projects a change affects, and cache task results, so projects that did not change are not rebuilt at all.</p>
<pre><code>nx affected --target=test --base=origin/main      # only what actually changed
./gradlew build --build-cache                      # reuse outputs across machines</code></pre>
<table>
<tr><th>Monorepo</th><th>Polyrepo</th></tr>
<tr><td>Atomic cross-service changes in one PR</td><td>Coordinated PRs across repos</td></tr>
<tr><td>One version of shared libraries: no dependency hell</td><td>Independent versioning and release cadence</td></tr>
<tr><td>Easy large-scale refactoring</td><td>Refactors span repos</td></tr>
<tr><td>Needs tooling to stay fast</td><td>Simple, fast CI by default</td></tr>
<tr><td>Access control is coarse</td><td>Per-repo permissions</td></tr>
</table>
<p>A monorepo is excellent when services share code and change together, and it makes "update the shared DTO and every user of it in one commit" easy. But it <em>needs</em> investment in build tools and CODEOWNERS. Without detecting affected projects and caching, working in the repo gets worse as it grows. Decide based on whether your team is ready to look after that tooling.</p>`
},
{
  q: "How do you implement automated rollback and progressive delivery?",
  level: "advanced", hot: true, tags: ["deployment", "production"],
  a: `<pre><code># Argo Rollouts — canary with automated analysis and rollback
kind: Rollout
spec:
  strategy:
    canary:
      canaryService: api-canary
      stableService: api-stable
      steps:
        - setWeight: 5
        - pause: { duration: 5m }
        - analysis:
            templates: [{ templateName: success-rate }, { templateName: latency }]
        - setWeight: 25
        - pause: { duration: 10m }
        - setWeight: 50
        - pause: { duration: 10m }
---
kind: AnalysisTemplate
metadata: { name: success-rate }
spec:
  metrics:
    - name: success-rate
      interval: 1m
      count: 5
      successCondition: result[0] &gt;= 0.99
      failureLimit: 2                       # 2 failures -&gt; automatic rollback
      provider:
        prometheus:
          address: http://prometheus:9090
          query: |
            sum(rate(http_server_requests_seconds_count{app="api",status!~"5..",version="canary"}[2m]))
            /
            sum(rate(http_server_requests_seconds_count{app="api",version="canary"}[2m]))</code></pre>
<p><strong>What makes automatic rollback really work, and where teams get it wrong:</strong></p>
<ul>
<li><strong>Compare the canary with the stable version, not with a fixed number.</strong> A 0.5% error rate might be normal for your service. What matters is whether the canary is <em>worse than the current version right now</em>. Fixed thresholds cause pointless rollbacks during unrelated incidents.</li>
<li><strong>Give it enough traffic and time.</strong> At 5% of low traffic, five minutes may give too few requests for the numbers to mean anything. Match how long you wait to how many requests you get.</li>
<li><strong>Measure what users feel</strong> (error rate and p99 latency), not CPU.</li>
<li><strong>Rolling back must be safe.</strong> This is the condition people forget: an automatic rollback only works if version N−1 still runs against the current database schema. That is why migrations that work with the old version are a must for gradual delivery, not an optional extra.</li>
</ul>
<p><strong>Layers of safety net:</strong> feature flags to switch behaviour off instantly (seconds, no deploy), automatic canary rollback for bad releases (minutes), and <code>kubectl rollout undo</code> as the manual way out. Each one covers failures at a different speed.</p>`
},
{
  q: "How do you manage environments and configuration promotion?",
  level: "advanced", tags: ["process", "configuration"],
  a: `<p><strong>The core rule: build once, and promote the same artefact.</strong> Rebuilding for each environment means production runs a build that was never tested.</p>
<pre><code>Build (once)          -&gt;  image: ghcr.io/acme/api:9f2c1e4
   |
   +-- deploy to dev      (config: dev values)      -&gt; smoke tests
   +-- deploy to staging  (config: staging values)  -&gt; integration + contract tests
   +-- deploy to prod     (config: prod values)     -&gt; canary + monitoring
        ^ same immutable image digest throughout</code></pre>
<pre><code># Kustomize overlays — configuration differs, the image does not
base/
  deployment.yaml                 # image tag is a placeholder
overlays/
  dev/     { replicas: 1, resources: small,  LOG_LEVEL: DEBUG }
  staging/ { replicas: 2, resources: medium, LOG_LEVEL: INFO  }
  prod/    { replicas: 8, resources: large,  LOG_LEVEL: WARN, HPA enabled }</code></pre>
<p><strong>Promotion with GitOps</strong> is a commit to the config repository, which gives you a history of changes, a review, and rollback with <code>git revert</code>:</p>
<pre><code># CI, after tests pass on staging
yq -i '.image.tag = "9f2c1e4"' overlays/prod/kustomization.yaml
git commit -m "promote api 9f2c1e4 to prod" &amp;&amp; git push
# Argo CD sees the commit and syncs the cluster</code></pre>
<p><strong>Practices worth mentioning:</strong></p>
<ul>
<li><strong>Environments should only differ in configuration and size</strong>, never in code or in which features exist. "It works in staging" only means something if staging really looks like production.</li>
<li><strong>Secrets never live in the config repo</strong>: point to an external store, and commit only the pointer.</li>
<li><strong>Deploy by image digest in production</strong>, not by tag. A tag can be moved to another image, but a digest cannot.</li>
<li><strong>Short-lived preview environments for each pull request</strong> are the most valuable addition for many teams: reviewers get a running copy instead of just reading a diff.</li>
<li><strong>Require approval before production</strong> (GitHub environments, GitLab manual jobs), and record who approved what.</li>
</ul>`
},
{
  q: "What is DevSecOps and how do you shift security left?",
  level: "advanced", tags: ["security", "pipeline"],
  a: `<p>Shifting left means finding security problems when they are cheap to fix, at commit time, instead of in a penetration test three months later.</p>
<pre><code># Pre-commit — before the code even leaves the developer's machine
- gitleaks detect --staged           # secret scanning
- spotless / formatting

# CI, in order of speed
1. Secret scanning              gitleaks, GitHub secret scanning
2. SAST (static analysis)       SonarQube, Semgrep, SpotBugs + FindSecBugs
3. Dependency scanning (SCA)    OWASP Dependency-Check, Snyk, Dependabot
4. IaC scanning                 tfsec, Checkov, kube-score
5. Container image scanning     Trivy, Grype  -- fail on HIGH/CRITICAL
6. SBOM generation              Syft -> attach to the release
7. Image signing                Cosign -> admission policy rejects unsigned images
8. DAST (running app)           OWASP ZAP against the staging deployment</code></pre>
<pre><code>- name: Scan image
  uses: aquasecurity/trivy-action@master
  with:
    image-ref: ghcr.io/acme/api:\${{ github.sha }}
    severity: HIGH,CRITICAL
    exit-code: '1'                     # FAIL the build, do not just report</code></pre>
<p><strong>What makes this useful instead of just noise:</strong></p>
<ul>
<li><strong>Fail the build on new problems, not on the old backlog.</strong> A pipeline that reports 4,000 old findings is ignored within a week. Record where things stand today and only block things that get worse.</li>
<li><strong>Fast checks first</strong>: secret scanning takes seconds. DAST takes minutes and belongs after deploying to staging.</li>
<li><strong>An SBOM is the practical payoff.</strong> When the next Log4Shell comes along, you can answer "which of our 60 services ship this library, and which version?" in minutes instead of days.</li>
<li><strong>Automate dependency updates</strong> (Dependabot/Renovate), and auto-merge patch versions that pass CI. Most security holes are fixed just by staying up to date.</li>
<li><strong>Runtime still matters</strong>: signed images checked by an admission controller, containers that do not run as root, read-only root file systems, and network policies. Shifting left does not mean dropping runtime controls.</li>
</ul>
<p><strong>The team culture point:</strong> the goal is to make the secure way the easy way (hardened base images, a ready-made pipeline template, and safe defaults in the service template), instead of relying on every developer to remember.</p>`
},
{
  q: "How do you handle flaky tests in CI?",
  level: "advanced", hot: true, tags: ["testing", "process"],
  a: `<p>A flaky test passes and fails without any change to the code. It does more harm than a test that always fails, because it teaches the team to ignore red builds, and at that point CI is no longer a safety net.</p>
<p><strong>Common causes, roughly from most to least common:</strong></p>
<ul>
<li><strong>Timing</strong>: using <code>Thread.sleep</code> to "wait for" something async. Replace it with Awaitility checking a condition.</li>
<li><strong>State shared between tests</strong>: a static field, a database row, a file, or a mocked singleton that is not reset. The sign: it passes on its own, but fails in the full suite or only in a certain order.</li>
<li><strong>Depending on test order</strong>: one test relies on another having run first.</li>
<li><strong>Real time and time zones</strong>: a test that fails at midnight, on 29 February, or in a CI region in another time zone. Inject a <code>Clock</code>.</li>
<li><strong>Randomness</strong>: random data without a fixed seed, or the order of items in a <code>Set</code>/<code>Map</code> (remember that <code>Set.of()</code> changes its order on purpose each time the JVM runs).</li>
<li><strong>Running in parallel</strong>: tests sharing a port, a container or a database schema.</li>
<li><strong>Outside services</strong>: calling a real service over the network. Fake it with WireMock.</li>
</ul>
<pre><code>// ✘ flaky
service.processAsync(order);
Thread.sleep(500);
assertThat(repo.findById(id)).isPresent();

// ✔ deterministic
service.processAsync(order);
await().atMost(10, SECONDS).untilAsserted(() -&gt;
    assertThat(repo.findById(id)).isPresent());</code></pre>
<p><strong>The process, which matters as much as the fixes:</strong></p>
<ol>
<li><strong>Spot and track them</strong>: record test results over time, so a test that fails now and then is flagged automatically instead of someone happening to notice.</li>
<li><strong>Quarantine, do not ignore</strong>: move it out of the tests that block the build, with a ticket and an owner, so the build stays trustworthy while the flaky test is fixed.</li>
<li><strong>Fix the root cause.</strong> Automatic retries hide flakiness, and sometimes hide a real race condition in the production code. That is the worst outcome, because the test was right.</li>
<li><strong>Set a rule</strong>: a flaky test that is not fixed within a sprint gets deleted. A test nobody trusts does more harm than good.</li>
</ol>
<p><strong>You could say:</strong> "A flaky test is a bug, sometimes in the test and sometimes in the code. Retrying it means choosing not to find out which."</p>`
}
]);
