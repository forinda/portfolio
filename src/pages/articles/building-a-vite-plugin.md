---
title: "Building a Vite plugin: hooks, environments and the dev server, from the inside"
summary: What a Vite plugin really is, when each hook runs in dev and in a build, virtual modules, middleware, custom HMR events, the Environment API, testing, and the pitfalls.
published: 2026-12-18
tags: [vite, javascript, typescript]
---

Most of us meet Vite as a config file with a `plugins` array. You add `react()` or `tailwindcss()`, it works, and the plugin stays a black box. Then one day you need something Vite doesn't do: a file type it doesn't understand, a module that doesn't exist on disk, an endpoint on the dev server, a message from the server to the browser. That's the day you write a plugin, and the official hook list on its own doesn't tell you how the pieces fit.

This guide builds that understanding from nothing. Every example is a small plugin you can paste into a project, every one was run against a real Vite, and every API in it was checked against Vite's own type definitions.

By the end you will know:

- what a plugin is, and which of its hooks come from the bundler and which are Vite's own;
- the order hooks run in, and how that order differs between `vite dev` and `vite build`;
- how to make modules that exist only in memory (virtual modules);
- how to add endpoints to the dev server, before or after Vite's own;
- how to send your own messages between the dev server and the browser;
- what Vite's Environment API is, and what a server-rendering dev server has to do so other plugins still work;
- how plugins find and talk to each other;
- how to test a plugin against a real Vite server and a real build;
- the pitfalls: Windows paths, query strings, `server.fs.allow`, caching, and dev code leaking into builds.

> Versions used: Vite 8.4 (bundling with Rolldown), Vitest 5, Node 22 or later. Vite 6 and 7 have the same plugin shape, with Rollup underneath; if a name doesn't match in your version, check `vite/dist/node/index.d.ts`.

---

## 1. A plugin is an object of hooks

A Vite plugin is a plain object with a `name` and some functions on it. By convention you export a function that returns that object, so users can pass options:

```ts
// hello.ts
import type { Plugin } from 'vite'

export function hello(options: { greeting?: string } = {}): Plugin {
  return {
    name: 'hello',
    transform(code, id) {
      if (!id.endsWith('.js')) return
      return `console.log(${JSON.stringify(options.greeting ?? 'hello')});\n${code}`
    },
  }
}
```

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { hello } from './hello'

export default defineConfig({ plugins: [hello({ greeting: 'jambo' })] })
```

That's it. No base class, no registration step. Vite collects every plugin's hooks and calls them at the right moments. Two things decide everything else: **which hooks exist**, and **when Vite calls them**.

### Two families of hooks

Vite's `Plugin` type extends the bundler's plugin type (`Rolldown.Plugin` in Vite 8, Rollup's in earlier versions) and adds its own hooks on top. So there are two families:

| Family | Hooks | Where they come from |
| --- | --- | --- |
| **Bundler hooks** | `buildStart`, `resolveId`, `load`, `transform`, `buildEnd`, `generateBundle`, `writeBundle`, `closeBundle`, `renderChunk`, … | The Rollup/Rolldown plugin interface. Vite calls some of them in dev too, through its own plugin container. |
| **Vite-only hooks** | `config`, `configEnvironment`, `configResolved`, `configureServer`, `configurePreviewServer`, `transformIndexHtml`, `hotUpdate`, `handleHotUpdate`, `buildApp` | Only Vite knows about these: config, the dev server, HTML, hot updates. |

The bundler hooks are about **modules**: how an import string becomes an id, how an id becomes code, how code gets transformed, how chunks get written. The Vite-only hooks are about **the tool around the bundler**: configuration, the dev server, the HTML page and hot updates.

Plus a few properties that aren't hooks at all: `name`, `enforce`, `apply`, `applyToEnvironment` and `api`. We'll meet each of them.

### Function hooks and object hooks

Any hook can be written as a function or as an object with a `handler`. The object form lets you add an `order` (`'pre'` or `'post'`) for that one hook, and, on `resolveId`, `load` and `transform`, a `filter`:

```ts
transform: {
  filter: { id: /\.md(\?|$)/ },
  handler(code, id) {
    // only called for ids the filter matches
  },
},
```

A filter is cheap: the bundler checks it before calling your function, so the hundreds of modules you don't care about never reach your code. Use one whenever your hook only handles some ids.

---

## 2. The lifecycle, in order

The best way to learn the order is to log it. Here is a plugin that records each hook as it runs:

```ts
// lifecycle.ts
import type { Plugin } from 'vite'

export const log: string[] = []

export function lifecycle(): Plugin {
  const say = (hook: string, extra = '') => log.push(extra ? `${hook} ${extra}` : hook)
  return {
    name: 'lifecycle',
    config(_config, env) { say('config', env.command) },
    configResolved() { say('configResolved') },
    configureServer() { say('configureServer') },
    buildStart() { say('buildStart', this.environment.name) },
    resolveId(id) { if (id.includes('main.js')) say('resolveId', this.environment.name) },
    load(id) { if (id.endsWith('main.js')) say('load', this.environment.name) },
    transform(_code, id) { if (id.endsWith('main.js')) say('transform', this.environment.name) },
    transformIndexHtml() { say('transformIndexHtml') },
    generateBundle() { say('generateBundle', this.environment.name) },
    writeBundle() { say('writeBundle', this.environment.name) },
    buildEnd() { say('buildEnd', this.environment.name) },
    closeBundle() { say('closeBundle', this.environment.name) },
  }
}
```

I ran it against a tiny app (an `index.html` that loads `main.js`) under Vite 8.4, once with the dev server and once with a build. This is what came out.

**`vite dev`: start the server, open the page, then stop the server:**

```
config serve
configResolved
configureServer
buildStart client
transformIndexHtml        ← the browser asked for /
load client               ← the browser asked for /main.js
transform client
...
buildEnd client           ← server closing
closeBundle ssr
closeBundle client
```

**`vite build`:**

```
config build
configResolved
config build              ← again, for the environment being built
configResolved
buildStart client
load client
transform client
buildEnd client
generateBundle client
transformIndexHtml
writeBundle client
closeBundle client
```

Read those two lists slowly, because most plugin bugs live in the differences.

### What the dev list tells you

- **`config` and `configResolved` run once.** `config` gets the user's config and can return a partial config to merge in. `configResolved` gets the final, frozen result: it's where you read `root`, `base`, `command` and the full plugin list, and keep them for later.
- **`configureServer` runs only in dev.** It gets the `ViteDevServer`.
- **`buildStart` runs once, at startup, for the client environment only.** Vite's types spell this out: for backward compatibility, `buildStart` and `buildEnd` are called once in dev unless a plugin sets `perEnvironmentStartEndDuringDev: true`.
- **`resolveId`, `load` and `transform` are lazy.** Nothing is bundled up front. A module goes through them when something asks for it: the browser fetching `/main.js`, or server code importing it. A module nobody requests never reaches your `transform`.
- **`transformIndexHtml` runs when the page is requested**, not at startup.
- **`generateBundle` and `writeBundle` never run in dev.** There is no bundle and nothing is written. If your plugin emits a file in `generateBundle`, it doesn't exist in dev; you have to serve it another way (section 4).
- **`buildEnd` and `closeBundle` run when the server closes**, `closeBundle` once per environment.

### What the build list tells you

- **The config hooks run more than once.** A build makes a fresh plugin instance per environment (the types say "plugins are re-created for each environment during `vite build --app`"; a plugin can opt out with the experimental `sharedDuringBuild: true`). So `config` and `configResolved` run again, on a **new object**. Any state you kept in a closure during the client build is gone when the server build runs.
- **`generateBundle` runs once the chunks exist**, before they're written. It's the last moment to rewrite output.
- **`transformIndexHtml` runs as part of generating the bundle**, after the JavaScript is bundled, so it can see the hashed file names.
- **`writeBundle` runs after files are on disk; `closeBundle` last.**

The "new instance per environment" point is the one that bites. Say your server build needs the hashed file names the client build produced. Setting a variable in the client build's `generateBundle` and reading it in the server build doesn't work: they're different plugin objects. Two things are shared between them:

- **the disk:** turn on `build.manifest` for the client and have the server build read `.vite/manifest.json` from the client's output folder;
- **module scope:** every instance comes from the same imported module, so a variable declared outside the factory function is shared. Clear it when the build ends, or a second build in the same process sees stale data.

### Where `resolveId` went

Look at the dev list again: `resolveId` never logged. My plugin asked to log every id containing `main.js`, and the browser certainly imported `/main.js`. What happened?

Order. Vite sorts plugins into tiers:

1. alias resolution
2. `enforce: 'pre'` plugins
3. Vite's core plugins
4. normal plugins (yours, by default)
5. Vite's build plugins
6. `enforce: 'post'` plugins
7. Vite's build post plugins

`resolveId` stops at the **first** plugin that returns something. Vite's core resolver sits in tier 3, sees `/main.js` is a real file, resolves it, and my tier-4 hook is never asked. With `enforce: 'pre'` added to the plugin, `resolveId client` shows up before every `load`.

So:

- `enforce: 'pre'` moves the **whole plugin** ahead of Vite's core plugins. Use it when you must see or rewrite imports before Vite does.
- `order: 'pre'` on a single hook object moves **just that hook** ahead and leaves the rest of the plugin where it was:

  ```ts
  resolveId: {
    order: 'pre',
    handler(id, importer) { /* sees relative imports before Vite resolves them */ },
  },
  ```

- `enforce: 'post'` runs after Vite's core and build plugins: handy for a `transform` that needs to see code after other plugins have touched it.

### `apply`: dev only, build only

Some plugins make no sense in one of the two modes. A plugin that adds a dev-only endpoint has no business in a build; one that writes a sitemap has no business in dev. `apply` says so:

```ts
{ name: 'only-in-dev', apply: 'serve' }
{ name: 'only-in-build', apply: 'build' }
{ name: 'only-for-ssr-builds', apply: (config, env) => env.command === 'build' && !!env.isSsrBuild }
```

A plugin that doesn't apply is removed before any hook runs. That's the strongest guarantee you can get that dev-only code stays out of a build, and it's the first line any devtools or inspector plugin should have.

---

## 3. Virtual modules

A virtual module is a module that doesn't exist on disk: your plugin makes its code up when asked. It's how plugins hand data to app code (`import routes from 'virtual:routes'`), generate entry points, or wrap something in a module shape.

Two hooks make one. `resolveId` claims the import string and returns an id; `load` returns the code for that id:

```ts
// build-info.ts
import type { Plugin } from 'vite'

export function buildInfo(): Plugin {
  const id = 'virtual:build-info'
  const resolved = '\0' + id
  let mode = ''
  return {
    name: 'build-info',
    configResolved(config) { mode = config.mode },
    resolveId(source) {
      if (source === id) return resolved
    },
    load(source) {
      if (source !== resolved) return
      return `export const mode = ${JSON.stringify(mode)}\nexport const builtAt = ${JSON.stringify(new Date().toISOString())}\n`
    },
  }
}
```

```js
// main.js
import { mode, builtAt } from 'virtual:build-info'
console.log(`built in ${mode} mode at ${builtAt}`)
```

Two conventions are doing work here:

- **`virtual:` in the public name.** It's only a convention, but a useful one: it can't clash with an npm package, and readers know at a glance nothing is on disk.
- **`\0` at the start of the resolved id.** This is a Rollup convention Vite follows: an id starting with a null byte means "a plugin made this, don't treat it as a file". Other plugins (and Vite's own) skip such ids, so nobody tries to read `virtual:build-info` from disk, run it through a CSS pipeline, or source-map it.

A null byte can't go in a URL, so in dev Vite encodes it. Fetch `/main.js` from the dev server and the import has been rewritten to:

```js
import { mode } from "/@id/__x00__virtual:build-info"
```

`/@id/` is Vite's prefix for "serve this module by its id, not by a path", and `__x00__` stands in for the `\0`. You'll see these URLs in the network tab; now you know what they are.

For TypeScript users, declare the module once so imports type-check:

```ts
// virtual.d.ts
declare module 'virtual:build-info' {
  export const mode: string
  export const builtAt: string
}
```

### Not every module you name needs `\0`

Sometimes you don't generate code, you only want a **stable name for a real file**: a browser script inside your package, say, that users or your own HTML tags import as `virtual:my-overlay`. Then return the real path from `resolveId`:

```ts
import { fileURLToPath } from 'node:url'

const overlayFile = fileURLToPath(new URL('./overlay.js', import.meta.url))

resolveId(id) {
  if (id === 'virtual:my-overlay') return overlayFile
},
```

The public name is virtual, but the resolved id is an ordinary path, so Vite transforms it like any other file. Use `\0` when your plugin produces the code; return a real path when you're only giving a file a name.

---

## 4. Dev server middleware

`configureServer` hands you the dev server. `server.middlewares` is a [Connect](https://github.com/senchalabs/connect) app, so you add Node-style `(req, res, next)` handlers:

```ts
// health.ts
import type { Plugin } from 'vite'

export function health(): Plugin {
  return {
    name: 'health',
    configureServer(server) {
      // Runs BEFORE Vite's own middlewares
      server.middlewares.use('/__health', (_req, res) => {
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ ok: true, root: server.config.root }))
      })
      // Returned function: runs AFTER Vite's internal middlewares are installed
      return () => {
        server.middlewares.use((req, res, next) => {
          if (req.url !== '/late') return next()
          res.end('only reached when nothing before me answered')
        })
      }
    },
  }
}
```

### Before or after Vite's own

This is the part people miss. The hook is called **before** Vite installs its internal middlewares, so anything you `use()` directly runs first: it sees every request, including ones Vite would have answered (a module, a file in `public/`). If `configureServer` **returns a function**, Vite calls it **after** installing its own, so middlewares added there only see requests Vite didn't handle.

Reading Vite 8's server setup, the order is roughly:

```
CORS, host checks
your configureServer middlewares          ← direct use()
proxy, base path, public dir
module transforms, /@fs/, static files
SPA/MPA HTML fallback
your returned post-hook middlewares       ← () => { use() }
index.html (SPA/MPA only), 404, errors
```

Which one you want:

- **Before (direct):** your own URL space (`/__health`, `/__my-tool/*`), or something that must wrap every request. It runs before Vite's `base` handling too, which is useful for a tool's own pages: `/__my-tool/` stays put whatever `base` the app sets.
- **After (returned):** a catch-all, such as a server-rendering setup that renders pages. You want Vite to serve `/src/main.ts` and `/@vite/client` first, and only render a page for whatever is left. Section 6 builds one.

A middleware is plain Node, so the usual care applies: call `next()` when you don't answer, `next(err)` on errors so Vite's error overlay shows them, and never resolve a path from the URL without checking it stays inside the folder you meant to serve:

```ts
const file = resolve(publicRoot, `.${pathname}`)
if (!file.startsWith(publicRoot + sep)) { res.statusCode = 404; return res.end() }
```

---

## 5. Custom HMR events: talking between the server and the browser

In dev, every page holds a WebSocket to Vite for hot updates. Plugins can use the same connection for their own messages. That's how a devtools panel asks the dev server questions, how an error overlay gets pushed, and how a framework tells its runtime "re-render now".

### Server side

Each environment has a `hot` channel. The browser's is `server.environments.client.hot`:

```ts
// ping.ts
import type { Plugin } from 'vite'

export function ping(): Plugin {
  return {
    name: 'ping',
    configureServer(server) {
      server.environments.client.hot.on('demo:ping', (data: { at: number }, client) => {
        // reply to this tab only
        client.send('demo:pong', { at: data.at, serverTime: Date.now() })
      })
    },
  }
}
```

- `hot.on(event, (data, client) => …)` listens for a custom event from browsers. `client` is the tab that sent it.
- `client.send(event, data)` replies to that one tab.
- `hot.send(event, data)` broadcasts to every connected tab. There's also the payload form, `hot.send({ type: 'custom', event, data })`, and the built-in `hot.send({ type: 'full-reload' })`.

Prefix your event names (`demo:`, `my-plugin:`). `vite:` is Vite's own.

### Browser side

In module code served by Vite, `import.meta.hot` is the other end. It's `undefined` in a build, so always guard it:

```ts
// client.ts
if (import.meta.hot) {
  import.meta.hot.on('demo:pong', ({ at, serverTime }) => {
    console.log(`round trip ${Date.now() - at} ms, server clock ${serverTime}`)
  })
  import.meta.hot.send('demo:ping', { at: Date.now() })
}
```

To type the payloads on both ends, augment Vite's event map:

```ts
// vite-env.d.ts
import 'vite/types/customEvent.d.ts'

declare module 'vite/types/customEvent.d.ts' {
  interface CustomEventMap {
    'demo:ping': { at: number }
    'demo:pong': { at: number; serverTime: number }
  }
}
```

### Request and response over HMR

The socket only carries one-way messages, so request/response is yours to build: give each request an id and match the reply. A devtools-style panel that asks the dev server for data needs little more than this on the browser side:

```ts
// rpc.ts (browser)
type Reply = { id: number; result?: unknown; error?: string }
const pending = new Map<number, { resolve(v: unknown): void; reject(e: Error): void }>()
let last = 0

import.meta.hot?.on('tool:reply', ({ id, result, error }: Reply) => {
  const waiting = pending.get(id)
  if (!waiting) return
  pending.delete(id)
  if (error) waiting.reject(new Error(error))
  else waiting.resolve(result)
})

export function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const hot = import.meta.hot
  if (!hot) return Promise.reject(new Error('needs vite dev'))
  return new Promise<T>((resolve, reject) => {
    const id = ++last
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject })
    hot.send('tool:call', { id, method, args })
  })
}
```

And on the server, answer only methods on an allow-list, whatever the message names:

```ts
// in configureServer
const methods: Record<string, (...args: any[]) => unknown> = {
  root: () => server.config.root,
  mode: () => server.config.mode,
}
server.environments.client.hot.on('tool:call', async ({ id, method, args = [] }, client) => {
  const fn = Object.hasOwn(methods, method) ? methods[method] : undefined
  if (!fn) return client.send('tool:reply', { id, error: `no method ${method}` })
  try {
    client.send('tool:reply', { id, result: await fn(...args) })
  } catch (err) {
    client.send('tool:reply', { id, error: (err as Error).message })
  }
})
```

That allow-list matters. Anything that can open a socket to your dev server can send these events, so treat their data as untrusted input, the same as an HTTP body. Never let a message name an arbitrary function or file path.

### Taking over hot updates: `hotUpdate`

The other side of HMR is deciding what happens when a file changes. Vite 6+ has `hotUpdate`, called **per environment** with `this.environment` set, and with `{ type, file, timestamp, modules, read, server }`. It can:

- return nothing: Vite does its normal update for `modules`;
- return a filtered list of modules: update only those;
- return `[]`: Vite does nothing, and you send your own message instead.

```ts
hotUpdate({ file, server }) {
  if (this.environment.name !== 'client' || !file.endsWith('.data.json')) return
  server.environments.client.hot.send('demo:data-changed', { file })
  return []
},
```

The per-environment call is the point. A change to a template might mean "swap this module in the browser" for the client environment and "re-render the page" for the server one; a change that only touched a stylesheet might mean "update the CSS, nothing else". You get to answer each environment separately.

The older `handleHotUpdate` still exists and is called once per change, without an environment. In new code, prefer `hotUpdate`.

---

## 6. Environments, and why SSR dev servers must call `transformIndexHtml`

Before Vite 6, a plugin learned whether it was compiling for the server from a flag (`options.ssr` in `transform`). Vite 6 introduced the **Environment API**: the dev server and the builder hold a set of named environments, each with its own module graph, config and plugin pipeline. By default there are two:

- **`client`**: code for the browser.
- **`ssr`**: code for the server, run in Node during dev.

Frameworks can add more (an edge runtime, a worker).

Inside `resolveId`, `load`, `transform`, `buildStart`, `generateBundle` and the other bundler hooks, `this.environment` tells you which one you're in. The useful fields:

- `this.environment.name`: `'client'`, `'ssr'`, or a custom name;
- `this.environment.config.consumer`: `'client'` or `'server'`. Prefer this to the name: a custom server environment won't be called `ssr`;
- `this.environment.mode`: `'dev'` or `'build'`.

A small proof that one file compiles differently per environment:

```ts
// where-am-i.ts
import type { Plugin } from 'vite'

export function whereAmI(): Plugin {
  return {
    name: 'where-am-i',
    transform(code, id) {
      if (!id.endsWith('where.js')) return
      return code.replace('__WHERE__', JSON.stringify(this.environment.config.consumer))
    },
  }
}
```

With `export const where = __WHERE__` in `where.js`, the browser gets `"client"` and server code importing the same file gets `"server"`. A compiler for a component format uses the same switch to emit a render function for the server and hydration code for the browser from one source file.

The environment also makes a good safety rail. Here's a plugin that refuses to let browser code import a `*.server.js` or `*.server.ts` file, where database code and secrets live. It fails at resolve time, not as a leak at runtime:

```ts
// server-only.ts
import type { Plugin } from 'vite'

export function serverOnly(): Plugin {
  return {
    name: 'server-only',
    resolveId: {
      order: 'pre',
      handler(id, importer) {
        if (this.environment.config.consumer !== 'client') return
        if (/\.server\.[jt]s$/.test(id)) this.error(`${id} is server-only, but ${importer ?? 'an entry'} imports it in browser code`)
      },
    },
  }
}
```

Server code imports `db.server.js` as usual; the same import from browser code stops with a clear message.

### Running server code in dev

In dev, the `ssr` environment can run modules for you. `isRunnableDevEnvironment` tells you whether it can, and `runner.import()` loads a module through the whole plugin pipeline, with HMR invalidation:

```ts
import { isRunnableDevEnvironment } from 'vite'

const ssr = server.environments.ssr
if (isRunnableDevEnvironment(ssr)) {
  const { render } = await ssr.runner.import<{ render(url: string): Promise<string> }>('/src/entry-server.js')
}
```

This is the environment-aware successor to `server.ssrLoadModule()`, and it returns the current version of the module after an edit.

### A tiny SSR dev server, and the trap in it

In a plain Vite app (`appType: 'spa'` or `'mpa'`, the default), Vite serves `index.html` itself, and on the way it runs every plugin's `transformIndexHtml`. That hook is how plugins put things on the page: Vite's own `@vite/client` script (the HMR client), and any tag another plugin adds. Here's a plugin that adds a small "dev" badge to every page:

```ts
// page-stamp.ts
import type { Plugin } from 'vite'

export function pageStamp(): Plugin {
  return {
    name: 'page-stamp',
    apply: 'serve',
    transformIndexHtml() {
      return [{ tag: 'script', attrs: { type: 'module', src: '/@id/virtual:page-stamp' }, injectTo: 'body' }]
    },
    resolveId(id) { if (id === 'virtual:page-stamp') return '\0virtual:page-stamp' },
    load(id) {
      if (id !== '\0virtual:page-stamp') return
      return `const badge = document.createElement('div')
badge.textContent = 'dev ' + new Date().toLocaleTimeString()
badge.style.cssText = 'position:fixed;bottom:8px;right:8px;font:12px monospace'
document.body.append(badge)`
    },
  }
}
```

`transformIndexHtml` can return a whole new HTML string, or a list of tag descriptors with `injectTo` set to `'head'`, `'body'`, `'head-prepend'` (the default) or `'body-prepend'`.

Now a minimal server-rendering setup. It sets `appType: 'custom'` (Vite stops serving `index.html`) and renders every page itself, in a middleware that runs after Vite's own:

```ts
// mini-ssr.ts
import { isRunnableDevEnvironment, type Plugin } from 'vite'

export function miniSsr(options: { runHtmlHooks: boolean }): Plugin {
  return {
    name: 'mini-ssr',
    config: () => ({ appType: 'custom' }),
    configureServer(server) {
      return () => {
        server.middlewares.use(async (req, res, next) => {
          try {
            const ssr = server.environments.ssr
            if (!isRunnableDevEnvironment(ssr)) return next()
            const url = req.originalUrl ?? '/'
            const { render } = await ssr.runner.import<{ render(url: string): Promise<string> }>('/src/entry-server.js')
            let html = await render(url)
            if (options.runHtmlHooks) html = await server.transformIndexHtml(url, html, req.originalUrl)
            res.setHeader('content-type', 'text/html; charset=utf-8')
            res.end(html)
          } catch (err) {
            next(err)
          }
        })
      }
    },
  }
}
```

```js
// src/entry-server.js
export async function render(url) {
  return `<!doctype html><html><head><title>${url}</title></head><body><h1>Rendered ${url}</h1></body></html>`
}
```

With both plugins installed, I fetched `/hello` twice under Vite 8.4.2:

- **`runHtmlHooks: false`**: the page has the `<h1>`, and nothing else. No `@vite/client`, so no HMR. No `virtual:page-stamp` script, so no badge. No error, no warning: the badge plugin's hook simply never ran.
- **`runHtmlHooks: true`**: the page gets `<script type="module" src="/@vite/client">` in the head and the page-stamp script in the body.

That's the trap. Vite installs its HTML middleware only for `spa` and `mpa` apps, so with `appType: 'custom'` **nobody runs `transformIndexHtml` on your pages unless you do**. A server that adds `@vite/client` by hand gets HMR working and never notices the gap, until a user installs an inspector, an overlay or a devtools plugin that adds its own tag, and it silently does nothing.

The fix is the one line in the example: `server.transformIndexHtml(url, html, originalUrl)` runs the whole chain, Vite's own transforms included. If you write anything that renders HTML in a dev server, call it from day one.

One subtlety: the hook can also rewrite the page's own URLs and scripts, which is right for an `index.html` source but can surprise a renderer that already wrote final URLs. A cautious variant runs the hook on an empty document (`<!doctype html><html><head></head><body></body></html>`) and copies what it added into the real page's `<head>` and `<body>`. It only misses plugins that edit existing markup rather than add to it.

---

## 7. Plugins that talk to each other

Plugins often need each other. A devtools plugin needs a framework's route table; a type checker needs to know which file types a framework compiles. Vite gives you a simple mechanism: the `api` property.

### Exposing an API

Anything you put on `api` is public to other plugins. The `Plugin` type takes a type parameter for it:

```ts
// flags.ts
import type { Plugin } from 'vite'

export type FlagsApi = { flags(): Record<string, boolean> }

export function flags(initial: Record<string, boolean>): Plugin<FlagsApi> {
  return { name: 'flags', api: { flags: () => ({ ...initial }) } }
}
```

### Finding another plugin

The resolved config lists every plugin, flattened and in order, as `config.plugins`. So a plugin finds its partner in `configResolved`, by name:

```ts
// flag-report.ts
import type { Plugin } from 'vite'
import type { FlagsApi } from './flags'

export function flagReport(): Plugin {
  let api: FlagsApi | undefined
  return {
    name: 'flag-report',
    configResolved(config) {
      api = config.plugins.find((p) => p.name === 'flags')?.api as FlagsApi | undefined
      if (!api) throw new Error('flagReport() needs flags() in the Vite plugins')
    },
    configureServer(server) {
      server.middlewares.use('/__flags', (_req, res) => res.end(JSON.stringify(api!.flags())))
    },
  }
}
```

Fail loudly when the partner is missing. A silent no-op is the worst outcome: the user installed your plugin and nothing happens.

Communication can go both ways. The `api` object is shared, so the second plugin can write to it as well as read: a devtools plugin can set `api.clientScript = '/@id/virtual:devtools-client'`, and the framework's renderer, which reads its own `api` when it writes a page, adds that script tag. The framework never imports the devtools package; each side only knows the shape of one object.

The same object serves non-Vite consumers too. A CLI that loads the user's Vite config (with `loadConfigFromFile`) can find your plugin in the list and read its options from `api`, so a type checker or linter configures itself from the same place as the build.

### `config` vs `configResolved` for discovery

You can look for plugins in the `config` hook too, but there you get the **user's** list as written: it may contain nested arrays, `false` from a conditional, or promises. If you must look early, flatten it first:

```ts
function pluginsOf(list: unknown): Plugin[] {
  if (Array.isArray(list)) return list.flatMap(pluginsOf)
  return list && typeof list === 'object' && !(list instanceof Promise) ? [list as Plugin] : []
}
```

If you can wait for `configResolved`, do: the list there is final and flat.

---

## 8. Testing a plugin

You can unit-test a hook by calling it with a fake `this`, but it proves little: most plugin bugs are about order, environments and what Vite does around you. The tests that catch real bugs start a real Vite. It's fast: every example in this article runs in one Vitest suite in under a second.

### The dev server

```ts
// plugins.test.ts
import { resolve } from 'node:path'
import { createServer, isRunnableDevEnvironment, type ViteDevServer } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { buildInfo } from './build-info'
import { flagReport } from './flag-report'
import { flags } from './flags'
import { health } from './health'
import { whereAmI } from './where-am-i'

const root = resolve(import.meta.dirname, 'fixtures/app')
let server: ViteDevServer
let url: string

beforeAll(async () => {
  server = await createServer({
    root,
    configFile: false,       // don't pick up a vite.config.ts from the folder
    logLevel: 'silent',
    server: { port: 0 },     // any free port: tests can run in parallel
    plugins: [buildInfo(), health(), whereAmI(), flags({ beta: true }), flagReport()],
  })
  await server.listen()
  url = server.resolvedUrls!.local[0]!
})
afterAll(() => server.close())

test('middleware answers', async () => {
  expect(await (await fetch(new URL('/__health', url))).json()).toMatchObject({ ok: true })
  expect(await (await fetch(new URL('/__flags', url))).json()).toEqual({ beta: true })
})

test('the virtual module runs on the server', async () => {
  const ssr = server.environments.ssr
  if (!isRunnableDevEnvironment(ssr)) throw new Error('ssr environment cannot run modules')
  expect((await ssr.runner.import<{ mode: string }>('virtual:build-info')).mode).toBe('development')
})

test('each environment compiles the same file differently', async () => {
  const ssr = server.environments.ssr
  if (!isRunnableDevEnvironment(ssr)) throw new Error('ssr environment cannot run modules')
  expect((await ssr.runner.import<{ where: string }>('/where.js')).where).toBe('server')
  expect((await server.environments.client.transformRequest('/where.js'))!.code).toContain('"client"')
})
```

Three settings make this reliable:

- **`configFile: false`**: the test describes the whole config inline. Without it, Vite looks for a config file in `root` and your test depends on whatever is there.
- **`server: { port: 0 }`**: the OS picks a free port. Hard-coded ports make parallel test files fight. Read the real URL back from `server.resolvedUrls`.
- **`await server.close()` in `afterAll`**: an open server keeps the test process alive.

`environments.client.transformRequest(url)` is worth knowing: it runs a module through the client pipeline and gives you the code, without a browser.

The trap from section 6 makes a good test too: start a server with `pageStamp()` and `miniSsr({ runHtmlHooks })`, fetch a page, and assert the stamp script is there when the hook runs and missing when it doesn't. A test like that keeps the HTML hook call from being refactored away.

For test apps, write the files to a temp folder (`mkdtempSync(join(tmpdir(), 'my-plugin-'))`) inside the test, so each test shows exactly the app it runs against.

### Custom events, without a browser

You can even test the ping plugin from section 5 without a browser. Node 22+ has a global `WebSocket`, and Vite's HMR socket speaks the `vite-hmr` subprotocol. Vite also expects a token on the socket URL; it's on the resolved config, although not in its public type:

```ts
test('custom HMR event round trip', async () => {
  const token = (server.config as unknown as { webSocketToken: string }).webSocketToken
  const ws = new WebSocket(`${url.replace('http', 'ws')}?token=${token}`, 'vite-hmr')
  const reply = await new Promise<{ data: { at: number } }>((done, fail) => {
    ws.onerror = fail
    ws.onopen = () => ws.send(JSON.stringify({ type: 'custom', event: 'demo:ping', data: { at: 1 } }))
    ws.onmessage = (m) => {
      const payload = JSON.parse(String(m.data))
      if (payload.event === 'demo:pong') done(payload)
    }
  })
  ws.close()
  expect(reply.data.at).toBe(1)
})
```

(For this one, add `ping()` to the server's plugins.) Since `webSocketToken` isn't public API, keep this kind of test few; for anything that needs a real page, a Playwright test is the sturdier choice.

### Builds

`createBuilder` is the programmatic `vite build`. `buildApp()` builds every environment, running your `buildApp` hook if you have one:

```ts
import { createBuilder } from 'vite'

test('builds', async () => {
  const builder = await createBuilder({
    root,
    configFile: false,
    logLevel: 'silent',
    build: { outDir: resolve(root, '../out') },
    plugins: [buildInfo(), whereAmI()],
  })
  await builder.buildApp()
  // read files from outDir and assert on them
})
```

If the build produces a server bundle, import it and call it the way a host would. Add a query to the import URL (`` `${pathToFileURL(file).href}?t=${Date.now()}` ``): Node caches modules by URL, so a test that builds twice into the same folder would otherwise import the first build again.

### Ordering the build yourself: `buildApp`

The `buildApp` hook is how a plugin takes charge of the whole build. By default, Vite builds the environments independently. When one depends on another (the server needs the client's hashed file names, or pages must be prerendered from the built server), order them yourself:

```ts
async buildApp(builder) {
  const { client, ssr } = builder.environments
  if (!client || !ssr) return
  await builder.build(client)   // writes the client manifest
  await builder.build(ssr)      // reads it
  // then: import the built server and prerender pages, write a sitemap, …
},
```

---

## 9. Pitfalls

These are the ones that cost the most time. Each has a short rule.

### Windows paths: normalize before you compare

On Windows, Node gives you `C:\Users\me\app\src\x.ts`, while Vite's module ids use forward slashes: `C:/Users/me/app/src/x.ts`. Compare one with the other and nothing ever matches, so your plugin silently does nothing, only on Windows.

The rule: **pass every path through `normalizePath()` (from `vite`) before comparing it, using it as a map key, or matching it with a regex.**

```ts
import { normalizePath } from 'vite'
import { resolve } from 'node:path'

const pagesDir = normalizePath(resolve(root, 'src/pages')) + '/'
if (normalizePath(file).startsWith(pagesDir)) { /* … */ }
```

It gets worse. A path can also differ by **symlinks** (pnpm workspaces link packages) and by Windows **short names**: CI runners often have a temp folder like `C:\Users\RUNNER~1\…` while Vite reports the long form. If your plugin keys a cache by path, key it by `normalizePath(fs.realpathSync.native(path))`. And run your tests on a Windows CI runner at least once: this class of bug doesn't show up anywhere else.

### Query strings on ids

An id isn't always a file path. Vite and other plugins add queries: `?raw`, `?url`, `?inline`, `?import`, `?direct`, `?v=abc123`, `?vue&type=style`, and any of your own. So:

- **Strip the query before touching the file system:** `const file = id.replace(/\?.*$/, '')`.
- **Match extensions allowing a query:** `/\.md(\?|$)/`, not `/\.md$/`.
- **Respect queries that mean "not code".** `import text from './page.md?raw'` asks for a string. If your transform compiles every `.md` file, it breaks that import. Bail out early: `if (/[?&](raw|url|inline)\b/.test(id)) return null`.

### Files outside `server.fs.allow`

In dev, Vite serves files only from inside `server.fs.allow`, which defaults to the workspace root it finds by searching up from your project (`searchForWorkspaceRoot` is exported if you need the same logic). That's a security boundary: without it, any page could fetch `/@fs/etc/passwd`.

A plugin runs into this when it serves its **own** files from outside the app: a browser runtime shipped in your package, linked from a workspace while you develop it. Three ways around it, from most to least targeted:

1. **Read the file in your own `load` hook**, and only from your own folder. Vite's file checks apply to its own loading; code you return from `load` is yours:

   ```ts
   load(id) {
     const file = id.split('?')[0]!
     if (file.startsWith(clientDir + sep) && existsSync(file)) return readFileSync(file, 'utf8')
   },
   ```

2. **Add your folder to the allow list** in `configResolved`, in dev only: `if (config.command === 'serve' && !config.server.fs.allow.includes(dir)) config.server.fs.allow.push(dir)`, with `dir` normalized the way Vite normalizes its own entries.
3. **Vite 8: `this.environment.addSafeModule(id)`** registers one resolved module as safe to load in that dev environment, even outside `server.fs.allow`; the types suggest calling it from `transform` when you add a reference to the module. (`server.fs.deny` still applies.)

The reverse matters as much: **if your plugin reads files by a path that came from a URL, check them yourself.** An `/@fs/` URL can name any path. Vite exports the check it uses:

```ts
import { isFileLoadingAllowed } from 'vite'

if (this.environment.mode === 'dev' && !isFileLoadingAllowed(this.environment.config, file)) {
  this.error(`${file} is outside server.fs.allow`)
}
```

### Caching and invalidation

Vite caches each module's transform result in the environment's module graph. It knows a module is stale when **its own file** changes. It does not know about anything else your output depends on. If your `load` for a virtual module lists the files in a folder, or your `transform` reads a second file, Vite won't re-run you when those change.

Two tools:

- **`this.addWatchFile(file)`** inside `load` or `transform`: "my output for this module depends on that file too".
- **Invalidate it yourself** when something your plugin tracks changes, such as a file being added:

  ```ts
  configureServer(server) {
    const reset = (file: string) => {
      if (!file.endsWith('.page.ts')) return
      for (const env of Object.values(server.environments)) {
        const mod = env.moduleGraph.getModuleById('\0virtual:routes')
        if (mod) env.moduleGraph.invalidateModule(mod)
      }
      server.environments.client.hot.send({ type: 'full-reload' })
    }
    server.watcher.on('add', reset)
    server.watcher.on('unlink', reset)
  },
  ```

Note the loop over **every** environment: each has its own graph, and a virtual module invalidated only in `client` keeps running stale in `ssr`. A runnable environment also keeps the modules it has already evaluated (`env.runner.evaluatedModules`); invalidate the module there too if server code must really re-run.

Your **own** caches need the same discipline. A plugin that memoizes "which pages exist" must forget when one is added or removed: clear the memo on the watcher's `add` and `unlink`, and rebuild it lazily on the next request.

### Keeping dev-only code out of builds

Three layers, strongest first:

1. **`apply: 'serve'`** on the whole plugin. It doesn't exist in a build.
2. **Add dev-only things only from dev-only hooks.** `configureServer` never runs in a build, so a middleware or a script tag it adds can't leak.
3. **Guard browser code with `import.meta.hot`** (or `import.meta.env.DEV`). Both are statically replaced in a build, so the guarded branch is dropped.

And test it: build a fixture app and assert the output contains none of your dev code (search for a marker string). A size budget in a test is a cheap way to notice when something slips through.

### Smaller ones

- **Return `null` or `undefined` from hooks you don't handle.** Returning `''` from `load` means "this module is empty", and the next plugin never gets a chance.
- **Use `this.error()` for problems in user code.** It stops the build with your message and the plugin's name, and in dev it shows Vite's error overlay. Include `file:line:col` when you know it.
- **Don't add plugins from the `config` hook.** By the time it runs, the plugin list is resolved, and Vite ignores plugins added there. Return an array of plugins from your factory instead: `plugins: [myPlugin()]` accepts nested arrays.
- **Remember `base`.** If the app sets `base: '/docs/'`, URLs you write into HTML need it (`server.config.base`), and your middleware paths need a decision: under the base or not.

---

## Recap

- A plugin is an object: a `name`, hooks, and a few properties (`enforce`, `apply`, `api`). Bundler hooks handle modules; Vite-only hooks handle config, the dev server, HTML and HMR.
- In **dev**, `resolveId`/`load`/`transform` run lazily per request; `buildStart` once; `generateBundle`/`writeBundle` never. In a **build**, a new plugin instance runs per environment, so share state through disk or module scope, not a closure.
- `resolveId` stops at the first answer, and Vite's core resolver comes before normal plugins: use `enforce: 'pre'` or `order: 'pre'` to see imports first.
- Virtual modules: `resolveId` returns `'\0' + id`, `load` returns code. In the browser they appear as `/@id/__x00__…`.
- `configureServer` middlewares run **before** Vite's; return a function to add them **after**.
- `server.environments.client.hot.on/send` on the server and `import.meta.hot.on/send` in the browser are a message channel you can build a protocol on. Allow-list what messages can do.
- `this.environment.config.consumer` tells you whether you're compiling for the browser or the server. A dev server with `appType: 'custom'` must call `server.transformIndexHtml` on the pages it renders, or other plugins' tags never appear.
- Plugins expose `api`, and find each other with `config.plugins.find(...)` in `configResolved`. Fail loudly if a partner is missing.
- Test with a real `createServer` (`configFile: false`, `server: { port: 0 }`) and `createBuilder`.
- Normalize paths, strip queries, respect `server.fs.allow`, invalidate what you depend on in every environment, and keep dev-only code in dev-only hooks.

Once you see a plugin as "an object Vite calls at known moments, once per environment", most of the mystery goes away. What's left is choosing the right moment.

---

## Links

- **Vite plugin API:** [vite.dev/guide/api-plugin](https://vite.dev/guide/api-plugin)
- **Vite Environment API:** [vite.dev/guide/api-environment](https://vite.dev/guide/api-environment)
- **Vite JavaScript API** (`createServer`, `createBuilder`): [vite.dev/guide/api-javascript](https://vite.dev/guide/api-javascript)
- **Rolldown plugin API:** [rolldown.rs](https://rolldown.rs)
- **Rollup plugin conventions** (virtual modules, the `\0` prefix): [rollupjs.org/plugin-development](https://rollupjs.org/plugin-development/)
