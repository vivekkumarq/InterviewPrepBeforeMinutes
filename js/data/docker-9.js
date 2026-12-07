/* Moving walkthrough shown under the "Start here" primer. Format: see js/flow.js. */
registerFlows("docker", {
"": {
 "title": "From Dockerfile to a running container",
 "nodes": {
  "df": "📁 Dockerfile@0,50",
  "img": "📦 Image@34,50",
  "reg": "☁️ Registry@68,12",
  "srv": "🖥️ Server@68,88",
  "ctr": "🐳 Container@100,50"
 },
 "steps": [
  {
   "t": "Write the recipe",
   "s": "A Dockerfile is a recipe. It lists the steps: start from a Java base image, copy in your jar, and set the command that runs it. Anyone with the file can rebuild the same thing.",
   "add": "df"
  },
  {
   "t": "Build an image",
   "s": "`docker build` runs those steps and saves the result as an **image**. An image is a read-only bundle of your app plus everything it needs: the Java runtime, libraries and config. It does not change once built.",
   "go": [
    [
     "df>img: docker build"
    ]
   ],
   "note": {
    "img": "layers"
   }
  },
  {
   "t": "Push it once",
   "s": "Push the image to a registry such as Docker Hub or ECR. You build it once, and from then on any machine with access can pull exactly the same bytes.",
   "go": [
    [
     "img>reg: docker push"
    ]
   ]
  },
  {
   "t": "Pull and run",
   "s": "The server pulls the image and starts it. A running image is a **container**: an ordinary process that gets its own view of the filesystem and network. It cannot see the other containers' files.",
   "go": [
    [
     "reg>srv: docker pull"
    ],
    [
     "srv>ctr: docker run"
    ]
   ]
  },
  {
   "t": "Works the same everywhere",
   "tag": "result",
   "s": "Your laptop, the test server and production all run the same image, so *it works on my machine* stops being an excuse. If it worked in testing, the same bytes are running in production.",
   "hot": "ctr",
   "k": "Image is the class, container is the object. You can start many containers from one image."
  }
 ]
}
});
