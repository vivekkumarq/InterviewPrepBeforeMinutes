registerTopic("docker", [
{
  q: "What is Docker and how does a container differ from a VM?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<figure class="fig">
<svg viewBox="0 0 620 180" role="img" aria-label="Containers versus virtual machines">
  <text class="dg-t" x="150" y="16" text-anchor="middle">Virtual machines</text>
  <rect class="dg-box" x="20" y="26" width="76" height="52" rx="6"/><text class="dg-s" x="58" y="46" text-anchor="middle">App</text><text class="dg-s" x="58" y="62" text-anchor="middle">Guest OS</text>
  <rect class="dg-box" x="102" y="26" width="76" height="52" rx="6"/><text class="dg-s" x="140" y="46" text-anchor="middle">App</text><text class="dg-s" x="140" y="62" text-anchor="middle">Guest OS</text>
  <rect class="dg-box" x="184" y="26" width="76" height="52" rx="6"/><text class="dg-s" x="222" y="46" text-anchor="middle">App</text><text class="dg-s" x="222" y="62" text-anchor="middle">Guest OS</text>
  <rect class="dg-fill2" x="20" y="84" width="240" height="26" rx="5"/><text class="dg-s" x="140" y="101" text-anchor="middle">Hypervisor</text>
  <rect class="dg-box" x="20" y="116" width="240" height="24" rx="5"/><text class="dg-s" x="140" y="132" text-anchor="middle">Host OS</text>
  <rect class="dg-box" x="20" y="146" width="240" height="24" rx="5"/><text class="dg-s" x="140" y="162" text-anchor="middle">Hardware</text>
  <text class="dg-t" x="460" y="16" text-anchor="middle">Containers</text>
  <rect class="dg-fill" x="330" y="40" width="76" height="38" rx="6"/><text class="dg-s" x="368" y="63" text-anchor="middle">App</text>
  <rect class="dg-fill" x="412" y="40" width="76" height="38" rx="6"/><text class="dg-s" x="450" y="63" text-anchor="middle">App</text>
  <rect class="dg-fill" x="494" y="40" width="76" height="38" rx="6"/><text class="dg-s" x="532" y="63" text-anchor="middle">App</text>
  <rect class="dg-fill2" x="330" y="84" width="240" height="26" rx="5"/><text class="dg-s" x="450" y="101" text-anchor="middle">Container runtime</text>
  <rect class="dg-box" x="330" y="116" width="240" height="24" rx="5"/><text class="dg-s" x="450" y="132" text-anchor="middle">Host OS (shared kernel)</text>
  <rect class="dg-box" x="330" y="146" width="240" height="24" rx="5"/><text class="dg-s" x="450" y="162" text-anchor="middle">Hardware</text>
</svg>
<figcaption>Containers share the host kernel: no guest OS per workload.</figcaption>
</figure>
<table>
<tr><th></th><th>Virtual machine</th><th>Container</th></tr>
<tr><td>Isolation</td><td>Hardware level: full OS</td><td>Process level: namespaces + cgroups</td></tr>
<tr><td>Size</td><td>Gigabytes</td><td>Megabytes</td></tr>
<tr><td>Startup</td><td>Minutes</td><td>Milliseconds to seconds</td></tr>
<tr><td>Overhead</td><td>Significant</td><td>Near zero</td></tr>
<tr><td>Security boundary</td><td>Stronger</td><td>Weaker: a shared kernel is a shared attack surface</td></tr>
</table>
<p><strong>The Linux features underneath</strong> are worth naming, because it shows you know there is no magic. <strong>Namespaces</strong> (PID, network, mount, user, IPC, UTS) give a process its own view of the system. <strong>cgroups</strong> limit CPU, memory and I/O. And <strong>union filesystems</strong> (overlayfs) make layered images possible.</p>
<p>Docker solves "it works on my machine" by packaging the application <em>together with</em> its dependencies and runtime, so the artefact is exactly the same everywhere.</p>`
},
{
  q: "What is the difference between an image and a container?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<ul>
<li><strong>Image</strong>: a template made of layers that never changes. A read-only file system plus some settings (entrypoint, environment, exposed ports). Think of it as a class.</li>
<li><strong>Container</strong>: a running (or stopped) copy of an image, with a thin writable layer on top. Think of it as an object.</li>
</ul>
<p>One image can be behind hundreds of containers. They share the read-only layers on disk and in memory, which is why starting 50 containers from one image costs almost nothing extra.</p>
<pre><code>docker build -t myapp:1.2.0 .        # Dockerfile -&gt; image
docker run -d --name app myapp:1.2.0 # image     -&gt; container
docker ps -a                          # list containers
docker images                         # list images
docker exec -it app sh                # shell into a running container
docker logs -f app                    # follow logs
docker stop app &amp;&amp; docker rm app
docker system prune -a                # reclaim disk</code></pre>
<p><strong>The key consequence:</strong> the writable layer is thrown away with the container. Anything you want to keep (a database's data, uploaded files) must go in a <strong>volume</strong>. Containers are meant to be thrown away and replaced, and that is exactly what makes orchestration possible.</p>`
},
{
  q: "How do Docker image layers and caching work?",
  level: "advanced", hot: true, tags: ["images", "build"],
  a: `<p>Each instruction in a Dockerfile creates a layer, which is a set of file system changes. Layers are identified by their content and cached: if an instruction and everything it uses are unchanged, Docker reuses the cached layer. <strong>Once one layer changes, every layer after it is rebuilt.</strong></p>
<pre><code># BAD — any source change re-downloads all dependencies (minutes every build)
COPY . /app
RUN mvn package

# GOOD — dependencies are cached because pom.xml rarely changes
COPY pom.xml .
RUN mvn dependency:go-offline -B      # cached layer
COPY src ./src                        # only this invalidates on a code change
RUN mvn package -o -DskipTests</code></pre>
<p><strong>The ordering rule:</strong> put the instructions that change least first (base image, system packages, dependency lists), and the ones that change most (your source code) last.</p>
<p><strong>Layers only add, which surprises people:</strong> deleting a file in a later layer does not make the image smaller. The file still exists in the earlier layer and can be pulled out. Never <code>COPY</code> a secret and then <code>RUN rm</code> it, because it is still in the image history.</p>
<pre><code># Combine related commands so the cleanup happens in the SAME layer
RUN apt-get update &amp;&amp; apt-get install -y --no-install-recommends curl \\
 &amp;&amp; rm -rf /var/lib/apt/lists/*

# .dockerignore is essential — keeps target/, .git and node_modules out of the build context
target/
.git/
*.md</code></pre>
<p>Mention BuildKit (<code>DOCKER_BUILDKIT=1</code>) with <code>--mount=type=cache</code>, which keeps dependency caches between builds. That is the modern answer for fast CI builds.</p>`
},
{
  q: "What is a multi-stage build and why does it matter?",
  level: "advanced", hot: true, tags: ["images", "optimisation"],
  a: `<p>Multi-stage builds let you use a heavy toolchain to build the app, then copy only the finished artefact into a small runtime image. The build tools, source code and caches never reach production.</p>
<pre><code># ---- build stage ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

# ---- runtime stage ----
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app &amp;&amp; adduser -S app -G app     # never run as root
WORKDIR /app
COPY --from=build /build/target/*.jar app.jar     # only the jar crosses the boundary
USER app
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "app.jar"]</code></pre>
<p><strong>The difference is huge:</strong> a single-stage Maven image is about 800 MB. This one is around 200 MB, and a distroless or JRE-slim version is smaller still. Smaller images mean faster downloads, faster autoscaling, lower registry costs and far less for an attacker to work with.</p>
<p><strong>Going further:</strong> Spring Boot layered jars (<code>java -Djarmode=layertools -jar app.jar extract</code>) split the dependencies from your own classes, so a change to your code only pushes a few megabytes. <code>gcr.io/distroless/java21</code> removes the shell and package manager completely. And <code>jlink</code> or GraalVM native images shrink it even more.</p>`
},
{
  q: "CMD vs ENTRYPOINT vs RUN",
  level: "beginner", hot: true, tags: ["dockerfile"],
  a: `<ul>
<li><strong><code>RUN</code></strong>: runs at <em>build</em> time and creates a layer. Used to install packages and compile.</li>
<li><strong><code>ENTRYPOINT</code></strong>: the program the container runs. Arguments to <code>docker run</code> do not replace it.</li>
<li><strong><code>CMD</code></strong>: default arguments, or the default command if there is no ENTRYPOINT. Arguments to <code>docker run</code> <strong>replace</strong> it.</li>
</ul>
<pre><code>ENTRYPOINT ["java", "-jar", "app.jar"]
CMD ["--spring.profiles.active=prod"]

docker run myapp                                  -&gt; java -jar app.jar --spring.profiles.active=prod
docker run myapp --spring.profiles.active=dev     -&gt; java -jar app.jar --spring.profiles.active=dev</code></pre>
<p><strong>Always use the exec form</strong> (a JSON array), not the shell form:</p>
<pre><code>ENTRYPOINT ["java", "-jar", "app.jar"]    ✔ PID 1 is java — receives SIGTERM directly
ENTRYPOINT java -jar app.jar              ✘ PID 1 is /bin/sh — SIGTERM never reaches java</code></pre>
<p><strong>Why that matters:</strong> with the shell form, the JVM never gets the shutdown signal, so graceful shutdown does not run. Docker or Kubernetes then kills it after the grace period, and requests in progress are dropped on every deploy. This is a real production bug that people often miss, and a great detail to bring up.</p>`
},
{
  q: "How does Docker networking work?",
  level: "advanced", tags: ["networking"],
  a: `<table>
<tr><th>Driver</th><th>Behaviour</th></tr>
<tr><td><strong>bridge</strong> (default)</td><td>Private network on the host; containers reach each other by IP, and by <em>name</em> on a user-defined bridge</td></tr>
<tr><td><strong>host</strong></td><td>No isolation: the container uses the host's network stack directly. Fastest, no port mapping</td></tr>
<tr><td><strong>none</strong></td><td>No networking at all</td></tr>
<tr><td><strong>overlay</strong></td><td>Multi-host networking for Swarm/Kubernetes</td></tr>
<tr><td><strong>macvlan</strong></td><td>Container gets its own MAC address on the physical network</td></tr>
</table>
<pre><code># Create a user-defined bridge — gives automatic DNS by container name
docker network create app-net
docker run -d --name postgres --network app-net postgres:16
docker run -d --name api --network app-net -p 8080:8080 myapp
# Inside 'api', the host "postgres" resolves automatically. No IPs, no links.

-p 8080:8080     # hostPort:containerPort  — publish to the outside world</code></pre>
<p><strong>Two things people get wrong:</strong></p>
<ul>
<li>The <em>default</em> bridge network does not let containers find each other by name. You must create your own network to use container names. That is why <code>docker-compose</code> "just works": it creates one for you.</li>
<li><code>localhost</code> inside a container means the <em>container</em>, not the host. To reach a service on the host, use <code>host.docker.internal</code> (Docker Desktop) or the gateway IP.</li>
</ul>`
},
{
  q: "What are volumes and how do you persist data?",
  level: "beginner", hot: true, tags: ["storage"],
  a: `<p>A container's writable layer is destroyed along with the container, so data you want to keep must live outside it.</p>
<table>
<tr><th>Type</th><th>Syntax</th><th>Use for</th></tr>
<tr><td><strong>Named volume</strong></td><td><code>-v pgdata:/var/lib/postgresql/data</code></td><td>Production data: Docker-managed, portable, backupable</td></tr>
<tr><td><strong>Bind mount</strong></td><td><code>-v $(pwd)/src:/app/src</code></td><td>Development: live code reload from the host</td></tr>
<tr><td><strong>tmpfs</strong></td><td><code>--tmpfs /tmp</code></td><td>Sensitive scratch data: memory only, never written to disk</td></tr>
</table>
<pre><code>docker volume create pgdata
docker run -d -v pgdata:/var/lib/postgresql/data postgres:16
docker volume ls
docker volume inspect pgdata

# Backup a named volume
docker run --rm -v pgdata:/data -v $(pwd):/backup alpine \\
  tar czf /backup/pgdata.tar.gz -C /data .</code></pre>
<p><strong>Named volumes vs bind mounts:</strong> named volumes are managed by Docker, work the same on Linux, Mac and Windows, can use volume drivers (NFS, cloud storage), and are the right choice for data. Bind mounts depend on paths and permissions on the host: great for development, fragile in production.</p>
<p><strong>The bigger principle:</strong> containers should be <em>stateless</em>. In Kubernetes, workloads with state need a <code>StatefulSet</code> with <code>PersistentVolumeClaim</code>s, and most teams use a managed database service instead of running it in a container. That is worth saying, because "would you run PostgreSQL in Docker in production?" is a common follow-up.</p>`
},
{
  q: "How do you write a production-ready Dockerfile? What are the best practices?",
  level: "advanced", hot: true, tags: ["best-practices", "production"],
  a: `<ol>
<li><strong>Use a specific base image tag</strong>, never <code>latest</code>, because builds must be repeatable. A digest is even better, because it can never change.</li>
<li><strong>Multi-stage builds</strong>: the build tools never reach the runtime image.</li>
<li><strong>A small base</strong>: <code>-jre-alpine</code>, <code>-slim</code> or distroless. Fewer packages means fewer CVEs.</li>
<li><strong>Run as a non-root user.</strong> An attacker breaking out of a container as root is far worse than as an ordinary user.</li>
<li><strong>Order instructions by how often they change</strong>, so the cache works well.</li>
<li><strong>Use <code>.dockerignore</code></strong>: it keeps the build context small and keeps secrets out.</li>
<li><strong>One process per container</strong>: let the orchestrator handle putting things together and restarting them.</li>
<li><strong>Never build secrets into the image</strong>: not in <code>ENV</code> and not in <code>ARG</code> (both show up in <code>docker history</code>). Provide them at runtime, or use BuildKit secret mounts.</li>
<li><strong>Exec-form ENTRYPOINT</strong>, so signals reach the process.</li>
<li><strong>Add a HEALTHCHECK</strong> and labels (version, commit SHA, source repo), so you can trace what is running.</li>
<li><strong>Scan images</strong> in CI (Trivy, Grype or Snyk) and fail the build on high-severity CVEs.</li>
<li><strong>Pin dependency versions</strong> inside the image too, not just the base image.</li>
</ol>
<pre><code>FROM eclipse-temurin:21.0.4_7-jre-alpine
LABEL org.opencontainers.image.source="https://github.com/acme/api" \\
      org.opencontainers.image.revision="\${GIT_SHA}"
RUN addgroup -S app &amp;&amp; adduser -S app -G app
USER app
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java","-jar","/app/app.jar"]</code></pre>`
},
{
  q: "What is Docker Compose and when do you use it?",
  level: "beginner", tags: ["compose"],
  a: `<p>Compose describes an app made of several containers in one YAML file, and runs it with a single command. It creates a network, starts things in the right order, and lets every service find the others by name.</p>
<pre><code>services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: orders
      POSTGRES_PASSWORD: \${DB_PASSWORD:?required}
    volumes: [ pgdata:/var/lib/postgresql/data ]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10

  kafka:
    image: confluentinc/cp-kafka:7.6.0
    environment: { KAFKA_PROCESS_ROLES: broker,controller }

  api:
    build: .
    ports: [ "8080:8080" ]
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/orders
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:9092
    depends_on:
      postgres: { condition: service_healthy }   # wait for READY, not just started

volumes:
  pgdata:</code></pre>
<pre><code>docker compose up -d --build
docker compose logs -f api
docker compose down -v          # -v also removes volumes</code></pre>
<p><strong>Where it fits:</strong> local development, integration testing in CI, and demos. <strong>Where it does not:</strong> production at scale. It cannot spread containers across several machines, has no rolling updates, does not restart failed things across hosts, and does not autoscale. That is what Kubernetes is for.</p>
<p><strong>The detail worth raising:</strong> <code>depends_on</code> on its own only waits for the container to <em>start</em>, not to be ready. Combine it with a healthcheck and <code>condition: service_healthy</code>, or your app starts before the database accepts connections. That is a very common cause of flaky CI.</p>`
},
{
  q: "How do you debug a container that keeps crashing?",
  level: "advanced", hot: true, tags: ["debugging", "production"],
  a: `<ol>
<li><strong>Read the logs first</strong>: <code>docker logs --tail 200 &lt;container&gt;</code>, and <code>docker logs --previous</code> (or <code>kubectl logs --previous</code>) for the copy that crashed, which is the one with the answer.</li>
<li><strong>Check the exit code</strong>: <code>docker inspect &lt;c&gt; --format '{{.State.ExitCode}} {{.State.OOMKilled}}'</code>.
  <ul>
  <li><code>0</code>: the process finished normally, which means your command does not keep running.</li>
  <li><code>1</code> / <code>2</code>: an application error.</li>
  <li><code>125</code>: Docker itself failed. <code>126</code>: the file cannot be run. <code>127</code>: command not found (often a missing shell in a slim image).</li>
  <li><code>137</code>: SIGKILL, almost always <strong>killed for using too much memory</strong>. Check for <code>OOMKilled: true</code>.</li>
  <li><code>143</code>: SIGTERM, a normal stop.</li>
  </ul>
</li>
<li><strong>Override the entrypoint to look around</strong>: <code>docker run -it --entrypoint sh myimage</code> lets you look at the file system, check the jar is where you think it is, and run the command by hand.</li>
<li><strong>Check the configuration</strong>: <code>docker inspect</code> shows environment variables, mounts and the command. A mistyped environment variable is a common cause.</li>
<li><strong>Check resources</strong>: <code>docker stats</code>. For a JVM, <code>137</code> usually means the heap plus native memory went over the container's limit. Set <code>-XX:MaxRAMPercentage</code> and leave some room spare.</li>
<li><strong>Check the health check</strong>: a probe pointing at the wrong path or port makes a perfectly healthy app restart forever.</li>
<li><strong>Check permissions</strong>: running as non-root and writing to a folder owned by root is a classic.</li>
</ol>
<p>Presenting the answer as a decision tree, from exit code to cause, is what makes it a strong response.</p>`
},
{
  q: "How do you make Docker images secure?",
  level: "advanced", tags: ["security"],
  a: `<ol>
<li><strong>A small base image</strong>: distroless or Alpine. Every package you do not ship is a CVE you do not have.</li>
<li><strong>A non-root user</strong>, and drop capabilities: <code>--cap-drop=ALL --security-opt=no-new-privileges</code>.</li>
<li><strong>A read-only root file system</strong>: <code>--read-only</code> with a <code>tmpfs</code> for <code>/tmp</code>. This stops an attacker from writing tools into the container.</li>
<li><strong>Scan all the time</strong>: Trivy or Grype in CI <em>and</em> on the registry, because new CVEs turn up in images you have already shipped.</li>
<li><strong>Never build secrets in</strong>: <code>ENV</code> and <code>ARG</code> show up in <code>docker history</code>. Provide them at runtime, use BuildKit <code>--mount=type=secret</code>, or use a secret manager.</li>
<li><strong>Pin base images by digest</strong>: <code>FROM alpine@sha256:...</code>, so a tag that gets changed cannot change what you build.</li>
<li><strong>Sign and verify images</strong>: Cosign/Sigstore, with an admission policy that rejects unsigned images.</li>
<li><strong>Generate an SBOM</strong>, so you can answer "are we affected by this CVE?" in minutes instead of days.</li>
<li><strong>Never mount the Docker socket</strong> into a container. It is the same as giving away root on the host.</li>
<li><strong>Set resource limits</strong>: a container with no limits can starve everything else on the machine.</li>
</ol>
<pre><code>docker run --read-only --tmpfs /tmp \\
  --cap-drop=ALL --security-opt=no-new-privileges \\
  --memory=512m --cpus=1 --user 10001:10001 myapp:1.2.0

trivy image --severity HIGH,CRITICAL --exit-code 1 myapp:1.2.0</code></pre>
<p>A container keeps processes apart, but it is not a security wall. For code you do not trust, you need gVisor, Kata Containers or a VM.</p>`
},
{
  q: "How do you run a Spring Boot application in Docker efficiently?",
  level: "advanced", hot: true, tags: ["spring", "jvm"],
  a: `<pre><code># Layered jar: dependencies change rarely, code changes often
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY target/*.jar app.jar
RUN java -Djarmode=layertools -jar app.jar extract

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app &amp;&amp; adduser -S app -G app
WORKDIR /app
COPY --from=build /app/dependencies/          ./
COPY --from=build /app/spring-boot-loader/    ./
COPY --from=build /app/snapshot-dependencies/ ./
COPY --from=build /app/application/           ./     &lt;-- only this layer changes per commit
USER app
ENTRYPOINT ["java","org.springframework.boot.loader.launch.JarLauncher"]</code></pre>
<pre><code># JVM settings that matter in a container
JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0 \\
                   -XX:+ExitOnOutOfMemoryError \\
                   -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp \\
                   -Djava.security.egd=file:/dev/./urandom"</code></pre>
<pre><code>server.shutdown: graceful                              # finish in-flight requests
spring.lifecycle.timeout-per-shutdown-phase: 30s
management.endpoint.health.probes.enabled: true        # /health/liveness, /health/readiness</code></pre>
<p><strong>The points that matter:</strong></p>
<ul>
<li><strong>Never set a fixed <code>-Xmx</code></strong>: use <code>MaxRAMPercentage</code>, so the same image works with any container limit. Modern JVMs know they are in a container and read the cgroup limit.</li>
<li><strong>Leave about 25% spare</strong> for metaspace, thread stacks, code cache and direct buffers. Forgetting this causes the mysterious exit code 137 when the heap looks fine.</li>
<li><strong>Graceful shutdown plus an exec-form entrypoint</strong>, so SIGTERM reaches the JVM and rolling deploys do not drop any requests.</li>
<li>Alternatives worth naming: Spring Boot's <code>bootBuildImage</code> (Cloud Native Buildpacks, with no Dockerfile at all), and GraalVM native images for startup under 100 ms in serverless setups.</li>
</ul>`
},
{
  q: "What is a container registry and how do you manage image tags?",
  level: "beginner", tags: ["registry", "cicd"],
  a: `<p>A registry stores images and hands them out: Docker Hub, GitHub Container Registry, AWS ECR, Google Artifact Registry, or a self-hosted Harbor or Nexus.</p>
<pre><code>docker login ghcr.io
docker build -t ghcr.io/acme/api:1.4.2 .
docker push ghcr.io/acme/api:1.4.2
docker pull ghcr.io/acme/api@sha256:9f2c...    # immutable, by digest</code></pre>
<p><strong>How to tag:</strong></p>
<ul>
<li><strong>Never deploy <code>latest</code>.</strong> It can change, so you cannot tell what is running, and rolling back has no clear meaning.</li>
<li><strong>Tag with the git SHA</strong>, like <code>api:9f2c1e4</code>, so you can trace a running pod back to the exact commit.</li>
<li><strong>Add a version number</strong> for releases, <code>api:1.4.2</code>, plus moving <code>1.4</code> and <code>1</code> tags if users want them.</li>
<li><strong>Deploy by digest</strong> in production, so nothing can change under you. A tag can be pointed at another image, but a digest cannot.</li>
<li><strong>Set retention rules</strong>: untagged and old images cost real money in ECR and GCR.</li>
</ul>
<p><strong>Also worth mentioning:</strong> logging in to the registry from Kubernetes with <code>imagePullSecrets</code>, signing images with admission rules so only signed images run, and a pull-through cache or a copy in each region, to make downloads faster and cut network costs during a big rollout.</p>`
}
]);
