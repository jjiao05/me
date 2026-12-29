---
date: 2026-12-08
topic: Learning
title: Learning about Docker
short: Docker
ask: What is Docker, and why use it?
answer: Docker is a "packing box". It packs a program together with everything it needs to run, so the program runs the same on any server.
---

## My understanding

1. Docker is a "packing box". It packs a program on my computer together with everything it needs to run. Open the box on any server and you get the same result, so the program never fails to start just because it moved to another server.
2. A Dockerfile is the file that says how to pack the program and everything it needs.
3. Docker Compose links all the Dockerfiles together, opens them all at once, and manages how the boxes talk to each other.
4. The code listed in .dockerignore doesn't get packed into the box.
5. A Docker Image is a ready-packed template. It doesn't run on its own.


```flow How the Docker family works
.dockerignore
→ filters out code to skip
Dockerfile
→ writes the packing steps
Docker Image
→ managed by
Docker Compose
```
