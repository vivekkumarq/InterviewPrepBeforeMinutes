/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("postgresql", {
"": {
 "title": "MVCC: readers and writers don't block each other",
 "nodes": {
  "w": "🧑‍💼 Writer@0,12",
  "r": "👩 Reader@0,88",
  "v1": "📒 balance ₹1000 (old)@60,12",
  "v2": "📒 balance ₹700 (new)@60,88",
  "vac": "🧹 VACUUM@100,50"
 },
 "steps": [
  {
   "t": "A reader starts",
   "s": "A report starts reading account balances. It takes a **snapshot**: it'll see the data as it was at this moment.",
   "go": [
    [
     "r>v1: read"
    ]
   ]
  },
  {
   "t": "A writer updates",
   "s": "Meanwhile a transfer changes the balance to ₹700. Postgres doesn't overwrite the row. It writes a **new version** of it.",
   "go": [
    [
     "w>v2: UPDATE → new row"
    ]
   ],
   "note": {
    "v1": "still there"
   }
  },
  {
   "t": "Nobody waits",
   "tag": "idea",
   "s": "The reader keeps seeing ₹1000 from its snapshot. The writer never waited for the reader, and the reader never waited for the writer.",
   "go": [
    [
     "v1>r: ₹1000",
     "v2>w: committed"
    ]
   ],
   "k": "Each transaction sees the versions that were committed when it started."
  },
  {
   "t": "Old versions pile up",
   "tag": "problem",
   "s": "Once no one needs the old version, it's a **dead tuple**. Lots of updates leave lots of dead rows, and the table bloats.",
   "note": {
    "v1": "!dead"
   }
  },
  {
   "t": "VACUUM cleans up",
   "tag": "fix",
   "s": "Autovacuum removes dead versions and frees the space for reuse. On busy tables, tune it to run more often.",
   "go": [
    [
     "vac>v1: reclaim"
    ]
   ],
   "hide": "v1"
  }
 ]
}
});
