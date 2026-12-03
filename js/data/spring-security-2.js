appendTopic("spring-security", [
{
  q: "How do you implement refresh tokens with rotation?",
  level: "advanced", hot: true, tags: ["jwt", "tokens"],
  a: `<p>A short-lived access token limits the damage if it leaks; a long-lived refresh token keeps users logged in. <strong>Rotation</strong> makes theft something you can detect.</p>
<pre><code>@Service
public class TokenService {

    public TokenPair login(String username, String password) {
        var user = authenticate(username, password);
        return issue(user, UUID.randomUUID());          // new token family
    }

    @Transactional
    public TokenPair refresh(String presentedToken) {
        var stored = refreshRepo.findByHash(sha256(presentedToken))   // store the HASH only
                .orElseThrow(() -&gt; new InvalidTokenException());

        if (stored.revoked()) {
            // A revoked token was replayed -> it was stolen. Kill the whole family.
            refreshRepo.revokeFamily(stored.familyId());
            log.warn("refresh token reuse detected for user {}", stored.userId());
            throw new TokenTheftException();
        }
        if (stored.expiresAt().isBefore(Instant.now())) throw new InvalidTokenException();

        stored.revoke();                                 // one-time use
        return issue(stored.user(), stored.familyId());  // new pair, same family
    }

    private TokenPair issue(User u, UUID family) {
        String access  = jwt.sign(u, Duration.ofMinutes(15));
        String refresh = secureRandom();                  // opaque, NOT a JWT
        refreshRepo.save(new RefreshToken(sha256(refresh), u.id(), family,
                                          Instant.now().plus(Duration.ofDays(7))));
        return new TokenPair(access, refresh);
    }
}</code></pre>
<p><strong>Detecting reuse is the heart of the answer:</strong> because each refresh token can only be used once, seeing one that has already been used means either the real client replayed it, or an attacker stole it. You cannot tell which, so you revoke the whole family and make the user log in again. That is the safe choice.</p>
<p><strong>Other details worth stating:</strong> store only a hash of the refresh token, so a database leak cannot be used straight away; make refresh tokens opaque random strings instead of JWTs (being self-contained brings no benefit here, and you need server-side state anyway); send them in an <code>HttpOnly; Secure; SameSite=Strict</code> cookie limited to the refresh endpoint; and handle a client refreshing twice at the same moment (a short grace window, or a lock so only one refresh runs), so several open tabs do not set off false theft alarms.</p>`
},
{
  q: "What is the difference between authentication providers, UserDetailsService and AuthenticationManager?",
  level: "advanced", tags: ["internals"],
  a: `<p>The chain of steps from credentials to a logged-in user:</p>
<pre><code>Filter (e.g. UsernamePasswordAuthenticationFilter)
   -&gt; builds an unauthenticated Authentication token
   -&gt; AuthenticationManager (usually ProviderManager)
        -&gt; loops over AuthenticationProviders, asking supports(tokenClass)
             -&gt; DaoAuthenticationProvider
                  -&gt; UserDetailsService.loadUserByUsername()
                  -&gt; PasswordEncoder.matches()
   -&gt; returns an authenticated Authentication
   -&gt; SecurityContextHolder.getContext().setAuthentication(...)</code></pre>
<pre><code>@Service
public class JpaUserDetailsService implements UserDetailsService {
    public UserDetails loadUserByUsername(String username) {
        User u = repo.findByUsernameWithRoles(username)     // fetch join — avoid N+1
                .orElseThrow(() -&gt; new UsernameNotFoundException(username));
        return org.springframework.security.core.userdetails.User
                .withUsername(u.getUsername())
                .password(u.getPasswordHash())
                .authorities(authoritiesOf(u))
                .accountLocked(u.isLocked())
                .disabled(!u.isEnabled())
                .build();
    }
}

// A custom provider for a non-password mechanism (API key, LDAP, OTP)
@Component
public class ApiKeyAuthenticationProvider implements AuthenticationProvider {
    public Authentication authenticate(Authentication a) {
        var key = (String) a.getCredentials();
        return apiKeyRepo.findActive(sha256(key))
                .map(k -&gt; new ApiKeyAuthenticationToken(k.clientId(), k.authorities()))
                .orElseThrow(() -&gt; new BadCredentialsException("invalid API key"));
    }
    public boolean supports(Class&lt;?&gt; type) { return ApiKeyAuthenticationToken.class.isAssignableFrom(type); }
}</code></pre>
<p><strong>The security detail interviewers look for:</strong> <code>UsernameNotFoundException</code> is turned into <code>BadCredentialsException</code> on purpose, so the response cannot tell "no such user" apart from "wrong password". Otherwise the login endpoint lets attackers find out which usernames exist. For the same reason, still run the password encoder when the user does not exist, or the difference in timing gives away the same information.</p>`
},
{
  q: "How do you prevent common attacks: brute force, session fixation, clickjacking?",
  level: "advanced", hot: true, tags: ["security", "production"],
  a: `<pre><code>@Bean
SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http
        .headers(h -&gt; h
            .frameOptions(f -&gt; f.deny())                       // clickjacking
            .contentSecurityPolicy(c -&gt; c.policyDirectives(
                "default-src 'self'; frame-ancestors 'none'; object-src 'none'"))
            .httpStrictTransportSecurity(s -&gt; s
                .includeSubDomains(true).maxAgeInSeconds(31536000))
            .referrerPolicy(r -&gt; r.policy(SAME_ORIGIN)))
        .sessionManagement(s -&gt; s
            .sessionFixation(SessionFixationConfigurer::newSession)   // rotate ID on login
            .maximumSessions(1).maxSessionsPreventsLogin(false))
        .build();
}</code></pre>
<table>
<tr><th>Attack</th><th>Defence</th></tr>
<tr><td><strong>Brute force / credential stuffing</strong></td><td>Rate limit per IP <em>and</em> per account, exponential lockout after N failures, CAPTCHA after a threshold, MFA, and check passwords against the Have I Been Pwned list</td></tr>
<tr><td><strong>Session fixation</strong></td><td>Rotate the session ID on authentication: Spring Security does this by default; do not disable it</td></tr>
<tr><td><strong>Clickjacking</strong></td><td><code>X-Frame-Options: DENY</code> plus CSP <code>frame-ancestors 'none'</code></td></tr>
<tr><td><strong>User enumeration</strong></td><td>Identical response and timing for unknown user vs wrong password; same for password reset ("if that address exists we sent a link")</td></tr>
<tr><td><strong>Timing attacks</strong></td><td>Constant-time comparison (<code>MessageDigest.isEqual</code>) for tokens and signatures, never <code>String.equals</code></td></tr>
<tr><td><strong>Open redirect</strong></td><td>Validate <code>returnUrl</code> against an allowlist; never redirect to arbitrary user input</td></tr>
<tr><td><strong>Insecure cookies</strong></td><td><code>HttpOnly; Secure; SameSite=Strict</code></td></tr>
</table>
<p><strong>Locking accounts has a trade-off worth saying out loud:</strong> a simple "lock after 5 failures" becomes a way to attack your own users, since an attacker can lock any account just by guessing wrong. Prefer growing delays, throttling per IP, and extra challenges when something looks risky, over hard locks. And always log login failures with enough context to spot an attack spread across many machines.</p>`
},
{
  q: "How does Spring Security handle password encoding and migration between algorithms?",
  level: "advanced", tags: ["passwords"],
  a: `<pre><code>@Bean
PasswordEncoder passwordEncoder() {
    // DelegatingPasswordEncoder — stores the algorithm as a prefix in the hash
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
}
// Stored value looks like:  {bcrypt}$2a$10$N9qo8uLOickgx2ZMRZoMy...
//                           {argon2}$argon2id$v=19$m=16384,t=2,p=1$...</code></pre>
<p><strong>Why the prefix matters:</strong> it lets one application check hashes made by <em>different</em> algorithms at the same time. That is what makes a migration possible without forcing every user to reset their password.</p>
<pre><code>@Bean
PasswordEncoder passwordEncoder() {
    String idForEncode = "argon2";                    // new passwords use Argon2
    Map&lt;String, PasswordEncoder&gt; encoders = Map.of(
        "argon2", Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8(),
        "bcrypt", new BCryptPasswordEncoder(12),      // legacy hashes still verify
        "noop",   NoOpPasswordEncoder.getInstance()); // NEVER in production
    return new DelegatingPasswordEncoder(idForEncode, encoders);
}

// Upgrade on successful login — the standard migration technique
@EventListener
public void onLogin(AuthenticationSuccessEvent e) {
    var user = repo.findByUsername(e.getAuthentication().getName()).orElseThrow();
    if (user.getPasswordHash().startsWith("{bcrypt}")) {
        String raw = extractRawPassword(e);            // available only at this moment
        user.setPasswordHash(encoder.encode(raw));     // re-hash with the new algorithm
        repo.save(user);
    }
}</code></pre>
<p><strong>Spring Security also supports this out of the box</strong> through <code>UserDetailsPasswordService</code>, which is called automatically after a successful login when <code>encoder.upgradeEncoding(hash)</code> returns true. That is a cleaner hook than an event listener.</p>
<p><strong>Points to finish with:</strong> Argon2id is the current OWASP recommendation; bcrypt is still perfectly fine with a cost factor of around 10–12, tuned so hashing takes about 250 ms on your hardware. Never store the raw password anywhere, including logs, and never use <code>NoOpPasswordEncoder</code> outside a test.</p>`
},
{
  q: "What is the difference between authorization at the URL level and method level?",
  level: "advanced", tags: ["authorization", "design"],
  a: `<table>
<tr><th></th><th>URL-based (<code>authorizeHttpRequests</code>)</th><th>Method-based (<code>@PreAuthorize</code>)</th></tr>
<tr><td>Where</td><td>Filter chain, before the controller</td><td>AOP proxy around the bean</td></tr>
<tr><td>Granularity</td><td>Path + HTTP method</td><td>Any method, with arguments and return value</td></tr>
<tr><td>Sees business objects</td><td>No</td><td>Yes, <code>#order.customerId</code></td></tr>
<tr><td>Protects non-web entry points</td><td>No</td><td><strong>Yes</strong>: schedulers, Kafka consumers, other services</td></tr>
<tr><td>Cost</td><td>Cheap: rejects before controller work</td><td>Proxy indirection</td></tr>
</table>
<pre><code>// URL level — coarse gate, cheap, applies to everything on that path
.authorizeHttpRequests(a -&gt; a
    .requestMatchers("/actuator/**").hasRole("OPS")
    .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
    .anyRequest().authenticated())                 // deny by default — LAST

// Method level — fine-grained, ownership-aware
@PreAuthorize("hasAuthority('orders:read') and " +
              "@orderSecurity.isOwner(#orderId, authentication)")
public Order get(Long orderId) { ... }</code></pre>
<p><strong>Use both, as layers of defence.</strong> URL rules turn away obviously unauthorised traffic before any application code runs; method rules enforce the rules that depend on data, which the filter chain cannot see.</p>
<p><strong>The hole that method security exists to close</strong> is broken object-level authorization: <code>GET /api/orders/42</code> passes the URL check because the caller is logged in, but nothing checks that order 42 <em>belongs</em> to them. This is number one in the OWASP API Security Top 10, and the check must live where the data is: the service layer. Return <strong>404 rather than 403</strong> for another user's resource, so the API does not confirm that the ID exists.</p>`
},
{
  q: "How do you secure service-to-service communication?",
  level: "advanced", hot: true, tags: ["microservices"],
  a: `<p>Four mechanisms, usually used together:</p>
<ol>
<li><strong>OAuth2 client credentials</strong>: each service has its own identity and asks the identity provider for a token. Standard, auditable, and works across networks.
<pre><code>spring.security.oauth2.client:
  registration.billing:
    client-id: billing-service
    client-secret: \${BILLING_SECRET}
    authorization-grant-type: client_credentials
    scope: orders:read
  provider.keycloak.token-uri: https://keycloak/realms/acme/protocol/openid-connect/token

@Bean WebClient billingClient(OAuth2AuthorizedClientManager manager) {
    var oauth = new ServletOAuth2AuthorizedClientExchangeFilterFunction(manager);
    oauth.setDefaultClientRegistrationId("billing");
    return WebClient.builder().apply(oauth.oauth2Configuration()).build();
}</code></pre></li>
<li><strong>Mutual TLS (mTLS)</strong>: both sides show certificates, so identity is proven at the transport layer. A service mesh (Istio, Linkerd) can do this invisibly, with certificates rotated automatically, which is why it is the common choice inside a cluster.</li>
<li><strong>Passing the user's token along</strong>: when acting <em>for a user</em>, forward the user's token (or exchange it), so services further down can apply user-level authorization and the audit trail stays complete.</li>
<li><strong>Network policy</strong>: Kubernetes <code>NetworkPolicy</code>, so only the services that should talk to each other can even open a connection.</li>
</ol>
<p><strong>The principle to state:</strong> <strong>zero trust</strong>. The network is not a security boundary. Every service checks the caller's identity itself, instead of assuming "it came from inside the cluster, so it is fine". Otherwise one compromised pod can reach everything.</p>
<p><strong>Practical details:</strong> cache tokens until shortly before they expire, instead of fetching one for every request; pass the trace and tenant context along too; and never put one long-lived shared secret in an environment variable across many services, because that is the pattern that turns one leak into a total compromise.</p>`
},
{
  q: "What are the security considerations for a REST API's error responses and logging?",
  level: "advanced", tags: ["security", "production"],
  a: `<p><strong>Error responses leak more than people realise:</strong></p>
<pre><code>// ✘ Leaks the stack trace, framework versions, SQL, file paths, internal hostnames
{ "error": "org.postgresql.util.PSQLException: ERROR: relation \\"users\\" does not exist
            at /opt/app/OrderRepository.java:142" }

// ✔ Opaque to the client, traceable for you
{ "type": "https://api.acme.com/errors/internal",
  "title": "Internal error",
  "status": 500,
  "detail": "An unexpected error occurred.",
  "traceId": "b7d3f1a9c2e" }</code></pre>
<pre><code>@ExceptionHandler(Exception.class)
ProblemDetail unexpected(Exception ex) {
    String traceId = MDC.get("traceId");
    log.error("Unhandled error traceId={}", traceId, ex);      // FULL detail server-side
    var pd = ProblemDetail.forStatusAndDetail(INTERNAL_SERVER_ERROR,
             "An unexpected error occurred.");
    pd.setProperty("traceId", traceId);                         // correlation for support
    return pd;
}</code></pre>
<p><strong>Also turn off in production:</strong> <code>server.error.include-stacktrace=never</code> and <code>include-message=never</code>, and secure or turn off <code>/actuator/env</code>, <code>/configprops</code>, <code>/heapdump</code> and <code>/threaddump</code>: <code>/env</code> on its own will happily print your database password.</p>
<p><strong>Logging rules:</strong></p>
<ul>
<li><strong>Never log</strong> passwords, tokens, API keys, full card numbers, OTPs, session IDs, or full request bodies on login endpoints.</li>
<li>Watch out for <code>toString()</code> on entities and DTOs: Lombok's <code>@Data</code> prints every field, including the password hash.</li>
<li><strong>Do log</strong> security events: login success and failure, access denied, permission changes, and tokens being issued and revoked, with the user, IP and correlation ID.</li>
<li><strong>Mask data the same way everywhere</strong>, in the logging layer (a Logback converter or masking pattern), instead of relying on every developer to remember.</li>
<li>Think about log <strong>injection</strong>: user input containing newlines can create fake log lines. Encode or strip control characters.</li>
</ul>
<p>And remember GDPR: logs that contain personal data are covered by retention limits and deletion requests, which is another reason to log IDs instead of whole payloads.</p>`
}
]);
