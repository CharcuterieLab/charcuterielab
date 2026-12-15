// Year roll (14 Dec 2026). On 2 January the site's year labels need advancing:
// 259 rendered titles carry "(2026)" and nothing generates them.
//
// Chris's call on 14 Dec was to recheck pages first and relabel in one
// deliberate pass rather than have the build fake it, so this is a tool, not
// an automatic rewrite. Dry run by default - nothing is written without
// --write.
//
//   node scripts/year-roll.mjs                 what would change, nothing written
//   node scripts/year-roll.mjs --write         apply it
//   node scripts/year-roll.mjs --year 2028     roll to a specific year
//
// It touches `title` and `seo_title` only. Body text, slugs and frontmatter
// dates are reported for a human to deal with, never rewritten: a year in the
// body is usually a fact ("ATK's Dec 2025 test"), not a label.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const yi = args.indexOf("--year");
const TO = yi >= 0 ? Number(args[yi + 1]) : new Date().getFullYear();
const FROM = TO - 1;
const DIRS = ["content/blog", "../content/ingredients"];
const FIELDS = ["title", "seo_title"];
// The 28 gift-guide titles are generated, not frontmatter. Their fields are
// matched by name and line, never globally: gifts.mjs also holds product names
// like "WSJ Wine Advent Calendar 2026" and retailer URLs that must not move.
const GEN_FILES = ["scripts/gifts.mjs"];
const GEN_FIELDS = ["seoTitle", "title", "h1", "card"];

const changes = [];
const slugYear = [];
const bodyYear = [];

for (const dir of DIRS) {
  let files;
  try { files = (await readdir(dir)).filter((f) => f.endsWith(".md")); } catch { continue; }
  for (const f of files) {
    const path = join(dir, f);
    let src = await readFile(path, "utf8");
    const before = src;
    if (new RegExp(`${FROM}`).test(f)) slugYear.push(path);
    for (const field of FIELDS) {
      const re = new RegExp(`^(${field}: ")(.*)(")$`, "m");
      const m = src.match(re);
      if (!m || !m[2].includes(String(FROM))) continue;
      const updated = m[2].split(String(FROM)).join(String(TO));
      changes.push({ path, field, from: m[2], to: updated });
      // A replacement FUNCTION, not a string: titles like "Under $20" contain
      // "$2", which a replacement string would read as a backreference and
      // splice the whole match back in. That mangled four wine titles on the
      // first test run.
      src = src.replace(re, (_, a, __, c) => a + updated + c);
    }
    // body mentions, excluding frontmatter
    const body = src.split(/^---$/m).slice(2).join("---");
    const hits = (body.match(new RegExp(String(FROM), "g")) || []).length;
    if (hits) bodyYear.push({ path, hits });
    if (WRITE && src !== before) await writeFile(path, src);
  }
}

// Generated titles
const genOther = [];
for (const gf of GEN_FILES) {
  let src2;
  try { src2 = await readFile(gf, "utf8"); } catch { continue; }
  const before = src2;
  const lines = src2.split("\n");
  lines.forEach((line, i) => {
    const m = line.match(new RegExp(`^(\\s*(?:${GEN_FIELDS.join("|")}): ")([^"]*)(",?\\s*)$`));
    if (m && m[2].includes(String(FROM))) {
      const updated = m[2].split(String(FROM)).join(String(TO));
      changes.push({ path: gf, field: `line ${i + 1}`, from: m[2], to: updated });
      lines[i] = `${m[1]}${updated}${m[3]}`;
    } else if (line.includes(String(FROM))) {
      genOther.push({ path: gf, line: i + 1, text: line.trim().slice(0, 96) });
    }
  });
  src2 = lines.join("\n");
  if (WRITE && src2 !== before) await writeFile(gf, src2);
}

const pad = (s, n) => String(s).padEnd(n);
console.log(`\nYEAR ROLL ${FROM} -> ${TO}   ${WRITE ? "WRITING" : "DRY RUN (nothing written)"}\n`);
console.log(`Titles to change: ${changes.length}\n`);
for (const c of changes) {
  console.log(`  ${c.path.replace(/^.*\//, "")}  [${c.field}]`);
  console.log(`    -  ${c.from}`);
  console.log(`    +  ${c.to}`);
}
if (slugYear.length) {
  console.log(`\nSLUGS CONTAINING ${FROM} - rename by hand and add a redirect in netlify.toml:`);
  for (const p of slugYear) console.log(`    ${p}`);
}
if (genOther.length) {
  console.log(`\nOTHER ${FROM} MENTIONS IN GENERATED FILES - left alone, check by eye (${genOther.length}):`);
  for (const g of genOther.slice(0, 15)) console.log(`    ${g.path}:${g.line}  ${g.text}`);
  if (genOther.length > 15) console.log(`    … and ${genOther.length - 15} more`);
}
bodyYear.sort((a, b) => b.hits - a.hits);
console.log(`\nBODY TEXT still mentioning ${FROM} - read these, do not bulk-replace (${bodyYear.length} files):`);
for (const b of bodyYear.slice(0, 20)) console.log(`    ${pad(b.hits, 4)} ${b.path.replace(/^.*\//, "")}`);
if (bodyYear.length > 20) console.log(`    … and ${bodyYear.length - 20} more`);
console.log(`\n${WRITE ? "Written. Rebuild and check nothing drifted over the title limit." : "Re-run with --write to apply."}\n`);
