---
layout: /src/layouts/project.tscl
title: KickJS
tagline: "Type-safe backends on Vite"
highlight: "NestJS ergonomics without the weight: 22 packages on Express, Fastify or h3."
summary: "A production-grade, decorator-driven Node.js framework for TypeScript. NestJS ergonomics without the weight: dependency injection, modules and generators, end-to-end types from Zod and Vite, and your choice of Express, Fastify or h3 underneath."
order: 2
npm: "@forinda/kickjs"
command: "npx @forinda/kickjs-cli new my-api"
links:
  - { label: Docs, href: "https://kickjs.app" }
  - { label: GitHub, href: "https://github.com/forinda/kick-js" }
draft: true
sitemap: false
---

A production-grade, decorator-driven Node.js framework for TypeScript. NestJS ergonomics without the weight: dependency injection, modules and generators, end-to-end types from Zod and Vite, and your choice of Express, Fastify or h3 underneath.

## Get started

```ts [hello.controller.ts]
@Controller()
export class HelloController {
  @Autowired() private readonly hello!: HelloService

  @Get('/')
  index(ctx: Ctx<KickRoutes.HelloController['index']>) {
    return this.hello.greet('World')
  }
}
```

## Packages

All 22, on npm under `@forinda/`. The [docs](https://kickjs.app) cover each one.

### Core

- `@forinda/kickjs`: Core: DI, decorators, pluggable HTTP runtimes
- `@forinda/kickjs-di`
- `@forinda/kickjs-schema`
- `@forinda/kickjs-vite`

### Data

- `@forinda/kickjs-db`: Code-first ORM with reversible migrations
- `@forinda/kickjs-storage`
- `@forinda/kickjs-queue`

### Realtime and messaging

- `@forinda/kickjs-ws`: WebSocket controllers on ws or Socket.IO
- `@forinda/kickjs-grpc`

### Views

- `@forinda/kickjs-view`
- `@forinda/kickjs-view-language-server`
- `@forinda/kickjs-inertia`

### Tooling

- `@forinda/kickjs-cli`: Scaffolding, generators and custom commands
- `@forinda/kickjs-cli-kit`
- `@forinda/kickjs-testing`
- `@forinda/kickjs-devtools`
- `@forinda/kickjs-devtools-kit`
- `@forinda/kickjs-lint`
- `@forinda/kickjs-swagger`

### Integrations

- `@forinda/kickjs-client`: Typed fetch client, end-to-end response types
- `@forinda/kickjs-ai`: AI providers, tools, streaming, RAG and agents
- `@forinda/kickjs-mcp`

## The story

> **Draft.** Felix will rewrite this section in his own words.

KickJS started as a scaffolding script. I kept setting up the same kind of API project, with the same folders and the same wiring for configuration, validation and routing, so I wrote a generator that did it in seconds. A month later it was turning into a framework.

What I wanted sat between Express and NestJS. Express gave me no structure, so every large codebase drifted. NestJS gave me structure, but with boilerplate and a lot happening out of sight. I wanted decorators, modules and dependency injection, and still to be able to read what runs between the request coming in and the response going out.

So a controller in KickJS doesn't know which HTTP engine it runs on: Express, Fastify or h3 is chosen once, at bootstrap. It runs on Vite, so a change reloads in milliseconds, not after a restart. And it got smaller on purpose along the way. I wrote that part up in [Building KickJS for the world](/articles/building-kickjs-for-the-world).
