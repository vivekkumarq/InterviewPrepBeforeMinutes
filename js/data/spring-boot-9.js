/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("spring-boot", {
"": {
 "title": "What happens when you add one starter",
 "nodes": {
  "pom": "📁 pom.xml@0,50",
  "boot": "🚀 Spring Boot@36,50",
  "auto": "🧠 Auto-config@70,12",
  "tomcat": "🖥️ Tomcat :8080@100,50",
  "you": "🧑‍💻 Your bean@70,88"
 },
 "steps": [
  {
   "t": "Add spring-boot-starter-web",
   "s": "You add one dependency. It pulls in Spring MVC, Jackson for JSON and an embedded Tomcat, in versions that are known to work together.",
   "add": "pom"
  },
  {
   "t": "Boot looks around",
   "s": "On startup, Boot checks what's on the classpath and what you've already configured.",
   "go": [
    [
     "pom>boot: jars on classpath"
    ]
   ]
  },
  {
   "t": "Auto-config fills the gaps",
   "tag": "idea",
   "s": "Tomcat is on the classpath and you haven't defined a server, so Boot sets one up for you. Each auto-config is a rule like that: *if this class exists and you haven't made one, make a default*.",
   "go": [
    [
     "boot>auto: conditions"
    ],
    [
     "auto>tomcat: start on 8080"
    ]
   ]
  },
  {
   "t": "You override it",
   "s": "If you define your own bean, say a custom `ObjectMapper`, Boot backs off and uses yours. Defaults never fight you.",
   "go": [
    [
     "you>auto: my ObjectMapper"
    ]
   ],
   "note": {
    "auto": "backs off"
   }
  },
  {
   "t": "Run a single jar",
   "tag": "result",
   "s": "You get one runnable jar with the server inside. `java -jar app.jar` and it's serving on port 8080.",
   "hot": "tomcat",
   "k": "Run with --debug to see which auto-configs matched and which didn't."
  }
 ]
}
});
