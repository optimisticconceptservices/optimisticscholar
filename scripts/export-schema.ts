/**
 * Writes supabase/schema.sql from src/lib/schema.ts (the same SQL the site runs on first start).
 * Run with:  npm run db:schema
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { SCHEMA_SQL, SCHEMA_VERSION, TABLES } from "../src/lib/schema.ts";

const header = `-- ============================================================================
-- Optimistic Scholar — database schema (Postgres / Supabase), version ${SCHEMA_VERSION}
-- GENERATED from src/lib/schema.ts by \`npm run db:schema\` — edit that file, not this one.
--
-- You normally do NOT need to run this: the website creates and updates these
-- tables by itself on its first request. Use it to set up a database by hand
-- (Supabase → SQL Editor → New query → paste → Run), to review the structure,
-- or to rebuild an empty database. Every statement is safe to run again.
--
-- Tables: ${TABLES.join(", ")}
--   opportunities  scholarships, fellowships, grants, jobs, programmes
--   articles       Research / Knowledge / Learning posts (category column)
--   events         conferences, webinars, workshops
--   subscribers    newsletter sign-ups (email, name, chosen topics)
--   messages       contact-form messages
--   testimonials   scholar stories (visitor submissions wait for review)
--   submissions    "Suggest something" inbox
--   schema_meta    schema version, so updates are applied once
--
-- Security: Row Level Security is enabled on every table with no policies,
-- so Supabase's public API (publishable/anon key) cannot read or write
-- anything. Only the website's server connection (the table owner) can.
-- ============================================================================
`;

mkdirSync("supabase", { recursive: true });
writeFileSync("supabase/schema.sql", `${header}\nBEGIN;\n${SCHEMA_SQL.trim()}\n\nCOMMIT;\n`);
console.log("wrote supabase/schema.sql");
