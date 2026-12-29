---
date: 2026-12-08
topic: 内容学习
title: 学习Docker方面内容
short: Docker
ask: Docker是什么？为什么要用它？
answer: Docker是一个“打包盒”，把程序和它需要的环境一起打包，换到哪台服务器打开，都能跑出一样的结果。
---

## 我的理解

1. Docker是一个“打包盒”，可以把本地的程序和环境一起打包，这样在任何服务器里打开这个“打包盒”，都能跑出一样的结果，不会出现换服务器就打不开的情况。
2. Dockerfile是说明如何将程序和环境打包起来的文件。
3. Docker-compose: 如何将所有Dockerfile串联起来并一起打开，管理Docker之间的通信。
4. Dockerignore里面的代码不用打包到“打包盒”里。
5. Docker Image: 打包好的模板，不会自己跑起来。


```flow Docker家族如何运作
.dockerignore
→ 筛选掉不被阅读的代码
Dockerfile
→ 编写打包步骤
Docker Image
→ 由它管理
Docker-compose
```
