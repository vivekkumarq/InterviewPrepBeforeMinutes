/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("spring-security", {
"": {
 "title": "A request through the security filter chain",
 "nodes": {
  "u": "📱 App@0,50",
  "f": "🛡️ Filter chain@35,50",
  "auth": "🔑 Check JWT@68,12",
  "ctl": "⚙️ Controller@100,50",
  "deny": "🚧 401 / 403@68,88"
 },
 "steps": [
  {
   "t": "Request comes in",
   "s": "The mobile app calls `GET /orders` with a token in the Authorization header. Before your controller sees the request, it passes through a chain of security filters, each with one job.",
   "go": [
    [
     "u>f: GET /orders + JWT"
    ]
   ]
  },
  {
   "t": "Who are you?",
   "s": "One filter reads the JWT, checks its signature and expiry, and works out who the user is. Answering \"who are you?\" is **authentication**.",
   "go": [
    [
     "f>auth: verify token"
    ],
    [
     "auth>f: user = riya"
    ]
   ],
   "note": {
    "auth": "+valid"
   }
  },
  {
   "t": "Are you allowed?",
   "s": "Next, Spring checks the access rules: does Riya have the role this URL needs? Answering \"are you allowed?\" is **authorisation**. If both checks pass, the request reaches the controller.",
   "go": [
    [
     "f>ctl: allowed"
    ],
    [
     "ctl>u: 200 orders"
    ]
   ]
  },
  {
   "t": "Bad token",
   "tag": "problem",
   "s": "If the token is missing or expired, the chain stops early with **401 Unauthorized**. The controller never runs, so your business code never has to check tokens itself.",
   "go": [
    [
     "u>f: expired JWT"
    ],
    [
     "f>deny!: 401"
    ]
   ]
  },
  {
   "t": "Wrong role",
   "tag": "problem",
   "s": "If the token is valid but Riya calls an admin-only URL, she gets **403 Forbidden**. The server knows who she is, she just is not allowed to do this. 401 means \"we don't know you\", 403 means \"we do, and the answer is no\".",
   "go": [
    [
     "u>f: DELETE /users/7"
    ],
    [
     "f>deny!: 403"
    ]
   ],
   "k": "401 means we don't know who you are. 403 means we do, and the answer is no."
  }
 ]
}
});
