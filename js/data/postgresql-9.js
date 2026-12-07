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
   "s": "A report starts reading account balances. Postgres gives it a **snapshot**, so it will see the data exactly as it was at this moment, even if other transactions change it later.",
   "go": [
    [
     "r>v1: read"
    ]
   ]
  },
  {
   "t": "A writer updates",
   "s": "Meanwhile a transfer changes the balance to ₹700. Postgres does not overwrite the old row. It writes a **new version** of the row and marks which transaction created it.",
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
   "s": "The reader keeps seeing ₹1000 from its snapshot, and the writer commits ₹700. Neither waited for the other. This is why a long report in Postgres does not block the transactions running alongside it.",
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
   "s": "Once no running transaction can see the old version, it becomes a **dead tuple**. Busy tables with lots of updates collect lots of dead rows, and the table and its indexes grow larger than the live data.",
   "note": {
    "v1": "!dead"
   }
  },
  {
   "t": "VACUUM cleans up",
   "tag": "fix",
   "s": "Autovacuum removes dead versions and marks the space as reusable. On busy tables, tune it to run more often, or bloat will slow down every query that has to read past dead rows.",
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
