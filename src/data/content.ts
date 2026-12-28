export type Link = { label: string; href: string };

export type Project = {
  name: string;
  /** One short line for the homepage list. */
  line: string;
  /** The longer description, for llms.txt. */
  description: string;
  links: Link[];
  note?: string;
};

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
      items: ["TypeScript", "JavaScript (ES6+)", "Zig", "C", "Python", "Go"],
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

/** The homepage's stats row. Updated by hand: the build calls no GitHub API. */
export const stats = { repos: 210, since: 2019 };

/** KickJS's published packages (src/pages/work/kickjs.md lists them; check-dist keeps the two equal). */
export const kickPackages = 22;

export const builtOn: Project[] = [
  {
    name: "swala",
    line: "A fast code editor in Zig, for agents and collaboration",
    note: "on z-ui",
    description:
      "A fast code editor in Zig, built on z-ui: files of any size, Git, a terminal and a debugger built in, every action a command, made for agents and collaboration.",
    links: [
      { label: "Site", href: "https://swala.forinda.org" },
      { label: "GitHub", href: "https://github.com/forinda/swala" },
    ],
  },
  {
    name: "zui Studio",
    line: "A visual UI designer in Zig, for zui's screens",
    note: "on z-ui",
    description:
      "A visual UI designer in Zig, built from scratch on z-ui: frames on a canvas, docked panels, and designs saved as zui screens that build with a plain zig build.",
    links: [{ label: "GitHub", href: "https://github.com/forinda/zui-studio" }],
  },
  {
    name: "kzig",
    line: "KickJS's model in Zig, on std.http or http.zig",
    note: "KickJS for Zig",
    description:
      "KickJS's model in Zig: modules, comptime dependency injection, controllers, middleware, adapters and graceful shutdown on std.http or http.zig.",
    links: [
      { label: "Docs", href: "https://forinda.github.io/kzig/" },
      { label: "GitHub", href: "https://github.com/forinda/kzig" },
    ],
  },
  {
    name: "kick-rs",
    line: "KickJS's model in Rust, on axum and tokio",
    note: "KickJS for Rust",
    description:
      "KickJS's model in Rust on axum and tokio: modules, compile-time dependency injection, typed context contributors, opt-in OpenAPI and a cargo kick CLI.",
    links: [
      { label: "crates.io", href: "https://crates.io/crates/kick-rs" },
      { label: "GitHub", href: "https://github.com/forinda/kick-rs" },
    ],
  },
  {
    name: "clarusjs-vscode",
    line: ".tscl templates in VS Code: errors, completion, renames",
    note: "for clarusjs",
    description:
      ".tscl templates in VS Code: template errors, HTML, CSS and Emmet, component references and renames, highlighting and snippets.",
    links: [
      { label: "GitHub", href: "https://github.com/forinda/clarusjs/tree/main/packages/vscode" },
    ],
  },
  {
    name: "kickjs-zed",
    line: ".kick templates in the Zed editor, written in Rust",
    note: "for KickJS",
    description:
      "KickJS .kick template support for the Zed editor: diagnostics, completion, hover, go to definition and formatting. Written in Rust.",
    links: [
      { label: "Docs", href: "https://kickjs.app/guide/view-editors" },
      { label: "GitHub", href: "https://github.com/forinda/kickjs-zed" },
    ],
  },
  {
    name: "inspo",
    line: "A UI design library, built with clarusjs",
    note: "on clarusjs",
    description:
      "A UI design library built with clarusjs. November 2026 to present.",
    links: [{ label: "Site", href: "https://inspo.clarusjs.com" }],
  },
];

export const tools: Project[] = [
  {
    name: "formercial",
    line: "Product commercials from programmable scenes, out as MP4",
    description:
      "Short product commercials from programmable scenes: live preview, recorded or generated voice, and MP4 out in 16:9, 9:16 and 1:1.",
    links: [
      { label: "Site", href: "https://forinda.github.io/formercial/" },
      { label: "GitHub", href: "https://github.com/forinda/formercial" },
    ],
  },
  {
    name: "fordb",
    line: "A keyboard-first desktop client for PostgreSQL, SQLite, MongoDB",
    description:
      "A keyboard-first desktop client for PostgreSQL, SQLite and MongoDB. Every destructive change is shown as SQL and confirmed before it runs.",
    links: [
      { label: "Docs", href: "https://forinda.github.io/fordb/" },
      { label: "GitHub", href: "https://github.com/forinda/fordb" },
    ],
  },
  {
    name: "fcms",
    line: "A self-hostable CMS where the whole site is one readable file",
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
    line: "Learn Zig 0.17 by building a terminal racing game",
    description: "Zero to hero in Zig: learn Zig 0.17 by building a terminal racing game.",
    links: [
      { label: "Course", href: "https://forinda.github.io/learn-zig-with-forinda/" },
      { label: "GitHub", href: "https://github.com/forinda/learn-zig-with-forinda" },
    ],
  },
  {
    name: "framework-patterns-js",
    line: "Framework patterns, learned by reading real framework source",
    description:
      "The patterns JavaScript and TypeScript frameworks are built from, learned by reading real framework source.",
    links: [{ label: "GitHub", href: "https://github.com/forinda/framework-patterns-js" }],
  },
  {
    name: "tutme",
    line: "Free systems education, built from scratch in Zig",
    description:
      "A free systems education platform: maths, statistics, neural networks and an LLM, each built from scratch in Zig. November 2026 to present.",
    links: [{ label: "Site", href: "https://tutme.forinda.org" }],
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
    title: "Developer (part-time)",
    company: "Chomoka Studios",
    period: "Mar 2024 – Present",
    description:
      "Built most of the front end of Learning Africa (learningafrica.com), an online learning platform.",
  },
  {
    title: "Lead Developer",
    company: "Enaton",
    period: "Aug 2023 – Aug 2024",
    description:
      "Built the deployment workflow and an automatic migration tool for tenant databases. Moved the team's JavaScript codebase to TypeScript, with scripts and code generators that cut new-module development time by about 30%. Built authentication and bank payment integrations (KCB, NBK, Equity) for school-fee collection.",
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
  { name: "Microsoft Learn Student Ambassador", detail: "Microsoft, July 2021 – early 2023" },
  { name: "Peer Mentor badge", detail: "Microsoft Learn Student Ambassadors, June 2022" },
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
  url: "https://forinda.org/",
  jobTitle: "Software Engineer",
  nationality: { "@type": "Country", name: "Kenya" },
  sameAs: [socialLinks.github, socialLinks.linkedin],
  knowsAbout: ["TypeScript", "Node.js", "Zig", "Web frameworks", "Compilers"],
};
