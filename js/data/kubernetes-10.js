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
   "s": "You apply a Deployment that says *I want 3 copies of this image running*. You do not say which machines to use or how to start them. You only describe the result you want.",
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
   "s": "The scheduler finds nodes with enough free CPU and memory and starts three pods. Each pod runs one copy of your container.",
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
   "s": "The node running pod 2 crashes, and now only two pods are running. Nobody has been paged yet, and nobody needs to be.",
   "down": "p2",
   "m": {
    "Running": "!2"
   }
  },
  {
   "t": "The loop notices",
   "tag": "fix",
   "s": "A controller is constantly comparing what you asked for with what is actually running. 3 wanted, 2 running, so it starts a replacement pod on a healthy node. This loop is the core idea behind Kubernetes.",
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
   "s": "Change the image tag and Kubernetes replaces pods one at a time. It waits for each new pod to pass its readiness check before removing an old one, so users never see downtime.",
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
