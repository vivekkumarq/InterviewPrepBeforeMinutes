appendTopic("angular", [
{
  q: "How do you handle errors globally in an Angular application?",
  level: "advanced", tags: ["errors", "production"],
  a: `<pre><code>// 1. HTTP errors — an interceptor, so every request is covered
export const errorInterceptor: HttpInterceptorFn = (req, next) =&gt; {
  const toast = inject(ToastService);
  const router = inject(Router);
  const logger = inject(LoggerService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) =&gt; {
      switch (err.status) {
        case 0:   toast.error('Network unavailable'); break;      // offline / CORS
        case 401: router.navigate(['/login']); break;
        case 403: toast.error('You do not have permission'); break;
        case 422: break;                                          // let the form handle it
        default:
          if (err.status &gt;= 500) {
            logger.error('Server error', { url: req.url, traceId: err.headers.get('X-Trace-Id') });
            toast.error('Something went wrong. Reference: ' + err.headers.get('X-Trace-Id'));
          }
      }
      return throwError(() =&gt; err);         // rethrow so callers can still react
    })
  );
};

// 2. Uncaught application errors — a global ErrorHandler
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private logger = inject(LoggerService);

  handleError(error: unknown): void {
    // Chunk load failures happen after a deploy: the old chunk no longer exists
    if (error instanceof Error &amp;&amp; /ChunkLoadError|Loading chunk/.test(error.message)) {
      window.location.reload();
      return;
    }
    this.logger.error('Uncaught', error);
    console.error(error);
  }
}

providers: [{ provide: ErrorHandler, useClass: GlobalErrorHandler }]</code></pre>
<p><strong>The ChunkLoadError case deserves a mention:</strong> after a deployment, the file names of the lazy-loaded pieces change. So a user who already has the page open gets a 404 when they move to a lazy-loaded route. Reloading the page is the standard fix, and you never see the problem in development, where you never deploy in the middle of a session.</p>
<p><strong>Design points:</strong> tell apart errors the user can fix (validation, permissions) from ones they cannot (a 500). For the second kind, show a friendly message plus a trace ID, so support can find the matching server logs. Never show raw stack traces. Rethrow from the interceptor, so a component can still handle a particular case itself. And connect the logger to Sentry or your monitoring tool, so frontend errors are visible at all, which they usually are not.</p>`
},
{
  q: "What is the difference between BehaviorSubject, Subject, ReplaySubject and a signal for state?",
  level: "advanced", tags: ["rxjs", "state"],
  a: `<table>
<tr><th></th><th>Initial value</th><th>Late subscriber receives</th><th>Typical use</th></tr>
<tr><td><code>Subject</code></td><td>No</td><td>Only future emissions</td><td>Event bus, one-off notifications</td></tr>
<tr><td><code>BehaviorSubject</code></td><td><strong>Required</strong></td><td>The current value, then future ones</td><td><strong>State</strong>: the usual choice</td></tr>
<tr><td><code>ReplaySubject(n)</code></td><td>No</td><td>The last n values</td><td>Recent history, caching</td></tr>
<tr><td><code>AsyncSubject</code></td><td>No</td><td>Only the final value, on completion</td><td>Rare</td></tr>
</table>
<pre><code>// The classic state service — expose an Observable, keep the Subject private
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _items = new BehaviorSubject&lt;CartItem[]&gt;([]);
  readonly items$ = this._items.asObservable();                    // read-only outward
  readonly total$ = this.items$.pipe(
    map(items =&gt; items.reduce((s, i) =&gt; s + i.price * i.qty, 0)),
    shareReplay({ bufferSize: 1, refCount: true })                 // share the computation
  );

  add(item: CartItem) { this._items.next([...this._items.value, item]); }
}

// The same thing with signals — simpler, synchronous, no subscription management
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _items = signal&lt;CartItem[]&gt;([]);
  readonly items = this._items.asReadonly();
  readonly total = computed(() =&gt; this._items().reduce((s, i) =&gt; s + i.price * i.qty, 0));

  add(item: CartItem) { this._items.update(list =&gt; [...list, item]); }
}</code></pre>
<p><strong>Why <code>BehaviorSubject</code> was the standard for state:</strong> a component that subscribes after the value was set still gets it. With a plain <code>Subject</code>, a late subscriber sees nothing until the next change, which is why a component created after a login event never finds out the user is logged in.</p>
<p><strong>Which to use now:</strong> signals for values worked out right away from other values. They are simpler, there is no subscription to leak, and change detection becomes exact. Use RxJS for anything to do with <em>time</em>: debouncing, cancelling with <code>switchMap</code>, retries, WebSocket streams, and combining several async sources. They connect through <code>toSignal</code> and <code>toObservable</code>, so you do not have to choose one or the other.</p>
<p><strong>The <code>shareReplay</code> detail matters:</strong> without <code>refCount: true</code>, the subscription is never cleaned up, which is a real memory leak in a service that lives for the whole app.</p>`
},
{
  q: "How do you handle internationalisation and accessibility in Angular?",
  level: "advanced", tags: ["i18n", "a11y"],
  a: `<pre><code>&lt;!-- Built-in i18n: extract at build time, one bundle per locale --&gt;
&lt;h1 i18n="@@orderTitle"&gt;Your orders&lt;/h1&gt;
&lt;p i18n="Count of pending orders|@@pendingCount"&gt;
  {count, plural, =0 {No pending orders} =1 {One pending order}
                  other {{{count}} pending orders}}
&lt;/p&gt;

ng extract-i18n --output-path src/locale        # produces messages.xlf for translation
ng build --localize                              # one optimised bundle PER locale</code></pre>
<pre><code>// Runtime alternative (Transloco / ngx-translate) when locale must switch without reload
{{ 'orders.title' | transloco }}
&lt;!-- Trade-off: translations load at runtime, so a slightly larger bundle and a
     flash of untranslated content, but one build serves every locale. --&gt;</code></pre>
<p><strong>Accessibility, and the things that actually get flagged in an audit:</strong></p>
<pre><code>&lt;!-- Semantic HTML first: a button IS focusable, keyboard-activatable and announced --&gt;
&lt;button (click)="cancel()"&gt;Cancel&lt;/button&gt;          &lt;!-- ✔ --&gt;
&lt;div (click)="cancel()"&gt;Cancel&lt;/div&gt;                &lt;!-- ✘ invisible to keyboard and screen readers --&gt;

&lt;!-- Labels, not placeholders --&gt;
&lt;label for="email"&gt;Email&lt;/label&gt;
&lt;input id="email" [attr.aria-invalid]="form.controls.email.invalid"
       aria-describedby="email-error"&gt;
&lt;span id="email-error" role="alert" *ngIf="form.controls.email.invalid"&gt;
  Enter a valid email
&lt;/span&gt;

&lt;!-- Announce async changes: a screen reader never sees a silent DOM update --&gt;
&lt;div aria-live="polite"&gt;{{ statusMessage }}&lt;/div&gt;

&lt;!-- Route changes must move focus, or keyboard users stay at the old position --&gt;
&lt;h1 tabindex="-1" #pageHeading&gt;{{ title }}&lt;/h1&gt;</code></pre>
<p>It is not just the text. There are date, number and currency formats, plural rules (Arabic has six plural forms), right-to-left languages, and text that gets longer: German is often 30% longer than English, which breaks fixed-width layouts. Use the built-in <code>date</code>, <code>number</code> and <code>currency</code> pipes with a locale instead of formatting things by hand.</p>
<p><strong>On accessibility:</strong> the <code>a11y</code> module in Angular CDK gives you <code>FocusTrap</code>, <code>LiveAnnouncer</code> and focus monitoring, which handle the hard parts of dialogs and changing content. Test with axe or Lighthouse in CI, but also try using your own app with only the keyboard. That finds more real problems than any automated tool.</p>`
},
{
  q: "What are Angular's build optimisations and how do you analyse the bundle?",
  level: "advanced", tags: ["performance", "build"],
  a: `<pre><code># Build and inspect
ng build --configuration production --stats-json
npx source-map-explorer dist/app/browser/*.js
npx esbuild-visualizer --metadata dist/stats.json</code></pre>
<pre><code>// angular.json — budgets fail the BUILD on a size regression
"budgets": [
  { "type": "initial",            "maximumWarning": "500kb", "maximumError": "1mb" },
  { "type": "anyComponentStyle",  "maximumWarning": "4kb",   "maximumError": "8kb" }
]</code></pre>
<p><strong>What the production build already does:</strong> AOT compilation (templates are compiled at build time, so no compiler is sent to the browser), tree-shaking of unused exports, minifying, removing dead code, and optimising Angular-specific code at build time. The esbuild/Vite-based builder (the default since v17) is much faster than the old webpack one.</p>
<p><strong>What you control, starting with what helps most:</strong></p>
<ol>
<li><strong>Lazy-load every feature route</strong> with <code>loadComponent</code>/<code>loadChildren</code>. This is the biggest single lever. The first bundle should only contain the first screen.</li>
<li><strong>Check which big dependencies you import.</strong> The bundle analyser almost always shows one library taking up most of the space: a whole icon set, moment.js, a chart library imported at the top level, or all of lodash imported instead of single functions.</li>
<li><strong>Standalone components</strong>: better tree-shaking than NgModules, because each component lists its own dependencies.</li>
<li><strong>A preloading strategy</strong>: download lazy pieces while the app is idle, so moving around feels instant without making the first load bigger:
<pre><code>provideRouter(routes, withPreloading(PreloadAllModules))
// or a custom strategy preloading only routes marked { data: { preload: true } }</code></pre></li>
<li><strong><code>NgOptimizedImage</code></strong> for responsive <code>srcset</code>, lazy loading, and loading the main (LCP) image first. This is often the biggest Core Web Vitals win.</li>
<li><strong>Component CSS</strong>: component styles are scoped and only shipped with their component. Keep an eye on the <code>anyComponentStyle</code> budgets.</li>
</ol>
<p><strong>Measure the right thing:</strong> bundle size is only a stand-in. What really matters is Core Web Vitals (LCP, CLS and INP) from real users. Lighthouse in CI catches regressions, but data from the field (web-vitals reported to your analytics) shows what people actually experience on mid-range phones and slow networks.</p>`
}
]);
