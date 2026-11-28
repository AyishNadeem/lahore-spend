#!/usr/bin/env node
/**
 * Scheduled / CLI Live Sync Script for Lahore Spend
 *
 * Checks live availability of official Punjab public procurement & planning portals
 * (P&D Board ADP PDFs, PSCA, LDA, LWMC, IDAP) and optionally downloads both official
 * Punjab ADP PDFs and regenerates `lahore_public_money_verified.json` + `.csv`.
 *
 * Usage:
 *   node scripts/sync_punjab_open_data.mjs          # Check live sources & verify link status
 *   node scripts/sync_punjab_open_data.mjs --adp    # Re-download official ADP PDFs & rebuild JSON/CSV
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SOURCES = [
  {
    name: 'Punjab P&D Budgets Portal',
    url: 'https://pnd.punjab.gov.pk/budgets',
  },
  {
    name: 'Punjab ADP 2026-27 Book PDF',
    url: 'https://pnd.punjab.gov.pk/system/files/ADP%202026-27%20Book.pdf',
  },
  {
    name: 'Punjab ADP 2025-26 Book PDF',
    url: 'https://pnd.punjab.gov.pk/system/files/ADP%20Book%202025-26.pdf',
  },
  {
    name: 'PSCA Active Tenders',
    url: 'https://psca.gop.pk/active-tenders/',
  },
  {
    name: 'LDA Tenders Advertisement',
    url: 'https://lda.gop.pk/resource-center/tenders-advertisement',
  },
  {
    name: 'LWMC Past Procurement',
    url: 'https://www.lwmc.com.pk/procurements/past-procurement',
  },
  {
    name: 'IDAP Contractors Prequalification',
    url: 'https://www.idap.pk/details/contractors',
  },
];

async function checkSources() {
  console.log('Checking official Government of Punjab public sources...\n');
  const report = [];

  for (const src of SOURCES) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(src.url, {
        method: 'HEAD',
        signal: controller.signal,
      });
      clearTimeout(timer);
      const ok = res.ok || res.status === 405;
      report.push({
        name: src.name,
        url: src.url,
        status: res.status,
        reachable: ok,
      });
      console.log(`  [${ok ? 'OK' : 'WARN'}] ${src.name} -> HTTP ${res.status}`);
    } catch (err) {
      report.push({
        name: src.name,
        url: src.url,
        status: 'ERR',
        reachable: false,
        error: err instanceof Error ? err.message : String(err),
      });
      console.log(`  [FAIL] ${src.name} -> ${err instanceof Error ? err.message : err}`);
    }
  }

  return report;
}

async function downloadToTmp(url, dest) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`Saved ${dest} (${(buf.length / (1024 * 1024)).toFixed(1)} MB)`);
}

async function main() {
  const rebuildAdp = process.argv.includes('--adp');
  await checkSources();

  if (rebuildAdp) {
    const tmp26 = '/tmp/adp_26_27_sync.pdf';
    const tmp25 = '/tmp/adp_25_26_sync.pdf';
    console.log('\nDownloading official Punjab ADP PDFs...');
    await downloadToTmp(
      'https://pnd.punjab.gov.pk/system/files/ADP%202026-27%20Book.pdf',
      tmp26,
    );
    await downloadToTmp(
      'https://pnd.punjab.gov.pk/system/files/ADP%20Book%202025-26.pdf',
      tmp25,
    );

    console.log('\nRunning Python ADP & YoY extractor...');
    execFileSync(
      'python3',
      [
        path.resolve('scripts/build_lahore_dataset.py'),
        '--adp26',
        tmp26,
        '--adp25',
        tmp25,
      ],
      { stdio: 'inherit' },
    );

    fs.rmSync(tmp26, { force: true });
    fs.rmSync(tmp25, { force: true });
  } else {
    console.log(
      '\nTip: run `node scripts/sync_punjab_open_data.mjs --adp` to re-download the official ADP PDFs and rebuild the JSON/CSV ledger.',
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
