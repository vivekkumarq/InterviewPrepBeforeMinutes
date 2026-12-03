registerTopic("hr", [
{
  q: "Tell me about yourself",
  level: "beginner", hot: true, tags: ["opening"],
  a: `<p>This is not your life story. It is a 60–90 second pitch that sets up everything that comes after it. Use <strong>Present, then Past, then Future</strong>:</p>
<ol>
<li><strong>Present (20s)</strong>: your current role, the scale you work at, and what you are responsible for.</li>
<li><strong>Past (30s)</strong>: two or three highlights that lead towards <em>this</em> job. Not a list in date order.</li>
<li><strong>Future (20s)</strong>: why this role, at this company, right now.</li>
</ol>
<blockquote><p><em>"I'm a software engineer with four years of backend experience, currently at Netcracker, where I build microservices in Java and Spring Boot for large telecom platforms. The services I work on are used by carriers like Etisalat.</em></p>
<p><em>Most of my work is GraphQL and REST API development, event-driven communication with Kafka, and deploying to Kubernetes through CI/CD pipelines. Two things outside my day job matter to me. I contribute to open source: I've had two pull requests merged into OpenAPI Generator, which has around 27,000 stars. And I build and ship whole products end to end, like an online exam platform for JEE, built with Spring Boot and Angular, that's live and being used.</em></p>
<p><em>I'm looking for a role where I can go deeper into distributed systems and own more of the architecture, which is why this position caught my eye."</em></p></blockquote>
<p><strong>Why this works:</strong> it is specific (named technologies, named scale). It shows instead of claims ("two merged PRs" beats "I'm passionate about open source"). And it ends by handing the interviewer an obvious next question. Practise it out loud until it sounds natural, not memorised.</p>`
},
{
  q: "What is the STAR method and how do you use it?",
  level: "beginner", hot: true, tags: ["framework"],
  a: `<p>Answer every behavioural question ("tell me about a time when…") with <strong>STAR</strong>:</p>
<ul>
<li><strong>Situation (15%)</strong>: short background. What was the project, and what was at stake?</li>
<li><strong>Task (15%)</strong>: <em>your</em> own responsibility. Not the team's.</li>
<li><strong>Action (55%)</strong>: what <strong>you</strong> did, step by step, including the decisions you made and why. This is most of the answer.</li>
<li><strong>Result (15%)</strong>: how it turned out, with numbers where you can, plus what you learned.</li>
</ul>
<blockquote><p><strong>Example: "Tell me about a difficult production issue."</strong></p>
<p><em>Situation: A customer-facing API kept failing now and then during peak hours. We couldn't reproduce it in the test environments.</em></p>
<p><em>Task: I picked it up because the module involved was one I owned.</em></p>
<p><em>Action: I started from the metrics, not the code. The latency spikes lined up with garbage collection pauses, not with how many requests came in. I took thread dumps and a heap dump while it was happening and found a cache that never removed anything, so it grew until full GCs took over. I added a size-limited cache with a TTL, added a metric for the cache size, and set an alert so it would show up early next time instead of as an outage.</em></p>
<p><em>Result: The spikes stopped and p99 latency dropped noticeably. The bigger lesson was that we couldn't see cache growth anywhere, so I raised it, and we added the same metric across our services.</em></p></blockquote>
<p><strong>Prepare 6–8 stories</strong> covering: a technical challenge, a conflict, a failure, leading something, a tight deadline, learning something new, and a time you improved something nobody asked you to. Most behavioural questions fit one of them.</p>`
},
{
  q: "What are your strengths and weaknesses?",
  level: "beginner", hot: true, tags: ["classic"],
  a: `<p><strong>Strengths</strong>: pick two that matter for the role, and <em>prove</em> each one with a specific example instead of an adjective.</p>
<blockquote><p><em>"Two things. First, I'm methodical about debugging. I look at metrics, logs and thread dumps before I look at the code, which has saved a lot of guesswork on production issues. Second, I finish things end to end. I built and deployed an exam platform on my own (backend, frontend, login, deployment and tests), so I'm comfortable owning something all the way to production instead of handing it off at the API."</em></p></blockquote>
<p><strong>Weakness</strong>: it must be a <em>real</em> weakness, together with what you are doing about it. Interviewers are testing how well you know yourself, and everyone can see through "I work too hard" or "I'm a perfectionist."</p>
<blockquote><p><em>"I used to spend too long trying to solve things alone before asking, because I saw asking as failing. On one task I lost most of a day to a configuration problem that the person next to me had already solved. Now I give myself a fixed time limit, usually about 45 minutes, and if I haven't made progress I ask, explaining what I've already tried. It's made me faster, and honestly, those conversations often turn up better approaches than the one I was heading for."</em></p></blockquote>
<p><strong>Rules:</strong> never name a weakness that is central to the job ("I'm not good at writing tests" in an engineering interview). Never give a fake weakness. And always finish on what you did to fix it, not on the flaw.</p>`
},
{
  q: "Why do you want to leave your current company?",
  level: "beginner", hot: true, tags: ["classic", "sensitive"],
  a: `<p><strong>The one absolute rule: never criticise your current employer, manager or colleagues.</strong> Whatever the truth, being negative here looks like a risk. The interviewer assumes you will talk about them the same way next year.</p>
<p>Put it as <strong>moving towards something</strong>, not running away from something:</p>
<blockquote><p><em>"I've had a good four years at Netcracker. I've grown a lot, worked on services used by major carriers, and been recognised for it. What I'm looking for now is more depth in distributed systems, and more ownership of architecture decisions instead of building inside a design someone else made. From what I've read about this role and your platform, that's exactly the kind of problem you're working on."</em></p></blockquote>
<p><strong>Good reasons to give:</strong> growing into a new area, more ownership or scope, a domain or product you find really interesting, technical challenges at a different scale, and a role that fits better with where you want to be in three years.</p>
<p><strong>If the real reason is pay</strong>, you can say so honestly, but pair it with a real reason, and never make it the only one. If the real reason is a bad manager or team, turn it into what you are looking for: "I'm looking for a team with a strong culture of code review and mentoring."</p>`
},
{
  q: "Where do you see yourself in five years?",
  level: "beginner", tags: ["classic"],
  a: `<p>They are checking three things: do you have a direction, does that direction fit this role, and are you likely to stay long enough to be worth hiring?</p>
<blockquote><p><em>"In five years I want to be the person a team relies on for hard backend and distributed systems problems: someone who owns the design of a big part of the platform, not just the building of it. I'd like to be mentoring engineers and helping make architecture decisions, not only carrying them out.</em></p>
<p><em>I'm choosing the technical track on purpose, not management. What I want from the next few years is depth: scale, reliability, and the kind of problems where the answer isn't obvious."</em></p></blockquote>
<p><strong>Do:</strong> show ambition in a direction this role actually leads. Talk about skills, scope and impact, not job titles.</p>
<p><strong>Avoid:</strong> "in your job" (sounds hostile), "running my own startup" (says you are leaving), "I don't know" (says you drift), and naming a title with a timeline you cannot control ("Senior Architect in three years").</p>
<p>If you really do not know, say so honestly but give a direction: <em>"I'm not fixed on a title. What I'm sure about is that I want to go deeper technically and be trusted with bigger design decisions."</em></p>`
},
{
  q: "Tell me about a time you failed or made a mistake",
  level: "advanced", hot: true, tags: ["behavioural"],
  a: `<p>This question tells the interviewer a lot. They want to know whether you take ownership, whether you learn, and whether you are honest. A candidate who says they have never failed is either inexperienced or not being straight.</p>
<p><strong>Pick a real mistake with real consequences, but one you fixed and learned from.</strong> Not something catastrophic that could not be undone, and not something tiny.</p>
<blockquote><p><em>Situation: I pushed a change that added a database index to a large table, during a normal working-hours deployment.</em></p>
<p><em>Task: It was my change and my deployment.</em></p>
<p><em>Action: The migration took an exclusive lock and blocked writes on that table for several minutes, which caused API timeouts. I saw the errors in monitoring, checked the running queries, and understood what was happening. I didn't try to hide it. I flagged it in the channel straight away, so people weren't debugging blind, and once it finished I confirmed the service had recovered.</em></p>
<p><em>Result: The impact was a few minutes of slow writes, with no data lost. Afterwards I wrote up what happened, and we changed two things: indexes are now created with CONCURRENTLY, and migrations that touch large tables run outside peak hours with a lock timeout set. I also added it to our migration checklist, so nobody repeats it.</em></p></blockquote>
<p><strong>What makes this a strong answer:</strong> clear ownership ("it was my change"), no blaming, quick and honest communication, a real fix, and a <em>change to the process</em> so it cannot happen again. That last part is what separates a senior answer from a junior one.</p>`
},
{
  q: "Tell me about a conflict with a colleague",
  level: "advanced", hot: true, tags: ["behavioural"],
  a: `<p>They are checking whether you can disagree professionally, and whether you keep conflicts about ideas instead of people. Never describe a colleague as difficult, unreasonable or incompetent.</p>
<blockquote><p><em>Situation: A colleague and I disagreed on how to keep data consistent between two services. They wanted a synchronous call, so the data was always consistent. I wanted an event-driven approach, where the data catches up a moment later.</em></p>
<p><em>Task: We were blocking each other, and the sprint was moving on.</em></p>
<p><em>Action: Instead of arguing more in review comments, I asked for 30 minutes at a whiteboard. First I made sure I could explain their position back to them accurately. Their worry was that out-of-date data would confuse users, which was fair. I explained mine: a chain of synchronous calls meant our service would go down whenever theirs did. We agreed the real question wasn't a technical preference. It was how out of date the data could be. We took that to the product owner, who said a few seconds was fine. That settled it. We went with events, and I added a PENDING state in the UI so the delay was visible instead of confusing.</em></p>
<p><em>Result: We shipped it, and keeping the services separate paid off within a month, when their service went down and ours kept working. More importantly, we've used the same approach since: lift the disagreement up to the requirement instead of arguing about how to build it.</em></p></blockquote>
<p><strong>The pattern that works:</strong> really understand their position, find the question underneath, use data or the person who decides to settle it, commit fully to the outcome even if it was not your idea, and keep the relationship good. "Disagree and commit" is a phrase worth using.</p>`
},
{
  q: "What is your greatest achievement?",
  level: "beginner", tags: ["behavioural"],
  a: `<p>Choose something with <strong>impact you can measure</strong> and a clear description of <em>your</em> part. Technical achievements work best in an engineering interview, but describe the impact in terms someone non-technical would care about.</p>
<blockquote><p><em>"Two I'd pick, for different reasons.</em></p>
<p><em>Professionally, I got two pull requests merged into OpenAPI Generator, which a huge number of teams use and has around 27,000 stars. One fixed a crash at startup that hit every client made by the Rust server generator. The other brought the Kotlin JAX-RS generator's documentation up to the level of the Java one. What made it satisfying wasn't the code. It was working inside an unfamiliar 500,000-line codebase, following their conventions, regenerating all the samples, and getting it through review by maintainers who had never met me.</em></p>
<p><em>The one I'm personally proudest of is MathStrokes, an online exam platform for JEE that I built and shipped end to end. Teachers write questions in LaTeX, and students take timed papers with a clock controlled by the server and attempts they can resume. It's live and being used. I wrote 63 unit tests and over 100 end-to-end checks, because a wrong mark on a student's exam is not a bug you can shrug off."</em></p></blockquote>
<p><strong>Why this structure works:</strong> the first shows you can work to a high standard in someone else's codebase. The second shows ownership and care about getting things right. Both can be checked, which makes them believable.</p>`
},
{
  q: "How do you handle pressure and tight deadlines?",
  level: "beginner", tags: ["behavioural"],
  a: `<p>Answer with a <em>method</em>, then an example. "I work well under pressure" on its own tells them nothing.</p>
<blockquote><p><em>"Three things, in order.</em></p>
<p><em>First, I get clear on what really has to ship. Usually a 'must have everything' list has three real must-haves and several nice-to-haves, and nobody has said so out loud. I make that clear early, with the product owner.</em></p>
<p><em>Second, I raise risks early, not late. If I can see on day two that the timeline won't hold, saying so on day two gives people options. Saying so on the deadline gives them none. That conversation is uncomfortable, but it's part of the job.</em></p>
<p><em>Third, I'm careful about what I give up. Under pressure I'll cut scope, but I won't cut tests on the critical path or skip code review, because that swaps a small delay now for a much bigger one later. In production support work I've seen exactly that happen.</em></p>
<p><em>We had a release where an integration we relied on changed its contract a week before go-live. I flagged it the day I found it, we agreed to ship the two core flows and push the third back, and it went out on time without an incident."</em></p></blockquote>
<p><strong>What this shows:</strong> prioritising, speaking up early, and judgement about which corners are safe to cut. Those are the three things "handles pressure" really means to a hiring manager.</p>`
},
{
  q: "How do you keep your skills up to date?",
  level: "beginner", tags: ["motivation"],
  a: `<p>Be <strong>specific, and give things they can check</strong>. "I read blogs and watch tutorials" is what everyone says, and it tells them nothing.</p>
<blockquote><p><em>"Mostly by building things, because just reading doesn't stick for me.</em></p>
<p><em>I've built several projects just to learn patterns I hadn't used at work. One is an event-driven order platform where I properly built the transactional outbox, idempotent consumers and a choreographed saga. Another is a multi-tenant billing service, to understand how Keycloak keeps tenants apart and how proration works. Those taught me far more than reading about sagas would have.</em></p>
<p><em>I also contribute to open source. Getting two PRs merged into OpenAPI Generator meant reading a large, unfamiliar codebase and working to someone else's standards, which is a different skill from writing your own code.</em></p>
<p><em>Day to day, I actually read the Spring and Java release notes instead of picking things up by chance. Virtual threads in Java 21 and the Spring Boot 3 changes both affected decisions I was making at work. And I write things up, because explaining something is how I find out whether I really understood it."</em></p></blockquote>
<p>Every claim here has proof behind it: repositories, merged PRs, specific features. Name what you have actually done, and be ready for follow-up questions on any of it.</p>`
},
{
  q: "How should you handle salary expectations?",
  level: "advanced", hot: true, tags: ["negotiation", "sensitive"],
  a: `<p><strong>The principle: whoever names a number first sets the starting point for the negotiation.</strong> Try to put it off, but not so much that it gets awkward.</p>
<p><strong>If they ask early, sidestep it once, politely:</strong></p>
<blockquote><p><em>"I'd like to understand the role and scope a bit more first. Could you share the budgeted range for this position? I'm confident we can agree if the role is the right fit."</em></p></blockquote>
<p><strong>If they press, give a researched range, not a single number:</strong></p>
<blockquote><p><em>"Based on my four years of backend experience with Java, Spring Boot, microservices and Kafka, and what I'm seeing for similar roles in Bengaluru, I'm looking in the range of X to Y. That said, I care about the overall package and the work itself, so I'd want to look at the whole picture."</em></p></blockquote>
<p><strong>Preparation matters more than technique:</strong></p>
<ul>
<li>Research real ranges for your level, tech stack and city: levels.fyi, AmbitionBox, Glassdoor, and people you know. Having data keeps you calm.</li>
<li>Know your three numbers: the lowest you would <em>walk away</em> at, a realistic <em>target</em>, and an ambitious but defensible <em>ask</em>. Quote a range whose <em>bottom</em> you would really accept, because they will offer the bottom.</li>
<li>Look at the whole package: base pay, bonus, equity, notice period, remote flexibility, learning budget, and on-call load.</li>
<li>Never inflate your current salary. Background checks are routine, and it ends offers.</li>
<li>When you get an offer, it is completely normal to say: <em>"Thank you, could I take a day to look it over?"</em> Do not accept on the call.</li>
</ul>
<p><strong>Stay polite and gracious throughout.</strong> Negotiate on the value you bring, never on what you personally need.</p>`
},
{
  q: "Why should we hire you? / Why this company?",
  level: "advanced", hot: true, tags: ["closing"],
  a: `<p>These are the same question from two sides: how well does what they need <em>fit</em> what you bring? A generic answer here is the most common way strong candidates lose offers.</p>
<p><strong>"Why this company" needs real research.</strong> Read the job description carefully, look at their engineering blog, products and recent news, and know what the team actually builds.</p>
<blockquote><p><em>"Three reasons. First, the role is clearly backend microservices at scale, which is what I've spent four years doing (Java, Spring Boot, Kafka, Kubernetes), so I'd be useful quickly instead of learning the stack. Second, from your engineering blog it looks like you're dealing with event-driven consistency problems at a scale I haven't worked at yet, and that's exactly where I want to go deeper. And third, [something concrete: the product, their open-source work, how their team is organised]."</em></p></blockquote>
<p><strong>"Why should we hire you"</strong>: match your proof directly to what they asked for:</p>
<blockquote><p><em>"You need someone who can own backend services end to end, and that's what I do. I've built and shipped services used by major carriers, and I've also shipped a whole product on my own, so I'm comfortable across the stack when needed. You mentioned event-driven architecture. I've built the outbox pattern, idempotent consumers and sagas, at work and in my own projects, including the failure cases. And nobody needs to tell me to write tests or think about monitoring. That's already how I work."</em></p></blockquote>
<p><strong>Structure:</strong> match their top three requirements to three pieces of proof. Confident and specific, never arrogant.</p>`
},
{
  q: "What questions should you ask the interviewer?",
  level: "advanced", hot: true, tags: ["closing"],
  a: `<p><strong>Never say "no, I'm good."</strong> It sounds like you are not interested, and it wastes your only chance to judge <em>them</em>. Prepare 5–6 questions and ask 2–3 that fit.</p>
<p><strong>About the work:</strong></p>
<ul>
<li>"What would I be working on in the first three months?"</li>
<li>"What's the biggest technical challenge the team is facing right now?"</li>
<li>"How much of the work is new development, and how much is maintaining existing systems?"</li>
</ul>
<p><strong>About how engineering works</strong>, which tells you the most about daily life:</p>
<ul>
<li>"What does your deployment process look like? How often do you release, and who does it?"</li>
<li>"How do you handle code review and testing? What's expected before something is merged?"</li>
<li>"How is on-call organised, and how often does the team get paged?"</li>
<li>"How do you decide which technical debt gets fixed?"</li>
</ul>
<p><strong>About the team and growth:</strong></p>
<ul>
<li>"How is the team organised, and who would I work with most closely?"</li>
<li>"What does growth look like here for someone on the technical track?"</li>
<li>"What's something you'd change about how the team works?" An honest answer tells you a lot.</li>
</ul>
<p><strong>A closing question that is always worth asking:</strong></p>
<blockquote><p><em>"Is there anything about my background that makes you hesitate? I'd rather address it now than leave it unanswered."</em></p></blockquote>
<p>That question is uncomfortable, and it works. It lets you correct a misunderstanding before they decide, and it shows confidence.</p>
<p><strong>Do not ask</strong> about salary, leave policy or working hours in a first technical round. Save those for HR or the offer stage.</p>`
},
{
  q: "How do you explain a career gap or a short stint?",
  level: "advanced", tags: ["sensitive"],
  a: `<p><strong>Be brief, honest and unapologetic, then move the conversation forward.</strong> The worst approach is a long, defensive explanation, because it suggests you think it is a bigger problem than it is.</p>
<p><strong>For a gap:</strong></p>
<blockquote><p><em>"I took six months out for [family responsibility / health / moving / focused upskilling]. During that time I [built X, completed Y, contributed to Z], so I kept up to date. That's sorted now, and since then I've been fully focused on getting back into a strong backend role."</em></p></blockquote>
<p><strong>For a short job:</strong></p>
<blockquote><p><em>"The role turned out to be quite different from what was described. It was mainly maintaining an old system, not the new backend work we discussed in the interviews. I gave it a fair go, raised it with my manager, and when it was clear it wasn't going to change, I decided it was better to move than to stay somewhere I couldn't do my best work. Since then I've been much more careful to ask specific questions about scope, which is partly why I'm asking you detailed questions today."</em></p></blockquote>
<p><strong>Rules:</strong></p>
<ul>
<li>Never lie or blur dates. Background checks find it, and dishonesty ends offers that a gap never would have.</li>
<li>Show what you did with the time. Learning, contributing and building all count.</li>
<li>Do not speak badly of the previous employer, even when it is deserved.</li>
<li>Answer in 30 seconds and stop. How confidently you say it matters more than what you say.</li>
</ul>`
},
{
  q: "How do you handle feedback and code review?",
  level: "beginner", tags: ["collaboration"],
  a: `<p>They are checking whether you can take coaching, and whether you make reviews useful instead of a fight.</p>
<blockquote><p><em>"I treat review comments as being about the code, not about me. That sounds obvious, but it took real effort early on. In practice, I do three things.</em></p>
<p><em>I make my code easy to review: small pull requests, a description that explains why and not just what, and reviewing it myself before I ask anyone else. A 900-line PR gets waved through; a 200-line one gets a proper look, which is the whole point.</em></p>
<p><em>When I get a comment I don't agree with, I ask questions instead of defending myself. Usually the reviewer knows something about the system that I don't, and when they don't, the discussion still makes the code better. If we still disagree after that, I bring in a third person instead of letting it stall.</em></p>
<p><em>When I review other people's code, I try to be specific and keep blocking issues separate from preferences. 'This will throw an NPE if the list is empty' and 'I'd personally name this differently' are very different comments, and labelling which is which saves a lot of friction."</em></p></blockquote>
<p><strong>Have an example ready</strong> of feedback that really changed how you work, because that is the follow-up. Something like: a reviewer pointing out that you were catching and logging exceptions instead of letting them pass up, and how that changed the way you handle errors.</p>`
},
{
  q: "What are the red flags to avoid in any interview?",
  level: "beginner", hot: true, tags: ["checklist"],
  a: `<ul>
<li><strong>Criticising a previous employer, manager or colleague.</strong> The single most damaging thing you can do, however justified it is.</li>
<li><strong>Taking credit for team work.</strong> Say "I" for what you did and "we" for what the team did. Interviewers dig into this, and mixing them up is obvious.</li>
<li><strong>Exaggerating your skills.</strong> If your CV says Kafka, expect to explain consumer groups, offsets and delivery guarantees. Getting caught out on one thing makes them doubt everything else.</li>
<li><strong>Saying "I don't know" and stopping.</strong> Say instead: "I haven't used that directly. My understanding is X. Is that the right direction?" Reasoning out loud scores far better than silence.</li>
<li><strong>Not asking any questions.</strong> It looks like you do not care.</li>
<li><strong>Vague answers with no numbers or details.</strong> "Improved performance" means nothing; "cut p99 latency from 1.2s to 300ms by fixing an N+1 query" means everything.</li>
<li><strong>Knowing nothing about the company.</strong> Ten minutes of research is the minimum courtesy.</li>
<li><strong>Getting defensive when challenged.</strong> Interviewers often push back on purpose, to see whether you can change your view when given evidence. Engaging with the challenge is the right response.</li>
<li><strong>Rambling.</strong> Aim for 1–2 minutes per behavioural answer, then stop and let them ask a follow-up.</li>
<li><strong>Poor logistics</strong>: arriving late, bad audio, a distracting background, or a camera that does not work.</li>
</ul>
<blockquote><p><strong>The mindset that helps:</strong> an interview is two professionals working out whether there is a fit. You are judging them too. Seeing it that way removes most of the nerves, and confident, curious candidates do better in interviews than anxious ones.</p></blockquote>`
}
]);
