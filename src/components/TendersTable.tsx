import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, ExternalLink, GitCompare } from 'lucide-react';
import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import {
  formatPkrCompact,
  formatPkrExact,
  formatPublishedDate,
  getStatusTextColor,
} from '../utils/formatters';

interface TendersTableProps {
  records: PublicMoneyRecord[];
  allRecordsById: Map<string, PublicMoneyRecord>;
  onSelectRecord: (record: PublicMoneyRecord) => void;
  onResetFilters?: () => void;
  hasActiveFilters: boolean;
  lang: Lang;
}

type SortKey = 'published_date' | 'amount_pkr';
type SortDir = 'asc' | 'desc';
const TENDER_PAGE_SIZE = 10;

function formatTenderAmount(
  amountPkr: number,
  procedure?: string,
  lang: Lang = 'en',
): string {
  if (amountPkr > 0) return formatPkrCompact(amountPkr);
  if (procedure && procedure.toLowerCase().includes('item-wise')) {
    return lang === 'ur' ? 'آئٹم وار نرخ' : 'Item-wise rates';
  }
  return lang === 'ur' ? 'شائع نہیں' : 'Not published';
}

export function TendersTable({
  records,
  allRecordsById,
  onSelectRecord,
  onResetFilters,
  hasActiveFilters,
  lang,
}: TendersTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('published_date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);

  useEffect(() => {
    setPage(1);
  }, [records.length, sortKey, sortDir]);

  const sorted = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      if (sortKey === 'amount_pkr') {
        return sortDir === 'asc'
          ? a.amount_pkr - b.amount_pkr
          : b.amount_pkr - a.amount_pkr;
      }
      return sortDir === 'asc'
        ? a.published_date.localeCompare(b.published_date)
        : b.published_date.localeCompare(a.published_date);
    });
    return copy;
  }, [records, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / TENDER_PAGE_SIZE));
  const visibleRows = useMemo(() => {
    if (showAll) return sorted;
    const start = (page - 1) * TENDER_PAGE_SIZE;
    return sorted.slice(start, start + TENDER_PAGE_SIZE);
  }, [sorted, page, showAll]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <section
      id="tenders"
      aria-labelledby="tenders-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="overflow-hidden rounded-md border border-[#E8E4DC] bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3 sm:px-5">
        <div>
          <h3
            id="tenders-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {UI_COPY[lang].tendersHeading}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {lang === 'ur'
              ? '2023–2026 · عنوان کلک کر کے بولیاں دیکھیں'
              : '2023–2026 · click a title for bids & PDFs'}
          </p>
        </div>
        <span dir="ltr" className="font-mono text-xs text-[#A8A29E] tabular-nums">
          {sorted.length}
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm text-[#57534E]">
            No tender notices match your current search or filter settings.
          </p>
          {hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-3 min-h-[40px] rounded-md border border-[#D6D3CD] bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F0EEE9] cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#FAF9F6] text-xs font-medium text-[#57534E]">
                  <th scope="col" className="px-6 py-3">
                    Title, Reference &amp; Linked ADP
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Department &amp; Area
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('published_date')}
                      className="inline-flex items-center gap-1.5 font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <span>Advertised Date</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount_pkr')}
                      className="inline-flex items-center justify-end gap-1.5 font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <span>Estimated / Award</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-right whitespace-nowrap">
                    Source
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {visibleRows.map((item) => {
                  const linkedAdps = (item.linked_ids ?? [])
                    .map((id) => allRecordsById.get(id))
                    .filter((x): x is PublicMoneyRecord => Boolean(x));

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors duration-100 hover:bg-[#FAF9F6]"
                    >
                      <td className="max-w-md px-6 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectRecord(item)}
                          className="text-left font-medium text-[#1C1917] hover:text-[#14532D] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                        >
                          {item.title}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#78716C]">
                          <span>{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.sector}</span>
                          {item.bid_summary?.bids &&
                            item.bid_summary.bids.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#14532D]">
                                  {item.bid_summary.bids.length} bids published
                                </span>
                              </>
                            )}
                        </div>
                        {linkedAdps.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 text-[#57534E]">
                              <GitCompare className="h-3 w-3 text-[#14532D]" aria-hidden="true" />
                              Linked ADP:
                            </span>
                            {linkedAdps.map((la) => (
                              <button
                                key={la.id}
                                type="button"
                                onClick={() => onSelectRecord(la)}
                                className="font-mono font-medium text-[#14532D] underline underline-offset-2 hover:text-[#114224] cursor-pointer"
                              >
                                GS {la.gs_no || la.id}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-[#44403C]">
                        <div>{item.department}</div>
                        <div className="mt-0.5 text-[#78716C]">{item.area}</div>
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-3.5 align-top font-mono text-xs text-[#44403C] whitespace-nowrap tabular-nums"
                      >
                        {formatPublishedDate(item.published_date)}
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-3.5 align-top text-right font-mono text-xs font-medium text-[#1C1917] whitespace-nowrap tabular-nums"
                        title={
                          item.amount_pkr > 0
                            ? formatPkrExact(item.amount_pkr)
                            : formatTenderAmount(
                                item.amount_pkr,
                                item.bid_summary?.procedure,
                                lang,
                              )
                        }
                      >
                        {formatTenderAmount(
                          item.amount_pkr,
                          item.bid_summary?.procedure,
                          lang,
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${getStatusTextColor(item.status)}`}
                        >
                          {UI_COPY[lang].statuses[item.status]}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => onSelectRecord(item)}
                            className="font-medium text-[#57534E] hover:text-[#1C1917] hover:underline cursor-pointer"
                          >
                            Notes
                          </button>
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
                            aria-label={`Open source portal for ${item.title}`}
                          >
                            <span>Portal</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-[#E5E2DC] md:hidden">
            {visibleRows.map((item) => (
              <div key={item.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-mono text-[11px] text-[#78716C]">
                    {item.id}
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${getStatusTextColor(item.status)}`}
                  >
                    {UI_COPY[lang].statuses[item.status]}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord(item)}
                  className="block text-left text-sm font-medium leading-snug text-[#1C1917] hover:text-[#14532D]"
                >
                  {item.title}
                </button>

                <p className="text-xs text-[#57534E]">{item.department}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFEA] pt-2 text-xs">
                  <div
                    dir="ltr"
                    className="flex items-center gap-2 font-mono text-[#44403C] tabular-nums"
                  >
                    <span className="font-medium text-[#1C1917]">
                      {formatTenderAmount(
                        item.amount_pkr,
                        item.bid_summary?.procedure,
                        lang,
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPublishedDate(item.published_date)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(item)}
                      className="min-h-[36px] font-medium text-[#57534E] underline-offset-2 hover:underline"
                    >
                      Details
                    </button>
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[#14532D] hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {sorted.length > TENDER_PAGE_SIZE && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3 text-xs sm:px-6">
              <span dir="ltr" className="font-mono text-[#57534E] tabular-nums">
                {showAll
                  ? `Showing all ${sorted.length} tenders`
                  : `Showing ${(page - 1) * TENDER_PAGE_SIZE + 1}–${Math.min(
                      page * TENDER_PAGE_SIZE,
                      sorted.length,
                    )} of ${sorted.length} tenders`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {!showAll && (
                  <>
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded border border-[#D6D3CD] bg-white px-3 py-1 font-medium text-[#1C1917] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span dir="ltr" className="font-mono text-[#57534E] tabular-nums">
                      {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="min-h-[36px] rounded border border-[#D6D3CD] bg-white px-3 py-1 font-medium text-[#1C1917] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="min-h-[36px] rounded border border-[#D6D3CD] bg-white px-3 py-1 font-medium text-[#14532D] hover:bg-[#F0EEE9] cursor-pointer"
                >
                  {showAll
                    ? `Paginate (${TENDER_PAGE_SIZE}/page)`
                    : `Show all (${sorted.length})`}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
