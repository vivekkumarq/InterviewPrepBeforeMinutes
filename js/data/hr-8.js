/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("hr", {
"": {
 "title": "Answering \"tell me about a hard problem\" with STAR",
 "nodes": {
  "s": "🧍 Situation@0,50",
  "t": "🎯 Task@33,12",
  "a": "⚙️ Action@66,88",
  "r": "🏁 Result@100,50"
 },
 "steps": [
  {
   "t": "Situation",
   "s": "Set the scene in a sentence or two: *Our order API slowed to 4 seconds during a sale.* Keep it short.",
   "add": "s"
  },
  {
   "t": "Task",
   "s": "Say what was yours to solve: *I owned the API and had to bring it under 500 ms before the next sale.*",
   "go": [
    [
     "s>t"
    ]
   ]
  },
  {
   "t": "Action",
   "tag": "idea",
   "s": "This is the longest part. What did **you** do? *I profiled it, found an N+1 query, batched it and added a cache.* Say *I*, not *we*.",
   "go": [
    [
     "t>a"
    ]
   ],
   "note": {
    "a": "most of your time"
   }
  },
  {
   "t": "Result",
   "s": "End with a number: *p95 dropped to 300 ms and the next sale had zero timeouts.*",
   "go": [
    [
     "a>r"
    ]
   ],
   "note": {
    "r": "+a number"
   }
  },
  {
   "t": "What it shows",
   "tag": "result",
   "s": "Two minutes, a clear story and a real outcome. Keep three or four of these ready for failure, conflict, ownership and learning.",
   "k": "If you can't name what you did and what changed, pick another story."
  }
 ]
}
});
