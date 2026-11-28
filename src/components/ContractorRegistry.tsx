import { Fragment, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Search } from 'lucide-react';
import { Lang } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import { formatPkrCompact, formatPublishedDate } from '../utils/formatters';

const CONTRACTOR_PAGE_SIZE = 12;

interface ContractorRegistryProps {
  records: PublicMoneyRecord[];
  onSelectRecord: (record: PublicMoneyRecord) => void;
  lang: Lang;
}

interface ContractorTenderEntry {
  record: PublicMoneyRecord;
  bidPkr: number | null;
  rank: string;
  isLowest: boolean;
  isDisqualified: boolean;
}

interface ContractorSummary {
  key: string;
  displayName: string;
  tendersCount: number;
  lowestCount: number;
  runnerUpCount: number;
  disqualifiedCount: number;
  totalLowestPkr: number;
  departments: string[];
  entries: ContractorTenderEntry[];
}

function normalizeFirmKey(raw: string): { key: string; cleanName: string } {
  const withoutParensNote = raw
    .replace(
      /\((Awarded|Initial Financial Bid|Not quoted|No bid|Disqualified|Lot\s*[IVX0-9]+|Financial bid)[^)]*\)/gi,
      '',
    )
    .trim();
  const cleanName = withoutParensNote.replace(/\s+/g, ' ').trim();
  const lower = cleanName.toLowerCase();
  if (lower.includes('cmpak') || lower.includes('cm pak') || lower.includes('zong')) {
    return { key: 'cmpak zong', cleanName: 'M/s CMPAK (Zong)' };
  }
  if (lower.includes('pmcl') || lower.includes('pakistan mobile corporation') || lower.includes('jazz')) {
    return { key: 'pmcl jazz', cleanName: 'M/s PMCL (Jazz)' };
  }
  if (lower.includes('ptml') || lower.includes('pak telecom mobile') || lower.includes('ufone')) {
    return { key: 'ptml ufone', cleanName: 'M/s PTML (Ufone)' };
  }
  if (lower.includes('ptcl') || lower.includes('pakistan telecommunication')) {
    return { key: 'ptcl', cleanName: 'M/s PTCL' };
  }
  if (lower.includes('dawood') || lower.includes('daood')) {
    return { key: 'dawood sons', cleanName: 'M/s Dawood & Sons' };
  }
  if (lower.includes('marjaan') || lower.includes('marjan')) {
    return { key: 'marjan international', cleanName: 'M/s Marjan International' };
  }
  if (lower.includes('khuram') || lower.includes('khurram')) {
    return { key: 'khurram enterprises', cleanName: 'M/s Khurram Enterprises' };
  }
  if (lower.includes('sahab gee') || lower.includes('sahab jee')) {
    return { key: 'sahab gee enterprises', cleanName: 'M/s Sahab Gee Enterprises' };
  }
  const key = lower
    .replace(/^m\/s\.?\s+/i, '')
    .replace(/\(?\s*pvt\.?\s*\)?/gi, 'pvt')
    .replace(/\blimited\b/gi, 'ltd')
    .replace(/\bcompany\b/gi, 'co')
    .replace(/\band\b/g, ' ')
    .replace(/\bpvt\b|\bltd\b|\bco\b/g, ' ')
    .replace(/\benterprises?\b/g, 'enterprise')
    .replace(/\bservices?\b/g, 'service')
    .replace(/\bsolutions?\b/g, 'solution')
    .replace(/\btraders?\b/g, 'trader')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return { key, cleanName };
}

function isLowestRank(rank: string): boolean {
  const r = rank.toLowerCase();
  return (
    r.includes('1st') ||
    r.includes('lowest') ||
    r.includes('final contract') ||
    r.includes('awarded')
  );
}

export function ContractorRegistry({
  records,
  onSelectRecord,
  lang,
}: ContractorRegistryProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'winners' | 'repeat'>('all');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);

  const registry = useMemo(() => {
    const map = new Map<
      string,
      {
        displayName: string;
        seenTenderIds: Set<string>;
        deptSet: Set<string>;
        entries: ContractorTenderEntry[];
      }
    >();

    const tenders = records.filter((r) => r.type === 'tender' && r.bid_summary);

    for (const rec of tenders) {
      const bs = rec.bid_summary!;
      // Group bids inside the same tender first so Initial vs Discounted doesn't double-count a single tender
      const seenInThisTender = new Set<string>();

      for (const bid of bs.bids) {
        const { key, cleanName } = normalizeFirmKey(bid.bidder);
        if (!key) continue;

        const existing = map.get(key) ?? {
          displayName: cleanName,
          seenTenderIds: new Set<string>(),
          deptSet: new Set<string>(),
          entries: [],
        };
        existing.deptSet.add(rec.department);

        if (seenInThisTender.has(key)) {
          // Prefer Final Contract / lowest bid row if a firm had Initial + Discounted entries
          const prevIdx = existing.entries.findIndex((e) => e.record.id === rec.id);
          if (prevIdx >= 0 && isLowestRank(bid.rank)) {
            existing.entries[prevIdx] = {
              record: rec,
              bidPkr: bid.amount_pkr > 0 ? bid.amount_pkr : null,
              rank: bid.rank,
              isLowest: true,
              isDisqualified: false,
            };
          }
          map.set(key, existing);
          continue;
        }

        seenInThisTender.add(key);
        existing.seenTenderIds.add(rec.id);
        existing.entries.push({
          record: rec,
          bidPkr: bid.amount_pkr > 0 ? bid.amount_pkr : null,
          rank: bid.rank,
          isLowest: isLowestRank(bid.rank),
          isDisqualified: false,
        });
        map.set(key, existing);
      }

      for (const disq of bs.disqualified_bidders ?? []) {
        const { key, cleanName } = normalizeFirmKey(disq);
        if (!key || seenInThisTender.has(key)) continue;

        const existing = map.get(key) ?? {
          displayName: cleanName,
          seenTenderIds: new Set<string>(),
          deptSet: new Set<string>(),
          entries: [],
        };
        existing.deptSet.add(rec.department);
        seenInThisTender.add(key);
        existing.seenTenderIds.add(rec.id);
        existing.entries.push({
          record: rec,
          bidPkr: null,
          rank: 'Technically Disqualified / Non-Responsive',
          isLowest: false,
          isDisqualified: true,
        });
        map.set(key, existing);
      }
    }

    const list: ContractorSummary[] = [];
    for (const [key, v] of map.entries()) {
      const lowestCount = v.entries.filter((e) => e.isLowest).length;
      const disqualifiedCount = v.entries.filter((e) => e.isDisqualified).length;
      const runnerUpCount = Math.max(
        0,
        v.entries.length - lowestCount - disqualifiedCount,
      );
      const totalLowestPkr = v.entries.reduce(
        (sum, e) => (e.isLowest && e.bidPkr ? sum + e.bidPkr : sum),
        0,
      );
      list.push({
        key,
        displayName: v.displayName,
        tendersCount: v.entries.length,
        lowestCount,
        runnerUpCount,
        disqualifiedCount,
        totalLowestPkr,
        departments: Array.from(v.deptSet),
        entries: [...v.entries].sort((a, b) =>
          b.record.published_date.localeCompare(a.record.published_date),
        ),
      });
    }

    return list.sort(
      (a, b) =>
        b.lowestCount - a.lowestCount ||
        b.totalLowestPkr - a.totalLowestPkr ||
        b.tendersCount - a.tendersCount ||
        a.displayName.localeCompare(b.displayName),
    );
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registry.filter((c) => {
      if (filterMode === 'winners' && c.lowestCount === 0) return false;
      if (filterMode === 'repeat' && c.tendersCount < 2) return false;
      if (q && !c.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [registry, search, filterMode]);

  useEffect(() => {
    setPage(1);
  }, [filtered.length, search, filterMode]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / CONTRACTOR_PAGE_SIZE),
  );
  const visibleFirms = useMemo(() => {
    if (showAll) return filtered;
    const start = (page - 1) * CONTRACTOR_PAGE_SIZE;
    return filtered.slice(start, start + CONTRACTOR_PAGE_SIZE);
  }, [filtered, page, showAll]);

  const stats = useMemo(() => {
    const repeatCount = registry.filter((c) => c.tendersCount >= 2).length;
    const winnersCount = registry.filter((c) => c.lowestCount >= 1).length;
    const totalEvalPkr = registry.reduce((s, c) => s + c.totalLowestPkr, 0);
    return {
      totalFirms: registry.length,
      repeatCount,
      winnersCount,
      totalEvalPkr,
    };
  }, [registry]);

  if (registry.length === 0) {
    return (
      <section
        id="contractors"
        aria-labelledby="contractors-heading"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="rounded-md border border-[#E5E2DC] bg-white p-6 text-center"
      >
        <h2
          id="contractors-heading"
          className="font-serif text-xl font-semibold text-[#1C1917]"
        >
          {lang === 'ur'
            ? 'سرکاری ٹینڈرز میں شامل کمپنیاں اور ٹھیکیدار'
            : 'Published Contractors & Bidders Across Evaluation Reports'}
        </h2>
        <p className="mt-2 text-sm text-[#57534E]">
          {lang === 'ur'
            ? 'موجودہ فلٹرز کے مطابق کوئی ٹھیکیدار یا بولی دہندہ نہیں ملا۔'
            : 'No evaluated tender bidders match your active filters.'}
        </p>
      </section>
    );
  }

  return (
    <section
      id="contractors"
      aria-labelledby="contractors-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="overflow-hidden rounded-md border border-[#E8E4DC] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 border-b border-[#F1EFEA] pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3
            id="contractors-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {lang === 'ur' ? 'ٹھیکیدار اور بولی دہندگان' : 'Contractors & bidders'}
          </h3>
          <p className="mt-0.5 max-w-2xl text-xs text-[#78716C]">
            {lang === 'ur'
              ? 'جائزہ رپورٹس سے: شرکت اور کم ترین اہل بولی۔ کوئی ترجیح نہیں۔'
              : 'From evaluation PDFs: participation and lowest-evaluated outcomes. Not an endorsement.'}
          </p>
        </div>

        <div
          dir="ltr"
          className="grid grid-cols-3 gap-2 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] px-3.5 py-2 text-xs font-mono tabular-nums shrink-0"
        >
          <div>
            <span className="block text-[10px] text-[#78716C]">Firms</span>
            <strong className="text-[#1C1917]">{stats.totalFirms}</strong>
          </div>
          <div>
            <span className="block text-[10px] text-[#78716C]">Repeat (2+)</span>
            <strong className="text-[#14532D]">{stats.repeatCount}</strong>
          </div>
          <div>
            <span className="block text-[10px] text-[#78716C]">Lowest Bids</span>
            <strong className="text-[#1C1917]">
              {formatPkrCompact(stats.totalEvalPkr)}
            </strong>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="no-print mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'ur'
                ? 'کمپنی یا ٹھیکیدار کا نام تلاش کریں...'
                : 'Search bidder or contractor name...'
            }
            aria-label="Search bidder or contractor name"
            className="min-h-[38px] w-full rounded-md border border-[#D6D3CD] bg-[#FAF9F6] pr-3 pl-9 text-xs text-[#1C1917] placeholder:text-[#78716C] focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
        </div>

        <div
          role="group"
          aria-label="Filter contractors"
          className="inline-flex flex-wrap items-center gap-1 self-start rounded-md bg-[#F3F1EC] p-1 sm:self-auto"
        >
          {(
            [
              {
                id: 'all',
                label: lang === 'ur' ? `تمام (${registry.length})` : `All Firms (${registry.length})`,
              },
              {
                id: 'winners',
                label: lang === 'ur' ? `کم ترین بولی (${stats.winnersCount})` : `Lowest Evaluated (${stats.winnersCount})`,
              },
              {
                id: 'repeat',
                label: lang === 'ur' ? `متعدد ٹینڈر (${stats.repeatCount})` : `Multi-Tender Repeat (${stats.repeatCount})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`min-h-[34px] rounded px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contractors Table */}
      <div className="mt-4 overflow-x-auto rounded-md border border-[#E5E2DC]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E2DC] bg-[#FAF9F6] text-[#57534E]">
              <th className="px-4 py-2.5 font-medium">
                {lang === 'ur' ? 'فرم / کمپنی کا نام' : 'Firm / Bidder Name'}
              </th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                {lang === 'ur' ? 'شامل ٹینڈر' : 'Tenders'}
              </th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                {lang === 'ur' ? 'کم ترین / منظور' : '1st Lowest'}
              </th>
              <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                {lang === 'ur' ? 'دیگر / نااہل' : 'Runner-Up / Disq.'}
              </th>
              <th className="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                {lang === 'ur' ? 'کم ترین بولی رقم' : 'Lowest-Eval Total'}
              </th>
              <th className="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                {lang === 'ur' ? 'تفصیل' : 'Contracts'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFEA]">
            {visibleFirms.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#57534E]">
                  {lang === 'ur'
                    ? 'تلاش کے مطابق کوئی کمپنی نہیں ملی۔'
                    : 'No contractors or bidders match your search/filter selection.'}
                </td>
              </tr>
            ) : (
              visibleFirms.map((firm) => {
                const isOpen = expandedKey === firm.key;
                return (
                  <Fragment key={firm.key}>
                  <tr
                    onClick={() =>
                      setExpandedKey(isOpen ? null : firm.key)
                    }
                    className="cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                  >
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-[#1C1917]">
                        {firm.displayName}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#78716C]">
                        {firm.departments
                          .map((d) => d.split(',')[0])
                          .join(' · ')}
                      </span>
                    </td>
                    <td
                      dir="ltr"
                      className="px-3 py-2.5 text-right font-mono text-[#1C1917] tabular-nums"
                    >
                      {firm.tendersCount}
                    </td>
                    <td
                      dir="ltr"
                      className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums ${
                        firm.lowestCount > 0
                          ? 'text-[#14532D]'
                          : 'text-[#78716C]'
                      }`}
                    >
                      {firm.lowestCount}
                    </td>
                    <td
                      dir="ltr"
                      className="px-3 py-2.5 text-right font-mono text-[#57534E] tabular-nums"
                    >
                      {firm.runnerUpCount} / {firm.disqualifiedCount}
                    </td>
                    <td
                      dir="ltr"
                      className="px-4 py-2.5 text-right font-mono font-medium text-[#1C1917] whitespace-nowrap tabular-nums"
                    >
                      {firm.totalLowestPkr > 0
                        ? formatPkrCompact(firm.totalLowestPkr)
                        : 'Item-wise / N/A'}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-medium text-[#14532D]">
                        <span>{isOpen ? 'Hide' : 'Inspect'}</span>
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                    </td>
                  </tr>

                  {isOpen && (
                    <tr className="bg-[#FAF9F6]">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="space-y-2">
                          {firm.entries.map((e) => (
                            <div
                              key={`${firm.key}-${e.record.id}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E5E2DC] bg-white px-3 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    onSelectRecord(e.record);
                                  }}
                                  className="text-left font-medium text-[#1C1917] hover:text-[#14532D] hover:underline cursor-pointer"
                                >
                                  {e.record.title}
                                </button>
                                <p
                                  dir="ltr"
                                  className="mt-0.5 font-mono text-[11px] text-[#78716C]"
                                >
                                  {e.record.id} ·{' '}
                                  {formatPublishedDate(e.record.published_date)}{' '}
                                  · {e.rank}
                                </p>
                              </div>
                              <div
                                dir="ltr"
                                className="flex items-center gap-3 font-mono text-xs shrink-0"
                              >
                                <span
                                  className={
                                    e.isLowest
                                      ? 'font-medium text-[#14532D]'
                                      : e.isDisqualified
                                        ? 'text-[#78350F]'
                                        : 'text-[#57534E]'
                                  }
                                >
                                  {e.bidPkr
                                    ? formatPkrCompact(e.bidPkr)
                                    : e.isDisqualified
                                      ? 'Disqualified'
                                      : 'Item-wise rates'}
                                </span>
                                <a
                                  href={e.record.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(ev) => ev.stopPropagation()}
                                  className="inline-flex items-center gap-1 font-sans font-medium text-[#14532D] hover:underline"
                                >
                                  <span>PDF</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > CONTRACTOR_PAGE_SIZE && (
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] px-4 py-3 text-xs">
          <span dir="ltr" className="font-mono text-[#57534E] tabular-nums">
            {showAll
              ? `Showing all ${filtered.length} firms`
              : `Showing ${(page - 1) * CONTRACTOR_PAGE_SIZE + 1}–${Math.min(
                  page * CONTRACTOR_PAGE_SIZE,
                  filtered.length,
                )} of ${filtered.length} firms`}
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
                ? `Paginate (${CONTRACTOR_PAGE_SIZE}/page)`
                : `Show all (${filtered.length})`}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
