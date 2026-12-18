/**
 * Who writes for Optimistic Scholar. Each article's "author" text is matched to a profile here,
 * which powers the author box under articles, the /authors/<slug> pages and the author data
 * Google reads (E-E-A-T: real people, real credentials, links to their public profiles).
 *
 * To add a writer: add an entry, then set the article's author to their name in the admin.
 * Only state facts the person has confirmed.
 */
export interface Author {
  slug: string;
  name: string;
  matches: RegExp;
  kind: "person" | "team";
  role: string;
  /** One or two sentences shown under articles. */
  short: string;
  /** Longer Markdown biography for the author page. */
  bio: string;
  expertise: string[];
  image?: string;
  /** Public profiles (LinkedIn, Google Scholar, ORCID, university page…), used as schema.org sameAs. */
  sameAs?: string[];
  affiliations?: { name: string; url?: string }[];
}

export const AUTHORS: Author[] = [
  {
    slug: "ayodele-john-alonge",
    name: "Dr. Ayodele John Alonge",
    matches: /ayodele|alonge/i,
    kind: "person",
    role: "Founder and editor, Optimistic Scholar",
    short: "Information scientist and educator with over 18 years' experience in communication, library science, publishing and records management. PhD, University of Nairobi (CARTA Fellow).",
    bio: `Dr. Ayodele John Alonge is a scholar, educator and information professional with over 18 years of experience across communication, library science, publishing studies, and archival and records management.

He holds a master's degree in publishing and copyright studies and earned his PhD at the **University of Nairobi, Kenya**, as a **CARTA Fellow**, researching how young Africans discuss HIV/AIDS on social media. His career began as a library intern in Lagos and took him to KPMG Nigeria as a librarian and social media coordinator.

He is a lecturer in the Department of Library, Archival and Information Studies at the **University of Ibadan** (on leave), a visiting scholar at **Karatina University, Kenya**, and a digital transformation researcher at the **Amsterdam University of Applied Sciences**. He is Editor-in-Chief of the *Interdisciplinary Journal of Contemporary Research in Information and Communication* (IJCRIC) and was named Librarian of the Month by Librarian Spotlight Africa.

He founded Optimistic Scholar to help students and researchers find real, verified opportunities and the practical know-how to win them.`,
    expertise: ["Scholarship and grant applications", "Research and academic publishing", "Library and information science", "Digital transformation and AI in education"],
    image: "/wp-content/uploads/2024/11/Ayodele-John-300x300.jpg",
    sameAs: ["https://www.linkedin.com/in/ayoalonge", "https://x.com/DrAlongeAJ"],
    affiliations: [
      { name: "University of Ibadan" },
      { name: "Karatina University" },
      { name: "Amsterdam University of Applied Sciences" },
    ],
  },
  {
    slug: "editors",
    name: "Optimistic Scholar Editors",
    matches: /editors?$|^optimistic scholar$/i,
    kind: "team",
    role: "Editorial team",
    short: "Our editors research every opportunity on its official source, write practical guides for students and researchers, and update listings when details change.",
    bio: `The Optimistic Scholar editorial team researches, writes and checks the opportunities and guides on this site, under the direction of the founder, Dr. Ayodele John Alonge.

**How we work**

- Every opportunity is checked against its **official source** (the funder's or university's own website), and each listing shows the date we last checked it.
- We link to the official page so you can confirm details yourself, and we never charge for applications.
- When we find a mistake, we correct it and update the "Updated" date. You can [report an error](/contact?topic=correction) at any time.
- Partner and sponsored content is always labelled.

Read our full [editorial policy and disclaimer](/disclaimer).`,
    expertise: ["Scholarships and fellowships", "Research grants", "Academic jobs", "Application guides"],
  },
];

export const authorFor = (name: string | null | undefined) =>
  AUTHORS.find((a) => a.matches.test((name || "").trim())) ?? AUTHORS.find((a) => a.slug === "editors")!;

export const authorBySlug = (slug: string) => AUTHORS.find((a) => a.slug === slug);
