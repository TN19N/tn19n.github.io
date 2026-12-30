# Mustapha Annouaoui — portfolio

Static Astro portfolio hosted on GitHub Pages. The site presents professional work, three selected projects, education (`1337 Coding School (42 Network)`), skills, contact details, and a downloadable one-page CV.

## Development

Use Node.js 24 or later.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

`npm run build` runs Astro type checks and generates the static site in `dist/`.

## CV Generation & Role Tailoring

`public/Mustapha_Annouaoui_CV.pdf` is generated from `src/data/profile.json` and `src/data/cv-presets.json` via `scripts/build-cv.mjs` (requires Python Playwright + Chromium locally; GitHub Actions CI only runs `npm run build`).

```sh
# Rebuild default 1-page CV for the portfolio
npm run cv

# Tailor for a specific track (default | fullstack | backend | mobile)
npm run cv -- --preset backend

# Tailor for a specific company, pitch, and bolded keywords
npm run cv -- --preset fullstack --company "Acme" \
  --catchphrase "Full-stack engineer focused on <b>PostgreSQL</b> and <b>Next.js</b>." \
  --highlight "PostgreSQL,TypeScript,Docker" \
  --out cv/Mustapha_Annouaoui_CV_Acme.pdf
```

A Reactive Resume (`https://rxresu.me/`) v4 JSON export is also kept at `cv/Mustapha_Annouaoui_rxresume.json` for optional visual editing.

## Content

- `src/data/profile.json`: shared professional facts, project descriptions, metrics, education, skills, and links.
- `src/data/cv-presets.json`: role-specific catchphrases, skill ordering, and keyword highlights for tailored CVs.
- `src/pages/index.astro`: page structure and introductory copy.
- `src/styles/global.css`: responsive design, print styles, and reduced-motion support.
- `public/images/quran-everywhere.webp`: optimized Quran Everywhere UI screenshot.
- `public/Mustapha_Annouaoui_CV.pdf`: current downloadable 1-page CV.

When updating employment, contact details, or projects, update `src/data/profile.json`, rebuild the CV with `npm run cv`, and keep the LinkedIn and GitHub profile README in sync.

## Deployment

Pull requests run the production build. Pushes to `main` build and deploy to GitHub Pages through `.github/workflows/cd.yml`. GitHub Pages should use GitHub Actions as its source. No server, database, or client-side framework is required. Fonts are served locally.
