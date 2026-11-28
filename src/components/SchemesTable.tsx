import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, ExternalLink, GitCompare } from 'lucide-react';
import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import {
  formatPkrCompact,
  formatPkrExact,
  formatPkrSignedCompact,
} from '../utils/formatters';

interface SchemesTableProps {
  records: PublicMoneyRecord[];
  allRecordsById: Map<string, PublicMoneyRecord>;
  onSelectRecord: (record: PublicMoneyRecord) => void;
  onResetFilters?: () => void;
  hasActiveFilters: boolean;
  lang: Lang;
}

type SortDir = 'asc' | 'desc';
type SortField = 'amount_pkr' | 'total_cost_pkr';
const PAGE_SIZE = 12;

export function SchemesTable({
  records,
  allRecordsById,
  onSelectRecord,
  onResetFilters,
  hasActiveFilters,
  lang,
}: SchemesTableProps) {
  const [sortField, setSortField] = useState<SortField>('amount_pkr');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);

  useEffect(() => {
    setPage(1);
  }, [records.length, sortField, sortDir]);

  const sorted = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const av =
        sortField === 'total_cost_pkr'
          ? a.total_cost_pkr ?? a.amount_pkr
          : a.amount_pkr;
      const bv =
        sortField === 'total_cost_pkr'
          ? b.total_cost_pkr ?? b.amount_pkr
          : b.amount_pkr;
      return sortDir === 'asc' ? av - bv : bv - av;
    });
    return copy;
  }, [records, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const visibleRows = useMemo(() => {
    if (showAll) return sorted;
    const start = (page - 1) * PAGE_SIZE;
    return sorted.slice(start, start + PAGE_SIZE);
  }, [sorted, page, showAll]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const renderLifecycleBar = (item: PublicMoneyRecord) => {
    const total = Math.max(
      item.total_cost_pkr ?? 0,
      (item.spent_pkr ?? 0) + item.amount_pkr,
      1,
    );
    const spent = Math.max(0, item.spent_pkr ?? 0);
    const fyBudget = Math.max(0, item.amount_pkr);
    const spentPct = Math.min(100, (spent / total) * 100);
    const fyPct = Math.min(100 - spentPct, (fyBudget / total) * 100);
    const remPct = Math.max(0, 100 - spentPct - fyPct);
    const remaining = Math.max(0, (item.total_cost_pkr ?? 0) - spent - fyBudget);

    return (
      <div className="mt-2 space-y-1">
        <div
          className="flex h-2 w-full overflow-hidden rounded-xs bg-[#E7E4DD]"
          title={`Spent: ${formatPkrCompact(spent)} | FY 26-27: ${formatPkrCompact(fyBudget)} | Remaining Est.: ${formatPkrCompact(remaining)}`}
        >
          {spentPct > 0 && (
            <div
              className="h-full bg-[#14532D]"
              style={{ width: `${spentPct}%` }}
            />
          )}
          {fyPct > 0 && (
            <div
              className="h-full bg-[#1E3A8A]"
              style={{ width: `${fyPct}%` }}
            />
          )}
          {remPct > 0 && (
            <div
              className="h-full bg-[#E7E4DD]"
              style={{ width: `${remPct}%` }}
            />
          )}
        </div>
        <div
          dir="ltr"
          className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-[#57534E] tabular-nums"
        >
          <span>Spent {formatPkrCompact(spent)}</span>
          <span aria-hidden="true">·</span>
          <span>FY26-27 {formatPkrCompact(fyBudget)}</span>
          <span aria-hidden="true">·</span>
          <span>Est. {formatPkrCompact(item.total_cost_pkr ?? 0)}</span>
        </div>
      </div>
    );
  };

  return (
    <section
      id="schemes"
      aria-labelledby="schemes-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="overflow-hidden rounded-md border border-[#E8E4DC] bg-white"
    >
      <div className="flex flex-col gap-2 border-b border-[#F1EFEA] px-4 py-3 sm:flex-row sm:items-end sm:justify-between sm:px-5">
        <div>
          <h3
            id="schemes-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {UI_COPY[lang].schemesHeading}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {lang === 'ur'
              ? 'FY 2026–27 · پیشرفت بار اور YoY'
              : 'FY 2026–27 · lifecycle bars & YoY'}
          </p>
          <details className="mt-1.5 text-[11px] text-[#78716C]">
            <summary className="cursor-pointer list-none hover:text-[#1C1917] [&::-webkit-details-marker]:hidden">
              {lang === 'ur' ? 'بار کی وضاحت' : 'Bar legend'}
            </summary>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-3 rounded-xs bg-[#14532D]" />
                Spent to June 2026
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-3 rounded-xs bg-[#1E3A8A]" />
                FY 2026–27 Budget
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-3 rounded-xs bg-[#E7E4DD]" />
                Remaining Throw-Forward
              </span>
            </div>
          </details>
        </div>
        <span dir="ltr" className="font-mono text-xs text-[#A8A29E] tabular-nums shrink-0">
          {sorted.length}
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm text-[#57534E]">
            No ADP schemes match your current search or filter settings.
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
          {/* Desktop / Tablet Institutional Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#FAF9F6] text-xs font-medium text-[#57534E]">
                  <th scope="col" className="px-6 py-3">
                    Scheme Name &amp; Lifecycle (Spent / FY 26–27 / Remaining)
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Sector &amp; Area
                  </th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount_pkr')}
                      className="inline-flex items-center justify-end gap-1.5 font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <span>Budgeted (FY 26–27)</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('total_cost_pkr')}
                      className="inline-flex items-center justify-end gap-1.5 font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <span>Total Est. Cost</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">
                    YoY Diff &amp; Progress
                  </th>
                  <th scope="col" className="px-6 py-3 text-right whitespace-nowrap">
                    Source
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {visibleRows.map((item) => {
                  const isUnapproved = item.approval_status === 'Un-Approved';
                  const linkedTenders = (item.linked_ids ?? [])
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
                          {item.gs_no && <span>GS {item.gs_no}</span>}
                          <span aria-hidden="true">·</span>
                          <span>{item.department}</span>
                          {isUnapproved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#78350F]">
                                Un-Approved
                              </span>
                            </>
                          )}
                        </div>
                        {renderLifecycleBar(item)}
                        {linkedTenders.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 text-[#57534E]">
                              <GitCompare className="h-3 w-3 text-[#14532D]" aria-hidden="true" />
                              Linked tender:
                            </span>
                            {linkedTenders.map((lt) => (
                              <button
                                key={lt.id}
                                type="button"
                                onClick={() => onSelectRecord(lt)}
                                className="font-mono font-medium text-[#14532D] underline underline-offset-2 hover:text-[#114224] cursor-pointer"
                              >
                                {lt.id}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-[#44403C]">
                        <div className="font-medium text-[#1C1917]">
                          {item.sector}
                        </div>
                        <div className="mt-0.5 text-[#57534E]">
                          {item.tehsil || item.area}
                        </div>
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-3.5 align-top text-right font-mono text-xs font-medium text-[#1C1917] whitespace-nowrap tabular-nums"
                        title={formatPkrExact(item.amount_pkr)}
                      >
                        {formatPkrCompact(item.amount_pkr)}
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-3.5 align-top text-right font-mono text-xs text-[#44403C] whitespace-nowrap tabular-nums"
                        title={formatPkrExact(item.total_cost_pkr ?? 0)}
                      >
                        {formatPkrCompact(item.total_cost_pkr ?? 0)}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs">
                        {item.yoy?.diff_tag && (
                          <div
                            className={`font-medium ${
                              item.yoy.diff_tag === 'Cost Revised'
                                ? 'text-[#78350F]'
                                : item.yoy.diff_tag === 'Expenditure Increased'
                                  ? 'text-[#14532D]'
                                  : 'text-[#1E3A8A]'
                            }`}
                          >
                            {item.yoy.diff_tag}
                            {item.yoy.cost_delta_pkr != null &&
                              Math.abs(item.yoy.cost_delta_pkr) >= 50000 && (
                                <span dir="ltr" className="ml-1 font-mono text-[11px]">
                                  ({formatPkrSignedCompact(item.yoy.cost_delta_pkr)})
                                </span>
                              )}
                          </div>
                        )}
                        <div className="mt-0.5 text-[11px] text-[#57534E]">
                          {item.progress}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => onSelectRecord(item)}
                            className="font-medium text-[#57534E] hover:text-[#1C1917] hover:underline cursor-pointer"
                          >
                            Details
                          </button>
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
                            aria-label={`Open source PDF for ${item.title}`}
                          >
                            <span>PDF</span>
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

          {/* Mobile Card List */}
          <div className="divide-y divide-[#E5E2DC] md:hidden">
            {visibleRows.map((item) => (
              <div key={item.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#78716C]">
                    {item.gs_no ? `GS ${item.gs_no}` : item.id} · {item.tehsil || item.area}
                  </span>
                  <span className="text-xs text-[#57534E]">{item.sector}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord(item)}
                  className="block text-left text-sm font-medium leading-snug text-[#1C1917] hover:text-[#14532D]"
                >
                  {item.title}
                </button>

                {renderLifecycleBar(item)}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFEA] pt-2 text-xs">
                  <span className="font-medium text-[#14532D]">
                    {item.yoy?.diff_tag || item.progress}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(item)}
                      className="min-h-[36px] font-medium text-[#57534E] hover:underline"
                    >
                      Details
                    </button>
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[#14532D] hover:underline"
                    >
                      <span>PDF</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          {sorted.length > PAGE_SIZE && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3 text-xs sm:px-6">
              <span dir="ltr" className="font-mono text-[#57534E] tabular-nums">
                {showAll
                  ? `Showing all ${sorted.length} schemes`
                  : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                      page * PAGE_SIZE,
                      sorted.length,
                    )} of ${sorted.length} schemes`}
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
                  {showAll ? `Paginate (${PAGE_SIZE}/page)` : `Show all (${sorted.length})`}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
