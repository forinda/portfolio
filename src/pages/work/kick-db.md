---
layout: /src/layouts/project.tscl
title: kick/db
tagline: "The KickJS ORM"
highlight: "Code-first schema, reversible migrations, types end to end."
summary: "A code-first schema, fully typed queries, and migrations generated from schema changes, on PostgreSQL, MySQL or SQLite. Comes with guides for moving from Prisma, Drizzle, TypeORM or Sequelize."
order: 3
npm: "@forinda/kickjs-db"
command: "kick add db"
links:
  - { label: Docs, href: "https://kickjs.app/guide/database" }
  - { label: GitHub, href: "https://github.com/forinda/kick-js/tree/main/packages/db" }
draft: true
sitemap: false
---

A code-first schema, fully typed queries, and migrations generated from schema changes, on PostgreSQL, MySQL or SQLite. Comes with guides for moving from Prisma, Drizzle, TypeORM or Sequelize.

## Get started

Add it to a KickJS app with the command above.

```ts [db.ts]
const users = table('users', {
  id: uuid().primaryKey().defaultRandom(),
  email: varchar(255).notNull().unique(),
  createdAt: timestamp().notNull().defaultNow(),
})

const db = createDbClient({
  schema: { users },
  dialect: pgDialect({ pool }),
})

const user = await db.query.users.findFirst({
  where: (_u, eb) => eb('email', '=', 'a@b.com'),
})
// { id: string; email: string; createdAt: Date } | undefined
```

## The story

> **Draft.** Felix will rewrite this section in his own words.

KickJS first reached databases through adapters for Prisma and Drizzle. They were early experiments, and kick/db took their place: a native database layer where the schema is TypeScript, query results are typed from it, and migrations are generated from schema changes. I wrote about that change in [Building KickJS for the world](/articles/building-kickjs-for-the-world).

kick/db ships as a KickJS package. It runs on PostgreSQL, MySQL or SQLite, and its guides cover moving over from Prisma, Drizzle, TypeORM or Sequelize, because most apps that would use it already have a database.
