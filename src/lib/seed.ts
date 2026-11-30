import type { SqlValue } from "./db";

type Exec = (sql: string, args: SqlValue[]) => Promise<void>;

/**
 * Sample content so a fresh install has something to show.
 * Every item is marked "(Sample)" — delete or edit them in /admin before launch.
 * Runs only when the opportunities table is empty and SEED_SAMPLE_DATA is not "false".
 */
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const at = (offset: number, time: string) => `${day(offset)}T${time}`;

const oppBody = (what: string) => `## About this opportunity
${what}

## Who can apply
- Applicants of any nationality
- A strong academic record in a relevant field
- English language proficiency (IELTS 6.5 or equivalent)

## What it covers
- Full tuition fees
- A monthly living allowance
- Return travel

## How to apply
Apply through the **official website** before the deadline. Prepare your CV, transcripts, two references and a personal statement.

> Always confirm details on the official page before applying — requirements can change between cycles.`;

export async function seedSampleData(exec: Exec) {
  const opps: [string, string, string, string, string, string, string, string | null, string, number][] = [
    ["sample-global-masters-scholarship", "Global Master's Scholarship (Sample)", "scholarship", "Sample University", "United Kingdom", "masters", "fully_funded", day(9), "Fully funded master's study for outstanding graduates from any country.", 1],
    ["sample-postdoctoral-fellowship", "Postdoctoral Research Fellowship (Sample)", "fellowship", "Sample Research Institute", "Germany", "postdoc", "fully_funded", day(45), "A two-year fellowship for early-career researchers in the natural sciences.", 1],
    ["sample-public-health-grant", "Public Health Research Grant (Sample)", "grant", "Sample Foundation", "Kenya, Nigeria", "phd", "partial", day(60), "Seed funding for public-health research projects led by African institutions.", 1],
    ["sample-lecturer-computer-science", "Lecturer in Computer Science (Sample)", "job", "Sample University of Technology", "Netherlands", "faculty", "salary", day(21), "A permanent teaching and research post in a growing computer science department.", 1],
    ["sample-undergraduate-excellence-award", "Undergraduate Excellence Award (Sample)", "scholarship", "Sample College", "Canada", "undergraduate", "partial", day(75), "Tuition support for high-achieving international undergraduates.", 0],
    ["sample-phd-studentship", "Funded PhD Studentship in Education (Sample)", "scholarship", "Sample University", "Australia", "phd", "fully_funded", null, "A three-year funded PhD position with a rolling application window.", 0],
  ];
  const amounts: Record<string, string> = {
    scholarship: "Full tuition + monthly stipend", fellowship: "€3,200 per month", grant: "Up to $50,000", job: "€4,100–€5,600 per month",
  };
  const stmts = opps.map(([slug, title, type, provider, country, level, funding, deadline, summary, featured]) => ({
    sql: `INSERT INTO opportunities (slug,title,type,provider,country,level,funding,amount,deadline,summary,body,official_url,verified_on,featured,published)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
    args: [slug, title, type, provider, country, level, funding, amounts[type] ?? "", deadline, summary, oppBody(summary),
      "https://example.org", day(-5), featured],
  }));

  const articles: [string, string, string, string, number][] = [
    ["how-to-write-a-research-proposal", "How to Write a Research Proposal That Gets Funded (Sample)", "guides", "A practical structure, with examples, for proposals reviewers remember.", -2],
    ["choosing-a-research-methodology", "Choosing the Right Research Methodology (Sample)", "research", "Qualitative, quantitative or mixed methods: how to decide.", -6],
    ["using-ai-responsibly-in-academia", "Using AI Responsibly in Academic Work (Sample)", "knowledge", "Where AI tools help, where they harm, and what journals now expect.", -10],
    ["scholarship-personal-statement", "The Scholarship Personal Statement, Explained (Sample)", "guides", "What selection committees look for, and how to show it.", -14],
  ];
  const artBody = (excerpt: string) => `${excerpt}

## Start with the question
Every strong piece of academic work begins with a clear, answerable question. Write it down in one sentence before you do anything else.

## Build the structure
1. State the problem and why it matters
2. Summarise what is already known
3. Explain your approach
4. Describe the expected outcome

## Common mistakes
- Aims that are too broad
- A literature review with no argument
- A timeline that ignores ethics approval

*This is sample content. Replace it from the admin panel.*`;
  for (const [slug, title, category, excerpt, offset] of articles) {
    stmts.push({
      sql: "INSERT INTO articles (slug,title,category,excerpt,body,author,published_on,featured,published) VALUES (?,?,?,?,?,?,?,?,1)",
      args: [slug, title, category, excerpt, artBody(excerpt), "Optimistic Scholar Editors", day(offset), offset === -2 ? 1 : 0],
    });
  }

  const events: [string, string, string, string, string | null, string, string, string][] = [
    ["winning-international-funding-qa", "Winning International Funding: Live Q&A (Sample)", "webinar", at(12, "15:00"), null, "online", "", "A live session on finding and winning scholarships, with time for your questions."],
    ["africa-research-futures-conference", "Africa Research Futures Conference (Sample)", "conference", at(40, "09:00"), day(42), "in_person", "Lagos, Nigeria", "Three days of talks, workshops and networking for early-career researchers."],
    ["academic-writing-workshop", "Academic Writing Workshop (Sample)", "workshop", at(25, "10:00"), null, "hybrid", "Amsterdam, Netherlands", "A hands-on workshop on structuring papers and responding to reviewers."],
  ];
  for (const [slug, title, kind, starts, ends, mode, location, summary] of events) {
    stmts.push({
      sql: "INSERT INTO events (slug,title,kind,starts_at,ends_at,mode,location,organiser,summary,body,registration_url,published) VALUES (?,?,?,?,?,?,?,?,?,?,?,1)",
      args: [slug, title, kind, starts, ends, mode, location, "Optimistic Scholar", summary, `${summary}\n\n## What you will learn\n- Practical, step-by-step advice\n- Real examples\n- Answers to your questions`, "https://example.org/register"],
    });
  }

  for (const s of stmts) await exec(s.sql, s.args as SqlValue[]);
}

/** Placeholder quotes only — replace with real, consented testimonials before launch. */
export async function seedTestimonials(exec: Exec) {
  const rows: [string, string, string][] = [
    ["Optimistic Scholar helped me find a fully funded master's programme I would never have found on my own.", "Sample Student", "Master's student (sample quote)"],
    ["A trusted place to find verified opportunities — every listing links to the official source.", "Sample Lecturer", "Lecturer (sample quote)"],
    ["The research guides are clear, practical and genuinely useful for early-career academics.", "Sample Researcher", "Researcher (sample quote)"],
  ];
  for (const [i, [quote, name, role]] of rows.entries()) {
    await exec("INSERT INTO testimonials (slug, title, quote, role, sort_order, published) VALUES (?,?,?,?,?,1)",
      [`sample-testimonial-${i + 1}`, name, quote, role, i + 1]);
  }
}
