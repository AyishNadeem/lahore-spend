import { useMemo, useState } from 'react';
import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import {
  formatPkrCompact,
  formatPkrSignedCompact,
} from '../utils/formatters';

interface InsightsPanelProps {
  records: PublicMoneyRecord[];
  onSelectRecord: (record: PublicMoneyRecord) => void;
  selectedYoyFilter: string;
  onSelectYoyFilter: (tag: string) => void;
  onJumpToSchemes?: () => void;
  lang: Lang;
}

type InsightTab = 'yoy' | 'concentration' | 'bids' | 'timeline' | 'disclosure';

export function InsightsPanel({
  records,
  onSelectRecord,
  selectedYoyFilter,
  onSelectYoyFilter,
  onJumpToSchemes,
  lang,
}: InsightsPanelProps) {
  const [activeTab, setActiveTab] = useState<InsightTab>('yoy');
  const [showAllBids, setShowAllBids] = useState<boolean>(false);

  const schemes = useMemo(
    () => records.filter((r) => r.type === 'scheme'),
    [records],
  );
  const tenders = useMemo(
    () => records.filter((r) => r.type === 'tender'),
    [records],
  );

  // 1. YoY Diff breakdown
  const yoyCounts = useMemo(() => {
    const counts = {
      'Cost Revised': 0,
      'Expenditure Increased': 0,
      'New in FY 2026–27': 0,
      'No Expenditure Delta': 0,
    };
    for (const s of schemes) {
      const tag = s.yoy?.diff_tag;
      if (tag && tag in counts) {
        counts[tag as keyof typeof counts] += 1;
      }
    }
    return counts;
  }, [schemes]);

  const yoyHighlightRows = useMemo(() => {
    const tag =
      selectedYoyFilter !== 'All' ? selectedYoyFilter : 'Cost Revised';
    const matching = schemes.filter((s) => s.yoy?.diff_tag === tag);
    if (tag === 'Cost Revised') {
      return [...matching]
        .sort(
          (a, b) =>
            Math.abs(b.yoy?.cost_delta_pkr ?? 0) -
            Math.abs(a.yoy?.cost_delta_pkr ?? 0),
        )
        .slice(0, 6);
    }
    if (tag === 'Expenditure Increased') {
      return [...matching]
        .sort(
          (a, b) =>
            (b.yoy?.spent_delta_pkr ?? 0) - (a.yoy?.spent_delta_pkr ?? 0),
        )
        .slice(0, 6);
    }
    return [...matching]
      .sort((a, b) => b.amount_pkr - a.amount_pkr)
      .slice(0, 6);
  }, [schemes, selectedYoyFilter]);

  // 2. Bid Spread & Estimate-vs-Award items (only items with numeric bid or estimate amounts)
  const bidItems = useMemo(
    () =>
      tenders
        .filter(
          (t) =>
            (t.bid_summary?.bids &&
              t.bid_summary.bids.some((b) => b.amount_pkr > 0)) ||
            (t.bid_summary?.estimate_pkr && t.bid_summary.estimate_pkr > 0),
        )
        .sort((a, b) => {
          const aSpread = (a.bid_summary?.bids.length ?? 0) > 1 ? 1 : 0;
          const bSpread = (b.bid_summary?.bids.length ?? 0) > 1 ? 1 : 0;
          return bSpread - aSpread || b.amount_pkr - a.amount_pkr;
        }),
    [tenders],
  );

  const visibleBidItems = useMemo(
    () => (showAllBids ? bidItems : bidItems.slice(0, 8)),
    [bidItems, showAllBids],
  );

  // 3. Project Age & Timeline cohorts
  const timelineCohorts = useMemo(() => {
    const buckets: Array<{
      id: string;
      label: string;
      items: PublicMoneyRecord[];
    }> = [
      { id: 'legacy', label: '2014–2019 (Legacy)', items: [] },
      { id: '2020-2022', label: '2020–2022', items: [] },
      { id: '2023', label: '2023', items: [] },
      { id: '2024', label: '2024', items: [] },
      { id: '2025', label: '2025', items: [] },
      { id: '2026', label: '2026 (Approved)', items: [] },
      { id: 'unapproved', label: 'Un-Approved (2026 Book)', items: [] },
    ];
    for (const s of schemes) {
      if (s.approval_status === 'Un-Approved') {
        buckets[6].items.push(s);
        continue;
      }
      const yr = Number((s.published_date || '').slice(0, 4));
      if (!Number.isFinite(yr) || yr === 0) buckets[6].items.push(s);
      else if (yr <= 2019) buckets[0].items.push(s);
      else if (yr <= 2022) buckets[1].items.push(s);
      else if (yr === 2023) buckets[2].items.push(s);
      else if (yr === 2024) buckets[3].items.push(s);
      else if (yr === 2025) buckets[4].items.push(s);
      else buckets[5].items.push(s);
    }
    return buckets.map((b) => {
      const budget = b.items.reduce((sum, r) => sum + r.amount_pkr, 0);
      const totalCost = b.items.reduce(
        (sum, r) => sum + (r.total_cost_pkr ?? 0),
        0,
      );
      const spent = b.items.reduce((sum, r) => sum + (r.spent_pkr ?? 0), 0);
      const pctSpent =
        totalCost > 0 ? Math.round((spent / totalCost) * 100) : 0;
      const sampleTop = [...b.items].sort(
        (a, c) => (c.total_cost_pkr ?? c.amount_pkr) - (a.total_cost_pkr ?? a.amount_pkr),
      )[0];
      return {
        ...b,
        count: b.items.length,
        budget,
        totalCost,
        pctSpent,
        sampleTop,
      };
    });
  }, [schemes]);

  const maxCohortCount = Math.max(
    ...timelineCohorts.map((c) => c.count),
    1,
  );

  // 4. Factual Disclosure Completeness by Agency Group
  const disclosureRows = useMemo(() => {
    const groupAgency = (rec: PublicMoneyRecord) => {
      if (rec.type === 'scheme') return 'Punjab ADP Departments (P&D Book)';
      if (rec.department.includes('PSCA')) return 'Punjab Safe Cities Authority (PSCA)';
      if (rec.department.includes('LDA')) return 'Lahore Development Authority (LDA)';
      if (rec.department.includes('WASA')) return 'WASA Lahore (e-PADS)';
      if (rec.department.includes('LWMC')) return 'Lahore Waste Management Co. (LWMC)';
      if (rec.department.includes('IDAP')) return 'Infrastructure Dev. Authority (IDAP)';
      return rec.department;
    };

    const map = new Map<
      string,
      {
        agency: string;
        total: number;
        withAmount: number;
        withAwardOrProgress: number;
        withLocality: number;
        withPdf: number;
      }
    >();

    for (const r of records) {
      const key = groupAgency(r);
      const entry = map.get(key) ?? {
        agency: key,
        total: 0,
        withAmount: 0,
        withAwardOrProgress: 0,
        withLocality: 0,
        withPdf: 0,
      };
      entry.total += 1;
      if (r.amount_pkr > 0 || (r.total_cost_pkr ?? 0) > 0) {
        entry.withAmount += 1;
      }
      if (r.type === 'tender') {
        if (r.status === 'Awarded' || (r.bid_summary?.bids.length ?? 0) > 0) {
          entry.withAwardOrProgress += 1;
        }
      } else if (r.progress !== 'Not published') {
        entry.withAwardOrProgress += 1;
      }
      if (r.tehsil && r.tehsil !== 'Lahore District-Wide') {
        entry.withLocality += 1;
      }
      if (r.disclosure?.has_primary_pdf ?? r.source_url.endsWith('.pdf')) {
        entry.withPdf += 1;
      }
      map.set(key, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [records]);

  // 5. Top 10 Fiscal Concentration
  const concentrationData = useMemo(() => {
    const sorted = [...schemes].sort((a, b) => b.amount_pkr - a.amount_pkr);
    const totalFyBudget = sorted.reduce((s, r) => s + r.amount_pkr, 0);
    const top10 = sorted.slice(0, 10);
    const top10Sum = top10.reduce((s, r) => s + r.amount_pkr, 0);
    const top10SharePct =
      totalFyBudget > 0 ? Math.round((top10Sum / totalFyBudget) * 100) : 0;
    const maxBudget = Math.max(top10[0]?.amount_pkr ?? 1, 1);
    return {
      top10,
      top10Sum,
      totalFyBudget,
      top10SharePct,
      restCount: Math.max(0, sorted.length - 10),
      restSum: Math.max(0, totalFyBudget - top10Sum),
      maxBudget,
    };
  }, [schemes]);

  const tabs: Array<{ id: InsightTab; labelEn: string; labelUr: string }> = [
    { id: 'yoy', labelEn: 'YoY ADP Diff', labelUr: 'سالانہ ADP فرق' },
    { id: 'concentration', labelEn: 'Top 10 Concentration', labelUr: 'بڑے 10 منصوبے' },
    { id: 'bids', labelEn: 'Bid Spread', labelUr: 'بولیوں کا موازنہ' },
    { id: 'timeline', labelEn: 'Project Age', labelUr: 'منصوبوں کی عمر' },
    { id: 'disclosure', labelEn: 'Disclosure & Scope', labelUr: 'شفافیت و دائرہ کار' },
  ];

  return (
    <section
      id="insights"
      aria-labelledby="insights-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3
            id="insights-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {UI_COPY[lang].insightsHeading}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {lang === 'ur'
              ? 'YoY لاگت، بولی فرق، مدت، شفافیت'
              : 'YoY cost, bid spread, age, disclosure'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Visual insights views"
          className="no-print inline-flex flex-wrap items-center gap-0.5 self-start rounded-md bg-[#EDEAE3] p-1 lg:self-auto"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {lang === 'ur' ? tab.labelUr : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Year-over-Year ADP Diff */}
      {activeTab === 'yoy' && (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                {
                  tag: 'Cost Revised',
                  labelEn: 'Cost Revised YoY',
                  labelUr: 'لاگت میں نظرثانی',
                  desc: 'Total Est. Cost changed from FY 2025–26',
                },
                {
                  tag: 'Expenditure Increased',
                  labelEn: 'Expenditure Increased',
                  labelUr: 'خرچ میں اضافہ',
                  desc: 'Accumulated spending grew YoY',
                },
                {
                  tag: 'New in FY 2026–27',
                  labelEn: 'New in FY 2026–27',
                  labelUr: 'نئے منصوبے 27-2026',
                  desc: 'Not present in FY 2025–26 ADP Book',
                },
                {
                  tag: 'No Expenditure Delta',
                  labelEn: 'Zero Spend Delta',
                  labelUr: 'خرچ میں کوئی تبدیلی نہیں',
                  desc: 'Budgeted in 25–26, same cumulative spend',
                },
              ] as const
            ).map((item) => {
              const count = yoyCounts[item.tag];
              const isSelected = selectedYoyFilter === item.tag;
              return (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() =>
                    onSelectYoyFilter(isSelected ? 'All' : item.tag)
                  }
                  className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#14532D] bg-[#14532D]/[0.05]'
                      : 'border-[#E5E2DC] bg-[#FAF9F6] hover:border-[#D6D3CD]'
                  }`}
                >
                  <p className="text-xs font-medium text-[#57534E]">
                    {lang === 'ur' ? item.labelUr : item.labelEn}
                  </p>
                  <p
                    dir="ltr"
                    className={`mt-1 font-mono text-xl font-semibold text-[#1C1917] tabular-nums ${
                      lang === 'ur' ? 'text-right' : ''
                    }`}
                  >
                    {count}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#78716C]">
                    {item.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#1C1917]">
                {selectedYoyFilter === 'All'
                  ? 'Largest Year-over-Year Cost Revisions (FY 2025–26 → FY 2026–27)'
                  : `Top Schemes: ${selectedYoyFilter}`}
              </h3>
              {selectedYoyFilter !== 'All' && (
                <div className="flex flex-wrap items-center gap-3">
                  {onJumpToSchemes && (
                    <button
                      type="button"
                      onClick={onJumpToSchemes}
                      className="text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
                    >
                      {lang === 'ur' ? 'متعلقہ اسکیمیں دیکھیں ↓' : 'View matching schemes ↓'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectYoyFilter('All')}
                    className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:underline cursor-pointer"
                  >
                    Clear YoY table filter
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-md border border-[#E5E2DC]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E2DC] bg-[#FAF9F6] text-[#57534E]">
                    <th className="px-4 py-2.5 font-medium">Scheme</th>
                    <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                      FY 25–26 Est. Cost
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                      FY 26–27 Est. Cost
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                      Est. Cost Delta
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                      YoY Spend Delta
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA]">
                  {yoyHighlightRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onSelectRecord(row)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                    >
                      <td className="max-w-md px-4 py-2.5">
                        <span className="font-medium text-[#1C1917] hover:text-[#14532D] hover:underline">
                          {row.title}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#78716C]">
                          GS {row.gs_no}
                        </span>
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono text-[#57534E] whitespace-nowrap tabular-nums"
                      >
                        {row.yoy?.prev_est_cost_pkr != null
                          ? formatPkrCompact(row.yoy.prev_est_cost_pkr)
                          : 'Not in 25–26'}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono font-medium text-[#1C1917] whitespace-nowrap tabular-nums"
                      >
                        {formatPkrCompact(row.total_cost_pkr ?? 0)}
                      </td>
                      <td
                        dir="ltr"
                        className={`px-3 py-2.5 text-right font-mono whitespace-nowrap tabular-nums ${
                          (row.yoy?.cost_delta_pkr ?? 0) > 0
                            ? 'font-medium text-[#78350F]'
                            : 'text-[#57534E]'
                        }`}
                      >
                        {row.yoy?.cost_delta_pkr != null
                          ? formatPkrSignedCompact(row.yoy.cost_delta_pkr)
                          : '—'}
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-2.5 text-right font-mono text-[#14532D] whitespace-nowrap tabular-nums"
                      >
                        {row.yoy?.spent_delta_pkr != null
                          ? formatPkrSignedCompact(row.yoy.spent_delta_pkr)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Bid Spread & Estimate-vs-Award Dumbbell Chart */}
      {activeTab === 'bids' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
            <span>
              {lang === 'ur'
                ? 'منظور شدہ بولیوں اور سرکاری تخمینے کا موازنہ (PSCA، LDA، WASA)'
                : 'Published financial bids & agency estimates across Lahore procurement documents.'}
            </span>
            <div className="flex flex-wrap items-center gap-4 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#14532D]" />
                Awarded / Lowest Bid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#1E3A8A] bg-white" />
                Agency Estimate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#B45309]" />
                Higher / Runner-up Bid
              </span>
            </div>
          </div>

          {visibleBidItems.length === 0 ? (
            <p className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-6 text-center text-xs text-[#57534E]">
              {lang === 'ur'
                ? 'موجودہ فلٹرز کے مطابق کوئی بولی کا ریکارڈ دستیاب نہیں۔'
                : 'No tenders with published bid spreads match your active filters.'}
            </p>
          ) : (
          <div className="space-y-3">
            {visibleBidItems.map((tender) => {
              const bs = tender.bid_summary!;
              const numericBids = bs.bids.filter((b) => b.amount_pkr > 0);
              const allValues = [
                ...(bs.estimate_pkr ? [bs.estimate_pkr] : []),
                ...numericBids.map((b) => b.amount_pkr),
              ];
              const localMax = Math.max(...allValues, 1);
              const localMin = Math.min(...allValues);
              const minScale = bs.bids.length > 1 ? localMin * 0.65 : 0;
              const span = Math.max(localMax - minScale, 1);

              const pct = (val: number) =>
                Math.min(96, Math.max(4, ((val - minScale) / span) * 88 + 4));

              return (
                <div
                  key={tender.id}
                  onClick={() => onSelectRecord(tender)}
                  className="cursor-pointer rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4 transition-colors hover:border-[#D6D3CD] hover:bg-[#F5F3EE]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-sm font-medium text-[#1C1917]">
                        {tender.title}
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-[#78716C]">
                        {tender.id} · {bs.procedure}
                      </span>
                    </div>
                    <span
                      dir="ltr"
                      className="font-mono text-xs font-medium text-[#14532D] tabular-nums"
                    >
                      {bs.awarded_pkr
                        ? `Evaluated / Awarded: ${formatPkrCompact(bs.awarded_pkr)}`
                        : `Estimate: ${formatPkrCompact(bs.estimate_pkr ?? 0)}`}
                    </span>
                  </div>

                  {/* Horizontal Dumbbell Scale */}
                  <div className="relative mt-3 h-7 w-full rounded bg-white px-2 border border-[#E5E2DC]">
                    <div className="absolute top-1/2 right-3 left-3 h-0.5 -translate-y-1/2 bg-[#E5E2DC]" />

                    {allValues.length > 1 && (
                      <div
                        className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#14532D]/25"
                        style={{
                          left: `${pct(Math.min(...allValues))}%`,
                          width: `${Math.max(
                            2,
                            pct(Math.max(...allValues)) -
                              pct(Math.min(...allValues)),
                          )}%`,
                        }}
                      />
                    )}

                    {bs.estimate_pkr && (
                      <div
                        title={`Agency Estimate: ${formatPkrCompact(bs.estimate_pkr)}`}
                        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1E3A8A] bg-white"
                        style={{ left: `${pct(bs.estimate_pkr)}%` }}
                      />
                    )}

                    {numericBids.map((b, idx) => {
                      const isWinner =
                        b.rank.toLowerCase().includes('1st') ||
                        b.rank.toLowerCase().includes('lowest') ||
                        b.rank.toLowerCase().includes('final');
                      return (
                        <div
                          key={b.bidder}
                          title={`${b.bidder}: ${formatPkrCompact(b.amount_pkr)} (${b.rank})`}
                          className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${
                            isWinner ? 'bg-[#14532D]' : 'bg-[#B45309]'
                          }`}
                          style={{
                            left: `${pct(b.amount_pkr)}%`,
                            zIndex: idx + 2,
                          }}
                        />
                      );
                    })}
                  </div>

                  {numericBids.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#57534E]">
                      {numericBids.map((b) => (
                        <span key={b.bidder} dir="ltr" className="font-mono">
                          {b.bidder}:{' '}
                          <strong className="text-[#1C1917]">
                            {formatPkrCompact(b.amount_pkr)}
                          </strong>{' '}
                          ({b.rank})
                        </span>
                      ))}
                      {bs.disqualified_bidders &&
                        bs.disqualified_bidders.length > 0 && (
                          <span className="text-[#78350F]">
                            Disqualified: {bs.disqualified_bidders.join(', ')}
                          </span>
                        )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}

          {bidItems.length > 8 && (
            <div className="no-print flex items-center justify-between pt-2 text-xs">
              <span className="font-mono text-[#57534E] tabular-nums">
                Showing {visibleBidItems.length} of {bidItems.length} evaluated tenders
              </span>
              <button
                type="button"
                onClick={() => setShowAllBids((prev) => !prev)}
                className="min-h-[36px] rounded border border-[#D6D3CD] bg-[#FAF9F6] px-3 py-1 font-medium text-[#14532D] hover:bg-[#F0EEE9] cursor-pointer"
              >
                {showAllBids ? 'Show top 8' : `Show all ${bidItems.length}`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Multi-Year Project Age & Timeline */}
      {activeTab === 'timeline' && (
        <div className="mt-5 space-y-3">
          <p className="text-xs text-[#57534E]">
            {lang === 'ur'
              ? `منصوبوں کی منظوری کے سال کے مطابق تقسیم (${schemes.length} اسکیمیں): پرانے جاری منصوبے بمقابلہ نئے 27-2026 منصوبے۔`
              : `Distribution of ${schemes.length} Lahore ADP schemes by official PC-I / Administrative Approval year, alongside financial progress achieved up to June 2026.`}
          </p>

          <div className="space-y-2.5">
            {timelineCohorts.map((cohort) => {
              const barPct = Math.max(
                (cohort.count / maxCohortCount) * 100,
                cohort.count > 0 ? 3 : 0,
              );
              return (
                <div
                  key={cohort.id}
                  className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#1C1917]">
                        {cohort.label}
                      </span>
                      <span className="text-xs text-[#57534E] tabular-nums">
                        {cohort.count} schemes
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className="flex flex-wrap items-baseline gap-3 font-mono text-xs text-[#57534E] tabular-nums"
                    >
                      <span>FY 26–27: {formatPkrCompact(cohort.budget)}</span>
                      <span>·</span>
                      <span>Est. Total: {formatPkrCompact(cohort.totalCost)}</span>
                      <span>·</span>
                      <span className="font-medium text-[#14532D]">
                        {cohort.pctSpent}% spent
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-xs bg-[#E7E4DD]">
                    <div
                      className="h-full bg-[#14532D]"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>

                  {cohort.sampleTop && (
                    <p className="mt-2 text-[11px] text-[#57534E]">
                      Largest in cohort:{' '}
                      <button
                        type="button"
                        onClick={() => onSelectRecord(cohort.sampleTop!)}
                        className="font-medium text-[#14532D] hover:underline cursor-pointer"
                      >
                        {cohort.sampleTop.title}
                      </button>{' '}
                      <span dir="ltr" className="font-mono text-[#78716C]">
                        ({formatPkrCompact(cohort.sampleTop.total_cost_pkr ?? cohort.sampleTop.amount_pkr)} total)
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

          {/* TAB 1B: Top 10 Fiscal Concentration */}
          {activeTab === 'concentration' && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-3.5">
                  <p className="text-xs font-medium text-[#57534E]">
                    Top 10 schemes share of FY 26–27 budget
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 font-mono text-2xl font-semibold text-[#14532D] tabular-nums"
                  >
                    {concentrationData.top10SharePct}%
                  </p>
                  <p dir="ltr" className="mt-1 font-mono text-[11px] text-[#78716C] tabular-nums">
                    {formatPkrCompact(concentrationData.top10Sum)} of{' '}
                    {formatPkrCompact(concentrationData.totalFyBudget)}
                  </p>
                </div>
                <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-3.5">
                  <p className="text-xs font-medium text-[#57534E]">
                    Remaining {concentrationData.restCount} Lahore schemes
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums"
                  >
                    {100 - concentrationData.top10SharePct}%
                  </p>
                  <p dir="ltr" className="mt-1 font-mono text-[11px] text-[#78716C] tabular-nums">
                    {formatPkrCompact(concentrationData.restSum)} combined
                  </p>
                </div>
                <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-3.5">
                  <p className="text-xs font-medium text-[#57534E]">
                    Largest single FY 26–27 allocation
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums"
                  >
                    {formatPkrCompact(concentrationData.top10[0]?.amount_pkr ?? 0)}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[#78716C]">
                    {concentrationData.top10[0]?.title}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {concentrationData.top10.map((item, idx) => {
                  const pctBar = Math.max(
                    (item.amount_pkr / concentrationData.maxBudget) * 100,
                    2,
                  );
                  const pctShare =
                    concentrationData.totalFyBudget > 0
                      ? ((item.amount_pkr / concentrationData.totalFyBudget) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectRecord(item)}
                      className="block w-full rounded-md border border-transparent bg-[#FAF9F6] px-3.5 py-2.5 text-left transition-colors hover:border-[#D6D3CD] hover:bg-[#F5F3EE] cursor-pointer"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#1C1917]">
                          <span dir="ltr" className="mr-2 font-mono text-[#78716C]">
                            #{idx + 1}
                          </span>
                          {item.title}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-[#14532D] whitespace-nowrap shrink-0 tabular-nums"
                        >
                          {formatPkrCompact(item.amount_pkr)} ({pctShare}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-xs bg-[#E7E4DD]">
                        <div
                          className="h-full bg-[#14532D]"
                          style={{ width: `${pctBar}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Factual Disclosure Completeness by Department */}
      {activeTab === 'disclosure' && (
        <div className="mt-5 space-y-4">
          <p className="text-xs text-[#57534E]">
            {lang === 'ur'
              ? 'ہر سرکاری ادارے کی جانب سے آن لائن فراہم کردہ بنیادی تفصیلات کا حقائق پر مبنی تناسب۔'
              : 'Factual availability of public fields across active records per agency. Lower percentages indicate fields not yet posted online (such as prequalification-stage values or pending bid awards).'}
          </p>

          <div className="overflow-x-auto rounded-md border border-[#E5E2DC]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#FAF9F6] text-[#57534E]">
                  <th className="px-4 py-2.5 font-medium">Department / Source Group</th>
                  <th className="px-3 py-2.5 text-right font-medium">Records</th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    Cost / Budget Disclosed
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    Award / Progress Published
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    Specific Locality Tagged
                  </th>
                  <th className="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                    Direct PDF Link
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {disclosureRows.map((row) => {
                  const pct = (n: number) =>
                    `${Math.round((n / Math.max(row.total, 1)) * 100)}%`;
                  return (
                    <tr key={row.agency} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-2.5 font-medium text-[#1C1917]">
                        {row.agency}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono text-[#57534E] tabular-nums"
                      >
                        {row.total}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono text-[#1C1917] tabular-nums"
                      >
                        {pct(row.withAmount)}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono text-[#1C1917] tabular-nums"
                      >
                        {pct(row.withAwardOrProgress)}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-2.5 text-right font-mono text-[#57534E] tabular-nums"
                      >
                        {pct(row.withLocality)}
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-2.5 text-right font-mono text-[#14532D] tabular-nums"
                      >
                        {pct(row.withPdf)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-md border border-[#E5E2DC] bg-[#FAF9F6] p-4 text-xs leading-relaxed text-[#44403C]">
            <p className="font-semibold text-[#1C1917]">
              Scope &amp; Coverage Caveats (What Is Included vs. Excluded)
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[#57534E]">
              <li>
                <strong>Included:</strong> All {schemes.length} Lahore-exclusive capital schemes from the FY 2026–27 Punjab ADP Book matched against FY 2025–26, plus {tenders.length} verified tenders and stored Final Evaluation PDFs (2023–2026) from PSCA, LDA, WASA, LWMC, and IDAP.
              </li>
              <li>
                <strong>Excluded to prevent inflation:</strong> 70 multi-district or province-wide Punjab ADP schemes (e.g., 36-district school/road bundles that mention Lahore alongside all other districts).
              </li>
              <li>
                <strong>Recurrent context paired above:</strong> Provincial operational spending (salaries, pensions, utilities = PKR 1,962.93B) lives outside ADP construction books and is shown separately in the Recurrent vs. Development context band.
              </li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
