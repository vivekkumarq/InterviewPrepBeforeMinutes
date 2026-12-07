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
   "s": "You type a class with a `main` method and save it as Hello.java. Right now it is just a text file. No processor can run it, because processors only understand machine code.",
   "add": "dev",
   "note": {
    "dev": "Hello.java"
   }
  },
  {
   "t": "javac compiles it",
   "s": "javac reads your code and checks it for mistakes, such as a wrong type or a missing bracket. Then it turns it into **bytecode**. Bytecode is not for Windows or Linux. It is written for the JVM.",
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
   "s": "Forget a semicolon and javac refuses to continue, pointing at the line. No .class file is produced, so this kind of error can never reach a user. Compile errors are the cheapest bugs you will ever fix.",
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
   "s": "Running `java Hello` starts the JVM. It finds Hello.class, loads it into memory and verifies the bytecode is safe, for example that it does not jump into the middle of an instruction. Only then does `main` run.",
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
   "s": "At first the JVM interprets bytecode one instruction at a time. Methods that run often are spotted and compiled into real machine code by the **JIT** compiler. That is why a Java service gets faster during its first few minutes.",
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
   "s": "Copy the same Hello.class to a Linux server or a Mac and it runs unchanged, because each machine has its own JVM that understands bytecode. That is what *write once, run anywhere* means.",
   "hot": "cls jvm"
  }
 ]
}
});
