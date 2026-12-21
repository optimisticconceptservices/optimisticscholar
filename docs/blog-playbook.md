# Optimistic Scholar blog playbook

How every article is planned, written, illustrated and published, so it is easy to read, genuinely useful, trusted by Google (E-E-A-T) and eligible for **Google Discover**.

---

**Before planning or writing anything, use the method in `.claude/skills/optimistic-content/SKILL.md`**: what people really search, what the page is for, and the questions to ask for real experience.

## 1. The workflow (who does what)

| Step | Who | What |
|---|---|---|
| 1 | Claude | Researches the topic on official sources and writes an **article brief**: angle, outline, sources, and the **image prompts**. |
| 2 | You | Generate the images from the prompts (ChatGPT / DALL·E, Gemini, Midjourney, Ideogram, Canva AI…) or take real photos. Save them in one folder, named as the brief says (`hero.png`, `1-….png`). |
| 3 | Claude | Runs `scripts/prepare-images.ts` (crops, resizes, strips metadata), writes the article, adds images with alt text, and publishes it. |
| 4 | You / Dr. Alonge | Read it, add a personal line of experience if you have one, approve. |

Real photos beat AI images. A photo of a real event, campus, certificate or person is the strongest trust signal. Use AI images for concepts (a scholarship timeline, a student preparing documents), never to fake a real person, place or document.

---

## 2. Google Discover checklist

Discover shows articles to people who never searched for them. Google's guidance (developers.google.com/search/docs/appearance/google-discover):

- **One large, striking hero image, at least 1200px wide**, 16:9. The site already allows large previews (`max-image-preview:large`) and generates a 1200×630 share image from the hero.
- **Title that describes the article honestly.** Specific and interesting, never clickbait. "Chevening 2027: 9 Mistakes That Get Applications Rejected" is good. "You Won't Believe…" is not.
- **Timely or evergreen-with-a-hook.** Deadlines, new calls, results announcements and "this year's" guides do best.
- **Fresh dates.** When an article is meaningfully updated, the admin's save sets "Updated" automatically.
- No misleading thumbnails, no text-heavy hero images (a short headline on the image is fine).

## 3. E-E-A-T checklist (Experience, Expertise, Authoritativeness, Trust)

Every article must have:

- [ ] **A real author** with a profile (`/authors/...`). The author box, author page and schema are automatic. To add a writer, edit `src/lib/authors.ts`.
- [ ] **First-hand experience** where possible: "When we reviewed 40 funded proposals…", "Dr. Alonge, who has sat on selection panels…". One honest sentence of experience is worth a paragraph of generic advice.
- [ ] **Official sources linked inline**: the funder's own page, never another blog.
- [ ] **Exact facts with dates**: amounts, deadlines, eligibility. Add "Checked on <date>" for anything that changes.
- [ ] **No promises.** Never "guaranteed scholarship" or "100% acceptance".
- [ ] **Corrections path.** Every article footer already links to "Report an error".

## 4. Writing style: easy to understand, detailed

- **Answer first.** The first 2–3 sentences say what the reader will get, and the key answer if there is one.
- **Short paragraphs** (2–4 sentences), plain words, active voice. Explain any jargon the first time.
- **Structure:** `##` headings that read like questions people ask, numbered steps for processes, a table for comparisons (amounts, deadlines, eligibility).
- **Detailed means specific:** real numbers, real examples, real templates, real mistakes. Not more words.
- **End with:** a short "Quick checklist" or "Key takeaways", then 2–4 internal links to related articles or open opportunities.
- **Length:** whatever the topic needs, and no more.
- **SEO fields:** title ≤ 60 characters, meta description ≤ 160, one focus keyword used naturally in the title, first paragraph and one heading. Title wording follows the content method: the name people type, then what they are asking.

## 5. Image prompts: the format Claude will give you

Each brief ends with a block like this. Copy each prompt into your image tool.

```
IMAGE 1: hero.png  (16:9, 1600×900 or larger)  [REQUIRED]
Purpose: Google Discover / top of article
Prompt: Editorial photograph, a young West African woman in her twenties at a wooden desk
in a sunlit university library, laptop open showing a blank application form, printed
transcripts and a passport beside her, focused and hopeful expression, shallow depth of
field, natural window light, warm tones with deep navy-blue accents, realistic, 35mm,
no text, no logos.
Alt text: A student preparing her scholarship application documents in a library.

IMAGE 2: 1-timeline.png  (16:9)
Purpose: illustrates "The application timeline" section
Prompt: Clean flat vector infographic of a 6-step horizontal timeline on a white
background, navy (#071b67) and red (#e51b23) accents, simple icons (calendar,
document, envelope, interview, trophy), generous spacing, no text, modern minimal
style.
Alt text: Six-step scholarship application timeline.
```

### Opportunity blogs (scholarships, grants, fellowships): at least 3 images

Every blog about a specific opportunity gets **three images**:

| File | Where it goes | What it shows |
|---|---|---|
| `hero.png` | Top of the article, Google Discover, share image | **The opportunity itself, not a stock person.** A symbolic scene someone can recognise at a glance: the host country's landmark or architecture, plus objects from the field (books and a graduation cap for study, lab glassware for science grants, a library for LIS, a microphone and camera for communication). Show the country through its landscape, architecture or colours, and keep any people small or seen from behind. |
| `1-who.png` | After "Who can apply" / "What it covers" | A realistic scene of the kind of person it is for, in the right setting (a researcher in a lab, a master's student in a seminar). |
| `2-apply.png` | Before "How to apply" | A clean flat illustration of the application steps or documents, in brand colours. |

Example hero idea for a Hungarian scholarship: *"Budapest's Parliament building across the Danube at dawn, seen through an open window of a study room; on the windowsill a stack of books, a graduation cap and a folded acceptance envelope with a red wax seal; no people."* Someone scrolling Discover sees Hungary and studying before they read a word.

### House style for every prompt

- **Photos:** realistic editorial photography, natural light, warm tones with navy accents, diverse and mostly African students and researchers in real settings (libraries, labs, campuses, offices), dignified and hopeful, never stereotypes or poverty imagery.
- **Illustrations/infographics:** flat vector, white or very light background, brand colours **navy #071b67**, **red #e51b23**, soft blue #13348f, plenty of white space.
- **Always end with "no text, no logos"**: AI tools misspell words, and the site adds the title itself. If an infographic needs labels, Claude adds them as real text in the article.
- **Never** generate: real named people, real university logos/crests, real certificates or award letters, flags on documents, anything that looks like an official document.
- **Size:** hero 16:9 at least 1600×900. Section images 16:9 or 4:3. Square 1:1 is fine for social posts.

### Naming the files you send back

`hero.png`, then `1-short-name.png`, `2-short-name.png`… in the order of the brief. Put them in one folder and tell Claude the folder path.

## 6. Publishing (Claude runs these)

```
node --experimental-strip-types --no-warnings scripts/prepare-images.ts "<folder>" <article-slug>
```

This writes `public/images/articles/<slug>/hero.jpg` and the other images. Set the article's **Main image** field to `/images/articles/<slug>/hero.jpg`, commit and push. Vercel serves the images from the site itself, so they keep working after the domain switch.
