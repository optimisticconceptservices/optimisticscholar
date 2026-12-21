---
name: optimistic-content
description: Optimistic Scholar's own method for search intent, titles, trust (E-E-A-T) and conversion. Use it before writing, rewriting, titling, planning or reviewing any article, opportunity listing or page on this site, and when asked about topics, keywords, SEO, clicks or conversion. It checks what people really search, decides what each page is for, and asks the owner for real experience before writing anything that is not a plain scholarship notice.
---

# Optimistic Scholar content method

These are questions to think with, not rules to tick off. If a point does not fit the page in front of you, skip it and say why in one line. The person reading always wins over the method.

It was adapted on 21 December 2026 from a click-through-rate document, the `seo-funnel-skills` repository, Google's "helpful, people-first content" guidance and our own search checks. See "Where this came from".

## Step 1. Who is searching, and what is on their mind?

Run `node scripts/search-suggestions.mjs "<bare topic>"` and read the wording people use. Then look at the pages that rank for it, and at our Search Console export if there is one. Real data beats the suggestions; suggestions beat opinion.

Write one sentence before anything else: **"Someone who types ___ wants to ___, and is worried about ___."**

| What they type | What they feel | What the page must do first |
| --- | --- | --- |
| name + requirements, eligibility, eligible countries, age limit | "Am I allowed? Don't waste my time." | Say who qualifies, and who does not, at once |
| name + how to apply, portal, official website | "I'm ready. Don't let me get it wrong." | Steps in order, and the official link |
| name + deadline, 2027, last date | "Am I too late?" | The exact date, time and time zone |
| name + how much, benefits | "Can I really afford to go?" | The money, and what it does not cover |
| how to win / get, how competitive | "Do people like me have a chance?" | What selectors look for, honestly |
| letter, statement, proposal + sample, pdf, template, format | "Show me one." | A real sample they can copy the shape of |
| is ... legit, scam | "I'm afraid of losing money." | How to check, in minutes |
| meaning, what is, examples, pdf | A student with an assignment | A clear definition and examples |

## Step 2. What is this page's one job?

- **Opportunity listing** (`/opportunities/...`): the facts and the Apply button. Owns *deadline, amount, official link*. Its title may lead with the deadline or the amount.
- **How-to article** (`/articles/...`): owns *requirements, how to apply, how to win*. It is still a guide in content.
- **Everything else** (research, libraries, AI, careers, people, opinion): owns one question, and must carry something only we can say (Step 4).

Two of our pages should not chase the same search. If a page already answers it, improve that page. A listing and its article link to each other: listing pages show their article automatically once the article links to `/opportunities/<slug>`.

Then name the next step that helps this reader: apply, save the deadline, read the next guide, join WhatsApp or the newsletter. One main step per page. If the topic leads to nothing we offer and nothing the reader needs, question whether to write it.

## Step 3. The search title and description

**Title**
- Begin with the name people type, spelled their way. If they use another name, include it: people search "Turkey scholarship" and "Türkiye Bursları", not only "Türkiye Scholarships".
- Follow with what they are asking: *Requirements & How to Apply*, *Eligible Countries*, *Who Qualifies*. Never promise what the page does not answer.
- "Guide" is allowed, but it rarely matches a search, so use the space for the searched words when we know them.
- A number only when it is true and is what they care about (an amount, a date, a count of countries). No number is better than a decorative one.
- Aim for 60 characters or fewer, because longer titles get cut.
- The headline on the page can be warmer than the search title, but both must describe the same page.

**Description** (160 characters or fewer): give part of the answer, not a teaser. Finish with a next step only when there is room. Google often writes its own, so put the same facts in the first paragraph too.

**Never:** invented numbers, reviews or success rates; "guaranteed"; pushy lines; changing a date to look fresh.

## Step 4. Trust: experience, expertise, authority

Google says trust matters most, and money or life decisions such as scholarships are held to a higher standard.

**Scholarship and grant articles.** Facts come from the official source, checked and dated. Experience is a bonus: one honest line from someone who applied, reviewed or taught is worth asking for.

**All other articles: ask before writing.** Unless the owner has already supplied the substance, ask 3 to 5 short questions and wait for the answers. Pick the ones that fit:

1. What have you seen with your own eyes on this? One time, one place, one person.
2. What do most people get wrong about it?
3. What did you try that did not work? What did you do instead?
4. Which numbers, photos, slides or messages do you have that nobody else has?
5. What would you tell a younger colleague privately that articles never say?
6. Where do you disagree with the usual advice?
7. How is it different in Nigeria, or where you work, from what foreign websites say?
8. Who else should we quote, and may we name them?

Ask in plain words; voice notes and rough answers are fine. Then:

- Build the article around the answers, not around what already ranks.
- Keep the person's own phrases and point of view, in the first person when they are the author.
- Credit a real author from `src/lib/authors.ts`. Never credit someone with an experience, view or credential they did not give us, and never invent a story.
- If there are no answers yet, say the article would be generic, and offer to wait or to write a plain factual explainer without pretending to experience.

**The copy test:** could another site publish this tomorrow by asking an AI? If yes, it is not ready.

## Step 5. How it should sound

Answer first. Short paragraphs, plain words, exact facts. Specific beats clever. Remove stock openings ("In today's fast-paced world"), empty praise, three-part slogans, and any line that could sit in every article. Do not pad to a word count: Google has no preferred length.

## Step 6. Choosing topics

Compare ideas from 1 to 5 on **use to our readers**, **what we know that others don't**, and **whether people search for it**. Use the scores to compare, not to decide. Low search is fine when our knowledge is high, such as librarianship in Africa. High search with nothing of our own to add is a weak choice.

A few strong pieces beat many thin ones: Google warns against producing lots of similar content mainly for search.

## Step 7. Before publishing: say these out loud

- What did they type, and does the first screen answer it?
- Is every number, date and name true, and checked on the official source today?
- What is here that only we could say?
- What is the one next step, and is it easy on a phone?
- Which existing pages link here, and which should this link to?
- Would I send this to a friend who needs it?

For a **page** (contact, services, landing): one purpose, the reader's main worry answered before the button, real proof only, and a line on what happens after they click.

House style, images and publishing commands: `docs/blog-playbook.md`.

## After publishing

Look at Search Console after four to six weeks. Seen but not clicked: rework the title. Clicked but no next step taken: rework the page. Change one thing at a time and note what happened below.

## Where this came from

| Idea | What we did | Why |
| --- | --- | --- |
| Search words first, about 60 characters | Adopted | Matches how people scan results |
| Exactly one number in every title | Adapted | Only when true and wanted |
| Ban on words like "tips", "steps", "guide" | Dropped | Written for companies selling services; our readers want steps |
| Exactly three sentences, social proof, call to action | Adapted | We have no true customer numbers, and Google often rewrites descriptions |
| "Believable" invented proof points | Refused | It would mislead people and break trust |
| Five-stage buying journey | Adapted | Became the "what is on their mind" table |
| Topic scoring | Adapted | Our readers' benefit replaces sales value |
| 7 to 10 articles per topic | Dropped as a target | Write what is needed and we can do well |

**Search check, 21 December 2026** (20 scholarship names, Nigeria and Kenya, 344 suggestions): a year appeared for 19 of the 20 names, dates or deadlines for 14, applying or the portal for 14, requirements or eligibility for 10. "Guide" appeared once. For letters and statements, "sample", "pdf", "template" and "format" dominate. Suggestions show wording, not volume; refresh this when Search Console has data.

## What we have learned since

(Add dated notes here: what changed, and what happened to clicks.)
