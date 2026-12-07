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
   "s": "Set the scene in one or two sentences: *Our order API slowed to 4 seconds during a sale.* Give only the context the listener needs. Long backstories eat the time you need for the important part.",
   "add": "s"
  },
  {
   "t": "Task",
   "s": "Say what was yours to solve: *I owned the API and had to get it under 500 ms before the next sale.* This shows your responsibility and gives the story a clear goal.",
   "go": [
    [
     "s>t"
    ]
   ]
  },
  {
   "t": "Action",
   "tag": "idea",
   "s": "This is the longest part, so say what **you** actually did: *I profiled it, found an N+1 query, batched it and added a cache.* Say \"I\", not \"we\". The interviewer is assessing you, not your team.",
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
   "s": "End with a result you can measure: *p95 dropped to 300 ms, and the next sale had zero timeouts.* A number makes the story believable and shows you checked that the fix worked.",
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
   "s": "The whole answer takes about two minutes and tells a clear story with a real outcome. Prepare three or four of these in advance, covering a failure, a conflict, ownership and something you learned.",
   "k": "If you can't name what you did and what changed, pick another story."
  }
 ]
}
});
