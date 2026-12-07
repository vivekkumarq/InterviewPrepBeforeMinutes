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
   "s": "You add one dependency, `spring-boot-starter-web`. It pulls in Spring MVC, Jackson for JSON and an embedded Tomcat, all in versions that are known to work together. You no longer pick each version by hand.",
   "add": "pom"
  },
  {
   "t": "Boot looks around",
   "s": "On startup, Spring Boot looks at what is on the classpath and at what you have already configured yourself. Those two facts decide everything it does next.",
   "go": [
    [
     "pom>boot: jars on classpath"
    ]
   ]
  },
  {
   "t": "Auto-config fills the gaps",
   "tag": "idea",
   "s": "Tomcat is on the classpath and you have not defined a server, so Boot creates one on port 8080. Every auto-configuration is a rule like this: *if this class exists and you have not made one yourself, make a sensible default*.",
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
   "s": "If you define your own bean, such as a custom `ObjectMapper`, Boot backs off and uses yours. Defaults fill the gaps, they never override you.",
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
   "s": "You get one runnable jar with the server inside. Run `java -jar app.jar` and it is serving on port 8080. If you want to know why something was or was not configured, start with `--debug` to see the report.",
   "hot": "tomcat",
   "k": "Run with --debug to see which auto-configs matched and which didn't."
  }
 ]
}
});
