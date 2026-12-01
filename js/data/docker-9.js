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
   "s": "A Dockerfile lists the steps: start from a Java base image, copy the jar, set the command to run it.",
   "add": "df"
  },
  {
   "t": "Build an image",
   "s": "`docker build` runs those steps and saves the result as an **image**: a read-only bundle of your app plus everything it needs to run.",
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
   "s": "Push the image to a registry such as Docker Hub or ECR. Now any machine can pull the exact same thing.",
   "go": [
    [
     "img>reg: docker push"
    ]
   ]
  },
  {
   "t": "Pull and run",
   "s": "The server pulls the image and starts it. A running image is a **container**: a normal process with its own filesystem and network view.",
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
   "s": "Your laptop, the test server and production all run the same image. *It works on my machine* stops being an excuse.",
   "hot": "ctr",
   "k": "Image is the class, container is the object. You can start many containers from one image."
  }
 ]
}
});
