/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("kubernetes", {
"": {
 "title": "Kubernetes keeps three copies running",
 "metrics": [
  "Desired",
  "Running"
 ],
 "nodes": {
  "you": "🧑‍💻 kubectl apply@0,50",
  "api": "🧭 Control plane@36,50",
  "p1": "📦 Pod 1@80,8",
  "p2": "📦 Pod 2@80,50",
  "p3": "📦 Pod 3@80,92"
 },
 "steps": [
  {
   "t": "Say what you want",
   "s": "You apply a Deployment that says *I want 3 copies of this image*. You don't say how or where.",
   "go": [
    [
     "you>api: replicas: 3"
    ]
   ],
   "m": {
    "Desired": "3",
    "Running": "0"
   }
  },
  {
   "t": "Kubernetes makes it so",
   "s": "The scheduler picks nodes with room and starts three pods.",
   "go": [
    [
     "api>p1: start",
     "api>p2: start",
     "api>p3: start"
    ]
   ],
   "m": {
    "Running": "+3"
   }
  },
  {
   "t": "A pod dies",
   "tag": "problem",
   "s": "The node running pod 2 crashes. Now only two pods are running.",
   "down": "p2",
   "m": {
    "Running": "!2"
   }
  },
  {
   "t": "The loop notices",
   "tag": "fix",
   "s": "A controller keeps comparing *desired* with *actual*. 3 wanted, 2 running, so it starts a replacement on a healthy node.",
   "go": [
    [
     "api>p2: start new pod"
    ]
   ],
   "up": "p2",
   "m": {
    "Running": "+3"
   }
  },
  {
   "t": "Rolling update",
   "tag": "result",
   "s": "Change the image tag and Kubernetes replaces pods one at a time, waiting for each new one to pass its readiness check. No downtime.",
   "go": [
    [
     "api>p1: v2",
     "api>p2: v2",
     "api>p3: v2"
    ]
   ],
   "k": "You declare the end state; Kubernetes keeps working until reality matches it."
  }
 ]
}
});
