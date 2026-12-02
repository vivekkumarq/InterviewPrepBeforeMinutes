appendTopic("angular", [
{
  q: "What is content projection and how do ng-content, ng-template and ng-container differ?",
  level: "advanced", tags: ["components", "templates"],
  a: `<pre><code>&lt;!-- Card component template: slots for projected content --&gt;
&lt;div class="card"&gt;
  &lt;header&gt;&lt;ng-content select="[card-title]"&gt;&lt;/ng-content&gt;&lt;/header&gt;
  &lt;div class="body"&gt;&lt;ng-content&gt;&lt;/ng-content&gt;&lt;/div&gt;          &lt;!-- default slot --&gt;
  &lt;footer&gt;&lt;ng-content select="app-actions"&gt;&lt;/ng-content&gt;&lt;/footer&gt;
&lt;/div&gt;

&lt;!-- Usage --&gt;
&lt;app-card&gt;
  &lt;h2 card-title&gt;Order ORD-42&lt;/h2&gt;
  &lt;p&gt;Everything else lands in the default slot.&lt;/p&gt;
  &lt;app-actions&gt;&lt;button&gt;Cancel&lt;/button&gt;&lt;/app-actions&gt;
&lt;/app-card&gt;</code></pre>
<table>
<tr><th>Element</th><th>Purpose</th><th>Renders a DOM element?</th></tr>
<tr><td><code>&lt;ng-content&gt;</code></td><td>A projection slot, where the parent's content is placed</td><td>No</td></tr>
<tr><td><code>&lt;ng-template&gt;</code></td><td>A template that is <em>not</em> rendered until instantiated</td><td>No: inert by default</td></tr>
<tr><td><code>&lt;ng-container&gt;</code></td><td>A logical grouping element for directives</td><td>No: avoids a wrapper <code>div</code></td></tr>
</table>
<pre><code>&lt;!-- ng-container: apply structural logic without polluting the DOM --&gt;
&lt;ng-container *ngIf="order"&gt;
  &lt;td&gt;{{ order.reference }}&lt;/td&gt;      &lt;!-- a div here would break the table --&gt;
  &lt;td&gt;{{ order.total }}&lt;/td&gt;
&lt;/ng-container&gt;

&lt;!-- ng-template: reusable, parameterised, rendered on demand --&gt;
&lt;ng-template #empty&gt;&lt;p&gt;No orders yet&lt;/p&gt;&lt;/ng-template&gt;
&lt;div *ngIf="orders.length; else empty"&gt;...&lt;/div&gt;

&lt;!-- Passing a template INTO a component — the customisation escape hatch --&gt;
&lt;app-table [rowTemplate]="customRow"&gt;&lt;/app-table&gt;
&lt;ng-template #customRow let-order&gt;&lt;strong&gt;{{ order.reference }}&lt;/strong&gt;&lt;/ng-template&gt;</code></pre>
<p><strong>Why content projection matters:</strong> it lets you build components that can really be reused. Without it, a card component would need an input for every possible piece of content, and would grow a new <code>@Input</code> for every new use. With projection, whoever uses the component supplies the markup, and the component supplies the layout and behaviour.</p>
<p><strong>A point worth making about <code>ng-template</code>:</strong> <code>*ngIf</code> and <code>*ngFor</code> are shorthand that Angular expands into <code>&lt;ng-template&gt;</code>, and the asterisk is the clue. Knowing that explains why you can only put one structural directive on an element.</p>`
},
{
  q: "How do custom directives and pipes work?",
  level: "advanced", tags: ["directives", "pipes"],
  a: `<pre><code>// Attribute directive — changes appearance or behaviour of an element
@Directive({ selector: '[appAutofocus]', standalone: true })
export class AutofocusDirective implements AfterViewInit {
  private el = inject(ElementRef&lt;HTMLElement&gt;);
  delay = input(0, { alias: 'appAutofocus' });

  ngAfterViewInit() {
    setTimeout(() =&gt; this.el.nativeElement.focus(), this.delay());
  }
}
// &lt;input appAutofocus&gt;

// Structural directive — adds or removes elements
@Directive({ selector: '[appHasRole]', standalone: true })
export class HasRoleDirective {
  private tpl = inject(TemplateRef&lt;unknown&gt;);
  private vcr = inject(ViewContainerRef);
  private auth = inject(AuthService);

  @Input() set appHasRole(role: string) {
    this.vcr.clear();
    if (this.auth.hasRole(role)) this.vcr.createEmbeddedView(this.tpl);
  }
}
// &lt;button *appHasRole="'ADMIN'"&gt;Delete&lt;/button&gt;</code></pre>
<pre><code>// PURE pipe (default) — recalculates only when the INPUT REFERENCE changes
@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null, currency = 'INR'): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(value);
  }
}
// {{ order.total | money:'USD' }}</code></pre>
<p><strong>The performance point about pipes:</strong> a <strong>pure</strong> pipe remembers its result. Angular only calls <code>transform</code> again when the input reference changes, so it is far cheaper than calling a method in the template, which runs on every change detection cycle. An <strong>impure</strong> pipe (<code>pure: false</code>) runs on <em>every</em> cycle and should be avoided. The built-in <code>async</code> pipe is the well-known exception with a good reason.</p>
<pre><code>&lt;!-- ✘ runs on every change detection cycle --&gt;
{{ formatMoney(order.total) }}
&lt;!-- ✔ memoised --&gt;
{{ order.total | money }}</code></pre>
<p><strong>A security note worth raising:</strong> a directive that writes to <code>innerHTML</code> skips Angular's built-in sanitising. Where you can, use the <code>Renderer2</code> API instead of touching <code>nativeElement</code> directly. It also keeps the directive working with server-side rendering, where there is no DOM.</p>`
},
{
  q: "How does Angular handle server-side rendering and hydration?",
  level: "advanced", tags: ["ssr", "performance"],
  a: `<pre><code>ng add @angular/ssr

// main.server.ts / app.config.server.ts
bootstrapApplication(AppComponent, {
  providers: [provideServerRendering(), provideClientHydration(
    withIncrementalHydration(),       // v19: hydrate components on interaction/viewport
    withEventReplay()                 // replay clicks that happened before hydration
  )]
});</code></pre>
<p><strong>What SSR gives you:</strong> the server builds the first HTML, so the browser shows real content straight away instead of an empty <code>&lt;app-root&gt;</code>. That improves First Contentful Paint and Largest Contentful Paint, and lets search crawlers that do not run JavaScript read the page.</p>
<p><strong>Hydration</strong> is the next step: Angular reuses the DOM the server built instead of throwing it away and building it again. Before hydration, SSR caused a visible flicker as Angular discarded the server HTML, which cancelled out much of the benefit.</p>
<p><strong>The limits SSR puts on your code, which is the practical part:</strong></p>
<ul>
<li><strong>No direct use of the DOM or browser APIs</strong> while rendering, because <code>window</code>, <code>document</code> and <code>localStorage</code> do not exist on the server:
<pre><code>private platformId = inject(PLATFORM_ID);
ngOnInit() {
  if (isPlatformBrowser(this.platformId)) {
    localStorage.getItem('token');           // browser only
  }
}</code></pre></li>
<li><strong><code>setTimeout</code> and <code>setInterval</code> keep the server waiting</strong>: clear them, or the response hangs.</li>
<li><strong>State transfer</strong>: without it, the browser fetches everything the server already loaded all over again, doubling the API calls. In recent versions <code>provideClientHydration()</code> includes the HTTP transfer cache by default.</li>
<li><strong>Memory and CPU on the server</strong>: every request is rendered separately, so SSR needs capacity planning and caching that a static single-page app does not.</li>
</ul>
<p><strong>Also worth naming:</strong> <strong>SSG</strong> (building pages ahead of time) is better than SSR for content that is the same for every user. It is just a static file, with no server cost. Angular supports both, and building ahead of time where you can is usually the right answer for marketing pages, docs and blogs.</p>`
},
{
  q: "What are the Angular security features you should know?",
  level: "advanced", hot: true, tags: ["security"],
  a: `<p><strong>Angular sanitises by default</strong>: interpolation escapes HTML, so <code>{{ userInput }}</code> can never inject markup. That covers most XSS risk automatically.</p>
<pre><code>&lt;!-- Safe: escaped --&gt;
&lt;div&gt;{{ userComment }}&lt;/div&gt;

&lt;!-- Sanitised: Angular strips script tags and dangerous attributes --&gt;
&lt;div [innerHTML]="userComment"&gt;&lt;/div&gt;

&lt;!-- DANGEROUS: bypasses sanitisation entirely --&gt;
&lt;div [innerHTML]="trusted"&gt;&lt;/div&gt;
this.trusted = this.sanitizer.bypassSecurityTrustHtml(userInput);   // review every use</code></pre>
<p><strong>The kinds of value Angular checks:</strong> HTML, style, URL, resource URL and script. Treat any <code>bypassSecurityTrust*</code> as something to look at hard in code review. It is sometimes needed (showing a trusted rich-text field), and it is exactly how XSS gets back in.</p>
<pre><code>// XSRF protection — built in for cookie-based auth
provideHttpClient(withXsrfConfiguration({
  cookieName: 'XSRF-TOKEN',
  headerName: 'X-XSRF-TOKEN'
}))
// Angular reads the cookie and sets the header on mutating requests automatically;
// the server compares them. Requires the cookie to be readable by JS (not HttpOnly).</code></pre>
<p><strong>Other good practices to list:</strong></p>
<ul>
<li><strong>Never build templates by gluing strings together</strong>: compiling templates ahead of time (AOT, the default) rules out template injection completely.</li>
<li><strong>Content Security Policy</strong> as an extra layer of defence. Angular supports strict CSP with nonces.</li>
<li><strong>Avoid storing JWTs in <code>localStorage</code></strong> if you can, because any XSS can read them. An <code>HttpOnly</code> cookie plus XSRF protection is the safer pair.</li>
<li><strong>Route guards are for user experience, not security</strong>: they hide a route, but they do not protect data. Every check must also happen on the server, because a user can always call the API directly.</li>
<li><strong>Never put secrets in the frontend bundle</strong>: <code>environment.ts</code> is sent to the browser, where anyone can read it.</li>
<li><strong>Keep dependencies up to date</strong>: run <code>npm audit</code> in CI. Most frontend security holes come in through packages of packages.</li>
</ul>`
},
{
  q: "How do you structure a large Angular application?",
  level: "advanced", tags: ["architecture"],
  a: `<pre><code>src/app/
├── core/                      # singletons, loaded once: interceptors, guards, auth
│   ├── auth/
│   ├── interceptors/
│   └── error/
├── shared/                    # dumb, reusable: UI components, pipes, directives
│   ├── ui/
│   └── pipes/
├── features/                  # one folder per business capability, LAZY LOADED
│   ├── orders/
│   │   ├── data-access/       # services, state, HTTP — the only place API calls live
│   │   ├── feature/           # smart/routed components
│   │   ├── ui/                # presentational components for this feature
│   │   └── orders.routes.ts
│   └── customers/
└── app.routes.ts</code></pre>
<p><strong>The organising principles:</strong></p>
<ol>
<li><strong>Group by feature, not by type.</strong> A folder of 200 components is impossible to find your way around. A change to "orders" should touch one folder, not five.</li>
<li><strong>Lazy-load every feature route</strong> with <code>loadChildren</code>/<code>loadComponent</code>, so the first bundle only has what the first screen needs. This is the single biggest performance lever in a large Angular app.</li>
<li><strong>Keep smart components apart from presentational ones.</strong> Smart components inject services and hold state. Presentational ones take inputs and emit outputs, have no dependencies, and are easy to test and reuse.</li>
<li><strong>All HTTP calls live in <code>data-access</code>.</strong> Components never call <code>HttpClient</code> directly, which keeps caching, error handling and retries in one place.</li>
<li><strong>Enforce the boundaries.</strong> Features must not import from each other. Shared code goes in <code>shared</code>, and features talk to each other through <code>core</code> or by navigating. ESLint boundary rules or Nx tags turn a broken rule into a build failure instead of a code review comment.</li>
</ol>
<p><strong>For really large applications</strong>, mention an <strong>Nx monorepo</strong> with a library per feature and enforced rules about what may depend on what. It only rebuilds the projects a change affects, so CI only tests what changed, and the boundaries are checked automatically.</p>
<p><strong>The modern additions:</strong> standalone components remove the <code>NgModule</code> boilerplate completely, and signals in a feature-level service are now the simplest state management for most cases. Only reach for NgRx when complicated shared state really justifies the extra ceremony.</p>`
}
]);
