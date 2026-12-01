/* Checks every moving walkthrough: it must parse (js/flow.js does the
   validation) and its nodes must sit far enough apart to stay readable on a
   phone-width stage. Run: node tools/check-flows.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { document: { dispatchEvent() {} }, CustomEvent: function () {} };
ctx.window = ctx;
vm.createContext(ctx);
const run = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
run("js/topics.js");
run("js/flow.js");
fs.readdirSync(path.join(root, "js/data")).filter((f) => f.endsWith(".js")).forEach((f) => {
  const src = fs.readFileSync(path.join(root, "js/data", f), "utf8");
  if (src.includes("registerFlows(")) run("js/data/" + f);
});

let problems = 0, count = 0;
for (const [tid, map] of Object.entries(ctx.window.FLOWS)) {
  if (!ctx.window.GROUPS.some((g) => g.topics.some((t) => t.id === tid))) {
    console.log(`  ${tid}: no such topic`); problems++;
  }
  for (const [title, def] of Object.entries(map)) {
    count++;
    const where = `${tid} / ${title || "(topic)"}`;
    try {
      const F = ctx.window.Flow.parse(def);
      const ns = Object.values(F.nodes);
      ns.forEach((a, i) => ns.slice(i + 1).forEach((b) => {
        if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 40) {
          console.log(`  ${where}: nodes ${a.id} and ${b.id} overlap on a phone`); problems++;
        }
      }));
    } catch (e) { console.log(`  ${where}: ${e.message}`); problems++; }
  }
}
console.log(`\n${count} walkthroughs checked`);
console.log(problems ? `${problems} PROBLEM(S) FOUND` : "ALL WALKTHROUGHS OK");
process.exit(problems ? 1 : 0);
