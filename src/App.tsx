import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { BudgetContextBand } from './components/BudgetContextBand';
import { ContractorRegistry } from './components/ContractorRegistry';
import { DataNotesFooter } from './components/DataNotesFooter';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { Header } from './components/Header';
import { InsightsPanel } from './components/InsightsPanel';
import { KpiOverview } from './components/KpiOverview';
import { LahoreTehsilMap } from './components/LahoreTehsilMap';
import { RecordDetailModal } from './components/RecordDetailModal';
import { SchemesTable } from './components/SchemesTable';
import { SectorChart } from './components/SectorChart';
import { TehsilCoveragePanel } from './components/TehsilCoveragePanel';
import { TendersTable } from './components/TendersTable';
import { DEFAULT_DATA_PATH, loadPublicMoneyDataset } from './data/dataLoader';
import { BOUNDARY_TEHSIL_NAMES } from './data/tehsilRegistry';
import { VERIFIED_RECORDS } from './data/verifiedData';
import { Lang, UI_COPY } from './i18n/translations';
import { PublicMoneyRecord, RecordStatus } from './types/publicMoney';
import { parsePublicMoneyCsv, toPublicMoneyCsv } from './utils/csvParser';

type LedgerView = 'tenders' | 'schemes' | 'contractors' | 'all';
type ExplorerTab = 'sector' | 'map' | 'analytics';

const YOY_OPTIONS = [
  'Cost Revised',
  'Expenditure Increased',
  'New in FY 2026–27',
  'No Expenditure Delta',
] as const;

function readInitialParam(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const params = new URLSearchParams(window.location.search);
  return params.get(key) || fallback;
}

function matchesSearch(rec: PublicMoneyRecord, q: string): boolean {
  if (!q) return true;
  const bidsText =
    rec.bid_summary?.bids.map((b) => b.bidder).join(' ') ?? '';
  const disqText = rec.bid_summary?.disqualified_bidders?.join(' ') ?? '';
  const haystack = `${rec.id} ${rec.gs_no ?? ''} ${rec.title} ${rec.department} ${rec.sector} ${rec.area} ${rec.tehsil ?? ''} ${rec.corridor ?? ''} ${rec.notes ?? ''} ${bidsText} ${disqText}`.toLowerCase();
  return haystack.includes(q);
}

export default function App() {
  const [records, setRecords] = useState<PublicMoneyRecord[]>(VERIFIED_RECORDS);
  const [sourceLabel, setSourceLabel] = useState<string>(DEFAULT_DATA_PATH);
  const [hasCustomCsv, setHasCustomCsv] = useState<boolean>(false);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Urdu UI paused until copy is complete everywhere; English only for now.
  const lang: Lang = 'en';
  const [searchQuery, setSearchQuery] = useState<string>(() =>
    readInitialParam('q', ''),
  );
  const [selectedSector, setSelectedSector] = useState<string>(() =>
    readInitialParam('sector', 'All'),
  );
  const [selectedStatus, setSelectedStatus] = useState<string>(() =>
    readInitialParam('status', 'All'),
  );
  const [selectedTehsil, setSelectedTehsil] = useState<string>(() =>
    readInitialParam('tehsil', 'All'),
  );
  const [selectedYoyFilter, setSelectedYoyFilter] = useState<string>(() =>
    readInitialParam('yoy', 'All'),
  );
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>(() => {
    const t = readInitialParam('explore', 'sector');
    return t === 'map' || t === 'analytics' || t === 'sector' ? t : 'sector';
  });
  const [activeView, setActiveView] = useState<LedgerView>(() => {
    const v = readInitialParam('view', 'tenders');
    return v === 'tenders' || v === 'schemes' || v === 'contractors' || v === 'all'
      ? v
      : 'tenders';
  });
  const [selectedRecord, setSelectedRecord] =
    useState<PublicMoneyRecord | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    loadPublicMoneyDataset(DEFAULT_DATA_PATH).then((loaded) => {
      if (cancelled) return;
      setRecords(loaded.records);
      setSourceLabel(loaded.sourceLabel);

      const initialRecordId = readInitialParam('record', '');
      if (initialRecordId) {
        const match = loaded.records.find((r) => r.id === initialRecordId);
        if (match) setSelectedRecord(match);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync active filters, tabs & record selection to shareable URL query parameters
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedSector !== 'All') params.set('sector', selectedSector);
    if (selectedStatus !== 'All') params.set('status', selectedStatus);
    if (selectedTehsil !== 'All') params.set('tehsil', selectedTehsil);
    if (selectedYoyFilter !== 'All') params.set('yoy', selectedYoyFilter);
    if (explorerTab !== 'sector') params.set('explore', explorerTab);
    if (activeView !== 'tenders') params.set('view', activeView);
    if (selectedRecord) params.set('record', selectedRecord.id);

    const qs = params.toString();
    const nextUrl = qs
      ? `${window.location.pathname}?${qs}${window.location.hash}`
      : `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [
    searchQuery,
    selectedSector,
    selectedStatus,
    selectedTehsil,
    selectedYoyFilter,
    explorerTab,
    activeView,
    selectedRecord,
  ]);

  const allRecordsById = useMemo(() => {
    const map = new Map<string, PublicMoneyRecord>();
    for (const r of records) map.set(r.id, r);
    return map;
  }, [records]);

  const availableSectors = useMemo(() => {
    const set = new Set(records.map((r) => r.sector));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const availableTehsils = useMemo(() => {
    const order = [...BOUNDARY_TEHSIL_NAMES, 'Lahore District-Wide'];
    const present = new Set(records.map((r) => r.tehsil || 'Lahore District-Wide'));
    return order.filter((t) => present.has(t));
  }, [records]);

  const availableStatuses = useMemo(() => {
    const order: RecordStatus[] = [
      'Advertised',
      'Awarded',
      'Budgeted',
      'Published',
      'Unknown',
    ];
    const present = new Set(records.map((r) => r.status));
    return order.filter((s) => present.has(s));
  }, [records]);

  const filterSlice = useCallback(
    (opts: {
      ignoreSector?: boolean;
      ignoreTehsil?: boolean;
      ignoreYoy?: boolean;
    }) => {
      const q = searchQuery.trim().toLowerCase();
      return records.filter((rec) => {
        if (
          !opts.ignoreSector &&
          selectedSector !== 'All' &&
          rec.sector !== selectedSector
        ) {
          return false;
        }
        if (selectedStatus !== 'All' && rec.status !== selectedStatus) {
          return false;
        }
        if (
          !opts.ignoreTehsil &&
          selectedTehsil !== 'All' &&
          (rec.tehsil || 'Lahore District-Wide') !== selectedTehsil
        ) {
          return false;
        }
        if (!opts.ignoreYoy && selectedYoyFilter !== 'All') {
          if (rec.type !== 'scheme' || rec.yoy?.diff_tag !== selectedYoyFilter) {
            return false;
          }
        }
        if (!matchesSearch(rec, q)) return false;
        return true;
      });
    },
    [
      records,
      searchQuery,
      selectedSector,
      selectedStatus,
      selectedTehsil,
      selectedYoyFilter,
    ],
  );

  const recordsForSectorChart = useMemo(
    () => filterSlice({ ignoreSector: true }),
    [filterSlice],
  );
  const recordsForMap = useMemo(
    () => filterSlice({ ignoreTehsil: true }),
    [filterSlice],
  );
  const recordsForInsights = useMemo(
    () => filterSlice({ ignoreYoy: true }),
    [filterSlice],
  );
  const filteredRecords = useMemo(() => filterSlice({}), [filterSlice]);

  const filteredTenders = useMemo(
    () => filteredRecords.filter((r) => r.type === 'tender'),
    [filteredRecords],
  );

  const filteredSchemes = useMemo(
    () => filteredRecords.filter((r) => r.type === 'scheme'),
    [filteredRecords],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedSector !== 'All' ||
    selectedStatus !== 'All' ||
    selectedTehsil !== 'All' ||
    selectedYoyFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSector('All');
    setSelectedStatus('All');
    setSelectedTehsil('All');
    setSelectedYoyFilter('All');
  };

  const scrollToElement = (id: string) => {
    window.requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (sectionId === 'sector-breakdown') {
      setExplorerTab('sector');
      scrollToElement('visual-explorer');
      return;
    }
    if (sectionId === 'area-map') {
      setExplorerTab('map');
      scrollToElement('visual-explorer');
      return;
    }
    if (sectionId === 'insights') {
      setExplorerTab('analytics');
      scrollToElement('visual-explorer');
      return;
    }
    if (sectionId === 'contractors') {
      setActiveView('contractors');
      scrollToElement('workspace-filters');
      return;
    }
    if (sectionId === 'tenders') {
      setActiveView('tenders');
      scrollToElement('workspace-filters');
      return;
    }
    if (sectionId === 'schemes') {
      setActiveView('schemes');
      scrollToElement('workspace-filters');
      return;
    }
    scrollToElement(sectionId);
  };

  const handleSelectYoyFilter = (tag: string) => {
    setSelectedYoyFilter(tag);
    if (tag !== 'All' && activeView !== 'all') {
      setActiveView('schemes');
    }
  };

  const handleJumpToLedger = (preferredView?: LedgerView) => {
    if (preferredView) {
      setActiveView(preferredView);
    } else if (
      selectedYoyFilter !== 'All' ||
      (filteredTenders.length === 0 && filteredSchemes.length > 0)
    ) {
      setActiveView('schemes');
    } else if (filteredSchemes.length === 0 && filteredTenders.length > 0) {
      setActiveView('tenders');
    }
    scrollToElement('workspace-filters');
  };

  const handleSelectCorridor = (corridorQuery: string) => {
    setSelectedTehsil('All');
    setSearchQuery(corridorQuery);
    scrollToElement('workspace-filters');
  };

  const handleDownloadCsv = () => {
    const csvContent = toPublicMoneyCsv(records);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = hasCustomCsv
      ? 'lahore_public_money_custom.csv'
      : 'lahore_public_money_verified.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = async (file: File) => {
    setCsvError(null);
    try {
      const text = await file.text();
      const parsed = parsePublicMoneyCsv(text);
      if (parsed.length === 0) {
        setCsvError(
          'Could not read any valid rows from that CSV. Check that column headers match the expected schema.',
        );
        return;
      }
      setRecords(parsed);
      setSourceLabel(`Local file: ${file.name}`);
      setHasCustomCsv(true);
      resetFilters();
    } catch {
      setCsvError('Failed to read the selected CSV file.');
    }
  };

  const handleResetDefault = async () => {
    setCsvError(null);
    const loaded = await loadPublicMoneyDataset(DEFAULT_DATA_PATH);
    setRecords(loaded.records);
    setSourceLabel(loaded.sourceLabel);
    setHasCustomCsv(false);
    resetFilters();
  };

  const sampleRowCount = useMemo(
    () => records.filter((r) => r.is_sample).length,
    [records],
  );

  const copy = UI_COPY[lang];

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#1C1917]">
      <Header
        onDownloadCsv={handleDownloadCsv}
        onNavigate={handleNavigateSection}
        onOpenGlossary={() => setGlossaryOpen(true)}
        recordCount={records.length}
        lang={lang}
      />

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
        <section dir={lang === 'ur' ? 'rtl' : 'ltr'} className="max-w-2xl space-y-3">
          <p className="text-xs font-medium tracking-wide text-[#78716C]">
            {copy.kicker}
          </p>
          <h1
            className={`font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-[#1C1917] [text-wrap:balance] sm:text-[2.75rem] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {copy.heroTitle}
          </h1>
          <p className="text-base leading-relaxed text-[#57534E]">{copy.heroLead}</p>
          <div className="rounded-md border border-[#E8E4DC] bg-white/80 px-3.5 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#78716C]">
              {copy.researchQuestionLabel}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#44403C]">
              {copy.researchQuestion}
            </p>
            <a
              href="#methods"
              className="mt-2 inline-block text-xs font-medium text-[#14532D] underline-offset-2 hover:underline"
            >
              {copy.methodsLink}
            </a>
          </div>
          <p
            role="note"
            className="rounded-md border border-[#E8E4DC] bg-white/70 px-3.5 py-2.5 text-xs leading-relaxed text-[#57534E]"
          >
            {copy.disclaimerShort}{' '}
            <a
              href="#data-notes"
              className="font-medium text-[#14532D] underline-offset-2 hover:underline"
            >
              {lang === 'ur' ? 'مکمل وضاحت' : 'Full disclaimer'}
            </a>
          </p>
          <p className="no-print text-xs text-[#A8A29E]">
            {hasCustomCsv
              ? `${records.length} records · ${sourceLabel}`
              : sampleRowCount > 0
                ? lang === 'ur'
                  ? 'نمونہ ریکارڈز موجود'
                  : 'Sample rows present'
                : lang === 'ur'
                  ? `${records.length} مصدقہ ریکارڈز · `
                  : `${records.length} verified records · `}
            {!hasCustomCsv && (
              <a href="#data-notes" className="text-[#57534E] underline-offset-2 hover:underline">
                {lang === 'ur' ? 'مآخذ' : 'sources'}
              </a>
            )}
          </p>
        </section>

        <nav
          aria-label="Quick section jump"
          className="no-print flex items-center gap-1 overflow-x-auto md:hidden"
        >
          {[
            { id: 'overview', label: copy.nav.overview },
            { id: 'visual-explorer', label: copy.nav.explore },
            { id: 'workspace-filters', label: copy.nav.records },
          ].map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNavigateSection(link.id)}
              className="rounded-md px-3 py-2 text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0 hover:bg-white/70 hover:text-[#1C1917] cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* 1. Overview KPIs (dynamically reflects active filters) */}
        <KpiOverview
          records={filteredRecords}
          totalRecordsCount={records.length}
          hasActiveFilters={hasActiveFilters}
          lang={lang}
        />

        <BudgetContextBand records={records} lang={lang} />

        <TehsilCoveragePanel
          records={records}
          onSelectRecord={setSelectedRecord}
          lang={lang}
        />

        <div id="visual-explorer" className="space-y-5">
          <div
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <h2
                className={`font-serif text-2xl font-semibold tracking-tight text-[#1C1917] ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {lang === 'ur' ? 'دریافت کریں' : 'Explore'}
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                {lang === 'ur'
                  ? 'شعبے، نقشہ، یا سالانہ رجحان: ایک وقت میں ایک نظر۔'
                  : 'Sector, map, or year-over-year: one view at a time.'}
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Visual analysis views"
              className="inline-flex items-center gap-0.5 self-start rounded-md bg-[#EDEAE3] p-1"
            >
              {(
                [
                  { id: 'sector', labelEn: 'Sector', labelUr: 'شعبہ' },
                  { id: 'map', labelEn: 'Map', labelUr: 'نقشہ' },
                  { id: 'analytics', labelEn: 'Trends', labelUr: 'رجحان' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={explorerTab === tab.id}
                  onClick={() => setExplorerTab(tab.id)}
                  className={`min-h-[34px] rounded px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    explorerTab === tab.id
                      ? 'bg-white text-[#1C1917]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {lang === 'ur' ? tab.labelUr : tab.labelEn}
                </button>
              ))}
            </div>
          </div>

          {explorerTab === 'sector' && (
            <SectorChart
              records={recordsForSectorChart}
              selectedSector={selectedSector}
              onSelectSector={setSelectedSector}
              onJumpToLedger={() => handleJumpToLedger()}
              lang={lang}
            />
          )}

          {explorerTab === 'map' && (
            <LahoreTehsilMap
              records={recordsForMap}
              allRecordsById={allRecordsById}
              selectedTehsil={selectedTehsil}
              onSelectTehsil={setSelectedTehsil}
              onSelectCorridor={handleSelectCorridor}
              onSelectRecord={setSelectedRecord}
              onJumpToLedger={() => handleJumpToLedger()}
              lang={lang}
            />
          )}

          {explorerTab === 'analytics' && (
            <InsightsPanel
              records={recordsForInsights}
              onSelectRecord={setSelectedRecord}
              selectedYoyFilter={selectedYoyFilter}
              onSelectYoyFilter={handleSelectYoyFilter}
              onJumpToSchemes={() => handleJumpToLedger('schemes')}
              lang={lang}
            />
          )}
        </div>

        <section
          id="workspace-filters"
          aria-label="Filter tenders, schemes, and contractors"
          dir={lang === 'ur' ? 'rtl' : 'ltr'}
          className="no-print space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                className={`font-serif text-2xl font-semibold tracking-tight text-[#1C1917] ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {lang === 'ur' ? 'ریکارڈز' : 'Records'}
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                <span dir="ltr" className="font-mono tabular-nums">
                  {filteredRecords.length}
                </span>
                {lang === 'ur'
                  ? ` / ${records.length} مماثل`
                  : ` of ${records.length} matching`}
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Select ledger view"
              className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-[#EDEAE3] p-1"
            >
              {(
                [
                  {
                    id: 'tenders',
                    label:
                      lang === 'ur'
                        ? `ٹینڈرز (${filteredTenders.length})`
                        : `Tenders (${filteredTenders.length})`,
                  },
                  {
                    id: 'schemes',
                    label:
                      lang === 'ur'
                        ? `اسکیمیں (${filteredSchemes.length})`
                        : `Schemes (${filteredSchemes.length})`,
                  },
                  {
                    id: 'contractors',
                    label: lang === 'ur' ? 'ٹھیکیدار' : 'Firms',
                  },
                  {
                    id: 'all',
                    label: lang === 'ur' ? 'سب' : 'All',
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeView === tab.id}
                  onClick={() => setActiveView(tab.id)}
                  className={`min-h-[34px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeView === tab.id
                      ? 'bg-white text-[#1C1917]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A8A29E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'ur'
                  ? 'تلاش: عنوان، محکمہ، بولی دہندہ، GS…'
                  : 'Search title, department, bidder, GS…'
              }
              aria-label="Search tenders, schemes, and bidders"
              className="min-h-[42px] w-full rounded-md border border-[#E5E2DC] bg-white pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by sector"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="min-h-[36px] rounded-md border border-transparent bg-transparent px-2 text-xs text-[#44403C] hover:bg-white cursor-pointer focus:border-[#D6D3CD] focus:bg-white focus:outline-none"
            >
              <option value="All">
                {lang === 'ur' ? 'تمام شعبے' : 'All sectors'}
              </option>
              {availableSectors.map((sector) => (
                <option key={sector} value={sector}>
                  {sector}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by tehsil"
              value={selectedTehsil}
              onChange={(e) => setSelectedTehsil(e.target.value)}
              className="min-h-[36px] rounded-md border border-transparent bg-transparent px-2 text-xs text-[#44403C] hover:bg-white cursor-pointer focus:border-[#D6D3CD] focus:bg-white focus:outline-none"
            >
              <option value="All">{copy.tehsils.All}</option>
              {availableTehsils.map((t) => (
                <option key={t} value={t}>
                  {copy.tehsils[t] ?? t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="min-h-[36px] rounded-md border border-transparent bg-transparent px-2 text-xs text-[#44403C] hover:bg-white cursor-pointer focus:border-[#D6D3CD] focus:bg-white focus:outline-none"
            >
              <option value="All">
                {lang === 'ur' ? 'تمام حیثیتیں' : 'All statuses'}
              </option>
              {availableStatuses.map((status) => (
                <option key={status} value={status}>
                  {copy.statuses[status]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter ADP schemes by YoY change"
              value={selectedYoyFilter}
              onChange={(e) => handleSelectYoyFilter(e.target.value)}
              className="min-h-[36px] rounded-md border border-transparent bg-transparent px-2 text-xs text-[#44403C] hover:bg-white cursor-pointer focus:border-[#D6D3CD] focus:bg-white focus:outline-none"
            >
              <option value="All">
                {lang === 'ur' ? 'تمام YoY' : 'All YoY'}
              </option>
              {YOY_OPTIONS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-medium text-[#14532D] hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'ur' ? 'صاف کریں' : 'Clear'}</span>
              </button>
            )}
          </div>
        </section>

        {/* Ledger Panels */}
        {(activeView === 'all' || activeView === 'tenders') && (
          <TendersTable
            records={filteredTenders}
            allRecordsById={allRecordsById}
            onSelectRecord={setSelectedRecord}
            onResetFilters={resetFilters}
            hasActiveFilters={hasActiveFilters}
            lang={lang}
          />
        )}

        {(activeView === 'all' || activeView === 'schemes') && (
          <SchemesTable
            records={filteredSchemes}
            allRecordsById={allRecordsById}
            onSelectRecord={setSelectedRecord}
            onResetFilters={resetFilters}
            hasActiveFilters={hasActiveFilters}
            lang={lang}
          />
        )}

        {(activeView === 'all' || activeView === 'contractors') && (
          <ContractorRegistry
            records={filteredTenders}
            onSelectRecord={setSelectedRecord}
            lang={lang}
          />
        )}
      </main>

      {/* Data Notes Footer */}
      <DataNotesFooter
        sourceLabel={sourceLabel}
        recordCount={records.length}
        hasCustomCsv={hasCustomCsv}
        csvError={csvError}
        onUploadCsv={handleUploadCsv}
        onResetDefault={handleResetDefault}
        lang={lang}
      />

      <RecordDetailModal
        record={selectedRecord}
        allRecordsById={allRecordsById}
        onSelectRecord={setSelectedRecord}
        onClose={() => setSelectedRecord(null)}
        lang={lang}
      />

      <GlossaryDrawer
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        lang={lang}
      />
    </div>
  );
}
