import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {
    preset: "default",
    company: "",
    catchphrase: "",
    highlight: "",
    out: "",
    htmlOut: "",
  };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    const next = argv[i + 1];
    if (key === "--preset" && next) {
      args.preset = next;
      i++;
    } else if (key === "--company" && next) {
      args.company = next;
      i++;
    } else if (key === "--catchphrase" && next) {
      args.catchphrase = next;
      i++;
    } else if (key === "--highlight" && next) {
      args.highlight = next;
      i++;
    } else if (key === "--out" && next) {
      args.out = path.resolve(process.cwd(), next);
      i++;
    } else if (key === "--html-out" && next) {
      args.htmlOut = path.resolve(process.cwd(), next);
      i++;
    } else if (key === "--help" || key === "-h") {
      console.log(`Usage: node scripts/build-cv.mjs [options]

Options:
  --preset <name>         default | fullstack | backend | mobile (default: default)
  --company <name>        Adapt header note & catchphrase reference for a target company
  --catchphrase <htmlStr> Custom 1-2 line profile pitch (supports <b> tags)
  --highlight <a,b,c>     Extra comma-separated terms to bold across skills & bullets
  --out <file.pdf>        Output PDF path (defaults to public/Mustapha_Annouaoui_CV.pdf)
  --html-out <file.html>  Optional path to save the intermediate HTML
`);
      process.exit(0);
    }
  }
  return args;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function boldTermsInHtml(html, terms) {
  if (!terms.length) return html;
  const uniqueSorted = [
    ...new Set(terms.map((t) => t.trim()).filter(Boolean)),
  ].sort((a, b) => b.length - a.length);
  if (!uniqueSorted.length) return html;

  const pattern = new RegExp(
    `(?<![A-Za-z0-9_])(${uniqueSorted.map(escapeRegExp).join("|")})(?![A-Za-z0-9_])`,
    "gi",
  );

  const tokens = String(html).split(/(<[^>]+>)/g);
  let boldDepth = 0;
  return tokens
    .map((tok) => {
      if (tok.startsWith("<")) {
        if (/^<(?:b|strong)\b/i.test(tok)) boldDepth++;
        else if (/^<\/(?:b|strong)>/i.test(tok))
          boldDepth = Math.max(0, boldDepth - 1);
        return tok;
      }
      if (boldDepth > 0) return tok;
      return tok.replace(pattern, "<b>$1</b>");
    })
    .join("");
}

function cleanDisplayUrl(url) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function buildHtml({ profile, preset, args }) {
  const manropeFontUrl = pathToFileURL(
    path.join(
      rootDir,
      "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    ),
  ).href;
  const dmSansFontUrl = pathToFileURL(
    path.join(
      rootDir,
      "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
    ),
  ).href;

  const extraHighlights = args.highlight
    ? args.highlight
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const allHighlights = [...(preset.highlightTerms || []), ...extraHighlights];

  const roleTitle = preset.roleTitle || profile.role;
  const baseCatchphrase =
    args.catchphrase || preset.catchphrase || profile.summary;
  const catchphraseHtml = args.company
    ? `Tailored for <b>${escapeHtml(args.company)}</b> — ${baseCatchphrase.charAt(0).toLowerCase() + baseCatchphrase.slice(1)}`
    : baseCatchphrase;

  const skillKeys =
    preset.skillOrder && preset.skillOrder.length
      ? preset.skillOrder.filter((k) => k in profile.skills)
      : Object.keys(profile.skills);
  for (const k of Object.keys(profile.skills)) {
    if (!skillKeys.includes(k)) skillKeys.push(k);
  }

  const languageShort = profile.languages
    .map(
      (l) => l.replace(" — ", " (").replace("Business level", "Business") + ")",
    )
    .join(", ");

  const icon = {
    pin: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    github: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>`,
    link: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  };

  const telHref = `tel:${profile.phone.replace(/\s+/g, "")}`;

  const projectMeta = {
    quran: "3,000+ downloads · 5 platforms · Flutter, Dart",
    pong: "Real-Time Multiplayer · NestJS, Socket.IO, PostgreSQL",
    server: "HTTP/1.1 Server · C++, Non-blocking I/O",
  };

  const oraProList = profile.oraCashProBullets
    .map((b) => `<li>${boldTermsInHtml(b, allHighlights)}</li>`)
    .join("\n");

  const oraCoreList = profile.oraCoreBullets
    .map((b) => `<li>${boldTermsInHtml(b, allHighlights)}</li>`)
    .join("\n");

  const projectsHtml = profile.projects
    .map((proj) => {
      const meta = projectMeta[proj.kind] || proj.tags.join(" · ");
      const linksRow = proj.links
        ? `<div class="proj-links">${proj.links
            .map(
              (l) =>
                `<a href="${escapeHtml(l.url)}">${escapeHtml(l.label)}<span class="arrow">↗</span></a>`,
            )
            .join('<span class="sep">·</span>')}</div>`
        : "";
      const detail = boldTermsInHtml(
        proj.cvDetail || escapeHtml(proj.detail),
        allHighlights,
      );
      return `
        <div class="proj-item">
          <div class="proj-head">
            <a class="proj-title" href="${escapeHtml(proj.url)}">${escapeHtml(proj.name)}<span class="arrow">↗</span></a>
            <span class="proj-meta">${escapeHtml(meta)}</span>
          </div>
          <p class="proj-desc">${detail}</p>
          ${linksRow}
        </div>`;
    })
    .join("\n");

  const skillsHtml = skillKeys
    .map((group) => {
      const itemsHtml = boldTermsInHtml(
        escapeHtml(profile.skills[group].join("  ·  ")),
        allHighlights,
      );
      return `
        <div class="skill-row">
          <div class="skill-label">${escapeHtml(group)}</div>
          <div class="skill-items">${itemsHtml}</div>
        </div>`;
    })
    .join("\n");

  const educationHtml = profile.education
    .map((edu) => {
      const right = edu.location
        ? `${escapeHtml(edu.dates)}  ·  ${escapeHtml(edu.location)}`
        : escapeHtml(edu.dates);
      return `
        <div class="edu-row">
          <div><span class="edu-school">${escapeHtml(edu.school)}</span> <span class="edu-dash">—</span> <span class="edu-degree">${escapeHtml(edu.degree)}</span></div>
          <div class="edu-right">${right}</div>
        </div>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(profile.name)} — ${escapeHtml(roleTitle)}</title>
<style>
  @font-face {
    font-family: "Manrope Variable";
    src: url("${manropeFontUrl}") format("woff2");
    font-weight: 200 800;
    font-style: normal;
  }
  @font-face {
    font-family: "DM Sans Variable";
    src: url("${dmSansFontUrl}") format("woff2");
    font-weight: 100 1000;
    font-style: normal;
  }

  @page {
    size: A4;
    margin: 0;
  }

  :root {
    --forest: #1f3329;
    --green: #2f553b;
    --sage: #5c7d41;
    --tint: #f4f6f2;
    --border: #dde2d9;
    --border-soft: #e9ece6;
    --ink: #1a221c;
    --body: #2d362f;
    --muted: #5a635b;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html, body {
    width: 210mm;
    background: #ffffff;
    color: var(--body);
    font-family: "DM Sans Variable", sans-serif;
    font-size: 9pt;
    line-height: 1.44;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    font-synthesis: none;
  }

  .top-accent {
    height: 4.5px;
    background: linear-gradient(90deg, var(--forest) 0%, var(--green) 72%, #8fb15d 100%);
    width: 100%;
  }

  .page {
    padding: 10.5mm 14mm 9.5mm 14mm;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  .arrow {
    font-size: 0.78em;
    color: var(--sage);
    margin-left: 1.5px;
    font-weight: 600;
  }

  /* Header */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 9px;
  }

  .name {
    font-family: "Manrope Variable", sans-serif;
    font-size: 23.5pt;
    font-weight: 800;
    letter-spacing: -0.9px;
    line-height: 1.06;
    color: var(--ink);
  }

  .role-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 3.5px;
  }

  .role {
    font-family: "Manrope Variable", sans-serif;
    font-size: 8.6pt;
    font-weight: 700;
    letter-spacing: 1.45px;
    text-transform: uppercase;
    color: var(--green);
  }

  .monogram {
    font-family: "Manrope Variable", sans-serif;
    font-size: 21.5pt;
    font-weight: 800;
    letter-spacing: -2.4px;
    line-height: 1;
    color: var(--ink);
    opacity: 0.9;
    padding-top: 2px;
  }

  .monogram span {
    color: var(--sage);
  }

  /* Qualification Strip */
  .qual-strip {
    display: block;
    padding: 7px 0 8px;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    margin-bottom: 10.5px;
  }

  .qual-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 13px;
    font-size: 8.2pt;
    color: var(--muted);
  }

  .qual-row + .qual-row {
    margin-top: 4px;
  }

  .qual-item {
    display: inline-flex;
    align-items: center;
    gap: 4.5px;
    white-space: nowrap;
  }

  .qual-item svg {
    color: var(--green);
    flex-shrink: 0;
  }

  .qual-item.primary {
    color: var(--ink);
    font-weight: 560;
  }

  .qual-row a:hover {
    text-decoration: underline;
  }

  /* Catchphrase / Summary */
  .summary {
    border-left: 2.8px solid var(--green);
    background: var(--tint);
    padding: 7.5px 11.5px;
    border-radius: 0 4px 4px 0;
    font-size: 8.65pt;
    line-height: 1.46;
    color: var(--body);
    margin-bottom: 13px;
  }

  .summary b {
    color: var(--ink);
    font-weight: 680;
  }

  /* Sections */
  section {
    margin-bottom: 12.5px;
  }

  section:last-child {
    margin-bottom: 0;
  }

  .sec-title {
    display: flex;
    align-items: center;
    gap: 9px;
    font-family: "Manrope Variable", sans-serif;
    font-size: 7.75pt;
    font-weight: 800;
    letter-spacing: 1.6px;
    text-transform: uppercase;
    color: var(--forest);
    margin-bottom: 8px;
  }

  .sec-title::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  /* Experience */
  .exp-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 7px;
  }

  .exp-company {
    font-family: "Manrope Variable", sans-serif;
    font-size: 10.6pt;
    font-weight: 800;
    letter-spacing: -0.15px;
    color: var(--ink);
  }

  .exp-pipe {
    color: #9ba59a;
    margin: 0 5px;
    font-weight: 400;
  }

  .exp-title {
    font-family: "Manrope Variable", sans-serif;
    font-size: 9.8pt;
    font-weight: 600;
    color: var(--green);
  }

  .exp-meta {
    font-size: 8.1pt;
    color: var(--muted);
    font-weight: 500;
    white-space: nowrap;
  }

  .exp-sub {
    margin-bottom: 10.5px;
  }

  .exp-sub:last-child {
    margin-bottom: 0;
  }

  .sub-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4.5px;
    gap: 10px;
  }

  .sub-title-group {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sub-title {
    font-family: "Manrope Variable", sans-serif;
    font-size: 9.15pt;
    font-weight: 700;
    color: var(--ink);
  }

  .pill {
    font-size: 6.8pt;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--forest);
    background: #e3ebde;
    padding: 1.5px 6px;
    border-radius: 3px;
  }

  .store-badge-link {
    font-size: 7.9pt;
    font-weight: 650;
    color: var(--green);
    white-space: nowrap;
  }

  ul.bullets {
    display: block;
    list-style: none;
  }

  ul.bullets li {
    position: relative;
    padding-left: 11px;
    margin-bottom: 4.4px;
    font-size: 8.55pt;
    line-height: 1.44;
    color: var(--body);
  }

  ul.bullets li:last-child {
    margin-bottom: 0;
  }

  ul.bullets li::before {
    content: "";
    position: absolute;
    left: 1.5px;
    top: 5.8px;
    width: 3.5px;
    height: 3.5px;
    border-radius: 50%;
    background: var(--green);
  }

  ul.bullets b {
    color: var(--ink);
    font-weight: 660;
  }

  /* Projects */
  .proj-list {
    display: block;
  }

  .proj-item {
    padding-left: 10px;
    border-left: 2px solid var(--border);
    margin-bottom: 9.5px;
  }

  .proj-item:last-child {
    margin-bottom: 0;
  }

  .proj-item:first-child {
    border-left-color: var(--green);
  }

  .proj-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 2px;
  }

  .proj-title {
    font-family: "Manrope Variable", sans-serif;
    font-size: 9.2pt;
    font-weight: 750;
    color: var(--ink);
  }

  .proj-meta {
    font-size: 7.8pt;
    font-weight: 560;
    color: var(--green);
    white-space: nowrap;
  }

  .proj-desc {
    font-size: 8.38pt;
    line-height: 1.43;
    color: var(--body);
  }

  .proj-desc b {
    color: var(--ink);
    font-weight: 660;
  }

  .proj-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 3px 7px;
    margin-top: 2.5px;
    font-size: 7.65pt;
    font-weight: 620;
    color: var(--green);
  }

  .proj-links .sep {
    color: #b4bdb2;
    font-weight: 400;
  }

  /* Skills */
  .skills-grid {
    display: block;
  }

  .skill-row {
    display: grid;
    grid-template-columns: 120px 1fr;
    gap: 10px;
    align-items: baseline;
    padding: 4.1px 0;
    border-bottom: 1px solid var(--border-soft);
  }

  .skill-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .skill-row:first-child {
    padding-top: 0;
  }

  .skill-label {
    font-family: "Manrope Variable", sans-serif;
    font-size: 8.2pt;
    font-weight: 720;
    color: var(--ink);
  }

  .skill-items {
    font-size: 8.28pt;
    line-height: 1.42;
    color: var(--body);
  }

  .skill-items b {
    color: var(--forest);
    font-weight: 700;
  }

  /* Education */
  .edu-list {
    display: block;
  }

  .edu-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    font-size: 8.45pt;
    margin-bottom: 5px;
  }

  .edu-row:last-child {
    margin-bottom: 0;
  }

  .edu-school {
    font-family: "Manrope Variable", sans-serif;
    font-weight: 740;
    color: var(--ink);
  }

  .edu-dash {
    color: #9ba59a;
    margin: 0 3px;
  }

  .edu-degree {
    color: var(--body);
  }

  .edu-right {
    font-size: 8pt;
    color: var(--muted);
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="top-accent"></div>
  <main class="page">
    <header class="header">
      <div>
        <h1 class="name">${escapeHtml(profile.name)}</h1>
        <div class="role-row">
          <div class="role">${escapeHtml(roleTitle)}</div>
        </div>
      </div>
      <div class="monogram" aria-hidden="true">ma<span>.</span></div>
    </header>

    <div class="qual-strip" role="list" aria-label="Contact and qualifying details">
      <div class="qual-row">
        <span class="qual-item primary" role="listitem">${icon.pin}${escapeHtml(profile.location)}</span>
        <span class="qual-item primary" role="listitem">${icon.globe}${escapeHtml(languageShort)}</span>
        <a class="qual-item" role="listitem" href="${escapeHtml(telHref)}">${icon.phone}${escapeHtml(profile.phone)}</a>
        <a class="qual-item" role="listitem" href="mailto:${escapeHtml(profile.email)}">${icon.mail}${escapeHtml(profile.email)}</a>
      </div>
      <div class="qual-row">
        <a class="qual-item" role="listitem" href="${escapeHtml(profile.github)}">${icon.github}${escapeHtml(cleanDisplayUrl(profile.github))}</a>
        <a class="qual-item" role="listitem" href="${escapeHtml(profile.linkedin)}">${icon.linkedin}${escapeHtml(cleanDisplayUrl(profile.linkedin))}</a>
        <a class="qual-item" role="listitem" href="${escapeHtml(profile.website)}">${icon.link}${escapeHtml(cleanDisplayUrl(profile.website))}</a>
      </div>
    </div>

    <div class="summary">${boldTermsInHtml(catchphraseHtml, allHighlights)}</div>

    <section>
      <h2 class="sec-title">Experience</h2>
      <div class="exp-header">
        <div>
          <span class="exp-company">${escapeHtml(profile.company.toUpperCase())}</span><span class="exp-pipe">|</span><span class="exp-title">${escapeHtml(profile.jobTitle)}</span>
        </div>
        <div class="exp-meta">${escapeHtml(profile.dates)}  ·  ${escapeHtml(profile.location)}</div>
      </div>

      <div class="exp-sub">
        <div class="sub-head">
          <div class="sub-title-group">
            <span class="sub-title">${escapeHtml(profile.flagship.name)} — B2B Cash Collection &amp; Wallet Platform</span>
            <span class="pill">Solo-developed</span>
          </div>
          <a class="store-badge-link" href="${escapeHtml(profile.flagship.url)}">${escapeHtml(profile.flagship.urlLabel)}<span class="arrow">↗</span></a>
        </div>
        <ul class="bullets">
          ${oraProList}
        </ul>
      </div>

      <div class="exp-sub">
        <div class="sub-head">
          <div class="sub-title-group">
            <span class="sub-title">Ora Cash, Payment Gateway &amp; Kooul Mobile App</span>
          </div>
        </div>
        <ul class="bullets">
          ${oraCoreList}
        </ul>
      </div>
    </section>

    <section>
      <h2 class="sec-title">Selected Projects</h2>
      <div class="proj-list">
        ${projectsHtml}
      </div>
    </section>

    <section>
      <h2 class="sec-title">Technical Skills</h2>
      <div class="skills-grid">
        ${skillsHtml}
      </div>
    </section>

    <section>
      <h2 class="sec-title">Education</h2>
      <div class="edu-list">
        ${educationHtml}
      </div>
    </section>
  </main>
</body>
</html>`;
}

function renderPdf(htmlPath, pdfPath) {
  const pyScript = `
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html_path, pdf_path = sys.argv[1], sys.argv[2]
url = Path(html_path).resolve().as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 794, "height": 1123})
    page.goto(url, wait_until="networkidle")
    page.evaluate("() => document.fonts.ready")
    metrics = page.evaluate("""() => ({
        scrollHeight: document.documentElement.scrollHeight,
        bodyHeight: document.body.getBoundingClientRect().height,
        fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family)
    })""")
    page.pdf(
        path=pdf_path,
        format="A4",
        print_background=True,
        margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
    )
    browser.close()
    print(f"height={metrics['scrollHeight']}px body={metrics['bodyHeight']:.1f}px fonts={set(metrics['fonts'])}")
    if metrics['scrollHeight'] > 1125:
        print("WARNING: Content exceeds 1 A4 page!", file=sys.stderr)
        sys.exit(2)
`;
  const output = execFileSync("python3", ["-c", pyScript, htmlPath, pdfPath], {
    encoding: "utf8",
  });
  console.log(output.trim());
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const profile = JSON.parse(
    fs.readFileSync(path.join(rootDir, "src/data/profile.json"), "utf8"),
  );
  const presets = JSON.parse(
    fs.readFileSync(path.join(rootDir, "src/data/cv-presets.json"), "utf8"),
  );

  const preset = presets[args.preset];
  if (!preset) {
    console.error(
      `Unknown preset "${args.preset}". Available: ${Object.keys(presets).join(", ")}`,
    );
    process.exit(1);
  }

  const outPdf =
    args.out ||
    path.join(
      rootDir,
      args.preset === "default" && !args.company
        ? "public/Mustapha_Annouaoui_CV.pdf"
        : `cv/Mustapha_Annouaoui_CV_${args.preset}${args.company ? "_" + args.company.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}.pdf`,
    );

  fs.mkdirSync(path.dirname(outPdf), { recursive: true });

  const html = buildHtml({ profile, preset, args });
  const tmpHtml =
    args.htmlOut ||
    path.join(
      os.tmpdir(),
      `cv-${Date.now()}-${Math.random().toString(36).slice(2)}.html`,
    );
  fs.mkdirSync(path.dirname(tmpHtml), { recursive: true });
  fs.writeFileSync(tmpHtml, html, "utf8");

  try {
    renderPdf(tmpHtml, outPdf);
    console.log(`Generated CV: ${outPdf} (preset: ${args.preset})`);
  } finally {
    if (!args.htmlOut && fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

main();
