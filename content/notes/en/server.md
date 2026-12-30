---
date: 2026-12-15
topic: Learning
title: Learning about servers
short: Servers
ask: What is a server, and how does it work?
answer: A server is a computer that waits for others to give it work, takes the browser's request, gets the information from the database, and sends it back for the browser to show.
---

## My understanding

1. There are two kinds of server: hardware servers and software servers.
2. A software server runs on a host machine. It receives requests sent by clients (a browser, for example), handles them, and sends back the results.
3. A host machine has one IP address. It uses different ports to tell apart the services running on it.
4. An HTTP status code is a number the server sends back to the client, to tell it how the request went.
- 2xx: the server received the request and handled it successfully.
- 4xx: the problem is on the client's side, so the server can't complete the request.
- 5xx: the request is fine, but something went wrong on the server while handling it.
5. Linux is an operating system.



```flow
Browser
→ Who gets the request?
Server
→ Where does the data come from?
Database
→ Who gets the data back?
Server
→ Who gets the result?
Browser
```