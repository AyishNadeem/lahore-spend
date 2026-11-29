import { ChangeEvent, useRef } from 'react';
import { FileSpreadsheet, RotateCcw } from 'lucide-react';
import { Lang, UI_COPY } from '../i18n/translations';

interface DataNotesFooterProps {
  sourceLabel: string;
  recordCount: number;
  hasCustomCsv: boolean;
  csvError: string | null;
  onUploadCsv: (file: File) => void;
  onResetDefault: () => void;
  lang: Lang;
}

export function DataNotesFooter({
  sourceLabel,
  recordCount,
  hasCustomCsv,
  csvError,
  onUploadCsv,
  onResetDefault,
  lang,
}: DataNotesFooterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUploadCsv(file);
    }
    event.target.value = '';
  };

  return (
    <footer
      id="data-notes"
      aria-labelledby="data-notes-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="mt-10 border-t border-[#D6D3CD] bg-white"
    >
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <h2
              id="data-notes-heading"
              className={`font-serif text-xl font-semibold text-[#1C1917] ${
                lang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              {UI_COPY[lang].dataNotesHeading}
            </h2>
            <p className="max-w-prose text-sm leading-relaxed text-[#44403C]">
              {UI_COPY[lang].disclaimerFull}
            </p>

            <section
              id="methods"
              aria-labelledby="methods-heading"
              className="max-w-prose rounded-md border border-[#E8E4DC] bg-[#FAF9F6] p-4"
            >
              <h3
                id="methods-heading"
                className="text-sm font-semibold text-[#1C1917]"
              >
                {UI_COPY[lang].methodsHeading}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                <span className="font-medium text-[#1C1917]">
                  {UI_COPY[lang].researchQuestionLabel}:
                </span>{' '}
                {UI_COPY[lang].researchQuestion}
              </p>
              <ul className="mt-3 list-disc space-y-2 ps-4 text-xs leading-relaxed text-[#57534E]">
                <li>
                  <span className="font-medium text-[#1C1917]">In scope:</span>{' '}
                  Lahore-only ADP capital schemes from the Punjab ADP books, plus
                  verified Lahore-related tenders and evaluation notices with a
                  public source link.
                </li>
                <li>
                  <span className="font-medium text-[#1C1917]">Out of scope:</span>{' '}
                  multi-district ADP bundles, day-to-day recurrent spend
                  (salaries, pensions, utilities), and awards that are not
                  published in an open notice or PDF.
                </li>
                <li>
                  <span className="font-medium text-[#1C1917]">Years:</span> ADP
                  comparison covers FY 2025–26 → FY 2026–27. Procurement rows are
                  mostly 2023–2026 and still denser for PSCA than for LDA, WASA,
                  LWMC, or C&amp;W.
                </li>
                <li>
                  <span className="font-medium text-[#1C1917]">How links work:</span>{' '}
                  scheme ↔ tender links are added only when titles, agency, and
                  place strongly match. Weak matches are left unlinked on
                  purpose.
                </li>
                <li>
                  <span className="font-medium text-[#1C1917]">Known gaps:</span>{' '}
                  many ADP rows stay District-Wide (no clear tehsil); many
                  tenders have no linked scheme yet; bidder/award detail exists
                  only when an evaluation PDF was published.
                </li>
              </ul>
            </section>

            <p className="max-w-prose text-sm leading-relaxed text-[#44403C]">
              All <strong>{recordCount}</strong> active records were extracted
              and cross-checked on <strong>November 28, 2026</strong> directly
              from published Government of Punjab sources:{' '}
              <a
                href="https://pnd.punjab.gov.pk/system/files/ADP%202026-27%20Book.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                Punjab ADP 2026–27 Book
              </a>{' '}
              and{' '}
              <a
                href="https://pnd.punjab.gov.pk/system/files/ADP%20Book%202025-26.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                FY 2025–26 ADP Book
              </a>{' '}
              (P&amp;D Board),{' '}
              <a
                href="https://psca.gop.pk/active-tenders/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                PSCA Tender &amp; Evaluation PDFs
              </a>
              ,{' '}
              <a
                href="https://lda.gop.pk/resource-center/tenders-advertisement"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                LDA Notices
              </a>
              ,{' '}
              <a
                href="https://www.lwmc.com.pk/procurements/past-procurement"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                LWMC Archive
              </a>
              ,{' '}
              <a
                href="https://www.idap.pk/details/contractors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                IDAP
              </a>
              , and{' '}
              <a
                href="https://ep.punjab.gov.pk/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#14532D] underline underline-offset-2"
              >
                Punjab e-PADS
              </a>
              . Multi-district province-wide bundles are excluded from Lahore
              totals so every rupee shown is Lahore-specific.
            </p>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4">
                <h3 className="text-xs font-semibold text-[#1C1917]">
                  Neutral Status Definitions
                </h3>
                <dl className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#57534E]">
                  <div>
                    <dt className="inline font-medium text-[#1C1917]">Advertised: </dt>
                    <dd className="inline">
                      Public bid notice published; evaluation/award not yet posted.
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[#1C1917]">Awarded: </dt>
                    <dd className="inline">
                      Lowest evaluated / responsive bidder published in an evaluation PDF.
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[#1C1917]">Published / Budgeted: </dt>
                    <dd className="inline">
                      Approved ADP 2026–27 allocation with prior expenditure tracked.
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[#1C1917]">Status unknown: </dt>
                    <dd className="inline">
                      Notice exists publicly, or ADP item is marked Un-Approved.
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4">
                <h3 className="text-xs font-semibold text-[#1C1917]">
                  Verified Open-Data &amp; Sync Tools
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                  Active source:{' '}
                  <span dir="ltr" className="font-mono text-[#1C1917]">
                    {sourceLabel}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                  <a
                    href={`${import.meta.env.BASE_URL}data/lahore_public_money_verified.csv`}
                    download="lahore_public_money_verified.csv"
                    className="font-medium text-[#14532D] underline underline-offset-2"
                  >
                    Verified CSV ({recordCount} rows)
                  </a>
                  <span aria-hidden="true" className="text-[#A8A29E]">
                    ·
                  </span>
                  <a
                    href={`${import.meta.env.BASE_URL}data/lahore_public_money_verified.json`}
                    download="lahore_public_money_verified.json"
                    className="font-medium text-[#14532D] underline underline-offset-2"
                  >
                    Verified JSON
                  </a>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#78716C]">
                  Multi-agency vault:{' '}
                  <code className="font-mono">sources/eval_vault/</code> (index)
                  + PSCA PDFs in{' '}
                  <code className="font-mono">sources/psca_evals/</code>. Tehsil
                  coverage &amp; tagging queue:{' '}
                  <code className="font-mono">npm run enrich:data</code>. Full
                  rebuild:{' '}
                  <code className="font-mono">scripts/build_lahore_dataset.py</code>{' '}
                  or <code className="font-mono">npm run sync:data</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="no-print flex flex-col justify-between rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-5">
            <div>
              <h3 className="font-serif text-base font-semibold text-[#1C1917]">
                Load Another Open-Data CSV
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                Files stay entirely in your browser. Required columns:{' '}
                <span dir="ltr" className="font-mono text-[11px] text-[#1C1917]">
                  id, title, type, department, sector, amount_pkr, status, area,
                  published_date, source_name, source_url, notes
                </span>
                .
              </p>

              {csvError && (
                <p
                  role="alert"
                  className="mt-3 rounded border border-[#9A3412]/30 bg-[#9A3412]/5 p-2.5 text-xs text-[#9A3412]"
                >
                  {csvError}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload local CSV file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D6D3CD] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F0EEE9] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load Local CSV</span>
              </button>

              {hasCustomCsv && (
                <button
                  type="button"
                  onClick={onResetDefault}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-transparent px-3 py-2 text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore Verified Data</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-6 text-xs text-[#78716C]">
          <span>{UI_COPY[lang].footerTagline}</span>
          <span>
            PKR · {lang === 'ur' ? 'مصدقہ سنیپ شاٹ' : 'Verified snapshot'} Nov 28, 2026
          </span>
        </div>
      </div>
    </footer>
  );
}
