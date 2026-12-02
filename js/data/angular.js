registerTopic("angular", [
{
  q: "What is Angular and how does it differ from React?",
  level: "beginner", hot: true, tags: ["basics"],
  a: `<table>
<tr><th></th><th>Angular</th><th>React</th></tr>
<tr><td>Type</td><td>Full framework: batteries included</td><td>A library for the view layer</td></tr>
<tr><td>Language</td><td>TypeScript (mandatory)</td><td>JavaScript or TypeScript</td></tr>
<tr><td>Included</td><td>Router, HTTP client, forms, DI, testing, CLI, animations</td><td>Choose your own for each</td></tr>
<tr><td>Data binding</td><td>Two-way available (<code>[(ngModel)]</code>)</td><td>One-way, explicit</td></tr>
<tr><td>DOM strategy</td><td>Incremental DOM / signals</td><td>Virtual DOM</td></tr>
<tr><td>Learning curve</td><td>Steeper: RxJS, DI, modules, decorators</td><td>Gentler core, complexity in the ecosystem</td></tr>
<tr><td>Opinionated</td><td>Highly: consistent across teams</td><td>Minimally: flexible, more decisions</td></tr>
</table>
<p><strong>Something like:</strong> "Angular's strong opinions are its main advantage on a big team. Routing, HTTP, forms, dependency injection and testing all come from one vendor, released together, with a CLI that creates and upgrades them. On a long-lived business application, that consistency matters more than the freedom React gives you. React wins when you want a light view layer and full control over the rest of the stack."</p>
<p>Note that modern Angular (v16 and later) has changed a lot. Standalone components, signals and the new control-flow syntax have made it much less heavy than its reputation.</p>`
},
{
  q: "What are components, and what changed with standalone components?",
  level: "beginner", hot: true, tags: ["components"],
  a: `<pre><code>@Component({
  selector: 'app-order-card',
  standalone: true,                            // no NgModule needed (default from v19)
  imports: [CommonModule, RouterLink],         // dependencies declared right here
  template: \`
    @if (order()) {                            &lt;!-- built-in control flow, v17+ --&gt;
      &lt;h3&gt;{{ order()!.reference }}&lt;/h3&gt;
      @for (item of order()!.items; track item.sku) {
        &lt;li&gt;{{ item.sku }} &times; {{ item.qty }}&lt;/li&gt;
      } @empty {
        &lt;li&gt;No items&lt;/li&gt;
      }
    } @else {
      &lt;app-spinner /&gt;
    }
  \`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderCardComponent {
  order = input.required&lt;Order&gt;();              // signal input, v17.1+
  cancelled = output&lt;string&gt;();                 // signal output
}</code></pre>
<p><strong>Standalone components</strong> (stable in v15, the default from v19) mean you no longer need an <code>NgModule</code>. Each component lists its own <code>imports</code>, which means:</p>
<ul>
<li>Much less boilerplate: no more keeping <code>declarations</code>, <code>exports</code> and <code>imports</code> in step.</li>
<li>You can see each dependency right where it is used.</li>
<li>Better tree-shaking and simpler lazy loading. You can lazy-load a single <em>component</em>, not just a whole module.</li>
</ul>
<p>The <code>@if</code> / <code>@for</code> / <code>@switch</code> block syntax replaced <code>*ngIf</code> and <code>*ngFor</code> in v17. It is faster (no directive has to be created), narrows types properly, and <code>track</code> is now required in <code>@for</code>, which prevents the most common mistake that makes lists slow.</p>`
},
{
  q: "How does Angular's dependency injection work?",
  level: "advanced", hot: true, tags: ["di"],
  a: `<p>Angular has a tree of injectors. When a component asks for a dependency, Angular starts at the component's own injector and walks up through its parents to the module or root injector until it finds something that provides it.</p>
<pre><code>@Injectable({ providedIn: 'root' })            // singleton, tree-shakeable
export class OrderService {
  private http = inject(HttpClient);           // inject() function, v14+ — no constructor needed

  getOrders(): Observable&lt;Order[]&gt; {
    return this.http.get&lt;Order[]&gt;('/api/v1/orders');
  }
}

// Component-level provider: a NEW instance per component instance
@Component({ providers: [OrderStateService] })

// Injection tokens for non-class values
export const API_URL = new InjectionToken&lt;string&gt;('api.url');
providers: [{ provide: API_URL, useValue: environment.apiUrl }]

// Swapping implementations
providers: [{ provide: Logger, useClass: RemoteLogger }]
providers: [{ provide: Cache, useFactory: () =&gt; new Cache(inject(Config).ttl) }]</code></pre>
<p><strong>Where a service lives:</strong> <code>providedIn: 'root'</code> gives one shared copy for the whole app, and it is removed from the bundle if nothing uses it. Listing it in a component's <code>providers</code> array creates one copy per component, which is useful for feature state that should reset each time. <code>providedIn: 'platform'</code> shares one copy across several Angular apps on the same page.</p>
<p><strong>Why <code>inject()</code> is now preferred:</strong> it works in field initialisers, avoids long constructors, can be used inside reusable helper functions, and works in functional guards, interceptors and resolvers, which is the direction Angular's API has gone.</p>`
},
{
  q: "What are Angular signals and how do they change change detection?",
  level: "advanced", hot: true, tags: ["signals", "modern"],
  a: `<p><strong>Signals</strong> (v16 and later) are reactive values that hold a value and know exactly what depends on them. They are the biggest change to how Angular works in years.</p>
<pre><code>@Component({ changeDetection: ChangeDetectionStrategy.OnPush, template: \`
  &lt;p&gt;{{ fullName() }}&lt;/p&gt;
  &lt;button (click)="increment()"&gt;{{ count() }}&lt;/button&gt;
\` })
export class ProfileComponent {
  first = signal('Vivek');                       // writable signal
  last  = signal('Kumar');
  count = signal(0);

  fullName = computed(() =&gt; \`\${this.first()} \${this.last()}\`);   // derived, memoised

  constructor() {
    effect(() =&gt; console.log('count changed to', this.count()));   // side effect
  }

  increment() {
    this.count.update(c =&gt; c + 1);               // or .set(value)
  }
}</code></pre>
<p><strong>Why it matters:</strong> classic Angular change detection had to check <em>every binding in every component</em> after every event, because it could not tell what had changed. Signals build an exact map of what depends on what, so Angular can update only the DOM nodes that are affected. That is what makes <strong>zoneless</strong> Angular possible: dropping Zone.js completely, which removes a big layer that patches the browser's APIs, and makes the app both faster and easier to debug.</p>
<pre><code>// Signals interoperate with RxJS
data = toSignal(this.http.get&lt;Order[]&gt;('/api/orders'), { initialValue: [] });
query$ = toObservable(this.searchTerm);

// resource() / httpResource() for async data, v19+
orders = resource({ request: () =&gt; this.filter(), loader: ({request}) =&gt; fetchOrders(request) });</code></pre>
<p><strong>Signals vs RxJS:</strong> signals are for values that are worked out right away from other values. RxJS is still the right tool for things that happen over time: debouncing, cancelling, retrying and websockets. They work alongside each other rather than one replacing the other, and saying so shows you understand both.</p>`
},
{
  q: "Explain change detection and the OnPush strategy",
  level: "advanced", hot: true, tags: ["performance", "change-detection"],
  a: `<p>Angular before signals uses <strong>Zone.js</strong>, which patches every async browser API: <code>setTimeout</code>, event listeners, XHR and promises. When any of them fires, Zone tells Angular "something might have changed", and Angular runs change detection over the <em>whole component tree</em>, comparing every template binding.</p>
<table>
<tr><th></th><th>Default</th><th>OnPush</th></tr>
<tr><td>Checks the component when</td><td>Any async event anywhere</td><td>Only when: an <code>@Input</code> reference changes, an event fires <em>in this component</em>, an <code>async</code> pipe emits, or <code>markForCheck()</code> is called</td></tr>
<tr><td>Cost</td><td>O(all bindings) per event</td><td>Skips whole subtrees</td></tr>
</table>
<pre><code>@Component({ changeDetection: ChangeDetectionStrategy.OnPush })
export class OrderListComponent {
  @Input() orders!: readonly Order[];
}</code></pre>
<p><strong>The key thing about OnPush:</strong> it compares inputs by <strong>reference</strong>, so changing an array in place will not trigger an update:</p>
<pre><code>this.orders.push(newOrder);            // ✘ same reference — no re-render
this.orders = [...this.orders, newOrder];  // ✔ new reference</code></pre>
<p>This is why OnPush goes so well with <strong>immutable data</strong>, and why signals fit so nicely. Reading a signal is tracked exactly, so the reference-comparison catch goes away.</p>
<p><strong>Practical performance advice:</strong> use OnPush everywhere by default. Always give <code>track</code> in <code>@for</code>. Avoid calling functions in templates, because they run on every check (use <code>computed()</code> or a pure pipe instead). Use <code>trackBy</code> or virtual scrolling for long lists. And run heavy work that does not touch the UI outside the zone with <code>NgZone.runOutsideAngular()</code>.</p>`
},
{
  q: "What is RxJS and which operators do you use most?",
  level: "advanced", hot: true, tags: ["rxjs"],
  a: `<p>RxJS treats values that arrive over time as <strong>Observables</strong>: streams you can combine, transform, cancel and retry. Angular's HTTP client, router and forms all return them.</p>
<pre><code>// The canonical type-ahead search — this single example shows why RxJS exists
this.searchControl.valueChanges.pipe(
  debounceTime(300),                      // wait for a pause in typing
  distinctUntilChanged(),                 // ignore unchanged values
  filter(term =&gt; term.length &gt;= 2),
  switchMap(term =&gt; this.api.search(term)),   // CANCELS the previous in-flight request
  catchError(err =&gt; { this.toast.error(err); return of([]); }),
  takeUntilDestroyed(this.destroyRef)      // auto-unsubscribe, v16+
).subscribe(results =&gt; this.results.set(results));</code></pre>
<p><strong>The four flattening operators, which are the most-asked RxJS question:</strong></p>
<table>
<tr><th>Operator</th><th>Behaviour</th><th>Use for</th></tr>
<tr><td><code>switchMap</code></td><td>Cancels the previous inner observable</td><td><strong>Search, navigation</strong>: you only want the latest</td></tr>
<tr><td><code>mergeMap</code></td><td>Runs all concurrently, order not guaranteed</td><td>Independent parallel work</td></tr>
<tr><td><code>concatMap</code></td><td>Queues, one at a time, in order</td><td><strong>Writes/saves</strong>: order matters</td></tr>
<tr><td><code>exhaustMap</code></td><td>Ignores new values while one is in flight</td><td><strong>Login/submit buttons</strong>: prevents double submission</td></tr>
</table>
<p><strong>Other operators worth naming:</strong> <code>map</code>, <code>filter</code>, <code>tap</code> (for side effects), <code>combineLatest</code>, <code>forkJoin</code> (like <code>Promise.all</code>), <code>startWith</code>, <code>shareReplay</code> (shares one result and caches it), <code>retry</code>/<code>retryWhen</code>, and <code>finalize</code>.</p>
<p><strong>Subjects:</strong> <code>Subject</code> (no starting value), <code>BehaviorSubject</code> (holds the current value, and is the usual choice for state), <code>ReplaySubject</code> (keeps the last N values) and <code>AsyncSubject</code>.</p>`
},
{
  q: "How do you avoid memory leaks with subscriptions?",
  level: "advanced", hot: true, tags: ["rxjs", "gotcha"],
  a: `<p>A subscription that is never closed keeps the component alive after it has been destroyed. This is the classic Angular memory leak, and it also makes callbacks run against a component that no longer exists.</p>
<pre><code>// 1. BEST — the async pipe subscribes and unsubscribes for you
&lt;div *ngIf="orders$ | async as orders"&gt;...&lt;/div&gt;
// or with signals:
orders = toSignal(this.service.getOrders(), { initialValue: [] });

// 2. takeUntilDestroyed — v16+, the idiomatic manual approach
export class OrderComponent {
  private destroyRef = inject(DestroyRef);
  ngOnInit() {
    this.service.stream$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(...);
  }
}

// 3. Classic takeUntil pattern (pre-v16)
private destroy$ = new Subject&lt;void&gt;();
ngOnInit()      { this.s$.pipe(takeUntil(this.destroy$)).subscribe(...); }
ngOnDestroy()   { this.destroy$.next(); this.destroy$.complete(); }

// 4. Manual — fine for one, unwieldy for many
private sub = new Subscription();
ngOnInit()    { this.sub.add(this.s$.subscribe(...)); }
ngOnDestroy() { this.sub.unsubscribe(); }</code></pre>
<p><strong>Which subscriptions really leak?</strong> An important detail: an <code>HttpClient</code> observable finishes after one value, so it unsubscribes itself and does not leak. The dangerous ones are streams that <em>never end</em>: <code>valueChanges</code>, router events, <code>interval</code>, WebSocket streams, and any <code>Subject</code> in a shared service.</p>
<p><strong>Use the async pipe</strong> wherever you can. It removes this whole kind of bug, works with OnPush automatically, and keeps the component free of subscription housekeeping. Subscribing by hand should be the exception, used only when you really need a side effect.</p>`
},
{
  q: "Template-driven vs reactive forms",
  level: "beginner", hot: true, tags: ["forms"],
  a: `<table>
<tr><th></th><th>Template-driven</th><th>Reactive</th></tr>
<tr><td>Model defined in</td><td>The template</td><td>The component class</td></tr>
<tr><td>Data flow</td><td>Asynchronous</td><td>Synchronous: predictable</td></tr>
<tr><td>Validation</td><td>Directives in HTML</td><td>Functions in TypeScript</td></tr>
<tr><td>Type safety</td><td>Weak</td><td><strong>Strongly typed</strong> (v14+)</td></tr>
<tr><td>Testing</td><td>Needs the DOM</td><td>Test the model directly</td></tr>
<tr><td>Best for</td><td>Simple forms: a login box</td><td>Anything non-trivial, dynamic or heavily validated</td></tr>
</table>
<pre><code>form = this.fb.nonNullable.group({
  email:    ['', [Validators.required, Validators.email]],
  password: ['', [Validators.required, Validators.minLength(8)]],
  address: this.fb.group({ city: [''], pincode: ['', Validators.pattern(/^\\d{6}$/)] }),
  items: this.fb.array([])                            // dynamic rows
}, { validators: passwordsMatchValidator });

get items() { return this.form.controls.items as FormArray; }
addItem()   { this.items.push(this.fb.group({ sku: [''], qty: [1] })); }

submit() {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }
  this.api.save(this.form.getRawValue()).subscribe(...);   // fully typed
}</code></pre>
<pre><code>// Async validator — check uniqueness against the server
emailTaken(): AsyncValidatorFn {
  return (c) =&gt; this.api.emailExists(c.value).pipe(
    map(exists =&gt; exists ? { taken: true } : null),
    catchError(() =&gt; of(null))
  );
}</code></pre>
<p><strong>Recommend reactive forms</strong> for anything real. You can test the form model without drawing anything, validation is easy to combine and to unit-test, adding fields on the fly with <code>FormArray</code> is simple, and <code>valueChanges</code> gives you a stream to react to.</p>`
},
{
  q: "How does Angular routing work: guards, lazy loading and resolvers?",
  level: "advanced", hot: true, tags: ["routing"],
  a: `<pre><code>export const routes: Routes = [
  { path: '', component: HomeComponent },

  { path: 'orders',
    // lazy-load a standalone component — code split at this boundary
    loadComponent: () =&gt; import('./orders/order-list.component').then(m =&gt; m.OrderListComponent),
    canActivate: [authGuard],
    data: { roles: ['USER'] } },

  { path: 'admin',
    loadChildren: () =&gt; import('./admin/admin.routes').then(m =&gt; m.ADMIN_ROUTES),
    canMatch: [roleGuard(['ADMIN'])] },

  { path: 'orders/:id',
    component: OrderDetailComponent,
    resolve: { order: orderResolver },              // data loaded BEFORE activation
    canDeactivate: [unsavedChangesGuard] },

  { path: '**', component: NotFoundComponent }      // must be LAST
];

// Functional guard — v15+, no class needed
export const authGuard: CanActivateFn = (route, state) =&gt; {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};</code></pre>
<p><strong>Kinds of guard:</strong> <code>canActivate</code> (can the user enter this route?), <code>canActivateChild</code>, <code>canDeactivate</code> (the "you have unsaved changes" prompt), <code>canMatch</code> (whether the route matches at all, which beats <code>canLoad</code> because it can fall through to another route), and <code>resolve</code> for loading data before the page opens.</p>
<p><strong>Lazy loading is the biggest performance lever</strong> in a large Angular app. It splits the bundle so the first download only has what the first screen needs. Pair it with a preloading strategy so the other pieces download while the app is idle.</p>
<p><strong>A catch with resolvers:</strong> they hold up navigation until the data arrives, which can make the app feel slow to respond. It is often better to navigate straight away and show a loading state. Mention that trade-off.</p>`
},
{
  q: "How do HTTP interceptors work and what do you use them for?",
  level: "advanced", tags: ["http"],
  a: `<pre><code>// Functional interceptor — v15+
export const authInterceptor: HttpInterceptorFn = (req, next) =&gt; {
  const auth = inject(AuthService);
  const token = auth.token();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } })
    : req;

  return next(authReq).pipe(
    retry({ count: 2, delay: (err, n) =&gt; timer(n * 500) }),      // backoff
    catchError((err: HttpErrorResponse) =&gt; {
      if (err.status === 401) {
        return auth.refresh().pipe(
          switchMap(t =&gt; next(req.clone({ setHeaders: { Authorization: \`Bearer \${t}\` } })))
        );
      }
      if (err.status &gt;= 500) inject(ToastService).error('Server error');
      return throwError(() =&gt; err);
    })
  );
};

bootstrapApplication(App, {
  providers: [provideHttpClient(withInterceptors([authInterceptor, loadingInterceptor]))]
});</code></pre>
<p><strong>Typical uses:</strong> adding auth tokens, quietly refreshing expired tokens, a loading indicator for the whole app, handling errors and showing toasts in one place, logging requests and responses, adding correlation IDs for tracing, caching GET responses, and faking responses during development.</p>
<p><strong>Key details:</strong> an <code>HttpRequest</code> is <strong>immutable</strong>, so you must <code>clone()</code> it to change it. Interceptors run in the order you registered them for the request, and in reverse order for the response. Token refresh needs care: if several requests get a 401 at once, they should share one refresh call (use <code>shareReplay</code> or a <code>BehaviorSubject</code> as a gate). Otherwise you fire ten refreshes that cancel each other out.</p>`
},
{
  q: "What are the Angular lifecycle hooks?",
  level: "beginner", tags: ["components"],
  a: `<table>
<tr><th>Hook</th><th>When</th><th>Typical use</th></tr>
<tr><td><code>ngOnChanges</code></td><td>Before <code>ngOnInit</code> and on every input change</td><td>React to input changes; receives previous and current values</td></tr>
<tr><td><code>ngOnInit</code></td><td>Once, after the first <code>ngOnChanges</code></td><td>Initialisation, data fetching, <strong>not the constructor</strong></td></tr>
<tr><td><code>ngDoCheck</code></td><td>Every change detection cycle</td><td>Custom dirty checking. Runs constantly: use with care</td></tr>
<tr><td><code>ngAfterContentInit / Checked</code></td><td>After projected content (<code>&lt;ng-content&gt;</code>) initialises</td><td>Access <code>@ContentChild</code></td></tr>
<tr><td><code>ngAfterViewInit / Checked</code></td><td>After the component's own view initialises</td><td>Access <code>@ViewChild</code>, integrate a third-party DOM library</td></tr>
<tr><td><code>ngOnDestroy</code></td><td>Just before destruction</td><td>Unsubscribe, clear timers, detach listeners</td></tr>
</table>
<p><strong>Constructor vs <code>ngOnInit</code>:</strong> the constructor runs before inputs are set, so <code>@Input</code> values are still <code>undefined</code> there. Use the constructor only for dependency injection, and put setup logic in <code>ngOnInit</code>.</p>
<p><strong>A common runtime error to mention:</strong> changing a bound value inside <code>ngAfterViewInit</code> throws <code>ExpressionChangedAfterItHasBeenCheckedError</code> in development mode, because Angular's double-check sees a different value from the one it just drew. The fixes are <code>Promise.resolve().then(...)</code>, <code>setTimeout</code>, or better, reorganising so the value is set earlier.</p>
<p>Modern Angular needs several of these hooks less: <code>DestroyRef</code> replaces most uses of <code>ngOnDestroy</code>, and signals plus <code>computed()</code> replace most <code>ngOnChanges</code> logic.</p>`
},
{
  q: "How do you manage state in an Angular application?",
  level: "advanced", tags: ["state", "architecture"],
  a: `<p>Match the solution to the size of the problem. That way of framing it is the answer.</p>
<ol>
<li><strong>Component state</strong>: a signal or a plain property. Most state belongs to one component and should stay there.</li>
<li><strong>A service with signals</strong>: the modern default for shared state. Simple, typed, and no library needed:
<pre><code>@Injectable({ providedIn: 'root' })
export class CartStore {
  private _items = signal&lt;CartItem[]&gt;([]);
  readonly items = this._items.asReadonly();
  readonly total = computed(() =&gt; this._items().reduce((s, i) =&gt; s + i.price * i.qty, 0));
  readonly count = computed(() =&gt; this._items().length);

  add(item: CartItem) { this._items.update(list =&gt; [...list, item]); }
  remove(sku: string) { this._items.update(list =&gt; list.filter(i =&gt; i.sku !== sku)); }
}</code></pre></li>
<li><strong>A service with <code>BehaviorSubject</code></strong>: the same pattern from before signals, and still common in existing codebases.</li>
<li><strong>NgRx / NgRx Signal Store</strong>: a Redux-style store with actions, reducers, effects and selectors. It adds a lot of ceremony, so you need a reason: many components sharing complicated state, needing time-travel debugging and a strict record of every change, or a large team that needs enforced conventions.</li>
<li><strong>Server state</strong>: often not really "state" at all. TanStack Query for Angular, or <code>resource()</code>/<code>httpResource()</code> (v19 and later), handle caching, refetching and stale data better than stores you write yourself.</li>
</ol>
<blockquote><p><strong>You could say:</strong> "I start with signals in a service. NgRx solves real problems in big applications, but using it in a five-screen app means writing four files to change one value. I would bring it in when shared-state bugs actually start showing up, not in advance."</p></blockquote>`
},
{
  q: "How do you optimise Angular application performance?",
  level: "advanced", hot: true, tags: ["performance"],
  a: `<ol>
<li><strong>OnPush change detection everywhere</strong>, with immutable data, or with signals, which make it exact.</li>
<li><strong>Lazy-load routes</strong> so the first bundle only contains the first screen, and add a preloading strategy for the rest.</li>
<li><strong><code>track</code> in <code>@for</code></strong>: without it, Angular throws away and rebuilds every DOM node whenever the list changes.</li>
<li><strong>No function calls in templates</strong>: <code>{{ calculateTotal() }}</code> runs on every change detection cycle. Use <code>computed()</code> or a pure pipe.</li>
<li><strong>Virtual scrolling</strong> (<code>cdk-virtual-scroll-viewport</code>) for long lists: draw 20 rows instead of 10,000.</li>
<li><strong><code>NgOptimizedImage</code></strong> for lazy loading, responsive <code>srcset</code>, and loading the main (LCP) image first.</li>
<li><strong><code>NgZone.runOutsideAngular()</code></strong> for work that fires very often (animations, scroll handlers, charts) and should not trigger change detection.</li>
<li><strong>Look inside the bundle</strong> with <code>source-map-explorer</code>, or <code>--stats-json</code> with esbuild's analyzer. Watch for a whole date library imported for one function, or moment.js.</li>
<li><strong>SSR and hydration</strong> (<code>@angular/ssr</code>, with incremental hydration in v19) for a faster first paint and better SEO.</li>
<li><strong>Set performance budgets</strong> in <code>angular.json</code>, so a bundle that grows too much fails the build.</li>
</ol>
<pre><code>"budgets": [
  { "type": "initial", "maximumWarning": "500kb", "maximumError": "1mb" },
  { "type": "anyComponentStyle", "maximumWarning": "4kb" }
]</code></pre>
<p><strong>Measure first:</strong> the profiler in Angular DevTools shows which components use up change detection time, and Lighthouse gives you the Core Web Vitals that users feel. Optimising without those two is guesswork.</p>`
},
{
  q: "How do you test Angular components and services?",
  level: "advanced", tags: ["testing"],
  a: `<pre><code>// Service test — plain, no TestBed needed if you construct it yourself
describe('OrderService', () =&gt; {
  let service: OrderService;
  let httpMock: HttpTestingController;

  beforeEach(() =&gt; {
    TestBed.configureTestingModule({
      providers: [OrderService, provideHttpClient(), provideHttpClientTesting()]
    });
    service  = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() =&gt; httpMock.verify());        // fails if there are outstanding requests

  it('fetches orders', () =&gt; {
    service.getOrders().subscribe(orders =&gt; expect(orders.length).toBe(2));
    const req = httpMock.expectOne('/api/v1/orders');
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1 }, { id: 2 }]);
  });
});

// Component test
describe('OrderCardComponent', () =&gt; {
  it('emits cancel when the button is clicked', async () =&gt; {
    await TestBed.configureTestingModule({
      imports: [OrderCardComponent],                        // standalone: import it
      providers: [{ provide: OrderService, useValue: mockService }]
    }).compileComponents();

    const fixture = TestBed.createComponent(OrderCardComponent);
    fixture.componentRef.setInput('order', sampleOrder);
    fixture.detectChanges();

    const spy = jasmine.createSpy();
    fixture.componentInstance.cancelled.subscribe(spy);
    fixture.nativeElement.querySelector('[data-test="cancel"]').click();

    expect(spy).toHaveBeenCalledWith('o-1');
  });
});</code></pre>
<p><strong>Points worth making:</strong> test behaviour through the rendered page instead of calling component methods directly. Pick elements with <code>data-test</code> attributes, not CSS classes, so style changes do not break tests. Use <code>fakeAsync</code>/<code>tick()</code> for timers and <code>waitForAsync</code> for promises. And remember that you need <code>fixture.detectChanges()</code> before the template updates.</p>
<p>For end-to-end tests, Angular has dropped Protractor. The current advice is <strong>Cypress</strong> or <strong>Playwright</strong>, with only a handful of end-to-end tests covering the most important user journeys.</p>`
}
]);
