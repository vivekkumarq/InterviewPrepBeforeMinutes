/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("java-basics", {
"": {
 "title": "What happens when you run java Hello",
 "metrics": [
  "Speed"
 ],
 "nodes": {
  "dev": "🧑‍💻 Your code@0,50",
  "javac": "⚙️ javac@33,12",
  "cls": "📁 Hello.class@33,88",
  "jvm": "☕ JVM@66,50",
  "cpu": "🖥️ CPU@100,50"
 },
 "steps": [
  {
   "t": "You write Hello.java",
   "s": "You type a class with a `main` method and save it as Hello.java. Right now it's just text. No computer can run it yet.",
   "add": "dev",
   "note": {
    "dev": "Hello.java"
   }
  },
  {
   "t": "javac compiles it",
   "s": "javac reads your code, checks it for mistakes like a wrong type or a missing bracket, and turns it into **bytecode**. Bytecode isn't for Windows or Linux. It's for the JVM.",
   "go": [
    [
     "dev>javac: Hello.java"
    ],
    [
     "javac>cls: bytecode"
    ]
   ]
  },
  {
   "t": "A typo stops it here",
   "tag": "problem",
   "s": "Forget a semicolon and javac refuses, pointing at the line. No .class file is made, so a compile error can never reach a user.",
   "go": [
    [
     "dev>javac: Hello.java"
    ],
    [
     "javac>dev!: ';' expected"
    ]
   ],
   "k": "Compile errors are the cheap ones. They're caught on your laptop, not in production."
  },
  {
   "t": "java Hello starts the JVM",
   "s": "Running `java Hello` starts the JVM. It finds Hello.class, loads it into memory and checks the bytecode is safe before running a single line.",
   "go": [
    [
     "cls>jvm: load + verify"
    ]
   ],
   "m": {
    "Speed": "slow start"
   }
  },
  {
   "t": "The JIT warms up",
   "tag": "idea",
   "s": "At first the JVM interprets bytecode line by line. Code that runs a lot gets compiled into real machine code by the **JIT** compiler. That's why a Java service gets faster after a few minutes.",
   "go": [
    [
     "jvm>cpu: machine code"
    ],
    [
     "cpu>jvm: result"
    ]
   ],
   "m": {
    "Speed": "+fast"
   }
  },
  {
   "t": "Same file, any machine",
   "tag": "result",
   "s": "Copy the same Hello.class to a Linux server or a Mac and it runs as is, because each machine has its own JVM. That's what people mean by *write once, run anywhere*.",
   "hot": "cls jvm"
  }
 ]
}
});
