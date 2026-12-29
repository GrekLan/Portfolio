// Single source of truth for every piece of portfolio copy.
// Edit this file to update the site; components never hard-code content.

export type SectionId =
  | "hero"
  | "about"
  | "missions"
  | "techniques"
  | "scroll"
  | "rankings"
  | "leadership"
  | "vow";

/** Visual theme of a chapter: the plain dark page, light paper, or Sukuna's shrine. */
export type Theme = "void" | "paper" | "shrine";

export interface NavItem {
  readonly id: SectionId;
  readonly label: string;
  readonly kanji: string;
  readonly theme: Theme;
  /** Optional count shown as a superscript in the nav, e.g. Experience (3). */
  readonly count?: number;
  /** Story of Love-style line shown in the bottom bar while this chapter is on screen. */
  readonly hint: string;
}

export interface Link {
  readonly label: string;
  readonly href: string;
  readonly handle: string;
}

export interface Agent {
  readonly name: string;
  readonly role: string;
  readonly detail: string;
}

export interface Mission {
  readonly id: string;
  readonly title: string;
  readonly org: string;
  readonly location: string;
  readonly period: string;
  readonly grade: string;
  readonly summary: string;
  readonly bullets: readonly string[];
  readonly stats?: readonly { readonly value: string; readonly label: string }[];
  readonly triad?: readonly Agent[];
}

export interface Project {
  readonly name: string;
  readonly tagline: string;
  readonly date: string;
  /** At least one of liveUrl and repoUrl is set. */
  readonly liveUrl?: string;
  readonly repoUrl?: string;
  /** Which mock the project card draws. */
  readonly visual: "chat" | "seats" | "trace";
  readonly problem: string;
  readonly build: string;
  /** Headline numbers, shown inside the card. */
  readonly metrics?: readonly { readonly value: string; readonly label: string }[];
  /** What was achieved, as bullet points under the card. */
  readonly highlights?: readonly string[];
  readonly stack: readonly string[];
}

export type SkillGroup = "Languages & Tools" | "Frameworks & Data";

export interface Skill {
  readonly name: string;
  readonly group: SkillGroup;
}

export interface Ranking {
  readonly label: string;
  readonly value: number;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly detail: string;
  readonly href?: string;
}

export type HobbyIcon = "badminton" | "cricket" | "chess" | "calisthenics" | "learning";

export interface Hobby {
  readonly name: string;
  readonly icon: HobbyIcon;
}

export interface RollItem {
  readonly kind: "project" | "fact";
  readonly title: string;
  readonly body: string;
  readonly target: SectionId;
}

export const profile = {
  name: "Aryansh Gupta",
  firstName: "Aryansh",
  lastName: "Gupta",
  role: "Software Engineer",
  subtitleParts: ["Software Engineer", "LLM Evaluation", "Full-Stack"],
  tagline:
    "I build evaluation tooling that keeps frontier models honest, and full-stack products people actually use.",
  location: "India",
  // The resume's link target is aryansh085@; the printed text reads aryamsh085@. The link wins.
  email: "aryansh085@gmail.com",
  resumeUrl: "/Aryansh_Gupta_Resume.pdf",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://aryanshportfolio.vercel.app",
} as const;

export const links: readonly Link[] = [
  { label: "Email", href: `mailto:${profile.email}`, handle: profile.email },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aryansh-gupta-aa0330393/", handle: "aryansh-gupta" },
  { label: "Codeforces", href: "https://codeforces.com/profile/GrekLan", handle: "GrekLan" },
  { label: "LeetCode", href: "https://leetcode.com/u/GrekLan/", handle: "GrekLan" },
];

export const nav: readonly NavItem[] = [
  { id: "about", label: "About", kanji: "呪術師", theme: "paper", hint: "Scroll on: the engineer, briefly." },
  { id: "missions", label: "Experience", kanji: "経歴", theme: "void", count: 3, hint: "Pick a stop on the route." },
  { id: "techniques", label: "Projects", kanji: "伏魔御廚子", theme: "shrine", count: 3, hint: "Catch five fingers to break the seal." },
  { id: "scroll", label: "Skills", kanji: "術式", theme: "shrine", count: 19, hint: "Choose a group of techniques." },
  { id: "rankings", label: "Rankings", kanji: "等級", theme: "shrine", hint: "Numbers from the arena." },
  { id: "leadership", label: "Leadership", kanji: "指導", theme: "paper", hint: "People I have led." },
  { id: "vow", label: "Contact", kanji: "縛り", theme: "void", hint: "Seal a binding vow." },
];

export interface Chapter {
  readonly id: SectionId;
  readonly label: string;
  readonly theme: Theme;
  readonly kanji: string;
  readonly hint: string;
}

/** Every chapter in page order, the hero included. Drives the rail, the bottom bar and the zone tint. */
export const chapters: readonly Chapter[] = [
  { id: "hero", label: "Intro", theme: "void", kanji: "序章", hint: "Scroll to enter the domain." },
  ...nav.map(({ id, label, theme, kanji, hint }) => ({ id, label, theme, kanji, hint })),
];

/** Shown one at a time on the loading gate. */
export const loaderFacts: readonly string[] = [
  "Trinity coordinates three agents that forge, validate and audit benchmark tasks for frontier models.",
  "Unsent started because friends kept asking what to text back. It now runs as a paid SaaS.",
  "1,000+ data-structures and algorithms problems solved across competitive platforms.",
  "Placed 2,431 of 28,969 in a LeetCode contest: the top 8.4%.",
  "Wired evaluation tooling into 13 coding-agent runtimes, Claude Code and Cursor among them.",
];

/** Domain-expansion titles used by the two sequences. */
export const domains = {
  gojo: { kanji: "無量空処", name: "Unlimited Void", owner: "Satoru Gojo" },
  sukuna: { kanji: "伏魔御廚子", name: "Malevolent Shrine", owner: "Ryomen Sukuna" },
} as const;

/** Third-party 3D models. Both licences require this attribution to stay visible. */
export const credits = [
  {
    what: "“Satoru Gojo” 3D model",
    author: "Witsanu Superball",
    href: "https://sketchfab.com/3d-models/satoru-gojo-2915c8b9cecc407cbd8f9005a83ad19d",
    license: "CC BY 4.0",
  },
  {
    what: "“Itadori - Mixamo - Jujutsu Kaisen: Cursed Clash” 3D model",
    author: "Catholomew",
    href: "https://sketchfab.com/3d-models/itadori-mixamo-jujutsu-kaisen-cursed-clash-b88703d4e5664b8c9a9ec3f41468afed",
    license: "CC BY-NC 4.0",
  },
  {
    what: "“Suitcase” 3D model",
    author: "Coabyhere",
    href: "https://sketchfab.com/3d-models/suitcase-edfc8c2293774cccac42fc1cbe17a1d9",
    license: "CC BY 4.0",
  },
  {
    what: "“Sukuna Finger” 3D model",
    author: "Henrique Barcellos",
    href: "https://sketchfab.com/3d-models/sukuna-finger-7b052eddf63a4716995ff59381f1667b",
    license: "CC BY 4.0",
  },
] as const;

/** The Gojo model's animation clips, in the order the hero's pose switcher offers them. */
export const gojoPoses = [
  { clip: "AS_CP_051_00_Idle_01", label: "Idle" },
  { clip: "DefaultSlot", label: "Pose 2" },
  { clip: "DefaultSlot.001", label: "Pose 3" },
  { clip: "DefaultSlot.002", label: "Pose 4" },
  { clip: "DefaultSlot.003", label: "Pose 5" },
  { clip: "DefaultSlot.004", label: "Pose 6" },
] as const;

/** Sukuna's zone: the projects are sealed in a case until five fingers are returned to it. */
export const seal = {
  fingers: 5,
  kicker: "特級呪物 · Special grade cursed object",
  title: "Sealed work",
  brief: "Five of Sukuna’s fingers escaped the case. Catch each one and drop it in to burn a seal. All five open the domain, and the work inside.",
  tape: ["封印", "SEALED", "特級呪物", "DO NOT OPEN", "呪"],
  broken: ["封印解除", "SEAL BROKEN", "伏魔御廚子", "WORK INSIDE", "解"],
} as const;

export const gradeCard = {
  grade: "Special",
  techniques: ["Python", "C++", "Java", "FastAPI", "Next.js"],
  affiliation: "Pranveer Singh Institute of Technology",
  stats: [
    { label: "DSA problems", value: 1000, suffix: "+", decimals: 0 },
    { label: "LeetCode", value: 1579, suffix: "", decimals: 0 },
    { label: "CGPA", value: 8.23, suffix: "", decimals: 2 },
  ],
} as const;

export const about = {
  heading: "About",
  kanji: "呪術師",
  lead:
    "Software engineer working where large language models meet rigorous engineering: evaluation frameworks, benchmark tooling and the quality gates that decide whether a model's output can be trusted.",
  body: [
    "My recent missions at Ethara AI centred on Trinity, a multi-agent framework that generates, audits and validates adversarial benchmark tasks for frontier models. Before that I shipped end-to-end Python projects with a distributed US team at Turing.",
    "Outside the day job I build products. Unsent, an AI communication coach, started because friends kept asking me what to text back. It now runs as a paid SaaS.",
  ],
  education: {
    school: "Pranveer Singh Institute of Technology, Kanpur",
    degree: "BTech, Information Technology",
    cgpa: "8.23",
  },
  quickFacts: [
    { label: "Focus", value: "LLM evaluation · Full-stack" },
    { label: "Core techniques", value: "Python · C++ · Java · FastAPI · Next.js" },
    { label: "Based in", value: "India" },
  ],
} as const;

export const missions: readonly Mission[] = [
  {
    id: "ethara-se",
    title: "Software Engineer",
    org: "Ethara AI",
    location: "Gurugram · Onsite",
    period: "Aug 2026 – Nov 2026",
    grade: "Grade 1 mission",
    summary:
      "Built tooling for Trinity, a Python LLM evaluation framework that coordinates three specialised agents to generate, audit and validate adversarial benchmark tasks for frontier models.",
    bullets: [
      "Python tooling for the benchmark task lifecycle: task routing, content-hash UUIDs, atomic task claiming, audit verdict recording and artifact placement across 3 storage tiers.",
      "Automated quality assurance across 12 audit lanes: completeness, instruction validity, environment correctness, verifier integrity, measurement fidelity and artifact provenance.",
      "Agent-runtime integration tooling for 13 coding-agent environments, with generated command entry points for tools such as Claude Code, Cursor, Gemini CLI and GitHub Copilot.",
    ],
    stats: [
      { value: "3", label: "agents" },
      { value: "3", label: "storage tiers" },
      { value: "12", label: "audit lanes" },
      { value: "13", label: "agent runtimes" },
    ],
    // Role mapping is inferred from the agent names; adjust if the real split differs.
    triad: [
      {
        name: "FORGE",
        role: "Generate",
        detail: "Forges adversarial benchmark tasks designed to push frontier models to their limits.",
      },
      {
        name: "CRUCIBLE",
        role: "Validate",
        detail: "Puts each task through execution and verifier checks so only sound tasks survive.",
      },
      {
        name: "ENGRAM",
        role: "Audit",
        detail: "Audits tasks and records verdicts, keeping a durable memory of every decision.",
      },
    ],
  },
  {
    id: "ethara-intern",
    title: "Software Engineering Intern",
    org: "Ethara AI",
    location: "Gurugram · Onsite",
    period: "Nov 2025 – Aug 2026",
    grade: "Grade 2 mission",
    summary: "Evaluated AI-generated code and supported the training loops that improve it.",
    bullets: [
      "Evaluated AI-generated code for correctness, quality, instruction adherence and latent defects, with structured feedback for LLM training.",
      "Contributed to Supervised Fine-Tuning (SFT), RLHF and fine-tuning workflows through code evaluation and quality assessment.",
      "Hands-on with Python, Docker, Git and GitHub in collaborative project workflows.",
    ],
  },
  {
    id: "turing-mle",
    title: "Machine Learning Engineer",
    org: "Turing",
    location: "California, USA · Remote",
    period: "Aug 2025 – Oct 2025",
    grade: "Grade 3 mission",
    summary: "Shipped end-to-end Python projects inside a fast-moving, distributed engineering team.",
    bullets: [
      "Designed, built and deployed 5 end-to-end Python projects with plan, code and output alignment in VM-based environments.",
      "Took part in code reviews, sprint ceremonies and peer feedback loops with a distributed US-based team.",
    ],
    stats: [{ value: "5", label: "projects shipped" }],
  },
];

export const projects: readonly Project[] = [
  {
    name: "Unsent",
    tagline: "AI communication coach SaaS",
    date: "Feb 2025",
    liveUrl: "https://www.unsent.site/",
    visual: "chat",
    problem:
      "College peers kept asking for help crafting replies in tricky conversations. Unsent turns that coaching into a product, and organic users rely on it during live conversations.",
    build:
      "Next.js 14 App Router frontend, Node.js REST API, Groq-powered conversation analysis, PostgreSQL with Row Level Security, freemium tiers with Razorpay webhooks, Google OAuth 2.0, deployed on Vercel with Git CI/CD.",
    stack: ["Next.js 14", "Node.js", "Supabase", "PostgreSQL · RLS", "Groq LLM", "Razorpay", "Google OAuth", "Vercel"],
  },
  {
    // Numbers: bench/results/comparison.md in the repo (k6, single-node Docker stack).
    name: "Event Ticketing API",
    tagline: "Seat reservations that never double-book",
    date: "Dec 2026",
    liveUrl: "https://event-ticketing-api-that-never-double.onrender.com/docs",
    repoUrl: "https://github.com/GrekLan/Event_Ticketing_API_That_Never_Double_Books",
    visual: "seats",
    problem:
      "When a popular show goes on sale, thousands of buyers race for the same seats. A naive “check if free, then insert” lets two people pay for the same one.",
    build:
      "An async FastAPI service where Redis takes the rush with atomic seat holds and PostgreSQL gives the guarantee: partial unique indexes make a second active ticket for the same seat impossible.",
    metrics: [
      { value: "50/50", label: "seats sold, 0 double-booked" },
      { value: "1,000", label: "virtual users in the k6 load test" },
      { value: "416", label: "requests per second, 0 errors" },
      { value: "−81%", label: "hold p95 latency, 17.01 s to 3.23 s" },
    ],
    highlights: [
      "Sold 50 of 50 contested seats with 0 double-bookings and 0 errors under a 1,000-user k6 load test at 416 req/s.",
      "Cut hold p95 latency by 81%, from 17.01 s to 3.23 s, by taking the Redis lock before checking out a Postgres connection.",
      "Raised throughput 2.7×, from 154 to 416 req/s, with the same 5-connection database pool.",
      "Made checkout safe to retry with an Idempotency-Key and a hash of the request body, so a payment timeout never charges twice.",
      "Deployed with Docker, with GitHub Actions running CI.",
    ],
    stack: ["Python", "FastAPI", "Redis · Lua", "PostgreSQL", "Docker", "k6", "GitHub Actions", "Render"],
  },
  {
    // Counts come from the repo's code; it publishes no measured eval scores, so none are claimed.
    name: "Enterprise RAG Agent",
    tagline: "Agentic RAG over noisy documents",
    date: "Dec 2026",
    repoUrl: "https://github.com/GrekLan/Enterprise-RAG-",
    visual: "trace",
    problem:
      "Company knowledge sits in mixed formats, buried among unrelated files. The agent has to find the right passage, and refuse questions it should not answer.",
    build:
      "A LangGraph agent behind FastAPI. NeMo Guardrails screen each question, a planner decides whether to search, Qdrant finds candidates, FlashRank reranks them locally and Llama 3.3 on Groq writes the answer.",
    metrics: [
      { value: "3", label: "agent nodes: planner, retriever, responder" },
      { value: "15 → 5", label: "chunks retrieved, then reranked" },
      { value: "5", label: "document formats parsed locally" },
      { value: "6", label: "metrics in the evaluation suite" },
    ],
    highlights: [
      "Planner answers small talk from conversation memory and only searches the documents when a question needs them.",
      "Guardrails block off-topic, jailbreak and injection attempts before any retrieval runs.",
      "Retrieves 15 candidates from Qdrant and keeps the best 5 after local FlashRank reranking.",
      "Parses PDF, HTML, TXT, DOCX and PPTX on the machine, with no external OCR service.",
      "Routes model calls through a Portkey gateway that retries, then falls back to a second Groq key.",
      "Built an evaluation suite with 6 metrics, RAGAS plus tool correctness, over 15 question-and-answer cases and 6 guardrail cases.",
    ],
    stack: ["LangGraph", "FastAPI", "NeMo Guardrails", "Qdrant", "FlashRank", "Portkey · Groq", "RAGAS", "LangSmith"],
  },
];

export const skills: readonly Skill[] = [
  { name: "C++", group: "Languages & Tools" },
  { name: "Java", group: "Languages & Tools" },
  { name: "Python", group: "Languages & Tools" },
  { name: "SQL", group: "Languages & Tools" },
  { name: "GitHub", group: "Languages & Tools" },
  { name: "LangChain", group: "Languages & Tools" },
  { name: "LangGraph", group: "Languages & Tools" },
  { name: "Hugging Face", group: "Languages & Tools" },
  { name: "NeMo Guardrails", group: "Languages & Tools" },
  { name: "ReactJS", group: "Frameworks & Data" },
  { name: "Next.js", group: "Frameworks & Data" },
  { name: "Spring Boot", group: "Frameworks & Data" },
  { name: "FastAPI", group: "Frameworks & Data" },
  { name: "MongoDB", group: "Frameworks & Data" },
  { name: "MySQL", group: "Frameworks & Data" },
  { name: "Node.js", group: "Frameworks & Data" },
  { name: "Express", group: "Frameworks & Data" },
  { name: "Redis", group: "Frameworks & Data" },
  { name: "Kafka", group: "Frameworks & Data" },
];

export const skillGroups: readonly SkillGroup[] = ["Languages & Tools", "Frameworks & Data"];

export const rankings: readonly Ranking[] = [
  {
    label: "LeetCode rating",
    value: 1579,
    detail: "Rank 2,431 of 28,969 in a contest (top 8.4%)",
    href: "https://leetcode.com/u/GrekLan/",
  },
  {
    label: "Codeforces contest rank",
    value: 3947,
    prefix: "#",
    detail: "Rated contest placement",
    href: "https://codeforces.com/profile/GrekLan",
  },
  { label: "DSA problems solved", value: 1000, suffix: "+", detail: "Across competitive platforms" },
  {
    label: "Smart India Hackathon",
    value: 8,
    prefix: "#",
    detail: "Rank 8 of 20 teams in the college qualifier",
  },
];

export const leadership = {
  roles: [
    {
      title: "Promotion Head, IT Department",
      org: "Ignitia 2K25",
      detail: "Led promotion for the department fest, coordinating a team of 200+ students.",
      metric: "200+",
      metricLabel: "students led",
    },
    {
      title: "Project Mentor",
      org: "IT Department",
      detail: "Mentored 25 student project groups in cyber security and machine learning.",
      metric: "25",
      metricLabel: "groups mentored",
    },
  ],
  hobbies: [
    { name: "Badminton", icon: "badminton" },
    { name: "Cricket", icon: "cricket" },
    { name: "Chess", icon: "chess" },
    { name: "Calisthenics", icon: "calisthenics" },
    { name: "Learning new things", icon: "learning" },
  ] as readonly Hobby[],
} as const;

export const rollPool: readonly RollItem[] = [
  { kind: "project", title: "Unsent", body: "An AI communication coach SaaS, live with paying tiers.", target: "techniques" },
  { kind: "project", title: "Trinity", body: "Three agents, FORGE, CRUCIBLE and ENGRAM, that build and judge benchmark tasks.", target: "missions" },
  { kind: "fact", title: "1000+ problems", body: "Solved more than a thousand DSA problems across platforms.", target: "rankings" },
  { kind: "fact", title: "Top 8.4%", body: "Rank 2,431 of 28,969 in a LeetCode contest.", target: "rankings" },
  { kind: "fact", title: "13 runtimes", body: "Wired Trinity into 13 coding-agent environments.", target: "missions" },
  { kind: "fact", title: "12 audit lanes", body: "Automated QA from instruction validity to artifact provenance.", target: "missions" },
  { kind: "fact", title: "25 groups", body: "Mentored student teams in cyber security and ML.", target: "leadership" },
  { kind: "fact", title: "Chess player", body: "Also on court for badminton and cricket, and training calisthenics.", target: "leadership" },
];

export const seo = {
  title: "Aryansh Gupta · Software Engineer",
  description:
    "Aryansh Gupta, software engineer in LLM evaluation and full-stack development. Trinity evaluation tooling at Ethara AI, Unsent SaaS, LeetCode 1579.",
  keywords: ["Aryansh Gupta", "Software Engineer", "LLM Evaluation", "Full-Stack", "Python", "Next.js", "Portfolio"],
} as const;
