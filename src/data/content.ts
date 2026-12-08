export type Link = { label: string; href: string };

export type Framework = {
  name: string;
  /** Element id; defaults to the lowercased name. */
  id?: string;
  tagline: string;
  summary: string;
  links: Link[];
  /** npm package whose monthly downloads the card shows. */
  npm?: string;
  /** Shown with an "Early" tag: real, but not yet used in production. */
  early?: boolean;
  code?: { filename: string; source: string };
  command?: string;
  packages?: { name: string; desc: string }[];
  /** The rest of the published packages, by name only. */
  morePackages?: string[];
  allPackages?: Link;
  /** A part big enough for its own tile, shown right after this one. */
  spotlight?: Framework;
};

export type Project = { name: string; description: string; links: Link[]; note?: string };

export const hero = {
  statement: "Kenyan software engineer, making tools other developers build on.",
  intro:
    "I build clarusjs, KickJS and z-ui in the open: a web framework, a backend framework and a desktop UI toolkit written from scratch. By day I ship production platforms as a software engineer at Datawise Africa.",
};

export const about = {
  paragraphs: [
    "I started coding while studying Computer Science at Egerton University and moved quickly from coursework to production systems. Using tools was never enough; I wanted to know how they worked underneath.",
    "That curiosity became frameworks. KickJS began as a scaffolding script and grew into 22 packages on Express, Fastify or h3. clarusjs compiles templates to plain server HTML and ships JavaScript only where a page is interactive; this site is built with it. z-ui goes further down, to a desktop UI toolkit in Zig with its own windowing, renderer and font engine. Today I ship production platforms at Datawise Africa and keep building all three in the open.",
  ],
};

export const skills = {
  categories: [
    {
      name: "Languages",
      items: ["TypeScript", "JavaScript (ES6+)", "Python", "Go"],
    },
    {
      name: "Systems & APIs",
      items: [
        "Node.js",
        "Express.js (v5)",
        "GraphQL",
        "REST API Design",
        "WebSocket / SSE",
        "Flask / FastAPI",
      ],
    },
    {
      name: "Frontend",
      items: ["React.js", "Vue.js", "Tailwind CSS", "Responsive Design"],
    },
    {
      name: "Data & Storage",
      items: ["PostgreSQL", "MongoDB", "Prisma ORM", "Drizzle ORM"],
    },
    {
      name: "Infrastructure",
      items: [
        "Docker",
        "CI/CD (GitHub Actions)",
        "OpenTelemetry",
        "Linux / Shell",
      ],
    },
    {
      name: "Messaging & Scheduling",
      items: ["BullMQ", "RabbitMQ", "Apache Kafka", "Cron Scheduling"],
    },
  ],
};

export const frameworks: Framework[] = [
  {
    name: "clarusjs",
    tagline: "Clear, compiled views",
    summary:
      "A web framework that compiles templates to plain server HTML and ships JavaScript only for the interactive islands. SSR, SSG and CSR from one component model, on Vite, with type-checked props and errors that name the file, line and column.",
    npm: "clarusjs",
    code: {
      filename: "click-counter.tscl",
      source: `<script lang="ts">
  const { start = 0 } = props<{ start?: number }>()
  let count = state(start)
  function add() { count++ }
</script>

<button (click)="add()">Clicked {{ count }} times</button>`,
    },
    command: "npm add clarusjs",
    packages: [
      { name: "@clarusjs/content", desc: "Markdown pages with frontmatter, layouts and components" },
      { name: "@clarusjs/ui", desc: "Styled, accessible components, light and dark" },
      { name: "@clarusjs/ui-primitives", desc: "Focus, typeahead, dismiss and positioning behaviours" },
      { name: "@clarusjs/editor", desc: "Rich-text editor that also validates and renders on the server" },
      { name: "@clarusjs/language-server", desc: "Template errors and completion in any editor" },
      { name: "@clarusjs/ai", desc: "MCP server, AGENTS.md and an agent skill" },
    ],
    morePackages: ["theme-docs", "eslint-plugin", "prettier-plugin"].map((p) => `@clarusjs/${p}`),
    links: [
      { label: "Docs", href: "https://clarusjs.com" },
      { label: "UI", href: "https://ui.clarusjs.com" },
      { label: "GitHub", href: "https://github.com/forinda/clarusjs" },
    ],
  },
  {
    name: "KickJS",
    tagline: "Type-safe backends on Vite",
    summary:
      "A production-grade, decorator-driven Node.js framework for TypeScript. NestJS ergonomics without the weight: dependency injection, modules and generators, end-to-end types from Zod and Vite, and your choice of Express, Fastify or h3 underneath.",
    command: "npx @forinda/kickjs-cli new my-api",
    code: {
      filename: "hello.controller.ts",
      source: `@Controller()
export class HelloController {
  @Autowired() private readonly hello!: HelloService

  @Get('/')
  index(ctx: Ctx<KickRoutes.HelloController['index']>) {
    return this.hello.greet('World')
  }
}`,
    },
    npm: "@forinda/kickjs",
    packages: [
      { name: "@forinda/kickjs", desc: "Core: DI, decorators, pluggable HTTP runtimes" },
      { name: "@forinda/kickjs-cli", desc: "Scaffolding, generators and custom commands" },
      { name: "@forinda/kickjs-db", desc: "Code-first ORM with reversible migrations" },
      { name: "@forinda/kickjs-client", desc: "Typed fetch client, end-to-end response types" },
      { name: "@forinda/kickjs-ws", desc: "WebSocket controllers on ws or Socket.IO" },
      { name: "@forinda/kickjs-ai", desc: "AI providers, tools, streaming, RAG and agents" },
    ],
    morePackages: [
      "di", "vite", "schema", "view", "view-language-server", "testing", "swagger", "devtools",
      "devtools-kit", "queue", "mcp", "grpc", "inertia", "storage", "lint", "cli-kit",
    ].map((p) => `@forinda/kickjs-${p}`),
    allPackages: { label: "All 22 packages", href: "https://kickjs.app" },
    spotlight: {
      name: "kick/db",
      id: "kick-db",
      tagline: "The KickJS ORM",
      summary:
        "A code-first schema, fully typed queries, and migrations generated from schema changes, on PostgreSQL, MySQL or SQLite. Comes with guides for moving from Prisma, Drizzle, TypeORM or Sequelize.",
      npm: "@forinda/kickjs-db",
      command: "kick add db",
      code: {
        filename: "db.ts",
        source: `const users = table('users', {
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
// { id: string; email: string; createdAt: Date } | undefined`,
      },
      links: [
        { label: "Docs", href: "https://kickjs.app/guide/database" },
        { label: "GitHub", href: "https://github.com/forinda/kick-js/tree/main/packages/db" },
      ],
    },
    links: [
      { label: "Docs", href: "https://kickjs.app" },
      { label: "GitHub", href: "https://github.com/forinda/kick-js" },
    ],
  },
  {
    name: "z-ui",
    tagline: "Desktop UI in Zig, from scratch",
    summary:
      "A lean, composable, cross-platform desktop UI framework in Zig, built from the ground up: its own Wayland, Win32 and Cocoa backends, software renderer and font engine. No toolkit underneath.",
    early: true,
    links: [
      { label: "Site", href: "https://forinda.github.io/z-ui-website" },
      { label: "GitHub", href: "https://github.com/forinda/z-ui" },
    ],
  },
];

export const builtOn: Project[] = [
  {
    name: "swala",
    note: "on z-ui",
    description:
      "A fast code editor in Zig, built on z-ui: files of any size, every action a command, made for agents and collaboration.",
    links: [
      { label: "Site", href: "https://forinda.github.io/z-ui-website/" },
      { label: "GitHub", href: "https://github.com/forinda/swala" },
    ],
  },
  {
    name: "kzig",
    note: "KickJS for Zig",
    description:
      "KickJS's model in Zig: modules, comptime dependency injection, controllers, middleware, adapters and graceful shutdown on std.http or http.zig.",
    links: [
      { label: "Docs", href: "https://forinda.github.io/kzig/" },
      { label: "GitHub", href: "https://github.com/forinda/kzig" },
    ],
  },
  {
    name: "clarusjs-vscode",
    note: "for clarusjs",
    description:
      ".tscl templates in VS Code: template errors, HTML, CSS and Emmet, component references and renames, highlighting and snippets.",
    links: [
      { label: "GitHub", href: "https://github.com/forinda/clarusjs/tree/main/packages/vscode" },
    ],
  },
  {
    name: "kickjs-zed",
    note: "for KickJS",
    description:
      "KickJS .kick template support for the Zed editor: diagnostics, completion, hover, go to definition and formatting. Written in Rust.",
    links: [
      { label: "Docs", href: "https://kickjs.app/guide/view-editors" },
      { label: "GitHub", href: "https://github.com/forinda/kickjs-zed" },
    ],
  },
];

export const tools: Project[] = [
  {
    name: "formercial",
    description:
      "Short product commercials from programmable scenes: live preview, recorded or generated voice, and MP4 out in 16:9, 9:16 and 1:1.",
    links: [
      { label: "Site", href: "https://forinda.github.io/formercial/" },
      { label: "GitHub", href: "https://github.com/forinda/formercial" },
    ],
  },
  {
    name: "fordb",
    description:
      "A keyboard-first desktop client for PostgreSQL, SQLite and MongoDB. Every destructive change is shown as SQL and confirmed before it runs.",
    links: [
      { label: "Docs", href: "https://forinda.github.io/fordb/" },
      { label: "GitHub", href: "https://github.com/forinda/fordb" },
    ],
  },
  {
    name: "fcms",
    description:
      "A self-hostable CMS where your whole site is one readable file, edited through the admin, the CLI, or an AI agent over MCP. Postgres runs inside the process, so there is nothing to set up.",
    links: [
      { label: "Site", href: "https://fcms.kickjs.app" },
      { label: "GitHub", href: "https://github.com/forinda/fcms" },
    ],
  },
];

export const teaching: Project[] = [
  {
    name: "learn-zig-with-forinda",
    description: "Zero to hero in Zig: learn Zig 0.17 by building a terminal racing game.",
    links: [
      { label: "Course", href: "https://forinda.github.io/learn-zig-with-forinda/" },
      { label: "GitHub", href: "https://github.com/forinda/learn-zig-with-forinda" },
    ],
  },
  {
    name: "framework-patterns-js",
    description:
      "The patterns JavaScript and TypeScript frameworks are built from, learned by reading real framework source.",
    links: [{ label: "GitHub", href: "https://github.com/forinda/framework-patterns-js" }],
  },
];

export const clientWork: { name: string; role: string; description: string; href: string }[] = [
  {
    name: "Datawise Africa",
    role: "Software Engineer",
    description:
      "Production platform for an AI and data research company partnered with Kaggle and Lacuna Fund.",
    href: "https://datawiseafrica.com",
  },
  {
    name: "Datalab Africa",
    role: "Software Engineer",
    description:
      "Data collaboration platform where data creators keep ownership and users get verified insights.",
    href: "https://datalabafrica.com",
  },
  {
    name: "UrbanEcho",
    role: "Software Engineer",
    description: "Urban intelligence platform with data-driven insights for planning and development.",
    href: "https://www.urbanecho.io",
  },
  {
    name: "nuxt-swal",
    role: "Creator",
    description: "SweetAlert2 module for Nuxt 3 with global alert methods, a composable API and TypeScript support.",
    href: "https://github.com/forinda/nuxt-swal",
  },
];

export const experience = [
  {
    title: "Software Engineer",
    company: "Datawise Africa",
    period: "Dec 2025 – Present",
    description:
      "Engineering production platforms for an AI and data research company. Leading development of the Datawise Africa platform and the Datalab Africa collaboration system.",
  },
  {
    title: "Software Engineer Intern",
    company: "Datawise Africa",
    period: "May 2025 – Nov 2025",
    description:
      "Built and shipped the initial Datawise Africa platform and the Datalab Africa collaboration system.",
  },
  {
    title: "Software Engineer (Contract)",
    company: "Enaton",
    period: "Aug 2023 – Oct 2024",
    description:
      "Designed and built backend services, APIs, and data pipelines for production systems.",
  },
];

export const education = {
  degree: "Bachelor of Science, Computer Science",
  school: "Egerton University",
  years: "2019 – 2025",
  focus: ["Software Engineering", "Systems Design", "Algorithms"],
};

export const certifications = [
  "Learning Amazon Web Services (AWS) for Developers",
  "JavaScript: The Tricky Bits",
  "Learning ECMAScript 6+ (ES6+)",
  "Docker for Developers",
];

export const awards = [
  { name: "Microsoft Learn Student Ambassador", detail: "Microsoft, January 2022" },
];

export const socialLinks = {
  github: "https://github.com/forinda",
  linkedin: "https://www.linkedin.com/in/felixorinda",
  kickjsDocs: "https://kickjs.app",
  email: "forinda82@gmail.com",
};

export const shortBio =
  "Felix Orinda is a Kenyan software engineer who builds frameworks in the open: clarusjs, a compiled web framework; KickJS, a type-safe backend framework with 22 packages; and z-ui, a desktop UI toolkit in Zig. He builds for Africa and beyond.";

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Felix Orinda",
  url: "https://forindadev.netlify.app/",
  jobTitle: "Software Engineer",
  nationality: { "@type": "Country", name: "Kenya" },
  sameAs: [socialLinks.github, socialLinks.linkedin],
  knowsAbout: ["TypeScript", "Node.js", "Zig", "Web frameworks", "Compilers"],
};
