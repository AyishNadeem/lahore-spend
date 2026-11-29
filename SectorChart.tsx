import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord, SectorSummary } from '../types/publicMoney';
import { formatPkrCompact, formatPkrExact } from '../utils/formatters';

interface SectorChartProps {
  records: PublicMoneyRecord[];
  selectedSector: string;
  onSelectSector: (sector: string) => void;
  onJumpToLedger?: () => void;
  lang: Lang;
}

type ChartScope = 'all' | 'tender' | 'scheme';

const ROW_H = 52;
const MARGIN = { top: 4, right: 12, bottom: 4, left: 12 };

export function SectorChart({
  records,
  selectedSector,
  onSelectSector,
  onJumpToLedger,
  lang,
}: SectorChartProps) {
  const [scope, setScope] = useState<ChartScope>('all');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(640);

  const summaries: SectorSummary[] = useMemo(() => {
    const map = new Map<string, SectorSummary>();
    for (const rec of records) {
      if (scope !== 'all' && rec.type !== scope) continue;
      const existing = map.get(rec.sector) ?? {
        sector: rec.sector,
        totalPkr: 0,
        tenderPkr: 0,
        schemePkr: 0,
        count: 0,
      };
      existing.totalPkr += rec.amount_pkr;
      if (rec.type === 'tender') {
        existing.tenderPkr += rec.amount_pkr;
      } else {
        existing.schemePkr += rec.amount_pkr;
      }
      existing.count += 1;
      map.set(rec.sector, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.totalPkr - a.totalPkr);
  }, [records, scope]);

  const maxPkr = useMemo(
    () => Math.max(...summaries.map((s) => s.totalPkr), 1),
    [summaries],
  );

  const totalDisplayed = useMemo(
    () => summaries.reduce((sum, s) => sum + s.totalPkr, 0),
    [summaries],
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setWidth(w);
    });
    ro.observe(el);
    setWidth(el.clientWidth || 640);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const height = Math.max(summaries.length * ROW_H, ROW_H);
    const innerW = Math.max(width - MARGIN.left - MARGIN.right, 120);

    const svg = d3.select(svgEl);
    svg.attr('width', width).attr('height', height).attr('role', 'list');

    let g = svg.select<SVGGElement>('g.chart-root');
    if (g.empty()) {
      g = svg
        .append('g')
        .attr('class', 'chart-root')
        .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);
    } else {
      g.attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);
    }

    const x = d3.scaleLinear().domain([0, maxPkr]).range([0, innerW * 0.55]);

    const rows = g
      .selectAll<SVGGElement, SectorSummary>('g.sector-row')
      .data(summaries, (d) => d.sector);

    // Avoid selection.transition() — d3-transition is not always patched onto
    // namespace imports in the production bundle, which blanked the live site.
    rows.exit().remove();

    const rowsEnter = rows
      .enter()
      .append('g')
      .attr('class', 'sector-row')
      .attr('role', 'listitem')
      .style('opacity', 1)
      .attr('transform', (_, i) => `translate(0,${i * ROW_H})`);

    rowsEnter
      .append('rect')
      .attr('class', 'row-bg')
      .attr('x', 0)
      .attr('y', 2)
      .attr('width', innerW)
      .attr('height', ROW_H - 6)
      .attr('rx', 4);

    rowsEnter
      .append('text')
      .attr('class', 'sector-label')
      .attr('x', 10)
      .attr('y', 18)
      .attr('fill', '#1C1917')
      .attr('font-size', 13)
      .attr('font-weight', 500);

    rowsEnter
      .append('text')
      .attr('class', 'sector-meta')
      .attr('x', innerW - 10)
      .attr('y', 18)
      .attr('text-anchor', 'end')
      .attr('fill', '#57534E')
      .attr('font-size', 11)
      .attr('font-family', 'IBM Plex Mono, ui-monospace, monospace');

    rowsEnter
      .append('rect')
      .attr('class', 'bar-track')
      .attr('x', 10)
      .attr('y', 28)
      .attr('height', 8)
      .attr('rx', 1)
      .attr('fill', '#E7E4DD');

    rowsEnter
      .append('rect')
      .attr('class', 'bar-fill')
      .attr('x', 10)
      .attr('y', 28)
      .attr('height', 8)
      .attr('rx', 1)
      .attr('width', 0);

    // Invisible hit target for keyboard + click
    rowsEnter
      .append('rect')
      .attr('class', 'hit')
      .attr('x', 0)
      .attr('y', 2)
      .attr('height', ROW_H - 6)
      .attr('fill', 'transparent')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .style('cursor', 'pointer');

    const merged = rowsEnter.merge(rows);

    merged
      .style('opacity', 1)
      .attr('transform', (_, i) => `translate(0,${i * ROW_H})`);

    merged
      .select('.row-bg')
      .attr('width', innerW)
      .attr('fill', (d) =>
        selectedSector === d.sector ? 'rgba(20,83,45,0.05)' : '#FAF9F6',
      )
      .attr('stroke', (d) =>
        selectedSector === d.sector ? '#14532D' : 'transparent',
      )
      .attr('stroke-width', 1);

    merged
      .select('.sector-label')
      .text((d) =>
        selectedSector === d.sector
          ? `${d.sector} (${lang === 'ur' ? 'منتخب' : 'Filtered'})`
          : d.sector,
      );

    merged
      .select('.sector-meta')
      .attr('x', innerW - 10)
      .text((d) => {
        const share =
          totalDisplayed > 0
            ? Math.round((d.totalPkr / totalDisplayed) * 100)
            : 0;
        return `${d.count} · ${formatPkrCompact(d.totalPkr)} · ${share}%`;
      });

    merged.select('.bar-track').attr('width', Math.max(innerW - 20, 40));

    merged
      .select('.bar-fill')
      .attr('fill', (d) =>
        selectedSector === d.sector ? '#14532D' : '#2E5A44',
      )
      .attr('width', (d) => Math.max(x(d.totalPkr), 4));

    merged
      .select('.hit')
      .attr('width', innerW)
      .attr(
        'aria-label',
        (d) =>
          `${d.sector}: ${formatPkrExact(d.totalPkr)} (${d.count} records). Click to filter.`,
      )
      .attr('aria-pressed', (d) =>
        selectedSector === d.sector ? 'true' : 'false',
      )
      .on('click', (_event, d) => {
        onSelectSector(selectedSector === d.sector ? 'All' : d.sector);
      })
      .on('keydown', (event, d) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectSector(selectedSector === d.sector ? 'All' : d.sector);
        }
      })
      .on('mouseenter', (event) => {
        const parent = (event.currentTarget as SVGRectElement).parentNode as
          | SVGGElement
          | null;
        if (!parent) return;
        d3.select(parent).select('.bar-fill').attr('fill', '#14532D');
      })
      .on('mouseleave', (event, d) => {
        const parent = (event.currentTarget as SVGRectElement).parentNode as
          | SVGGElement
          | null;
        if (!parent) return;
        d3.select(parent)
          .select('.bar-fill')
          .attr('fill', selectedSector === d.sector ? '#14532D' : '#2E5A44');
      });
  }, [
    summaries,
    maxPkr,
    totalDisplayed,
    selectedSector,
    onSelectSector,
    width,
    lang,
  ]);

  return (
    <section
      id="sector-breakdown"
      aria-labelledby="sector-chart-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="sector-chart-heading"
            className={`text-sm font-semibold text-[#1C1917] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {UI_COPY[lang].sectorHeading}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C]">
            <span dir="ltr" className="font-mono font-medium text-[#44403C] tabular-nums">
              {formatPkrCompact(totalDisplayed)}
            </span>
            {lang === 'ur' ? ' · شعبہ کلک کر کے فلٹر کریں' : ' · click a sector to filter'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter chart by record type"
          className="no-print inline-flex items-center gap-1 self-start rounded-md bg-[#F3F1EC] p-1 sm:self-auto"
        >
          {(
            [
              {
                id: 'all',
                label: lang === 'ur' ? 'تمام ریکارڈز' : 'All Records',
              },
              {
                id: 'tender',
                label: lang === 'ur' ? 'صرف ٹینڈرز' : 'Tenders Only',
              },
              {
                id: 'scheme',
                label: lang === 'ur' ? 'ADP منصوبے' : 'ADP Schemes',
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#14532D] ${
                scope === tab.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {summaries.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#57534E]">
          {lang === 'ur'
            ? 'منتخب کردہ فلٹر کے مطابق کوئی ریکارڈ موجود نہیں۔'
            : 'No records match the selected view.'}
        </p>
      ) : (
        <div ref={wrapRef} className="mt-5 w-full overflow-x-auto">
          <svg ref={svgRef} className="block max-w-full" aria-label="Spending by sector" />
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A29E]">
        <span>
          {lang === 'ur' ? 'ماخذ: سرکاری نوٹس و ADP کتاب' : 'Source: agency notices & ADP book'}
        </span>
        {selectedSector !== 'All' && (
          <div className="flex flex-wrap items-center gap-3">
            {onJumpToLedger && (
              <button
                type="button"
                onClick={onJumpToLedger}
                className="font-medium text-[#14532D] hover:underline cursor-pointer"
              >
                {lang === 'ur' ? 'متعلقہ ریکارڈز دیکھیں ↓' : 'View matching rows ↓'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectSector('All')}
              className="font-medium text-[#57534E] hover:text-[#1C1917] hover:underline cursor-pointer"
            >
              {lang === 'ur'
                ? `شعبہ فلٹر صاف کریں (${selectedSector})`
                : `Clear sector filter (${selectedSector})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
