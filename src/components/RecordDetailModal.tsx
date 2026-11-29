import { useEffect } from 'react';
import { ExternalLink, GitCompare, X } from 'lucide-react';
import { Lang } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import {
  formatPkrCompact,
  formatPkrExact,
  formatPkrSignedCompact,
  formatPublishedDate,
  getStatusDefinition,
  getStatusTextColor,
} from '../utils/formatters';

interface RecordDetailModalProps {
  record: PublicMoneyRecord | null;
  allRecordsById: Map<string, PublicMoneyRecord>;
  onSelectRecord: (record: PublicMoneyRecord) => void;
  onClose: () => void;
  lang: Lang;
}

export function RecordDetailModal({
  record,
  allRecordsById,
  onSelectRecord,
  onClose,
  lang,
}: RecordDetailModalProps) {
  useEffect(() => {
    if (!record) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  const isExternalUrl =
    record.source_url.startsWith('http://') ||
    record.source_url.startsWith('https://');

  const linkedRecords = (record.linked_ids ?? [])
    .map((id) => allRecordsById.get(id))
    .filter((x): x is PublicMoneyRecord => Boolean(x));

  const totalCost = record.total_cost_pkr ?? 0;
  const spent = record.spent_pkr ?? 0;
  const fyBudget = record.amount_pkr;
  const remaining = Math.max(0, totalCost - spent - fyBudget);
  const scale = Math.max(totalCost, spent + fyBudget, 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
      className="no-print fixed inset-0 z-[1000] flex items-center justify-center bg-[#1C1917]/50 p-4"
      onClick={onClose}
    >
      <div
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#E5E2DC] bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
          <div>
            <p className="font-mono text-xs text-[#57534E]">
              {record.id}
              {record.gs_no ? ` · GS ${record.gs_no}` : ''}
              {record.approval_status ? ` · ${record.approval_status}` : ''}
            </p>
            <h3
              id="record-modal-title"
              className="mt-1 font-serif text-lg font-semibold leading-snug text-[#1C1917] sm:text-xl"
            >
              {record.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record details"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#E5E2DC] text-[#57534E] transition-colors hover:bg-[#F7F6F2] hover:text-[#1C1917] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 3-Part Financial Lifecycle for ADP Schemes */}
        {record.type === 'scheme' && totalCost > 0 && (
          <div className="mt-4 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1C1917]">
                3-Part Financial Lifecycle
              </span>
              <span dir="ltr" className="font-mono text-[#57534E] tabular-nums">
                Est. Total: {formatPkrCompact(totalCost)}
              </span>
            </div>
            <div className="mt-2 flex h-3 w-full overflow-hidden rounded-xs bg-[#E7E4DD]">
              <div
                className="h-full bg-[#14532D]"
                style={{ width: `${(spent / scale) * 100}%` }}
              />
              <div
                className="h-full bg-[#1E3A8A]"
                style={{ width: `${(fyBudget / scale) * 100}%` }}
              />
            </div>
            <div
              dir="ltr"
              className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums"
            >
              <div>
                <p className="text-[11px] text-[#57534E]">Spent (Jun 26)</p>
                <p className="font-medium text-[#14532D]">
                  {formatPkrCompact(spent)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#57534E]">FY 26–27 Budget</p>
                <p className="font-medium text-[#1E3A8A]">
                  {formatPkrCompact(fyBudget)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#57534E]">Remaining Est.</p>
                <p className="font-medium text-[#44403C]">
                  {formatPkrCompact(remaining)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* YoY FY 2025-26 Comparison Box */}
        {record.yoy && (
          <div className="mt-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4 text-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-[#1C1917]">
                Year-over-Year Check (FY 2025–26 → FY 2026–27)
              </span>
              <span className="font-medium text-[#14532D]">
                {record.yoy.diff_tag}
              </span>
            </div>
            {record.yoy.matched_25_26 ? (
              <div
                dir="ltr"
                className="mt-2 grid grid-cols-2 gap-3 font-mono text-[11px] text-[#44403C] tabular-nums"
              >
                <div>
                  <span className="text-[#78716C]">Est. Cost Change: </span>
                  {formatPkrCompact(record.yoy.prev_est_cost_pkr ?? 0)} →{' '}
                  {formatPkrCompact(totalCost)} (
                  {formatPkrSignedCompact(record.yoy.cost_delta_pkr ?? 0)})
                </div>
                <div>
                  <span className="text-[#78716C]">Accum. Spend Change: </span>
                  {formatPkrCompact(record.yoy.prev_spent_pkr ?? 0)} →{' '}
                  {formatPkrCompact(spent)} (
                  {formatPkrSignedCompact(record.yoy.spent_delta_pkr ?? 0)})
                </div>
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#57534E]">
                Scheme ID was not listed in the FY 2025–26 Punjab ADP Book (newly added in FY 2026–27).
              </p>
            )}
          </div>
        )}

        {/* Bid Evaluation Table */}
        {record.bid_summary && record.bid_summary.bids.length > 0 && (
          <div className="mt-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4 text-xs">
            <p className="font-semibold text-[#1C1917]">
              Evaluated Financial Bids ({record.bid_summary.procedure})
            </p>
            <div className="mt-2 space-y-1.5">
              {record.bid_summary.bids.map((b) => (
                <div
                  key={b.bidder}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-1 last:border-0"
                >
                  <span className="font-medium text-[#1C1917]">{b.bidder}</span>
                  <span dir="ltr" className="font-mono text-[#14532D] tabular-nums">
                    {b.amount_pkr === 0 &&
                    record.bid_summary?.procedure.toLowerCase().includes('item-wise')
                      ? lang === 'ur'
                        ? 'آئٹم وار نرخ'
                        : 'Item-wise rates'
                      : formatPkrExact(b.amount_pkr)}{' '}
                    · {b.rank}
                  </span>
                </div>
              ))}
              {record.bid_summary.disqualified_bidders &&
                record.bid_summary.disqualified_bidders.length > 0 && (
                  <p className="pt-1 text-[11px] text-[#78350F]">
                    Technically disqualified:{' '}
                    {record.bid_summary.disqualified_bidders.join(', ')}
                  </p>
                )}
            </div>
          </div>
        )}

        <dl className="mt-4 divide-y divide-[#F1EFEA] text-sm">
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Department</dt>
            <dd className="text-[#1C1917] sm:col-span-2">{record.department}</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Sector &amp; Tehsil</dt>
            <dd className="text-[#1C1917] sm:col-span-2">
              {record.sector} · {record.tehsil || record.area}
              {record.corridor ? ` (${record.corridor})` : ''}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">
              {record.type === 'tender' ? 'Estimated / Award' : 'FY 2026–27 Budget'}
            </dt>
            <dd
              dir="ltr"
              className="font-mono font-medium text-[#1C1917] tabular-nums sm:col-span-2"
            >
              {record.amount_pkr === 0 &&
              record.bid_summary?.procedure?.toLowerCase().includes('item-wise')
                ? lang === 'ur'
                  ? 'آئٹم وار منظور شدہ نرخ (سنگل کل رقم نہیں)'
                  : 'Item-wise evaluated rates (no single lump-sum total)'
                : formatPkrExact(record.amount_pkr)}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Published status</dt>
            <dd className="sm:col-span-2">
              <span className={`font-semibold ${getStatusTextColor(record.status)}`}>
                {record.status === 'Unknown' ? 'Status unknown' : record.status}
              </span>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                {getStatusDefinition(record.status, lang)}
              </p>
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Published / Approval Date</dt>
            <dd dir="ltr" className="font-mono text-[#1C1917] tabular-nums sm:col-span-2">
              {formatPublishedDate(record.published_date)}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Related money trail</dt>
            <dd className="space-y-1.5 sm:col-span-2">
              {linkedRecords.length > 0 ? (
                <>
                  <p className="text-[11px] leading-relaxed text-[#78716C]">
                    Linked budget schemes and tenders from the same public-record trail.
                    Open a row, then use its source link for the official PDF or portal.
                  </p>
                  {linkedRecords.map((lr) => (
                    <button
                      key={lr.id}
                      type="button"
                      onClick={() => onSelectRecord(lr)}
                      className="flex w-full items-start gap-2 rounded border border-[#E5E2DC] bg-[#FAF9F6] p-2 text-left text-xs hover:border-[#14532D] cursor-pointer"
                    >
                      <GitCompare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                      <span className="min-w-0">
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-[#E7E4DD] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#44403C]">
                            {lr.type === 'tender' ? 'Tender' : 'ADP scheme'}
                          </span>
                          <strong className="font-mono text-[#14532D]">{lr.id}</strong>
                        </span>
                        <span className="mt-0.5 block text-[#1C1917]">{lr.title}</span>
                      </span>
                    </button>
                  ))}
                </>
              ) : (
                <p className="text-xs leading-relaxed text-[#78716C]">
                  {record.type === 'tender'
                    ? 'No linked ADP scheme yet. We only connect rows when the public titles strongly match.'
                    : 'No linked tender yet. Many budget schemes do not have a matching published tender in this archive.'}
                </p>
              )}
            </dd>
          </div>
          {record.type === 'tender' && record.procurement && (
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-[#57534E]">
                {lang === 'ur' ? 'ای پروکیورمنٹ / پورٹل' : 'Procurement portal'}
              </dt>
              <dd className="space-y-1 text-[#1C1917] sm:col-span-2">
                <p>
                  <span className="font-mono text-xs uppercase text-[#57534E]">
                    {record.procurement.portal || '—'}
                  </span>
                  {record.procurement.tender_ref && (
                    <span className="ms-2 font-mono text-xs text-[#44403C]">
                      {record.procurement.tender_ref}
                    </span>
                  )}
                </p>
                {record.procurement.procedure && (
                  <p className="text-xs text-[#57534E]">
                    {record.procurement.procedure}
                  </p>
                )}
                {record.procurement.closing_date && (
                  <p className="text-xs">
                    <span className="text-[#78716C]">
                      {lang === 'ur' ? 'آخری تاریخ: ' : 'Closing: '}
                    </span>
                    <span dir="ltr" className="font-mono tabular-nums">
                      {record.procurement.closing_date}
                    </span>
                  </p>
                )}
                <div className="flex flex-wrap gap-3 pt-0.5 text-xs">
                  {record.procurement.notice_url && (
                    <a
                      href={record.procurement.notice_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
                    >
                      {lang === 'ur' ? 'نوٹس' : 'Notice'}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  {record.procurement.evaluation_url && (
                    <a
                      href={record.procurement.evaluation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
                    >
                      {lang === 'ur' ? 'جائزہ PDF' : 'Evaluation PDF'}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  {record.procurement.local_pdf && (
                    <span className="font-mono text-[11px] text-[#78716C]">
                      {lang === 'ur' ? 'مقامی آرکائیو: ' : 'Archived: '}
                      {record.procurement.local_pdf}
                    </span>
                  )}
                  {record.procurement.epads_ref && (
                    <span className="text-[11px] text-[#A8A29E]">
                      e-PADS · {record.procurement.epads_ref}
                    </span>
                  )}
                </div>
              </dd>
            </div>
          )}
          <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-[#57534E]">Source reference</dt>
            <dd className="sm:col-span-2">
              {isExternalUrl ? (
                <a
                  href={record.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#14532D] hover:underline"
                >
                  <span>{record.source_name}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-[#1C1917]">{record.source_name}</span>
              )}
            </dd>
          </div>
          {record.notes && (
            <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-4">
              <dt className="font-medium text-[#57534E]">Data notes</dt>
              <dd className="text-xs leading-relaxed text-[#57534E] sm:col-span-2">
                {record.notes}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-5 flex justify-end border-t border-[#E5E2DC] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-[#D6D3CD] bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F0EEE9] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
