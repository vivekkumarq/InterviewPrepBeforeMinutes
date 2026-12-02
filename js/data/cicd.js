registerTopic("cicd", [
{
  q: "What is CI/CD? Distinguish continuous delivery from continuous deployment",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<ul>
<li><strong>Continuous Integration</strong>: everyone merges their commits into the main branch often, and each merge is built and tested automatically. The goal is to find problems with combining code within minutes, not at the end of a sprint.</li>
<li><strong>Continuous Delivery</strong>: every change that passes the pipeline is <em>ready to release</em>. Deploying to production is a business decision, made by a person clicking a button.</li>
<li><strong>Continuous Deployment</strong>: the same, but without the button. Every green build goes to production automatically.</li>
</ul>
<p><strong>What CI really needs</strong> is what interviewers want to hear, because most teams that say they do CI do not:</p>
<ul>
<li>Commit to the main branch at least once a day, and keep branches short-lived.</li>
<li>A fast build (under about 10 minutes). People work around a slow pipeline.</li>
<li>A full set of automated tests that you trust.</li>
<li>A <strong>broken build comes first</strong>: you fix it or revert, and you do not carry on as normal.</li>
</ul>
<p>You measure the result with the four <strong>DORA metrics</strong>: how often you deploy, how long a change takes to reach production, what share of changes fail, and how long it takes to recover. Framing your answer around those shows you see CI/CD as something the business depends on, not just a YAML file.</p>`
},
{
  q: "What stages should a production CI/CD pipeline have?",
  level: "advanced", hot: true, tags: ["pipeline", "design"],
  a: `<ol>
<li><strong>Trigger</strong>: a push, pull request, tag or schedule.</li>
<li><strong>Build</strong>: compile, using a dependency cache. Stop straight away on compile errors.</li>
<li><strong>Static analysis</strong>: linting, SpotBugs, a SonarQube quality gate, and a formatting check.</li>
<li><strong>Unit tests</strong>: run in parallel, with minimum coverage levels.</li>
<li><strong>Security scanning</strong>: known holes in dependencies (OWASP Dependency-Check, Snyk), leaked secrets (gitleaks), and SAST.</li>
<li><strong>Package</strong>: build the container image, tag it with the git SHA, generate an SBOM, and sign it.</li>
<li><strong>Integration tests</strong>: against real dependencies using Testcontainers.</li>
<li><strong>Image scan</strong>: run Trivy on the built image and fail on HIGH or CRITICAL findings.</li>
<li><strong>Publish</strong>: push the image to the registry.</li>
<li><strong>Deploy to staging</strong>: automatically, then run smoke and contract tests.</li>
<li><strong>Deploy to production</strong>: canary or blue-green, rolling back automatically if the metrics get worse.</li>
<li><strong>Check after deploying</strong>: synthetic checks, watching the error rate, and a message saying what shipped.</li>
</ol>
<p><strong>Principles to mention with the list:</strong> <em>build once, deploy many times</em>. The same artefact moves through every environment and is never rebuilt for each one, or you are not testing what you ship. Fail fast by running cheap checks first. Get first feedback in under ten minutes. And keep everything as code in the repository, reviewed like application code.</p>`
},
{
  q: "Write a GitHub Actions workflow for a Spring Boot service",
  level: "advanced", hot: true, tags: ["github-actions"],
  a: `<pre><code>name: CI/CD
on:
  push: { branches: [main] }
  pull_request:

env:
  REGISTRY: ghcr.io
  IMAGE: \${{ github.repository }}

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          java-version: '21'
          distribution: 'temurin'
          cache: maven                       # caches ~/.m2 automatically

      - name: Build and test
        run: mvn -B verify                   # runs unit + integration tests

      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: test-reports, path: '**/target/surefire-reports/**' }

      - name: Dependency vulnerability scan
        run: mvn -B org.owasp:dependency-check-maven:check

  publish:
    needs: build
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions: { contents: read, packages: write, id-token: write }
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: \${{ env.REGISTRY }}
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}    # no long-lived PAT needed

      - uses: docker/build-push-action@v5
        with:
          push: true
          tags: |
            \${{ env.REGISTRY }}/\${{ env.IMAGE }}:\${{ github.sha }}
            \${{ env.REGISTRY }}/\${{ env.IMAGE }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Scan image
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: \${{ env.REGISTRY }}/\${{ env.IMAGE }}:\${{ github.sha }}
          severity: HIGH,CRITICAL
          exit-code: '1'

  deploy:
    needs: publish
    environment: production                  # enables required reviewers / approval gate
    runs-on: ubuntu-latest
    steps:
      - name: Update GitOps repo
        run: |
          # bump the image tag in the config repo; Argo CD does the actual deploy
          yq -i '.image.tag = "\${{ github.sha }}"' apps/api/values.yaml
          git commit -am "deploy api \${{ github.sha }}" &amp;&amp; git push</code></pre>
<p>Points worth pointing out: caching Maven and Docker layers is what keeps the pipeline fast. <code>GITHUB_TOKEN</code> means you do not have to store credentials. The <code>environment</code> key gives you a manual approval step. And the deploy step writes to a GitOps repo instead of holding cluster credentials itself.</p>`
},
{
  q: "What is a GitLab CI pipeline and how is it structured?",
  level: "advanced", tags: ["gitlab"],
  a: `<pre><code>stages: [build, test, package, deploy]

variables:
  MAVEN_OPTS: "-Dmaven.repo.local=.m2/repository"
  DOCKER_IMAGE: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

cache:
  key: "$CI_COMMIT_REF_SLUG"
  paths: [ .m2/repository ]

build:
  stage: build
  image: maven:3.9-eclipse-temurin-21
  script: [ "mvn -B clean compile" ]

unit-test:
  stage: test
  image: maven:3.9-eclipse-temurin-21
  script: [ "mvn -B test" ]
  artifacts:
    when: always
    reports:
      junit: target/surefire-reports/TEST-*.xml       # test results in the MR UI
      coverage_report: { coverage_format: jacoco, path: target/site/jacoco/jacoco.xml }

integration-test:
  stage: test
  services: [ postgres:16 ]                            # sidecar services for the job
  variables: { POSTGRES_PASSWORD: test }
  script: [ "mvn -B verify -Pintegration" ]

package:
  stage: package
  image: docker:24
  services: [ docker:24-dind ]
  script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
    - docker build -t $DOCKER_IMAGE .
    - docker push $DOCKER_IMAGE
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH

deploy-prod:
  stage: deploy
  environment: { name: production, url: https://api.acme.com }
  when: manual                                          # approval gate
  script: [ "kubectl set image deployment/api app=$DOCKER_IMAGE" ]
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH</code></pre>
<p><strong>GitLab ideas worth naming:</strong> <em>runners</em> (shared or self-hosted machines that run jobs). <em>Stages</em> run one after another, while jobs inside a stage run in parallel. <code>rules</code>/<code>only</code> decide when a job runs. <code>needs:</code> lets jobs start as soon as their inputs are ready, instead of waiting for the whole previous stage. <em>Environments</em> track deployments and give one-click rollback. And protected variables are only available on protected branches.</p>`
},
{
  q: "What branching strategy would you use and why?",
  level: "advanced", hot: true, tags: ["git", "process"],
  a: `<table>
<tr><th>Strategy</th><th>How</th><th>Fits</th></tr>
<tr><td><strong>Trunk-based</strong></td><td>Short-lived branches merged to main daily; feature flags hide incomplete work</td><td>Continuous deployment, mature test suites: <strong>what high-performing teams do</strong></td></tr>
<tr><td><strong>GitHub Flow</strong></td><td>main + feature branches + pull requests; deploy from main</td><td>Web services with one production version. A pragmatic default</td></tr>
<tr><td><strong>GitLab Flow</strong></td><td>GitHub Flow + environment branches (staging, production)</td><td>When deploys are gated per environment</td></tr>
<tr><td><strong>Git Flow</strong></td><td>develop, feature, release, hotfix, main</td><td>Versioned software with parallel supported releases. <strong>Overkill for a web service</strong></td></tr>
</table>
<p><strong>My answer:</strong> trunk-based development, with short-lived branches and pull requests. The reasons:</p>
<ul>
<li><strong>Long-lived branches are the problem</strong>. A branch that lives for two weeks means a painful merge and problems found late, which is exactly what CI exists to prevent.</li>
<li><strong>Feature flags separate deploying from releasing</strong>, so unfinished work can be merged safely and switched on later, for chosen groups of users.</li>
<li>Git Flow's release branches make sense when you must support version 2.3 and 3.1 at the same time. For a service where only one version is ever live, the extra ceremony gains nothing and slows everything down.</li>
</ul>
<p><strong>Practices that go with it:</strong> a protected main branch that needs reviews and green CI, squash merges for a clean history, conventional commits so changelogs and version numbers can be generated, and small PRs (under about 400 lines), because review quality falls apart beyond that.</p>`
},
{
  q: "How do you manage secrets in a CI/CD pipeline?",
  level: "advanced", hot: true, tags: ["security"],
  a: `<ol>
<li><strong>Never commit secrets.</strong> Run <code>gitleaks</code> or GitHub secret scanning as a pre-commit hook <em>and</em> in CI. Once a secret is in git history, deleting it is not enough. It must be replaced.</li>
<li><strong>Use the platform's secret store</strong>: GitHub Actions secrets, GitLab protected variables, Jenkins credentials. They are stored encrypted and hidden in logs.</li>
<li><strong>Prefer short-lived credentials to stored ones.</strong> This is today's best practice. <strong>OIDC federation</strong> lets the pipeline trade its identity token for a short-lived cloud role, so there is no long-lived cloud key that could leak at all.
<pre><code>permissions: { id-token: write }
- uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::123:role/github-deploy
    aws-region: ap-south-1        # no access keys stored anywhere</code></pre></li>
<li><strong>Keep access narrow</strong>: per environment and per repository. Production credentials should only be available to jobs running on the protected branch, after approval.</li>
<li><strong>Never pass secrets as build arguments</strong>: <code>ARG</code>/<code>ENV</code> stay in the image history. Use BuildKit <code>--mount=type=secret</code>, or provide them when the container runs.</li>
<li><strong>Replace secrets regularly and automatically</strong>. Keep the master copy in a secret manager (Vault, AWS Secrets Manager) and copy it into the cluster with the External Secrets Operator.</li>
<li><strong>Be careful with pull requests from forks</strong>: never give secrets to workflows started by code you do not trust, and be careful with <code>pull_request_target</code>, a well-known way for attackers to gain access.</li>
<li><strong>Audit</strong>: log who read which secret, and alert on unusual access.</li>
</ol>`
},
{
  q: "How do you achieve zero-downtime deployments?",
  level: "advanced", hot: true, tags: ["deployment", "production"],
  a: `<p>Six things must all be true, and interviewers are listening for the ones people forget:</p>
<ol>
<li><strong>Several copies behind a load balancer</strong>, with a rolling or blue-green strategy and <code>maxUnavailable: 0</code>.</li>
<li><strong>Accurate readiness probes</strong>, so traffic only reaches copies that can really serve it.</li>
<li><strong>Graceful shutdown</strong>: handle SIGTERM, stop taking new requests, finish the ones in progress, and close resources. Add a <code>preStop</code> sleep so the load balancer removes the pod <em>before</em> the process starts shutting down. Removing it from the endpoints takes a moment, and this race causes most of the leftover 502 errors.</li>
<li><strong>Database migrations that work with the old version</strong>: expand, then contract. Both versions of the app run at the same time, so renaming or dropping a column breaks the old one straight away.</li>
<li><strong>API and message formats that work with the old version</strong>: only add things, because consumers may still be on the old version.</li>
<li><strong>Automatic rollback</strong>: watch the error rate and latency after the deploy, and roll back automatically if they get worse. A rollback plan you have never tried is not a plan.</li>
</ol>
<pre><code>server.shutdown: graceful
spring.lifecycle.timeout-per-shutdown-phase: 30s
---
lifecycle:
  preStop: { exec: { command: ["sh","-c","sleep 5"] } }
terminationGracePeriodSeconds: 45      # must exceed the app's shutdown timeout</code></pre>
<p>Zero downtime is mostly about <em>how the app is designed</em>, not about the deployment tool. If your schema change does not work with the old version, no deployment strategy will save you. Blue-green just means both versions break at once.</p>`
},
{
  q: "What is Infrastructure as Code and why does it matter?",
  level: "advanced", tags: ["iac"],
  a: `<p>Infrastructure is described in files kept in version control and created by tools, never by clicking around in a console.</p>
<ul>
<li><strong>Declarative</strong>: Terraform, Pulumi, CloudFormation. You describe the end state you want, and the tool works out what to change.</li>
<li><strong>Imperative / configuration management</strong>: Ansible, Chef. You describe the steps.</li>
</ul>
<pre><code>resource "aws_db_instance" "orders" {
  identifier              = "orders-\${var.environment}"
  engine                  = "postgres"
  engine_version          = "16.3"
  instance_class          = var.db_instance_class
  allocated_storage       = 100
  multi_az                = var.environment == "prod"
  backup_retention_period = var.environment == "prod" ? 30 : 7
  deletion_protection     = var.environment == "prod"
  tags = { Service = "orders", ManagedBy = "terraform" }
}</code></pre>
<p><strong>Why it matters:</strong> environments can be rebuilt and are identical. Every change is reviewed in a pull request and recorded in git history. Disaster recovery becomes <code>terraform apply</code>. And you can spot when reality has drifted from the files. Clicking in a console produces infrastructure that nobody can recreate, and nobody can explain six months later.</p>
<p><strong>Practices worth mentioning:</strong> store state remotely with locking (S3 + DynamoDB), so two engineers cannot corrupt it. Keep separate state for each environment. Post the <code>terraform plan</code> output on the pull request for review. Use modules to reuse code. Use policy as code (OPA, Sentinel, tfsec) to enforce rules like "no public S3 buckets" automatically. And never change resources by hand, because the next apply will undo your change.</p>`
},
{
  q: "How do you handle database migrations in a CI/CD pipeline?",
  level: "advanced", hot: true, tags: ["database", "deployment"],
  a: `<p><strong>Rules:</strong></p>
<ol>
<li><strong>Migrations are versioned code</strong> in the same repository, reviewed like everything else. Use Flyway or Liquibase, never <code>ddl-auto=update</code>.</li>
<li><strong>Never change them once merged</strong>: checksums mean that editing a script that has already run breaks every environment that ran it. Fix things with a new migration instead.</li>
<li><strong>Always work with the old version</strong>, because during a rolling deploy the old code runs against the new schema. Expand, then contract: add a nullable column, write to both, backfill, switch reads, then drop the old one, across separate releases.</li>
<li><strong>Run migrations as their own step</strong> (a Kubernetes Job or init container that finishes before the new pods roll out), not at startup in every copy of the app, where they race each other.</li>
<li><strong>Test them</strong>: CI loads a copy of data shaped like production and runs the migration, so you find the twenty-minute table lock before production does.</li>
<li><strong>Guard against locks</strong>: set <code>lock_timeout</code> and use <code>CREATE INDEX CONCURRENTLY</code> and <code>NOT VALID</code> constraints, so a migration cannot freeze the table.</li>
<li><strong>Have a rollback plan.</strong> Most migrations cannot be undone without losing data. The real safety net is that the <em>application</em> can roll back, because the schema still supports the previous version.</li>
</ol>
<pre><code># Kubernetes migration job, run before the rollout
apiVersion: batch/v1
kind: Job
metadata: { name: migrate-{{ .Values.image.tag }} }
spec:
  backoffLimit: 1
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: flyway
          image: ghcr.io/acme/api:{{ .Values.image.tag }}
          args: ["--spring.flyway.enabled=true","--spring.main.web-application-type=none"]</code></pre>
<p>In Helm this is a <code>pre-upgrade</code> hook, and in Argo CD it is a <code>PreSync</code> hook. Mentioning that shows you have actually set it up.</p>`
},
{
  q: "What is the difference between Jenkins, GitHub Actions and GitLab CI?",
  level: "beginner", tags: ["tooling"],
  a: `<table>
<tr><th></th><th>Jenkins</th><th>GitHub Actions</th><th>GitLab CI</th></tr>
<tr><td>Hosting</td><td>Self-hosted (you operate it)</td><td>SaaS + self-hosted runners</td><td>SaaS or self-hosted</td></tr>
<tr><td>Configuration</td><td><code>Jenkinsfile</code> (Groovy DSL)</td><td>YAML in <code>.github/workflows</code></td><td><code>.gitlab-ci.yml</code></td></tr>
<tr><td>Ecosystem</td><td>~1,900 plugins: powerful and a maintenance burden</td><td>Marketplace actions</td><td>Built-in features, fewer plugins needed</td></tr>
<tr><td>Setup cost</td><td>High</td><td>Very low</td><td>Low</td></tr>
<tr><td>Strength</td><td>Extreme flexibility, on-prem, legacy integrations</td><td>Tight GitHub integration, huge ecosystem</td><td>One integrated platform: repo, CI, registry, security, deploy</td></tr>
<tr><td>Weakness</td><td>Operational overhead, plugin CVEs, snowflake configuration</td><td>Vendor lock-in, cost at scale</td><td>Smaller third-party ecosystem</td></tr>
</table>
<p>Say what you have used and what the trade-off was. For example: "We used GitLab CI because the whole platform was in one place: repository, registry, pipelines and environments, which kept the setup simple. I would pick GitHub Actions for a project hosted on GitHub, because of the marketplace and OIDC support, and Jenkins only where on-premise rules or deep links to old systems required it."</p>
<p>The underlying ideas (stages, artefacts, caching, runners, secrets, approvals) carry over between all three, and that is the more important point.</p>`
},
{
  q: "How do you make a CI pipeline fast?",
  level: "advanced", tags: ["performance", "process"],
  a: `<p>Pipeline speed multiplies everyone's productivity. A 40-minute pipeline changes how people work, and not for the better.</p>
<ol>
<li><strong>Cache dependencies</strong>: <code>~/.m2</code>, <code>node_modules</code>, Gradle caches, and Docker layers with BuildKit. Usually this is the single biggest win.</li>
<li><strong>Run things in parallel</strong>: unit tests, linting and security scans as separate jobs at the same time, not stages one after another. Split slow test suites across several runners.</li>
<li><strong>Fail fast</strong>: cheapest checks first (compile, lint, unit tests), so a typo does not wait behind a ten-minute integration suite.</li>
<li><strong>Only run what changed</strong>: path filters, and in a monorepo, tools that detect which projects a change affects (Nx, Bazel, Gradle build cache).</li>
<li><strong>Speed up the tests themselves</strong>: this is usually where the time really goes. Reuse the Spring context (do not change <code>@MockitoBean</code> in every class without reason), prefer slice tests to <code>@SpringBootTest</code>, and reuse Testcontainers instances.</li>
<li><strong>Split the pipeline</strong>: quick feedback on every push, and the heavier suite on merge to main or overnight.</li>
<li><strong>Give runners enough power</strong>: more CPU and RAM is cheaper than engineers waiting.</li>
<li><strong>Measure it</strong>: track how long the pipeline takes, and treat it getting slower as a bug.</li>
</ol>
<p>Aim for under 10 minutes to the first useful feedback, and under 15 for the whole run. Beyond that, people start bundling commits together and switching to other work, which defeats the whole point of continuous integration.</p>`
},
{
  q: "What are the essential Git commands and workflows you use?",
  level: "beginner", hot: true, tags: ["git"],
  a: `<pre><code># Inspect
git log --oneline --graph --decorate --all
git log -S "functionName"            # find commits that changed this string
git blame -L 40,60 file.java
git diff main...feature              # changes on feature since it diverged

# Fixing mistakes — know these cold
git commit --amend --no-edit         # fix the last commit (before pushing)
git reset --soft HEAD~1              # undo commit, KEEP changes staged
git reset --mixed HEAD~1             # undo commit, keep changes unstaged (default)
git reset --hard HEAD~1              # undo commit, DISCARD changes — destructive
git revert &lt;sha&gt;                     # new commit undoing an old one — safe on shared branches
git restore --staged file            # unstage
git stash push -m "wip" &amp;&amp; git stash pop
git reflog                           # the safety net — recover almost anything

# Integrating
git rebase main                      # replay your commits on top of main — linear history
git rebase -i HEAD~3                 # squash/reword before opening a PR
git merge --no-ff feature            # preserve the branch topology
git cherry-pick &lt;sha&gt;                # take one commit (hotfix backport)
git bisect start / bad / good        # binary search for the commit that broke it</code></pre>
<p><strong>Merge vs rebase, the answer they want:</strong> rebase your <em>own branch that you have not pushed yet</em> to keep history straight and easy to review. Never rebase a branch others have pulled, because rewriting shared history forces everyone to clean up. On shared branches, use <code>revert</code>, not <code>reset</code>.</p>
<p><code>git bisect</code> is worth mentioning: it does a binary search through history to find the commit that introduced a bug. It is a really powerful tool that most candidates never bring up.</p>`
},
{
  q: "How do you implement canary and blue-green deployments in practice?",
  level: "advanced", tags: ["deployment"],
  a: `<p><strong>Blue-green:</strong> two complete environments. Blue serves production while green gets the new version and is checked. Then all traffic switches over at once (DNS, the load balancer's target group, or a Service selector). Rolling back is just switching back, which takes seconds.</p>
<pre><code># Kubernetes blue-green: flip the Service selector
kind: Service
spec:
  selector:
    app: api
    version: blue          # change to 'green' to cut over instantly</code></pre>
<p><strong>Canary:</strong> send a small share of real traffic to the new version, watch the metrics, and increase the share step by step.</p>
<pre><code># Argo Rollouts — automated analysis with rollback
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: { duration: 5m }
        - analysis:                        # query Prometheus
            templates: [ { templateName: success-rate } ]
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
      successCondition: result[0] &gt;= 0.99
      failureLimit: 2                      # two failures -&gt; automatic rollback
      provider:
        prometheus:
          query: |
            sum(rate(http_requests_total{status!~"5..",app="api"}[5m]))
            / sum(rate(http_requests_total{app="api"}[5m]))</code></pre>
<table>
<tr><th></th><th>Blue-green</th><th>Canary</th></tr>
<tr><td>Risk exposure</td><td>All users at once after the switch</td><td>A small percentage first</td></tr>
<tr><td>Cost</td><td>Double infrastructure</td><td>Marginal</td></tr>
<tr><td>Rollback</td><td>Instant</td><td>Fast, and often automatic</td></tr>
<tr><td>Needs</td><td>Capacity headroom</td><td>Traffic splitting and good metrics</td></tr>
</table>
<p><strong>Both need the same thing first:</strong> the two versions must be able to run side by side safely, with a compatible schema and contracts. And canary needs metrics you really trust, because you are letting them make a production decision automatically.</p>`
},
{
  q: "What is observability in a CI/CD and production context? What would you monitor?",
  level: "advanced", tags: ["monitoring", "production"],
  a: `<p><strong>Pipeline metrics (the four DORA metrics, plus pipeline health):</strong></p>
<ul>
<li><strong>Deployment frequency</strong>: how often you ship.</li>
<li><strong>Lead time for change</strong>: from commit to production.</li>
<li><strong>Change failure rate</strong>: the share of deploys that cause an incident.</li>
<li><strong>Mean time to restore</strong>: how fast you recover.</li>
<li>Plus: how long the pipeline takes, how many tests are flaky, and how long main stays red.</li>
</ul>
<p><strong>Production metrics: RED for services, USE for resources:</strong></p>
<ul>
<li><strong>Rate</strong>: requests per second, for each endpoint.</li>
<li><strong>Errors</strong>: the error rate, split into 4xx and 5xx.</li>
<li><strong>Duration</strong>: latency percentiles. <strong>Alert on p95/p99, never on averages</strong>, because an average hides the users who are having a bad time.</li>
<li><strong>Utilisation, Saturation, Errors</strong> for CPU, memory, connection pools, queue depth and consumer lag.</li>
</ul>
<pre><code>management:
  endpoints.web.exposure.include: health,prometheus,info
  metrics.tags: { application: \${spring.application.name} }
  tracing.sampling.probability: 0.1</code></pre>
<p><strong>What to alert on:</strong> things users feel (how fast you are using up your SLO, error rate, latency), not causes like CPU. Every alert should be something you can act on, and should have a runbook. An alert nobody acts on teaches people to ignore alerts, which is worse than having none.</p>
<p><strong>Link it back to deployments:</strong> mark deploys on your dashboards, so a change in a metric lines up visibly with a release. That one habit cuts the time to diagnose incidents more than almost anything else, because "what changed?" is the first question in every incident.</p>`
}
]);
