// Static marketing content, taken from the DataForge Website Flow Guide.
// Fees, cohort dates and durations are admin-configurable in Supabase
// (`programmes` / `cohorts` tables) and override these defaults at runtime.

export type Programme = {
  slug: string;
  title: string;
  short: string;
  tagline: string;
  summary: string;
  audience: string;
  level: string;
  duration: string;
  durationUnit: string;
  format: string;
  skills: string[];
  objectives: string[];
  requirements: string[];
  benefits: string[];
  assignment: string;
  colour: "teal" | "orange" | "royal" | "navy";
  feeLabel?: string;
  nextCohort?: string;
  featured?: boolean;
};

export const programmes: Programme[] = [
  {
    slug: "data-analytics-professional",
    title: "Data Analytics Professional Training",
    short: "Professional",
    tagline: "The full zero-to-job-ready track",
    summary:
      "Our flagship programme. Start with data fundamentals, then work through Excel, SQL, Power BI and Python, finish real business projects and leave with a verified portfolio.",
    audience:
      "Complete beginners and career changers who want one structured route into data analytics.",
    level: "Beginner friendly",
    duration: "24",
    durationUnit: "weeks",
    format: "100% online",
    skills: ["Microsoft Excel", "SQL", "Power BI", "Python", "Data cleaning", "Business intelligence"],
    objectives: [
      "Clean, analyse and model real business data in Excel",
      "Query relational databases confidently with SQL",
      "Design interactive Power BI dashboards for decision makers",
      "Run exploratory data analysis in Python with pandas",
      "Deliver a capstone project from raw data to recommendations",
    ],
    requirements: [
      "No prior experience needed",
      "A laptop and a stable internet connection",
      "Around 8 to 10 hours a week",
    ],
    benefits: [
      "Live instructor-led sessions plus self-paced lessons",
      "Five real-world projects and a final capstone",
      "Verified public portfolio",
      "Career readiness coaching and mentorship",
      "Verifiable certificate with QR code",
    ],
    assignment: "Analyse a complete business dataset",
    colour: "orange",
    featured: true,
  },
  {
    slug: "excel-for-data-analysis",
    title: "Excel for Data Analysis",
    short: "Excel",
    tagline: "Find your footing with data",
    summary:
      "Learn to clean, shape and analyse data in the tool every business already uses. Pivot tables, lookups, charts and your first dashboards.",
    audience: "Beginners and professionals who work with spreadsheets every day.",
    level: "Beginner",
    duration: "6",
    durationUnit: "weeks",
    format: "100% online",
    skills: ["Data cleaning", "Formulas and lookups", "Pivot tables", "Charts", "Dashboards"],
    objectives: [
      "Clean messy datasets with confidence",
      "Use XLOOKUP, IF and aggregate functions",
      "Summarise data with pivot tables",
      "Build a one-page Excel dashboard",
    ],
    requirements: ["No prior experience needed", "Microsoft Excel (365 recommended)"],
    benefits: ["Practice datasets for every lesson", "Instructor feedback", "Certificate of completion"],
    assignment: "Clean and analyse sales data",
    colour: "teal",
  },
  {
    slug: "sql-fundamentals",
    title: "SQL Fundamentals",
    short: "SQL",
    tagline: "Ask your data the right questions",
    summary:
      "Extract exactly the information you need from business databases. From SELECT to joins, window functions and reporting queries.",
    audience: "Learners who are comfortable with spreadsheets and want to work with databases.",
    level: "Beginner to intermediate",
    duration: "6",
    durationUnit: "weeks",
    format: "100% online",
    skills: ["SELECT and filtering", "Joins", "Aggregation", "Subqueries and CTEs", "Window functions"],
    objectives: [
      "Write clean, readable SQL queries",
      "Join and aggregate across multiple tables",
      "Answer real business questions from a database",
    ],
    requirements: ["Basic spreadsheet knowledge", "A laptop (all tools are browser-based)"],
    benefits: ["Hands-on SQL sandbox", "Weekly live query clinics", "Certificate of completion"],
    assignment: "Extract information from a business database",
    colour: "royal",
  },
  {
    slug: "power-bi-dashboards",
    title: "Power BI Dashboards",
    short: "Power BI",
    tagline: "Turn numbers into decisions",
    summary:
      "Model data, write DAX and design interactive dashboards that managers actually use. Built around real business reporting scenarios.",
    audience: "Learners who want to build reports and dashboards for business teams.",
    level: "Intermediate",
    duration: "6",
    durationUnit: "weeks",
    format: "100% online",
    skills: ["Power Query", "Data modelling", "DAX", "Visual design", "Publishing and sharing"],
    objectives: [
      "Prepare and model data with Power Query",
      "Write DAX measures for business KPIs",
      "Design clear, interactive dashboards",
    ],
    requirements: ["Excel basics", "Windows or a Windows VM for Power BI Desktop"],
    benefits: ["Dashboard design reviews", "Portfolio-ready project", "Certificate of completion"],
    assignment: "Build an interactive sales dashboard",
    colour: "orange",
  },
  {
    slug: "python-for-data-analysis",
    title: "Python for Data Analysis",
    short: "Python",
    tagline: "Go further with code",
    summary:
      "Use Python, pandas and visualisation libraries to explore, clean and explain data at a scale spreadsheets cannot reach.",
    audience: "Learners ready to add programming to their analytics toolkit.",
    level: "Intermediate",
    duration: "6",
    durationUnit: "weeks",
    format: "100% online",
    skills: ["Python basics", "pandas", "Data visualisation", "Exploratory analysis", "Jupyter notebooks"],
    objectives: [
      "Write Python for everyday data tasks",
      "Clean and reshape data with pandas",
      "Communicate findings with charts and notebooks",
    ],
    requirements: ["SQL or Excel experience recommended", "A laptop"],
    benefits: ["Notebook templates", "Code reviews from instructors", "Certificate of completion"],
    assignment: "Perform exploratory data analysis",
    colour: "navy",
  },
];

export const coreTracks = programmes.filter((p) => !p.featured);
export const getProgramme = (slug: string) => programmes.find((p) => p.slug === slug);

export const journey = [
  { n: 1, phase: "Join", title: "Discover DataForge", body: "Learn about the organisation, programmes and training approach." },
  { n: 2, phase: "Join", title: "Register for a programme", body: "Select a programme and submit an enrolment application." },
  { n: 3, phase: "Join", title: "Create your account", body: "Receive account access and complete your profile." },
  { n: 4, phase: "Learn", title: "Take the skills assessment", body: "The platform evaluates your current knowledge." },
  { n: 5, phase: "Learn", title: "Get your learning pathway", body: "A recommended plan based on your skill level." },
  { n: 6, phase: "Learn", title: "Learn and practise", body: "Online lessons, live sessions, assignments and resources." },
  { n: 7, phase: "Prove", title: "Complete real-world projects", body: "Practical analytics using real business scenarios." },
  { n: 8, phase: "Prove", title: "Build your portfolio", body: "Showcase completed projects and technical capabilities." },
  { n: 9, phase: "Graduate", title: "Prepare for employment", body: "CV, LinkedIn profile, interview skills and confidence." },
  { n: 10, phase: "Graduate", title: "Receive your certificate", body: "Eligible students receive verifiable certificates." },
];

export const pathway = [
  { stage: 1, area: "Data Fundamentals", outcome: "Understand data" },
  { stage: 2, area: "Excel", outcome: "Analyse and clean data" },
  { stage: 3, area: "SQL", outcome: "Extract and query data" },
  { stage: 4, area: "Power BI", outcome: "Build dashboards" },
  { stage: 5, area: "Python", outcome: "Perform advanced analysis" },
  { stage: 6, area: "Practical Projects", outcome: "Solve business problems" },
  { stage: 7, area: "Career Readiness", outcome: "Prepare for professional work" },
];

export const whyChoose = [
  { title: "Beginner friendly", body: "No experience needed. We start at zero and build up, one clear step at a time." },
  { title: "Practical learning", body: "Every lesson comes with a dataset, an exercise and a quiz. You learn by doing." },
  { title: "Industry-relevant projects", body: "Sales, customer, finance, HR and marketing analytics on realistic business data." },
  { title: "Mentorship", body: "A named mentor reviews your progress, answers questions and keeps you moving." },
  { title: "Portfolio development", body: "Instructor-verified projects in a public portfolio you can share with employers." },
  { title: "Career preparation", body: "CV, LinkedIn, GitHub and mock interviews, tracked against verified milestones." },
];

export const philosophy = [
  { title: "Learn it", body: "Video, written explanation and live teaching." },
  { title: "Practise it", body: "Datasets, exercises and quizzes." },
  { title: "Apply it", body: "Real-world business projects." },
  { title: "Demonstrate it", body: "Verified portfolio and certificate." },
];

export const projects = [
  { key: "sales", n: "01", title: "Sales Analytics", focus: "Revenue trends from sales transactions", tool: "Power BI", kind: "bars" },
  { key: "customer", n: "02", title: "Customer Behaviour Analytics", focus: "Purchasing patterns and segmentation", tool: "Python", kind: "scatter" },
  { key: "financial", n: "03", title: "Financial Analytics", focus: "Expenses, profitability and financial performance", tool: "Excel", kind: "line" },
  { key: "hr", n: "04", title: "HR Analytics", focus: "Employee performance, retention and workforce trends", tool: "SQL", kind: "donut" },
  { key: "marketing", n: "05", title: "Marketing Analytics", focus: "Campaign performance and conversion rates", tool: "Power BI", kind: "funnel" },
  { key: "capstone", n: "★", title: "Final Capstone", focus: "A complete business problem from data acquisition to recommendations", tool: "All tools", kind: "area" },
] as const;

export type ProjectKey = (typeof projects)[number]["key"];
export const getProject = (key: string) => projects.find((p) => p.key === key);

export const projectMustExplain = [
  "The problem",
  "The data used",
  "How the data was cleaned",
  "Techniques applied",
  "What was discovered",
  "Recommendations",
];

export const careerTracker = [
  { item: "CV completed", verifiedBy: "Career team or mentor review" },
  { item: "LinkedIn optimised", verifiedBy: "Review against checklist" },
  { item: "Three projects completed", verifiedBy: "Instructor-approved projects" },
  { item: "GitHub portfolio created", verifiedBy: "Linked repositories" },
  { item: "Technical assessment passed", verifiedBy: "Assessment result" },
  { item: "Mock interview completed", verifiedBy: "Mentor or instructor record" },
];

export const careerModules = [
  { title: "CV Development", body: "Create a professional data analyst CV." },
  { title: "LinkedIn", body: "Build a strong professional profile." },
  { title: "GitHub", body: "Showcase your technical projects." },
  { title: "Interview Preparation", body: "Answer technical and behavioural questions." },
  { title: "Case Studies", body: "Solve business analytics problems." },
  { title: "Communication", body: "Present analytical findings clearly." },
  { title: "Freelancing", body: "Find and manage freelance opportunities." },
  { title: "Job Applications", body: "Apply strategically for relevant roles." },
];

export const tools = ["Microsoft Excel", "SQL", "Power BI", "Python", "pandas", "Jupyter", "GitHub", "Power Query", "DAX", "PostgreSQL"];

export const articles = [
  { slug: "what-does-a-data-analyst-do", title: "What does a data analyst actually do all day?", tag: "Careers", read: "6 min" },
  { slug: "pivot-tables-in-10-minutes", title: "Pivot tables in 10 minutes: a beginner's walkthrough", tag: "Excel", read: "10 min" },
  { slug: "sql-joins-explained", title: "SQL joins explained with one simple diagram", tag: "SQL", read: "8 min" },
  { slug: "dashboard-design-rules", title: "Seven rules for Power BI dashboards people actually read", tag: "Power BI", read: "7 min" },
  { slug: "first-eda-in-pandas", title: "Your first exploratory data analysis in pandas", tag: "Python", read: "12 min" },
  { slug: "portfolio-that-gets-noticed", title: "How to write up a portfolio project employers will read", tag: "Portfolio", read: "9 min" },
];

export const applicationStatuses = [
  { key: "pending", label: "Pending", meaning: "Submitted, not yet looked at" },
  { key: "under_review", label: "Under review", meaning: "An administrator is assessing the application" },
  { key: "approved", label: "Approved", meaning: "Accepted; account activation instructions sent" },
  { key: "rejected", label: "Rejected", meaning: "Not accepted for this cohort" },
  { key: "awaiting_payment", label: "Awaiting payment", meaning: "Approved but fee outstanding" },
  { key: "enrolled", label: "Enrolled", meaning: "Active student assigned to a cohort" },
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number]["key"];

export const skillLevels = [
  "Complete beginner",
  "Some spreadsheet experience",
  "Comfortable with Excel",
  "Some SQL or Power BI",
  "Some Python or coding",
];
