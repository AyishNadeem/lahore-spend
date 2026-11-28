import { useMemo, useState } from 'react';
import { Lang } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import {
  buildTaggingQueue,
  computeTehsilCoverage,
} from '../utils/tehsilCoverage';
import { formatPkrCompact } from '../utils/formatters';

interface TehsilCoveragePanelProps {
  records: PublicMoneyRecord[];
  onSelectRecord?: (record: PublicMoneyRecord) => void;
  lang: Lang;
}

export function TehsilCoveragePanel({
  records,
  onSelectRecord,
  lang,
}: TehsilCoveragePanelProps) {
  const [showQueue, setShowQueue] = useState(false);
  const coverage = useMemo(() => computeTehsilCoverage(records), [records]);
  const queue = useMemo(() => buildTaggingQueue(records, 25), [records]);
  const byId = useMemo(() => {
    const m = new Map<string, PublicMoneyRecord>();
    for (const r of records) m.set(r.id, r);
    return m;
  }, [records]);

  const { all, schemes, tenders } = coverage;

  return (
    <section
      id="tehsil-coverage"
      aria-labelledby="tehsil-coverage-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-4"
    >
      <div className="max-w-2xl">
        <h2
          id="tehsil-coverage-heading"
          className={`font-serif text-2xl font-semibold tracking-tight text-[#1C1917] ${
            lang === 'ur' ? 'font-urdu' : ''
          }`}
        >
          {lang === 'ur' ? 'تحصیل ٹیگ کوریج' : 'Tehsil tagging coverage'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
          {lang === 'ur'
            ? 'نقشہ صرف ان ریکارڈز پر رنگ دکھاتا ہے جن پر تحصیل درج ہے۔ ضلع بھر = ڈیٹا نہیں، صفر نہیں۔'
            : 'The map only colours rows with a named tehsil. District-Wide means no verifiable locality (No data, not zero).'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label={lang === 'ur' ? 'ٹیگ شدہ' : 'Tagged'}
          value={`${all.taggedPct}%`}
          detail={`${all.taggedCount} / ${all.count}`}
        />
        <Stat
          label={lang === 'ur' ? 'ضلع بھر' : 'District-Wide'}
          value={`${all.districtWidePct}%`}
          detail={`${all.districtWideCount} rows`}
        />
        <Stat
          label={lang === 'ur' ? 'غیر ٹیگ PKR' : 'Untagged PKR'}
          value={formatPkrCompact(all.districtWidePkr)}
          detail={`${all.districtWidePkrPct}% of value`}
        />
        <Stat
          label={lang === 'ur' ? 'اسکیمیں / ٹینڈرز' : 'Schemes / tenders'}
          value={`${schemes.taggedPct}% / ${tenders.taggedPct}%`}
          detail={
            lang === 'ur'
              ? `${schemes.districtWideCount} اسکیمیں بغیر تحصیل`
              : `${schemes.districtWideCount} schemes untagged`
          }
        />
      </div>

      <div className="h-2 w-full overflow-hidden rounded-sm bg-[#E7E4DD]">
        <div
          className="h-full bg-[#14532D]"
          style={{ width: `${Math.min(all.taggedPct, 100)}%` }}
          title={`${all.taggedPct}% tagged`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <button
          type="button"
          onClick={() => setShowQueue((v) => !v)}
          className="font-medium text-[#14532D] underline-offset-2 hover:underline cursor-pointer"
        >
          {showQueue
            ? lang === 'ur'
              ? 'قطار چھپائیں'
              : 'Hide tagging queue'
            : lang === 'ur'
              ? `بہتری کی قطار (${queue.length})`
              : `Improve-tagging queue (${queue.length})`}
        </button>
        <span className="text-[#A8A29E]">
          {lang === 'ur'
            ? 'بڑی رقم پہلے، دستی / RTI جائزہ'
            : 'Largest amounts first, for manual / RTI review'}
        </span>
      </div>

      {showQueue && (
        <div className="overflow-hidden rounded-md border border-[#E8E4DC] bg-white">
          <ul className="divide-y divide-[#F1EFEA]">
            {queue.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    const rec = byId.get(item.id);
                    if (rec && onSelectRecord) onSelectRecord(rec);
                  }}
                  className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left text-xs hover:bg-[#FAF9F6] cursor-pointer"
                >
                  <span className="min-w-0">
                    <span className="font-medium text-[#1C1917] line-clamp-1">
                      {item.priority === 'high' && (
                        <span className="me-1.5 text-[#B45309]">●</span>
                      )}
                      {item.gs_no ? `GS ${item.gs_no} · ` : ''}
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-[#78716C] line-clamp-1">
                      {item.sector} · {item.department}
                    </span>
                  </span>
                  <span
                    dir="ltr"
                    className="shrink-0 font-mono text-[#44403C] tabular-nums"
                  >
                    {formatPkrCompact(item.amount_pkr)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-wide text-[#78716C] uppercase">
        {label}
      </p>
      <p dir="ltr" className="mt-1 font-mono text-xl font-medium text-[#1C1917] tabular-nums">
        {value}
      </p>
      <p className="mt-0.5 text-xs text-[#A8A29E]">{detail}</p>
    </div>
  );
}
