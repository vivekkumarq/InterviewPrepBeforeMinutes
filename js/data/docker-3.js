appendTopic("docker", [
{
  q: "What is the difference between a container image manifest, layer and digest?",
  level: "advanced", tags: ["images", "registry"],
  a: `<pre><code>docker manifest inspect ghcr.io/acme/api:1.4.2
{
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": { "digest": "sha256:a1b2..." },        // image config: env, entrypoint, labels
  "layers": [
    { "digest": "sha256:c3d4...", "size": 3400000 },   // each layer is a content-addressed tar
    { "digest": "sha256:e5f6...", "size":  180000 }
  ]
}</code></pre>
<ul>
<li><strong>Layer</strong>: a compressed tar of file system changes, named by the SHA-256 of its contents. Layers are shared: ten images on the same base store that base only once.</li>
<li><strong>Manifest</strong>: a JSON document listing the config and the layers in order. This <em>is</em> the image.</li>
<li><strong>Digest</strong>: the SHA-256 of the manifest. It never changes and is unique everywhere.</li>
<li><strong>Tag</strong>: a pointer to a digest that can be moved. <code>latest</code> might point somewhere else tomorrow.</li>
<li><strong>Manifest list / index</strong>: a manifest of manifests, one per platform. That is how <code>linux/amd64</code> and <code>linux/arm64</code> live under one tag.</li>
</ul>
<pre><code># Deploy by digest in production — a tag can be repointed, a digest cannot
image: ghcr.io/acme/api@sha256:9f2c1e4d...
docker pull ghcr.io/acme/api@sha256:9f2c...</code></pre>
<p><strong>Why this matters in practice:</strong> naming things by their content is what makes layer caching and sharing work. A registry stores each layer once, however many images use it, and a pull only downloads the layers the machine does not already have. It is also why reordering Dockerfile instructions changes how the cache behaves: a layer's digest depends on its content <em>and</em> on the layer below it.</p>
<p>Multi-platform builds are worth mentioning too, since Apple Silicon made them normal. <code>docker buildx build --platform linux/amd64,linux/arm64 --push</code> produces one tag that contains both, and each machine automatically pulls the manifest for its own processor type.</p>`
},
{
  q: "How do you run databases and stateful services in Docker for development?",
  level: "beginner", tags: ["compose", "development"],
  a: `<pre><code>services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: orders
      POSTGRES_USER: app
      POSTGRES_PASSWORD: devonly
    ports: [ "5432:5432" ]
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./init:/docker-entrypoint-initdb.d      # scripts run ONCE on an empty volume
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d orders"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    command: redis-server --save "" --appendonly no     # no persistence for dev

  api:
    build: .
    depends_on:
      postgres: { condition: service_healthy }          # wait for READY, not just started
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/orders

volumes:
  pgdata:</code></pre>
<p><strong>The detail that fixes most flaky local setups:</strong> <code>depends_on</code> on its own only waits for the container to <em>start</em>, not for PostgreSQL to accept connections. Pairing it with a healthcheck and <code>condition: service_healthy</code> is what makes the app start reliably. Otherwise it races the database and fails on the first run after every <code>docker compose down</code>.</p>
<p><strong>Other practical points:</strong> the <code>docker-entrypoint-initdb.d</code> scripts only run when the data volume is <em>empty</em>, so changing them needs <code>docker compose down -v</code>. Expose the port so you can connect with a local SQL client. And turn off persistence for Redis in development, so an old cached value never causes a confusing bug.</p>
<p><strong>For production, say it plainly:</strong> a managed database service is almost always the right choice. Running PostgreSQL in a container means you own backups, point-in-time recovery, failover, storage speed and version upgrades yourself. Local development and CI (through Testcontainers) are exactly where databases in containers shine.</p>`
},
{
  q: "What are Docker health checks and restart policies?",
  level: "beginner", tags: ["production", "operations"],
  a: `<pre><code>HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \\
  CMD wget -qO- http://localhost:8080/actuator/health/liveness || exit 1</code></pre>
<table>
<tr><th>Option</th><th>Meaning</th></tr>
<tr><td><code>--interval</code></td><td>Time between checks</td></tr>
<tr><td><code>--timeout</code></td><td>A check taking longer than this counts as a failure</td></tr>
<tr><td><code>--start-period</code></td><td>Grace window during startup: failures here do not count</td></tr>
<tr><td><code>--retries</code></td><td>Consecutive failures before the container is marked <code>unhealthy</code></td></tr>
</table>
<p><code>--start-period</code> matters for JVM apps. Without it, a service that starts slowly is marked unhealthy before it has finished starting, and an orchestrator restarts it in a loop it can never get out of.</p>
<pre><code># Restart policies
docker run --restart=no              myapp   # default
docker run --restart=on-failure:5    myapp   # only on non-zero exit, max 5 attempts
docker run --restart=unless-stopped  myapp   # restart always, except after a manual stop
docker run --restart=always          myapp   # restart even after a manual stop, and on daemon start</code></pre>
<p><strong>An important difference:</strong> when a Docker health check marks a container <code>unhealthy</code>, Docker does <strong>not</strong> restart it. Plain Docker only reports the status. Swarm and orchestrators act on it. In Kubernetes you use liveness and readiness probes instead, and the Dockerfile <code>HEALTHCHECK</code> is mostly ignored.</p>
<p><strong>The design rule that applies to both:</strong> a health check must be cheap, local and not depend on anything else. Checking the database inside a liveness check means a short database hiccup marks every container unhealthy at once, and restarting them does not fix someone else's database. An incident you could have recovered from turns into an outage.</p>`
},
{
  q: "How do you handle time zones, locales and the JVM inside containers?",
  level: "advanced", tags: ["production", "jvm"],
  a: `<pre><code># Minimal images often have NO timezone database at all
FROM eclipse-temurin:21-jre-alpine
RUN apk add --no-cache tzdata          # Alpine: required for ZoneId to resolve
ENV TZ=UTC
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8</code></pre>
<p><strong>Three problems that only show up in containers:</strong></p>
<ol>
<li><strong>Missing tzdata.</strong> On Alpine, <code>ZoneId.of("Asia/Kolkata")</code> throws <code>ZoneRulesException</code> because the time zone database is not installed. The code works on a developer's machine and fails in production.</li>
<li><strong>A different default locale.</strong> A container usually has <code>POSIX</code>/<code>C</code> as its locale, so <code>String.format("%,.2f", value)</code>, <code>toUpperCase()</code> and date parsing behave differently from a developer machine set to <code>en-IN</code>. The famous case is Turkish: under <code>tr</code>, <code>"I".toLowerCase()</code> produces a dotless <code>ı</code>, which breaks case-insensitive comparisons.</li>
<li><strong>Character encoding.</strong> Without <code>LANG</code> set, <code>file.encoding</code> may not be UTF-8 on older JDKs, which garbles any non-ASCII output. Java 18 made UTF-8 the default, which removed most of this.</li>
</ol>
<pre><code>// Defensive coding — never rely on the ambient default
String.format(Locale.ROOT, "%.2f", amount);        // explicit locale for machine output
text.toLowerCase(Locale.ROOT);                      // locale-independent case folding
DateTimeFormatter.ISO_INSTANT.format(instant);      // explicit formatter

// And set them explicitly at the JVM level
-Duser.timezone=UTC -Duser.language=en -Duser.country=IN -Dfile.encoding=UTF-8</code></pre>
<p>Run every container in <strong>UTC</strong>, and store every timestamp as an <code>Instant</code>. Only convert to a user's time zone at the very end, when you show it. That removes a whole kind of bug where a report shows different numbers depending on which machine produced it.</p>`
},
{
  q: "What is Docker Swarm and how does it compare to Kubernetes?",
  level: "beginner", tags: ["orchestration"],
  a: `<table>
<tr><th></th><th>Docker Swarm</th><th>Kubernetes</th></tr>
<tr><td>Setup</td><td><code>docker swarm init</code>: minutes</td><td>Managed service, or significant effort</td></tr>
<tr><td>Learning curve</td><td>Gentle: it is Compose syntax</td><td>Steep</td></tr>
<tr><td>Autoscaling</td><td>Manual only</td><td>HPA, VPA, Cluster Autoscaler</td></tr>
<tr><td>Ecosystem</td><td>Minimal</td><td>Enormous: operators, Helm, meshes, CRDs</td></tr>
<tr><td>Self-healing</td><td>Basic restart</td><td>Rich: probes, disruption budgets, rescheduling</td></tr>
<tr><td>Industry adoption</td><td>Declining</td><td>The standard</td></tr>
</table>
<pre><code>docker swarm init
docker stack deploy -c docker-compose.yml myapp     # the same file you use locally
docker service scale myapp_api=5
docker service update --image myapp:1.4.3 myapp_api  # rolling update</code></pre>
<p><strong>The honest view:</strong> Swarm's real advantage is that it is much simpler. The same Compose file that runs on your laptop deploys to a cluster, and you can learn it in an afternoon. For a small team running a few services on a few VMs, it gives most of what they actually need.</p>
<p><strong>But the industry has decided.</strong> Kubernetes won, so the tools, the people you can hire, the documentation, the operators and the cloud integrations all point one way. Choosing Swarm today means solving problems on your own that Kubernetes already has well-known answers for.</p>
<p><strong>What I would actually recommend</strong> if Kubernetes feels like too much: a managed container platform such as AWS ECS or Fargate, Google Cloud Run, Azure Container Apps or Fly.io. These give you deployment, scaling and networking without running a control plane yourself. That is usually the right middle ground, and saying so shows you weigh the cost of running things instead of reaching for the most powerful tool by default.</p>`
},
{
  q: "How do you optimise container startup time?",
  level: "advanced", tags: ["performance"],
  a: `<p>Startup time directly affects how quickly autoscaling reacts, how long rolling deploys take, and, on platforms that scale to zero, the cold start users see.</p>
<ol>
<li><strong>Make the image smaller</strong>: downloading it is often the biggest part on a fresh machine. A 200 MB image downloads far faster than an 800 MB one, and layers already on the machine cost nothing.</li>
<li><strong>Download images ahead of time</strong>: a DaemonSet or warming the nodes, so scaling up does not start with a trip to the registry.</li>
<li><strong>Class Data Sharing</strong> for the JVM: class information prepared ahead of time and loaded directly instead of being parsed:
<pre><code>java -XX:ArchiveClassesAtExit=app.jsa -jar app.jar     # once, at build time
java -XX:SharedArchiveFile=app.jsa -jar app.jar        # typically 20-40% faster</code></pre></li>
<li><strong><code>-XX:TieredStopAtLevel=1</code></strong> for short-lived containers (jobs, CLI tools): it skips the expensive C2 compiler. It is wrong for long-running servers, which need C2's top speed.</li>
<li><strong>Trim the Spring classpath</strong>: every starter adds auto-configurations that must be checked. Measure with <code>/actuator/startup</code>.</li>
<li><strong>Delay work that is not essential</strong>: warming caches and running migrations should not hold up readiness. Let the probe control when traffic arrives.</li>
<li><strong>GraalVM native image</strong>: starts in tens of milliseconds and uses 5–10× less memory, at the cost of longer builds, reflection configuration and lower top throughput.</li>
<li><strong><code>-Djava.security.egd=file:/dev/./urandom</code></strong>: avoids waiting for randomness, which can add seconds on some machines.</li>
</ol>
<pre><code># Measure where the time actually goes before optimising
time docker run --rm myapp:1.4.2 --version
kubectl get events --field-selector involvedObject.name=api-pod   # pull vs start time</code></pre>
<p>Separate the time spent <em>downloading the image</em> from the time spent <em>starting the process</em>. They have completely different fixes, and teams often optimise the wrong one. A 40-second start is usually 30 seconds of downloading a bloated image and 10 seconds of JVM startup.</p>`
}
]);
