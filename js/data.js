// ─────────────────────────────────────────────────────────────
//  All site content lives here. Edit this file to update the site.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: "Aahan Upadhye",
  firstName: "Aahan",
  initials: "AU",
  role: "Data Science Engineer",
  roles: [
    "Data Science Engineer",
    "ML & LLM Builder",
    "Full-Stack AI Developer",
    "Business Analyst",
  ],
  tagline:
    "I build AI systems that leave the notebook: models that listen, read, see and decide, wrapped in products people actually use.",
  status: "Final semester · open to full-time roles from 2027",
  location: "Thane, Maharashtra",
  education: {
    degree: "B.E. Computer Science & Engineering (Data Science)",
    school: "A. P. Shah Institute of Technology (APSIT)",
    period: "2023 – 2027",
  },
  languages: ["English", "Hindi", "Marathi", "French (elementary)"],
  about: [
    "I'm a final-year CSE (Data Science) engineer who likes the whole pipeline: understanding the business problem, cleaning messy data, training the model, then shipping it behind a real API and a real UI.",
    "Lately that has meant LLM agents that run adaptive interviews, NLP that triages citizen complaints for a government hackathon, and computer vision that reads posture and eye contact. As a business analyst intern I also learned to turn messy operations into clear requirements before writing any code.",
  ],
  links: {
    github: "https://github.com/ThunderTA",
    githubUser: "ThunderTA",
    linkedin: "https://www.linkedin.com/in/ahan-upadhye-au/",
    email: "ahanupadhye@gmail.com",
    resume: "assets/Aahan_Upadhye_Resume.pdf",
  },
  stats: [
    { value: 7, suffix: "", label: "Projects built" },
    { value: 2, suffix: "", label: "Hackathon builds" },
    { value: 3, suffix: "", label: "AI modalities: text, speech, vision" },
    { value: 4, suffix: "", label: "Languages spoken" },
  ],
};

export const experience = [
  {
    role: "Business Analyst Intern",
    org: "Adhyan Study Spaces",
    period: "Jul 2026 – Sep 2026",
    points: [
      "Documented business requirements and mapped As-Is / To-Be workflows for StudySpaceOS to find operational gaps and automation opportunities.",
      "Wrote the BRD, PRD and process documentation, and contributed to system planning and database requirements for admissions, memberships, payments, attendance, desk allocation and reporting.",
    ],
  },
  {
    role: "Sport Leader",
    org: "Decathlon",
    period: "Dec 2024 – May 2025",
    points: [
      "Helped customers find products that fit their needs and supported daily store operations as part of a retail team.",
    ],
  },
];

// Skills grouped as stages of an ML pipeline (one 3D cluster per stage).
export const pipeline = [
  {
    stage: "00",
    name: "Plan",
    blurb: "Frame the problem",
    skills: ["Requirements Gathering", "As-Is / To-Be Modelling", "BRD & PRD", "Schema Design", "Figma"],
  },
  {
    stage: "01",
    name: "Data",
    blurb: "Wrangle, explore, store",
    skills: ["Python", "SQL", "Pandas", "NumPy", "EDA", "MySQL", "MongoDB", "Firebase"],
  },
  {
    stage: "02",
    name: "Model",
    blurb: "Learn, embed, evaluate",
    skills: ["Scikit-learn", "PyTorch", "Hugging Face", "Sentence Transformers", "Reinforcement Learning", "Whisper ASR"],
  },
  {
    stage: "03",
    name: "Perceive",
    blurb: "Language, vision, retrieval",
    skills: ["NLP", "NLTK", "OpenCV", "MediaPipe", "FAISS", "Pinecone", "RAG", "Generative AI APIs"],
  },
  {
    stage: "04",
    name: "Ship",
    blurb: "Serve, build, deploy",
    skills: ["FastAPI", "Flask", "Node.js", "Express", "React", "Tailwind CSS", "Three.js", "Docker", "Git"],
  },
];

// filters shown above the project grid
export const filters = [
  { id: "all", label: "All" },
  { id: "llm", label: "LLMs & Agents" },
  { id: "nlp", label: "NLP" },
  { id: "cv", label: "Computer Vision" },
  { id: "fullstack", label: "Full-Stack" },
  { id: "product", label: "Product & BA" },
  { id: "hackathon", label: "Hackathon" },
];

export const projects = [
  {
    id: "aria",
    title: "ARIA",
    subtitle: "Adaptive Real-Time Interview Assessment",
    year: "2026",
    context: "B.E. Major Project · Sem VII · SDG 4",
    tags: ["llm", "nlp", "cv", "fullstack"],
    accent: "#5cf2ff",
    summary:
      "An AI mock-interviewer that adapts question difficulty in real time and scores both what you said and how you said it.",
    problem:
      "Students preparing for placements rarely get realistic interview practice or feedback on delivery, not just content.",
    highlights: [
      "LLM generates role-specific questions; a reinforcement-learning engine (PyTorch) raises or lowers difficulty from live performance.",
      "Whisper transcribes spoken answers; an LLM-as-judge grades correctness, depth and relevance.",
      "Librosa measures speaking pace, pauses and filler words; OpenCV + MediaPipe track eye contact, expression and posture.",
      "Progress tracked across sessions, with a FastAPI + WebSocket backend, MongoDB and JWT auth.",
    ],
    stack: ["React", "FastAPI", "MongoDB", "Whisper", "PyTorch", "MediaPipe", "OpenCV", "Sentence Transformers"],
    metrics: [
      { k: "Modalities", v: "3" },
      { k: "Signals scored", v: "8+" },
    ],
    links: { code: "https://github.com/ThunderTA/aria-interview-system" },
  },
  {
    id: "civiqai",
    title: "CiviQAI",
    subtitle: "AI Citizen Grievance System",
    year: "2026",
    context: "Smart India Hackathon · SIH26-S02",
    tags: ["nlp", "fullstack", "hackathon"],
    accent: "#c6ff4a",
    summary:
      "Citizens describe a civic problem in plain language; AI routes it to the right department, scores its priority and folds in duplicate reports.",
    problem:
      "Municipal complaint portals drown in mis-filed and duplicate tickets, so urgent issues get buried.",
    highlights: [
      "Classifies complaints into 21 departments with an honest 'Other' fallback, and scores priority 1–5 with a stated reason.",
      "MiniLM sentence embeddings + FAISS detect near-duplicate reports nearby; repeat reports merge into one ticket and raise its priority.",
      "Three-tier system: React portal, Express API as system of record (auth, votes, SLA timers) and a FastAPI AI service.",
      "Officials can advance status and add notes but can't edit a citizen's report, so the record stays accountable.",
    ],
    stack: ["React", "Express", "MongoDB", "FastAPI", "MiniLM", "FAISS", "Docker"],
    metrics: [
      { k: "Departments", v: "21" },
      { k: "Priority levels", v: "5" },
    ],
    links: {
      live: "https://civi-qai-citizen-grievance-system.vercel.app",
      code: "https://github.com/ThunderTA/CiviQAI-Citizen-Grievance-System",
    },
  },
  {
    id: "vectorvault",
    title: "VectorVault",
    subtitle: "Adaptive AI Interview Agent",
    year: "2026",
    context: "AI Cohort Hackathon",
    tags: ["llm", "hackathon", "fullstack"],
    accent: "#b46cff",
    summary:
      "An agent that interviews a candidate on a 31-day AI curriculum, probing their weakest topics first, then hands back a competence heatmap.",
    problem:
      "Scripted quizzes can't tell whether a learner really understands a topic or just memorised it.",
    highlights: [
      "Custom interview state machine (no agent framework) decides each turn whether to follow up or move on, with capped follow-up depth.",
      "Pinecone retrieval surfaces related curriculum days for cross-topic questions, and falls back cleanly when unavailable.",
      "Every Gemini call returns structured JSON: question generation, answer evaluation and feedback synthesis.",
      "Each question comes with a generated diagram; the interview replay highlights strengths, gaps and turning points.",
    ],
    stack: ["Python", "FastAPI", "Gemini", "Pinecone", "SQLite", "Vanilla JS"],
    metrics: [
      { k: "Curriculum days", v: "31" },
      { k: "Framework deps", v: "0" },
    ],
    links: { code: "https://github.com/ThunderTA/VectorVault" },
  },
  {
    id: "zenspace",
    title: "ZenSpace.AI",
    subtitle: "AI-Powered Interior Design Platform",
    year: "2026", // TODO: confirm year
    context: "Full-stack AI project",
    tags: ["cv", "fullstack"],
    accent: "#ffb35c",
    summary:
      "Upload a photo of your room and get AI-assisted design recommendations you can explore in an interactive 3D view.",
    problem:
      "It's hard to picture how a room will look after a redesign before spending money on it.",
    highlights: [
      "Full-stack app for room-image uploads, AI-assisted design recommendations and interactive 3D room visualization with Three.js.",
      "OpenCV processes uploaded room images for the design pipeline.",
      "Designed the architecture connecting React frontend, Node/Express APIs and room-design workflows.",
      "Built with planned extensions for furniture customization and cost estimation.",
    ],
    stack: ["React", "Tailwind CSS", "Node.js", "Express", "OpenCV", "Three.js", "MongoDB", "Firebase"],
    metrics: [],
    links: {},
  },
  {
    id: "newsrankai",
    title: "NewsRankAI",
    subtitle: "NLP News Classification & Ranking",
    year: "2026",
    context: "T.E. Mini Project · Group 13",
    tags: ["nlp"],
    accent: "#7f8cff",
    summary:
      "An NLP pipeline and Flask web app that classifies news articles by topic with a confidence score and ranks them by relevance.",
    problem:
      "News feeds pile up faster than anyone can read them; the important stories need to be sorted and surfaced.",
    highlights: [
      "Trained on the AG News dataset (120k articles, 4 categories: World, Sports, Business, Sci/Tech).",
      "Text preprocessing and TF-IDF feature extraction (5,000 features, stop-word removal) feeding Naive Bayes and Logistic Regression classifiers.",
      "Flask web app: paste any article and get its predicted category, confidence and the model's test accuracy.",
      "Explored ranking approaches to order articles by relevance against defined criteria.",
    ],
    stack: ["Python", "Pandas", "Scikit-learn", "NLTK", "TF-IDF", "Flask"],
    metrics: [
      { k: "Training articles", v: "120k" },
      { k: "Categories", v: "4" },
      { k: "Test accuracy, live demo", v: "90.5%" },
    ],
    links: { demo: "#demo", live: "https://news-rank-ai.vercel.app/", code: "https://github.com/Vaibhav-Yavalkar/TE-B-Mini-Project-2B-2025-26/tree/main/Group%20No.%2013%20-%20NewsRankAI" },
  },
  {
    id: "studyspaceos",
    title: "StudySpaceOS",
    subtitle: "SaaS for Study-Space Management",
    year: "2026",
    context: "Business Analyst Intern · Adhyan Study Spaces",
    tags: ["product"],
    accent: "#ff7ac6",
    summary:
      "Requirements, process design and product specs for a SaaS platform that runs a chain of study spaces end to end.",
    problem:
      "Admissions, memberships, payments, attendance and desk allocation ran on manual workflows with operational gaps and little automation.",
    highlights: [
      "Ran business discovery with stakeholders and built a stakeholder register.",
      "Mapped As-Is and To-Be workflows and wrote a gap analysis to find automation opportunities.",
      "Authored the Business Requirements Document, Product Requirements Document and Information Architecture.",
      "Defined database requirements for admissions, memberships, payments, attendance, desk allocation and reporting.",
    ],
    stack: ["Requirements Gathering", "Process Modelling", "BRD", "PRD", "Information Architecture", "Schema Design"],
    metrics: [
      { k: "Docs delivered", v: "9" },
      { k: "Core modules", v: "6" },
    ],
    links: {},
  },
  {
    id: "findr",
    title: "Findr",
    subtitle: "Local Service Provider Platform",
    year: "2025",
    context: "S.E. Mini Project",
    tags: ["fullstack"],
    accent: "#5cf2ff",
    summary:
      "A web app in the spirit of Urban Company that connects people with local service professionals.",
    problem: "Finding a reliable local professional still runs on word of mouth.",
    highlights: [
      "Service-marketplace web app that matches customers with nearby service providers.",
    ],
    stack: [], // TODO: add the tech you used
    metrics: [],
    links: { code: "https://github.com/ThunderTA/Mini-Project" },
  },
];

// Snapshot used if the live GitHub API is unavailable or rate-limited.
export const githubFallback = {
  public_repos: 6,
  followers: 2,
  created_at: "2020-08-04T19:42:38Z",
  languages: { JavaScript: 726548, Python: 718530, CSS: 93388, Shell: 12350, Dockerfile: 3061, HTML: 854, C: 96 },
  repos: [
    { name: "aria-interview-system", language: "Python", pushed_at: "2026-10-09T00:00:00Z", html_url: "https://github.com/ThunderTA/aria-interview-system" },
    { name: "CiviQAI-Citizen-Grievance-System", language: "JavaScript", pushed_at: "2026-10-06T00:00:00Z", html_url: "https://github.com/ThunderTA/CiviQAI-Citizen-Grievance-System" },
    { name: "VectorVault", language: "Python", pushed_at: "2026-08-09T00:00:00Z", html_url: "https://github.com/ThunderTA/VectorVault" },
    { name: "Experiment-2", language: "C", pushed_at: "2026-02-11T00:00:00Z", html_url: "https://github.com/ThunderTA/Experiment-2" },
    { name: "Mini-Project", language: null, pushed_at: "2025-04-28T00:00:00Z", html_url: "https://github.com/ThunderTA/Mini-Project" },
  ],
};
