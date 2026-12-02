appendTopic("hr", [
{
  q: "Describe a technically complex project you worked on",
  level: "advanced", hot: true, tags: ["behavioural", "technical"],
  a: `<p>This question separates candidates who <em>did</em> the work from those who were just nearby when it happened. The interviewer will dig into your decisions, so choose a project you can explain in depth.</p>
<p><strong>Structure:</strong> the background, then the hard part, your own contribution, the trade-offs you weighed, the outcome, and what you would do differently.</p>
<blockquote><p><em>"The one I'd pick is an event-driven order platform I built, with two separate services that talk to each other only through Kafka.</em></p>
<p><em>The really hard part was consistency. When an order is placed, I have to save it to the database and publish an event: two systems, with no shared transaction. A crash between the two either loses the event, or publishes one for an order that was rolled back. I used the transactional outbox pattern: the event is written to an outbox table in the same transaction as the order, and a separate relay publishes it from there.</em></p>
<p><em>That gives at-least-once delivery, so the consumer has to be idempotent. I used a processed-events table with a unique constraint on the event ID, written in the same transaction as the change, so a duplicate delivery fails the insert and is skipped cleanly. I also added optimistic locking for stock updates happening at the same time, and dead-letter topics with a limited number of retries. They tell temporary failures apart from permanent ones, so a broken message doesn't block the partition forever.</em></p>
<p><em>The trade-off I accepted is eventual consistency: the order is PENDING for a moment before inventory confirms it. The user can see that, so I made it clear in the status instead of pretending it was instant.</em></p>
<p><em>If I did it again, I'd use Debezium CDC instead of a relay that polls: it's faster, and it can't miss a row."</em></p></blockquote>
<p><strong>Why this answer works:</strong> it names a real problem (writing to two places), explains <em>why</em> the simple approach fails, describes the exact mechanism, admits the cost, and ends with a real improvement. Be ready for follow-up questions on every sentence, because that is the point of the question.</p>`
},
{
  q: "How do you approach learning a new codebase?",
  level: "beginner", hot: true, tags: ["behavioural", "onboarding"],
  a: `<p>A very practical question. They are estimating how long it will take before you are useful.</p>
<blockquote><p><em>"I work from the outside in, instead of trying to read everything.</em></p>
<p><em>First I get it running locally and try the main user flows, because watching the system work tells me more than any diagram. Then I pick one real request and follow it all the way through (controller, service, repository, database), which teaches me the layers, the conventions, and where the boundaries are.</em></p>
<p><em>Then I read the tests. They're usually the best documentation there is: they show what the code is meant to do, edge cases the team has already hit, and what they thought was important enough to protect.</em></p>
<p><em>I look at the data model early, because the schema shapes everything above it. I also look at the git history for the files I'll be working in: <code>git log</code> and <code>blame</code> tell me which areas change all the time and which are stable.</em></p>
<p><em>Then I take a small, real ticket. A bug fix is ideal, because it makes me debug, and that's where you really learn a system. And I write down everything that confused me. That becomes an onboarding note for the next person, which is the one thing a new joiner can contribute straight away."</em></p></blockquote>
<p><strong>What this shows:</strong> a method you can repeat, not just "I read the code". It uses tests and git history as sources of information, which most people forget. And it improves onboarding for others. If you have really done that last part, say so, because it makes you stand out.</p>
<p>A good follow-up to offer: how you handle a codebase with <em>no</em> tests and no documentation. Usually you add tests that pin down the current behaviour around the area you need to change, so you have a safety net before you touch anything.</p>`
},
{
  q: "Tell me about a time you disagreed with a technical decision",
  level: "advanced", hot: true, tags: ["behavioural", "conflict"],
  a: `<p>They are checking whether you can push back in a helpful way, <em>and</em> fully support a decision that goes against you. Both halves matter. A candidate who only describes winning seems hard to work with.</p>
<blockquote><p><em>Situation: The team was planning to add a second database, a document store, for a feature that needed flexible fields that users could define themselves.</em></p>
<p><em>Task: I had concerns, but it wasn't my decision to make alone.</em></p>
<p><em>Action: Instead of objecting in the meeting, I asked what exactly we needed that our existing PostgreSQL couldn't do. The answer was a flexible schema. So I built a small prototype using JSONB with a GIN index and benchmarked it against the queries we expected. It handled them easily.</em></p>
<p><em>I presented it as a comparison, not a counter-argument: here's what each option costs us. A second datastore means one more thing to back up, monitor and secure, and another place where data can get out of step. JSONB stays in one transaction and one system to run. I was clear about when I'd be wrong: if the volume or the shape of the queries grew beyond what JSONB handles well, the document store would win.</em></p>
<p><em>Result: We went with JSONB, and it's still serving that feature. But the part I'd stress is that the conversation changed from an argument about preferences into a decision backed by evidence, and we wrote down the conditions under which we'd look at it again.</em></p></blockquote>
<p><strong>Have a second story ready where you lost</strong>, because that is often the follow-up. The strong version: you raised the concern clearly, the decision went the other way, you committed fully and helped make it work, and either it worked out (you were wrong, and you say so) or the risk came true and you had already written down how to handle it.</p>
<p><strong>You could say:</strong> "disagree and commit". Interviewers listen for it, because it shows you can hold a strong opinion without getting in the way.</p>`
},
{
  q: "How do you handle production incidents?",
  level: "advanced", hot: true, tags: ["behavioural", "production"],
  a: `<p>Answer with a <em>procedure</em>, because the interviewer wants to know you will be calm and methodical at 3am.</p>
<ol>
<li><strong>Check the impact first, not the cause.</strong> How many users, which flows, and is money affected? That decides how urgent it is and who needs to be involved.</li>
<li><strong>Communicate early.</strong> Post in the incident channel: what is broken, what the impact is, and who is investigating. Silence during an incident is worse than uncertainty, because people start doing the same work twice.</li>
<li><strong>Stop the damage before finding the cause.</strong> Roll back, turn off the feature flag, scale up, or fail over. Getting the service back and understanding the cause are separate jobs, and users only care about the first.</li>
<li><strong>Ask "what changed?"</strong> Most incidents follow a deploy, a config change, a shift in traffic, or a problem in something you depend on. Deploy markers on dashboards make this a ten-second question.</li>
<li><strong>Find the cause with evidence</strong>: traces, metrics, logs searched by correlation ID, and thread and heap dumps if it is a JVM problem. Form a theory, test it, and drop it quickly if it is wrong instead of getting attached to it.</li>
<li><strong>Fix it, check it, and confirm recovery</strong> on the same metric that raised the alert.</li>
<li><strong>A blameless post-mortem</strong>: a timeline, what contributed, and action items with owners. The question is "what about our system allowed this?", never "who did it?".</li>
</ol>
<blockquote><p><em>"We had API failures now and then at peak times. I checked recent changes first. Nothing had been deployed. Then the metrics showed latency spikes that lined up with GC pauses, not with how many requests came in. I took a heap dump while it was happening and found a cache that never removed anything. The quick fix was a restart to buy time; the real fix was a size-limited cache with a TTL. The more useful outcome was that we couldn't see cache size anywhere, so I added that metric across our services, with an alert on it."</em></p></blockquote>
<p><strong>The detail that impresses:</strong> keeping "stop the damage" separate from "find the cause", and ending with a <em>change to the whole system</em>, not just the fix. That is the difference between firefighting and engineering.</p>`
},
{
  q: "How do you prioritise when everything is urgent?",
  level: "advanced", tags: ["behavioural", "process"],
  a: `<blockquote><p><em>"I try to make the trade-off visible instead of quietly soaking it up, because quietly working longer hours hides a real capacity problem from the people who can fix it.</em></p>
<p><em>In practice, I sort by impact and by how easy things are to undo. Anything affecting production or blocking other people comes first: a colleague waiting on my review costs two people's time, not one. Then work with a hard external deadline. Then everything else.</em></p>
<p><em>Then I go back to whoever owns the priorities and say: 'These three things are all marked urgent. I can deliver two this sprint. Which two?' Almost every time, one turns out to be less urgent than it looked, or someone else can take it. Asking that question is usually faster than trying to do all three badly.</em></p>
<p><em>I also flag risks early, not at the deadline. Saying on day two that something won't fit gives people options. Saying it on the last day gives them none."</em></p></blockquote>
<p><strong>Frameworks worth naming if they ask:</strong> impact versus effort, the Eisenhower matrix (urgent and important), and cost of delay. But the honest point is that in most teams the real skill is not the framework. It is having the conversation with the person who owns the priorities, instead of trying to be a hero.</p>
<p><strong>A strong extra point:</strong> say that you deliberately tell <em>urgent</em> apart from <em>important</em>. Production incidents and interruptions are always urgent and will eat up everything if you let them. So protecting time for important work that is not urgent (tests, refactoring, documentation) is a conscious decision, not something that happens by itself.</p>`
},
{
  q: "What questions reveal whether a company is a good place to work?",
  level: "advanced", tags: ["closing", "evaluation"],
  a: `<p>You are judging them too. These questions get honest, telling answers, because they are specific enough to be hard to spin:</p>
<p><strong>On how healthy the engineering is:</strong></p>
<ul>
<li>"How long does it take for a merged commit to be running in production?" This shows how mature their CI/CD is, and how much friction you will hit every day.</li>
<li>"How often do you deploy?" Daily suggests good automation and small changes; monthly suggests a heavy release process.</li>
<li>"What happens when the build breaks on main?" This shows whether people really take ownership of quality.</li>
<li>"How much time does the team spend on unplanned work?" A good sign of how much technical debt and operational load there is.</li>
</ul>
<p><strong>On how decisions are made:</strong></p>
<ul>
<li>"How was the last big architecture decision made, and who was involved?"</li>
<li>"How do engineers influence what gets built, and not only how?"</li>
<li>"When did the team last push back on a deadline, and what happened?"</li>
</ul>
<p><strong>On what the team is really like:</strong></p>
<ul>
<li>"What does on-call look like? How often does someone get paged outside working hours?"</li>
<li>"What's the most frustrating part of working here?" This is the most valuable question you can ask. A thoughtful, specific answer shows honesty and self-awareness; "nothing really" suggests either a rehearsed script or that they have not thought about it.</li>
<li>"Why did the last person in this role leave?"</li>
<li>"Six months from now, what would make you say hiring me was a success?"</li>
</ul>
<p><strong>Warning signs to listen for:</strong> nobody can describe the deployment process, "we're like a family" used to excuse long hours, no time set aside for testing or technical debt, heavy on-call treated as normal, lots of people leaving the team, and vague or evasive answers about why the role is open.</p>
<p><strong>Good signs:</strong> specific, concrete answers with examples, a willingness to name real problems, engineers involved in product decisions, and proof that they keep improving. "We changed X after a retro" is worth more than any stated value.</p>`
}
]);
