appendTopic("cicd", [
{
  q: "How do you write good commit messages and why does it matter?",
  level: "beginner", hot: true, tags: ["git", "process"],
  a: `<pre><code>feat(orders): add idempotency key support to the create endpoint

Retries from mobile clients were creating duplicate orders when the
network dropped after the request reached the server. Callers now send
an Idempotency-Key header; the first response is stored and replayed
for repeat requests with the same key and body hash.

Keys expire after 24 hours. A repeat key with a different body returns
422 rather than silently replaying the old response.

Closes #421</code></pre>
<p><strong>The structure:</strong> a short subject written as an instruction (under about 50 characters, no full stop), a blank line, then a body explaining <strong>why</strong>. The code already shows <em>what</em> changed.</p>
<p><strong>Conventional Commits</strong> add a prefix that tools can read, which makes automation possible:</p>
<pre><code>feat:     a new feature              -&gt; minor version bump
fix:      a bug fix                  -&gt; patch version bump
feat!:    or a BREAKING CHANGE footer -&gt; MAJOR version bump
docs: / test: / refactor: / chore: / perf: / ci:</code></pre>
<p>With that convention, <code>semantic-release</code> or <code>release-please</code> can work out the next version number, write the changelog and tag the release automatically. No person has to decide whether something is a minor or a patch release.</p>
<p><strong>Why it really matters:</strong> the reader is you in eighteen months, in the middle of an incident, running <code>git log -S someFunction</code> or <code>git blame</code> on a line nobody understands. "fix stuff" tells you nothing. A message that explains the reasoning tells you whether the reason still applies. Commit messages are the only documentation that is sure to stay attached to the code.</p>
<p><strong>Practical points:</strong> mention the ticket, so the discussion is one click away. Keep each commit to one change, so <code>git revert</code> and <code>git bisect</code> work. And if you squash-merge pull requests, the PR title becomes the commit message, so enforce the convention on PR titles, not just on commits.</p>`
},
{
  q: "What is semantic versioning and how do you version libraries and services?",
  level: "beginner", tags: ["versioning", "release"],
  a: `<pre><code>MAJOR.MINOR.PATCH        e.g. 2.4.1

MAJOR — incompatible API changes (consumers must act)
MINOR — new functionality, backwards compatible
PATCH — backwards-compatible bug fixes

2.4.1-rc.1        pre-release
2.4.1+build.9f2c  build metadata (ignored for precedence)</code></pre>
<p><strong>For libraries, semver is a promise</strong>: users rely on it to decide whether an upgrade is safe, and version ranges (<code>^2.4.0</code>) only work if it is kept. Breaking that promise in a minor release quietly breaks the builds of everyone who uses the library.</p>
<pre><code>&lt;!-- Consumers express tolerance through ranges --&gt;
"^2.4.0"   // &gt;=2.4.0 &lt;3.0.0  — accept minor and patch
"~2.4.0"   // &gt;=2.4.0 &lt;2.5.0  — accept patch only
"2.4.1"    // exact pin</code></pre>
<p><strong>For services you deploy, semver matters much less</strong>: nobody depends on your service's version number the way they depend on a library's. What matters there is <strong>being able to trace what is running</strong>:</p>
<pre><code>ghcr.io/acme/api:9f2c1e4                    # git SHA — exact, immutable, traceable
ghcr.io/acme/api:2026.09.06-9f2c1e4         # date + SHA — sortable and readable
ghcr.io/acme/api@sha256:...                 # digest — what production should reference</code></pre>
<p>A library is versioned for the people who <em>use</em> it, so semver's compatibility promise is the whole point. A service is versioned for the people who <em>run</em> it, so the question is "which commit is running in production right now, and can I go back to the previous one?" A git SHA answers that, and a semver number does not.</p>
<p>Show the version while the app is running (Spring Boot's <code>/actuator/info</code> with build-info), so you can answer that question from the live system instead of from a deployment log.</p>`
},
{
  q: "How do you manage dependencies and keep them up to date?",
  level: "advanced", tags: ["security", "maintenance"],
  a: `<pre><code># Automated update PRs — Renovate or Dependabot
{
  "extends": ["config:base"],
  "packageRules": [
    { "matchUpdateTypes": ["patch", "pin", "digest"],
      "automerge": true },                              // auto-merge patches that pass CI
    { "matchPackagePatterns": ["^org.springframework"],
      "groupName": "spring",                            // group related updates
      "schedule": ["before 6am on monday"] }
  ],
  "vulnerabilityAlerts": { "labels": ["security"], "automerge": true }
}</code></pre>
<pre><code># Know what you actually ship
mvn dependency:tree -Dincludes=com.fasterxml.jackson    # who pulls this in?
mvn versions:display-dependency-updates
mvn org.owasp:dependency-check-maven:check              # known CVEs
syft packages dir:. -o cyclonedx-json &gt; sbom.json       # SBOM</code></pre>
<p><strong>Why staying up to date is a security strategy, not just tidying up:</strong> most security holes that get exploited have had a fix out for months. A team that upgrades every week applies the Log4Shell patch in an afternoon. A team two years behind finds that upgrading Log4j needs a new Spring Boot, which needs Java 17, which breaks three libraries, and then spends two weeks on it under incident pressure.</p>
<p><strong>Practices that keep it manageable:</strong></p>
<ul>
<li><strong>Small, frequent updates</strong>: auto-merge patch versions that pass CI. That handles most of the volume without anyone having to look.</li>
<li><strong>Use a BOM</strong> (<code>spring-boot-dependencies</code>), so indirect dependency versions are managed together instead of picked by chance.</li>
<li><strong>Lock files</strong> (<code>package-lock.json</code>, Gradle lockfiles, Maven enforcer), so builds can be repeated exactly and an indirect version cannot change without you noticing.</li>
<li><strong>Generate an SBOM for each release</strong>: when the next critical CVE lands, "which of our services ship this library?" becomes a quick lookup instead of a week of digging.</li>
<li><strong>Fail the build on new high-severity CVEs</strong>, with a documented file of accepted risks that gives the reason and a date to look at it again.</li>
</ul>
<p>Automatic updates add noise and sometimes break things, so a strong test suite comes first. Without one, auto-merging is reckless, which is itself a good argument for the test suite.</p>`
},
{
  q: "What is the difference between build, release and deploy artifacts?",
  level: "advanced", tags: ["process", "pipeline"],
  a: `<p>Twelve-factor keeps three stages separate, and mixing them up causes a lot of deployment pain:</p>
<table>
<tr><th>Stage</th><th>Produces</th><th>Contains</th></tr>
<tr><td><strong>Build</strong></td><td>An immutable artifact</td><td>Code compiled with its dependencies: <em>no configuration</em></td></tr>
<tr><td><strong>Release</strong></td><td>Artifact + config for one environment</td><td>Uniquely identified, immutable, revertible</td></tr>
<tr><td><strong>Run</strong></td><td>Running processes</td><td>The release executing in the environment</td></tr>
</table>
<pre><code>BUILD   ghcr.io/acme/api:9f2c1e4            # built once, from one commit
   |
RELEASE 9f2c1e4 + prod-values.yaml = release v247    # a git commit in the config repo
   |
RUN     8 pods running release v247</code></pre>
<p><strong>The rule that follows: build once, deploy many times.</strong> The exact bytes tested in staging are the bytes running in production. Rebuilding for each environment means production runs something that was never tested, and "it worked in staging" stops meaning anything, because staging ran a different build.</p>
<p><strong>What this rules out in practice:</strong></p>
<ul>
<li><strong>No builds for a particular environment</strong>: no <code>mvn package -Pprod</code> producing a different jar. Configuration is supplied when the app runs.</li>
<li><strong>No tags that can move in production</strong>: deploy by digest, or at least by a fixed SHA tag. With <code>latest</code> you cannot say what is running.</li>
<li><strong>No editing config on the server</strong>: that creates a running state that no release describes, which cannot be reproduced and nobody can see.</li>
<li><strong>Releases are numbered and never changed</strong>: so rolling back means "deploy release 246", not "rebuild the old code and hope".</li>
</ul>
<p><strong>Why the release stage needs its own identity:</strong> a bad deploy is sometimes caused by the build and sometimes by the configuration. If both are versioned together as one release, you can revert one commit and know exactly what you will get. That is exactly what GitOps gives you. The history of the config repository <em>is</em> the release history.</p>`
},
{
  q: "How do you set up a preview/ephemeral environment per pull request?",
  level: "advanced", tags: ["process", "kubernetes"],
  a: `<pre><code>name: PR Preview
on:
  pull_request: { types: [opened, synchronize, reopened, closed] }

jobs:
  deploy:
    if: github.event.action != 'closed'
    steps:
      - name: Build and push
        run: docker build -t ghcr.io/acme/api:pr-\${{ github.event.number }} . &amp;&amp; docker push ...

      - name: Deploy to an isolated namespace
        run: |
          NS=pr-\${{ github.event.number }}
          kubectl create namespace $NS --dry-run=client -o yaml | kubectl apply -f -
          helm upgrade --install api ./chart -n $NS \\
            --set image.tag=pr-\${{ github.event.number }} \\
            --set ingress.host=pr-\${{ github.event.number }}.preview.acme.dev \\
            --set resources.requests.cpu=100m

      - name: Comment the URL on the PR
        run: gh pr comment \${{ github.event.number }} \\
             --body "Preview: https://pr-\${{ github.event.number }}.preview.acme.dev"

  cleanup:
    if: github.event.action == 'closed'
    steps:
      - run: kubectl delete namespace pr-\${{ github.event.number }} --ignore-not-found</code></pre>
<p><strong>Why this is one of the most valuable things to add to CI:</strong> reviewers stop reading a diff and start using the feature. Designers, product owners and QA can see the real behaviour without checking out a branch or booking a shared staging environment. It also removes the queue for staging completely, because every PR gets its own.</p>
<p><strong>The details that make it work:</strong></p>
<ul>
<li><strong>Clean up automatically when the PR closes</strong>: without it, forgotten namespaces pile up and the cost is real. Add a sweeper that removes previews for PRs left open for weeks.</li>
<li><strong>Small resource requests</strong>: a preview does not need production-sized resources.</li>
<li><strong>A data plan</strong>: a throwaway database for each namespace, filled with anonymised sample data. Never point previews at production data.</li>
<li><strong>Keep them separate</strong>: one namespace per PR, with its own dependencies. Sharing a database between previews brings back the shared-staging problem.</li>
<li><strong>Wildcard DNS and TLS</strong> (<code>*.preview.acme.dev</code>), so no DNS setup is needed for each PR.</li>
</ul>
<p>It needs a Kubernetes cluster with spare room and a Helm chart with good parameters. For a small team, Vercel/Netlify-style preview deployments give the same benefit for frontends with none of the setup, which is worth mentioning as the practical option.</p>`
},
{
  q: "How do you handle CI for a team: code review, branch protection and quality gates?",
  level: "advanced", tags: ["process", "quality"],
  a: `<pre><code># Branch protection on main — the mechanism, not a policy document
- Require a pull request before merging
- Require 1-2 approving reviews (and re-request review on new commits)
- Require status checks to pass: build, test, coverage, security scan
- Require branches to be up to date before merging
- Require conversation resolution
- Require signed commits
- No force pushes, no deletions
- Include administrators           # otherwise the rule is advisory</code></pre>
<pre><code># CODEOWNERS — automatic reviewer assignment by area
/src/main/java/com/acme/payments/   @acme/payments-team
/infra/                             @acme/platform-team
/.github/workflows/                 @acme/platform-team</code></pre>
<p><strong>Quality gates worth enforcing automatically.</strong> The point is that a machine applies them the same way every time, so they never get skipped when a deadline is close:</p>
<ul>
<li>The build and all tests pass.</li>
<li><strong>Coverage must not go down</strong>: a floor, not a target, so nobody games it with useless tests.</li>
<li>No new high-severity static analysis or CVE findings (record the existing ones as a starting point).</li>
<li>No secrets found.</li>
<li>Formatting applied automatically (Spotless, Prettier), so reviews never argue about style.</li>
<li>A limit or warning on PR size: review quality falls apart beyond about 400 lines.</li>
</ul>
<p><strong>What makes review useful instead of a formality:</strong></p>
<ul>
<li><strong>Small PRs.</strong> A 900-line PR gets "LGTM", while a 200-line one gets a real look. This one thing matters more than any process rule.</li>
<li><strong>Automate everything mechanical</strong> (formatting, imports, obvious bugs), so people review the design and whether it is correct.</li>
<li><strong>Mark which comments block the merge and which are suggestions.</strong> "This will throw an NPE on an empty list" and "I'd name this differently" deserve different weight, and labelling them saves a lot of friction.</li>
<li><strong>Agree how fast reviews should happen</strong> (say, within a working day). A colleague who is blocked wastes two people's time.</li>
<li><strong>Review what tests cannot check</strong>: naming, where the boundaries between parts sit, missing edge cases, and security risks.</li>
</ul>
<p>The idea underneath: make the right way the easy way. If the pipeline formats, scans, tests and deploys automatically, doing the right thing takes no willpower.</p>`
}
]);
