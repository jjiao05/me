---
date: 2026-12-16
topic: 部署
title: 把网站装进 Docker
short: Docker
ask: 我的网站，是怎么变成镜像、在服务器上跑起来的？
answer: 镜像是打包好的网站，容器是跑起来的镜像；同一个镜像，在哪儿跑都一样。
usedToThink: Docker 就是虚拟机
nextQuestion: 镜像为什么是一层一层叠起来的？改了一行代码，为什么不用从头再做一遍？
---

## 展开说说

1. 网站要跑起来，需要 Node.js、几百个依赖包，还有编译好的代码。Docker 把它们一起装进一个**镜像**：我电脑上跑得起来，服务器上就跑得起来。
2. 镜像跑起来，就是一个**容器**。一个镜像可以跑出好几个容器，各跑各的；把容器删了，镜像还在。
3. 容器不是虚拟机：它不带自己的操作系统，和电脑共用一个内核，所以几秒钟就能启动。
4. 镜像怎么做，写在 `Dockerfile` 里，一行一步：从哪个镜像开始，拷哪些文件，跑哪些命令。

```flow 一份 Dockerfile，变成一个跑着的网站
Dockerfile
→ docker build
镜像
→ docker run
容器
```

## 在这个网站里

1. 根目录的 `Dockerfile` 从 `base` 打底，分出四段：`deps` 装依赖，`builder` 编译网站，`migrator` 用来更新数据库的表，`runner` 只留下跑网站要用的文件。
2. 装依赖和编译用 Bun，因为快；跑网站的 `runner` 用 Node。Dockerfile 里的注释说，Bun 在线上老是崩溃，所以换成了 Node。
3. 镜像不在我电脑上做：GitHub Actions 的 Deploy 流程做好两个镜像，网站一个、migrator 一个，推到 GitHub 的镜像仓库 ghcr.io，再登录服务器，让它拉下来跑。
4. 服务器上有三个容器：数据库 Postgres 一直开着；migrator 每次部署跑一次，表更新完就删掉；网站只在 `127.0.0.1:3013` 上听，外面的人要经过 Cloudflare Tunnel 才进得来。

```dockerfile Dockerfile 里每一段的第一行
FROM oven/bun:1.3-alpine AS base
FROM base AS deps
FROM base AS builder
FROM base AS migrator
FROM node:24-alpine AS runner
```

```flow 部署的时候，镜像从 GitHub 走到服务器
GitHub Actions
→ docker push
ghcr.io
→ docker pull
服务器
```

## 动手试试

本地开发用的数据库也是一个容器。`bun run db:up` 照着 `docker-compose.dev.infra.yml` 起一个 Postgres，只在本机的 55432 端口上听：

```console 不用在电脑上装数据库，起一个容器就行
$ bun run db:up
$ docker ps --format '{{.Image}}  {{.Ports}}'
postgres:17-alpine  127.0.0.1:55432->5432/tcp
```
