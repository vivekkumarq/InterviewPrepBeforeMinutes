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
   "s": "The mobile app calls `GET /orders` with a token in the Authorization header. Before your controller sees it, it passes through a chain of security filters.",
   "go": [
    [
     "u>f: GET /orders + JWT"
    ]
   ]
  },
  {
   "t": "Who are you?",
   "s": "One filter reads the JWT, checks its signature and expiry, and works out the user. That's **authentication**.",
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
   "s": "Next, Spring checks the rules: does Riya have the role this URL needs? That's **authorisation**.",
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
   "s": "If the token is missing or expired, the chain stops early with **401 Unauthorized**. The controller never runs.",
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
   "s": "If the token is fine but Riya isn't an admin and calls an admin URL, she gets **403 Forbidden**: we know who you are, you just can't do this.",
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
