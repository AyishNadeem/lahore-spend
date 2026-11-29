# Lahore Spend

A calm, non-political side project for ordinary residents, local journalists, researchers, and community groups to visualise verified Lahore and Government of Punjab public tenders, bid evaluation reports, and Annual Development Programme (ADP) schemes in plain English.

**Research question:** For Lahore capital projects, can someone follow a published budget scheme to a related tender, and to bidder or PDF details when those are published?

**Disclaimer:** This is an independent, non-commercial personal project. It is **not** an investigation, accusation, political campaign, or scoring of agencies or firms. Listing a project, cost revision, or bidder does **not** imply wrongdoing, irregularity, or endorsement. Always check the original government PDFs and portals.

Everything uses strictly neutral institutional labels (`Published`, `Advertised`, `Awarded`, `Budgeted`, `Status unknown`) and links directly to official primary PDFs and portals without editorializing.

## Methods & scope

- **In scope:** Lahore-only ADP capital schemes; verified Lahore-related tenders/evaluations with a public source URL.
- **Out of scope:** multi-district ADP bundles; recurrent operating spend; unpublished awards.
- **Years:** ADP YoY for FY 2025–26 → FY 2026–27; procurement mostly 2023–2026 (still PSCA-heavy).
- **Links:** scheme ↔ tender only on strong title/agency/place match; weak matches stay unlinked.
- **Known gaps:** District-Wide locality tags; many unlinked tenders; awards only when an evaluation PDF exists.

## What Is Included

1. **Overview Summary & Recurrent vs. Development Context**
   - Live KPI cards across **547 verified records** (**484** Lahore-exclusive FY 2026–27 ADP capital schemes + **63** multi-year procurement records from Dec 2023 to Nov 2026) that update dynamically with active filters.
   - **Recurrent vs. Development Context Band**: Pairs Lahore’s capital development budget against verified FY 2026–27 Government of Punjab Budget Speech figures (`PKR 5,903.46B` total outlay, `PKR 1,962.93B` current operating spend across salaries, pensions, utilities, and subsidies vs. `PKR 752B` province-wide ADP) so citizens see what ADP construction books include and exclude.

2. **Compact Tabbed Visual Explorer**
   - **Spending by Sector**: Interactive bar breakdown across `All Records`, `Tenders Only`, and `ADP Schemes`.
   - **Lahore Tehsil & Corridor Map**: Keyless Leaflet + OpenStreetMap choropleth covering **Lahore City, Model Town, Cantt, Shalimar, and Raiwind** plus key corridors (*Circular Rd, Ferozepur Rd, Rohi Nullah / SL-4*), geotagged flagship sites, *"What's in My Area?"* locality lookup, and quick corridor search buttons.
   - **Visual Insights (`YoY Diff`, `Top 10`, `Bid Spread`, `Project Age`, `Disclosure & Scope`)**:
     - **Year-over-Year ADP Diff (`FY 2025–26` → `FY 2026–27`)**: Exact Scheme-ID cross-match surfacing cost revisions, expenditure growth, newly added schemes, and zero-spend-delta carry-overs.
     - **Top 10 Concentration**: Share of Lahore’s FY 2026–27 ADP budget concentrated in the largest 10 projects.
     - **Bid Spread & Estimate-vs-Award Dumbbell Chart**: Horizontal comparison of agency estimates alongside competing responsive bids from official evaluation PDFs.
     - **Project Age Timeline**: Distribution of schemes by original administrative approval year (`2014–2026` and `Un-Approved`).
     - **Disclosure & Scope**: Agency-by-agency availability of disclosed budgets, bid awards, locality tags, and primary PDF links, plus explicit scope caveats (70 multi-district schemes excluded to prevent district inflation).

3. **Unified Filter Bar & Tabbed Ledger (`Tenders` · `ADP Schemes` · `Contractors`)**
   - Cross-filters across search (title, road, hospital, bidder name, department, GS ID), Sector, Tehsil, Status, and YoY revision tag, synced to shareable URL query parameters.
   - **Tenders Table**: Paginated (10/page) multi-year tender and evaluation archive (`2023–2026`) linking directly to evaluation PDFs and downstream ADP schemes.
   - **ADP Schemes Table**: Paginated (12/page) 3-part lifecycle bars (`Spent to June 2026` + `FY 2026–27 Budget` + `Remaining Throw-Forward`) and bidirectional links to executing tenders.
   - **Contract-Level Contractor & Bidder Index**: Paginated (12/page) factual firm-by-firm registry normalized across **50 stored PSCA evaluation PDFs**, showing total participations, 1st Lowest Evaluated outcomes, runner-up/disqualification counts, and expandable per-contract PDF links.

4. **Plain-Language Glossary & Citizen Print Brief**
   - 10-term Plain-Language Jargon Drawer defining terms like `GS Number`, `Un-Approved`, `Token Allocation`, `Single Stage Two Envelope`, `Recurrent vs. Development Budget`, and `1st Lowest Evaluated`.
   - Clean A4 `@media print` brief for community meetings and RTI follow-ups.
   - (Urdu UI paused until copy is complete site-wide.)

## Primary Verified Data Sources & Stored Archive

- **Stored Evaluation PDF Archive**: `sources/psca_evals/` contains **50 downloaded official PSCA Final Evaluation PDFs** (`2023–2026`) and `manifest.json`, parsed into `scripts/verified_tenders.py`.
- **Punjab Finance Department (FY 2026–27)**: Budget Presentation / Finance Minister Speech macro outlay and recurrent expenditure figures.
- **Punjab Planning & Development Board**: [ADP 2026–27 Book PDF](https://pnd.punjab.gov.pk/system/files/ADP%202026-27%20Book.pdf) & [ADP 2025–26 Book PDF](https://pnd.punjab.gov.pk/system/files/ADP%20Book%202025-26.pdf).
- **Provincial & City Agencies**: [PSCA Tenders & Closed Evaluations](https://psca.gop.pk/closed-tenders/), [LDA Tenders](https://lda.gop.pk/resource-center/tenders-advertisement), [LWMC Procurements](https://www.lwmc.com.pk/procurements/past-procurement), [IDAP Contractors](https://www.idap.pk/details/contractors), and [Punjab e-PADS](https://ep.punjab.gov.pk/).

## Refreshing, Rebuilding, or Loading Custom Open Data

1. **Rebuild JSON + CSV from the stored tender archive (`scripts/verified_tenders.py`) & cached ADP schemes**:
   ```bash
   python3 scripts/build_lahore_dataset.py
   ```
   *(If `/tmp/adp_26_27.pdf` and `/tmp/adp_25_26.pdf` are present, or passed via `--adp26` / `--adp25`, it re-parses both raw Punjab ADP PDFs from scratch; otherwise it cleanly re-links all 484 verified Lahore ADP schemes offline.)*
2. **Check live portal reachability or re-download official ADP PDFs**:
   ```bash
   npm run sync:data
   node scripts/sync_punjab_open_data.mjs --adp
   ```
3. **Load custom CSV in the browser**: Use **Load Local CSV** in the footer (`id, title, type, department, sector, amount_pkr, status, area, published_date, source_name, source_url, notes`). Data stays strictly in your browser.

## Historical Scope & Known Data Limits

- **Historical depth**: Public agency evaluation PDF portals (like PSCA’s WordPress archive) currently retain downloadable itemized evaluation PDFs back to **late 2023**, and downloadable P&D ADP scheme-level PDFs cover **FY 2025–26 and FY 2026–27**. Older years (1990s–2000s) generally exist only in physical Punjab Assembly budget white papers, gazette archives, or macro fiscal tables rather than digitized contract-level PDFs.
- **Portal reachability**: `ppra.punjab.gov.pk` frequently blocks or times out non-Pakistan server requests, which is why verified evaluation PDFs are archived locally inside `sources/psca_evals/` instead of relying on brittle live scraping.

## Local Development

```bash
npm install
npm run dev
```
