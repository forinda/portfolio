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

Every KickJS app needed a database, and every ORM I reached for brought its own way of doing things: a separate schema language, generated clients, or types that stopped at the query builder. I wanted the schema to be TypeScript, the query result types to follow from it, and migrations to come from changes to that schema, reversible by default.

kick/db is that ORM, as a KickJS package. It runs on PostgreSQL, MySQL or SQLite, and its guides cover moving over from Prisma, Drizzle, TypeORM or Sequelize, because most apps that would use it already have a database.
