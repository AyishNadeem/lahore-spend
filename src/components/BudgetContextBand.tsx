import { useMemo } from 'react';
import { Lang } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import { formatPkrCompact } from '../utils/formatters';

interface BudgetContextBandProps {
  records: PublicMoneyRecord[];
  lang: Lang;
}

const PUNJAB_BUDGET_FY26_27 = {
  totalOutlayB: 5903.46,
  currentExpB: 1962.93,
  salariesB: 638.93,
  pensionsB: 500.12,
  otherOperatingB: 823.88,
  adpTotalB: 752.0,
  adpTotalSchemes: 3560,
  provEducationB: 750.0,
  provHealthB: 500.82,
};

export function BudgetContextBand({ records, lang }: BudgetContextBandProps) {
  const lahoreAdpStats = useMemo(() => {
    const schemes = records.filter((r) => r.type === 'scheme');
    const budgetPkr = schemes.reduce((sum, s) => sum + s.amount_pkr, 0);
    const budgetB = budgetPkr / 1_000_000_000;
    const adpSharePct = Math.min(
      100,
      Math.round((budgetB / PUNJAB_BUDGET_FY26_27.adpTotalB) * 100),
    );
    const restAdpB = Math.max(0, PUNJAB_BUDGET_FY26_27.adpTotalB - budgetB);

    const revPlusDevTotal =
      PUNJAB_BUDGET_FY26_27.currentExpB + PUNJAB_BUDGET_FY26_27.adpTotalB;
    const salariesPct =
      (PUNJAB_BUDGET_FY26_27.salariesB / revPlusDevTotal) * 100;
    const pensionsPct =
      (PUNJAB_BUDGET_FY26_27.pensionsB / revPlusDevTotal) * 100;
    const operatingPct =
      (PUNJAB_BUDGET_FY26_27.otherOperatingB / revPlusDevTotal) * 100;
    const lahoreAdpPct = (budgetB / revPlusDevTotal) * 100;
    const otherAdpPct = (restAdpB / revPlusDevTotal) * 100;

    return {
      schemeCount: schemes.length,
      budgetPkr,
      budgetB,
      adpSharePct,
      restAdpB,
      revPlusDevTotal,
      salariesPct,
      pensionsPct,
      operatingPct,
      lahoreAdpPct,
      otherAdpPct,
      ratioCurrentToAdp: (
        PUNJAB_BUDGET_FY26_27.currentExpB / PUNJAB_BUDGET_FY26_27.adpTotalB
      ).toFixed(1),
    };
  }, [records]);

  const per100Rows = [
    {
      labelEn: 'Staff salaries',
      labelUr: 'تنخواہیں',
      amountB: PUNJAB_BUDGET_FY26_27.salariesB,
      pct: lahoreAdpStats.salariesPct,
      color: 'bg-[#78716C]',
    },
    {
      labelEn: 'Pensions',
      labelUr: 'پنشنز',
      amountB: PUNJAB_BUDGET_FY26_27.pensionsB,
      pct: lahoreAdpStats.pensionsPct,
      color: 'bg-[#A8A29E]',
    },
    {
      labelEn: 'Day-to-day operations',
      labelUr: 'روزمرہ اخراجات',
      amountB: PUNJAB_BUDGET_FY26_27.otherOperatingB,
      pct: lahoreAdpStats.operatingPct,
      color: 'bg-[#57534E]',
    },
    {
      labelEn: `Lahore ADP (${lahoreAdpStats.schemeCount})`,
      labelUr: `لاہور ADP (${lahoreAdpStats.schemeCount})`,
      amountB: lahoreAdpStats.budgetB,
      pct: lahoreAdpStats.lahoreAdpPct,
      color: 'bg-[#14532D]',
    },
    {
      labelEn: 'Rest of Punjab ADP',
      labelUr: 'باقی پنجاب ADP',
      amountB: lahoreAdpStats.restAdpB,
      pct: lahoreAdpStats.otherAdpPct,
      color: 'bg-[#1E3A8A]',
    },
  ];

  return (
    <section
      id="budget-context"
      aria-labelledby="budget-context-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-5"
    >
      <div className="max-w-2xl">
        <h2
          id="budget-context-heading"
          className={`font-serif text-2xl font-semibold tracking-tight text-[#1C1917] ${
            lang === 'ur' ? 'font-urdu' : ''
          }`}
        >
          {lang === 'ur'
            ? 'روزمرہ بجٹ بمقابلہ ترقیاتی ADP'
            : 'Everyday budget vs development (ADP)'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
          {lang === 'ur'
            ? `یہ ڈیسک لاہور کے ترقیاتی منصوبے دکھاتا ہے۔ صوبہ بھر میں روزمرہ اخراجات ADP سے ${lahoreAdpStats.ratioCurrentToAdp} گنا بڑے ہیں۔`
            : `This desk tracks Lahore’s construction book. Province-wide, day-to-day spending is ${lahoreAdpStats.ratioCurrentToAdp}× the ADP.`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#78716C] uppercase">
            {lang === 'ur' ? 'روزمرہ اخراجات' : 'Running government'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
            PKR {PUNJAB_BUDGET_FY26_27.currentExpB.toFixed(0)}B
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            {lang === 'ur' ? 'تنخواہ، پنشن، ادویات' : 'Salaries, pensions, utilities'}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#78716C] uppercase">
            {lang === 'ur' ? 'پنجاب ADP' : 'Punjab ADP'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-2xl font-medium text-[#1E3A8A] tabular-nums">
            PKR {PUNJAB_BUDGET_FY26_27.adpTotalB.toFixed(0)}B
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            {PUNJAB_BUDGET_FY26_27.adpTotalSchemes.toLocaleString()}{' '}
            {lang === 'ur' ? 'اسکیمیں' : 'schemes'}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium tracking-wide text-[#14532D] uppercase">
            {lang === 'ur' ? 'لاہور کا حصہ' : 'Lahore share'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-2xl font-medium text-[#14532D] tabular-nums">
            {formatPkrCompact(lahoreAdpStats.budgetPkr)}
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            {lahoreAdpStats.adpSharePct}% {lang === 'ur' ? 'صوبائی ADP کا' : 'of provincial ADP'}
          </p>
        </div>
      </div>

      <div>
        <div
          className="flex h-3 w-full overflow-hidden rounded-sm bg-[#E7E4DD]"
          role="img"
          aria-label="Stacked breakdown of operating spend versus ADP"
        >
          {per100Rows.map((seg) => (
            <div
              key={seg.labelEn}
              title={`${seg.labelEn}: PKR ${seg.amountB.toFixed(1)}B (${seg.pct.toFixed(1)}%)`}
              className={`h-full ${seg.color}`}
              style={{ width: `${Math.max(seg.pct, 1.2)}%` }}
            />
          ))}
        </div>

        <details className="group mt-3">
          <summary className="cursor-pointer list-none text-xs font-medium text-[#57534E] hover:text-[#1C1917] [&::-webkit-details-marker]:hidden">
            <span className="underline-offset-2 group-open:underline">
              {lang === 'ur' ? 'تفصیلی تناسب دیکھیں' : 'See full split'}
            </span>
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {per100Rows.map((seg) => (
              <div key={seg.labelEn} className="flex items-start gap-2 text-xs">
                <span
                  className={`mt-1 inline-block h-2 w-2 shrink-0 rounded-sm ${seg.color}`}
                />
                <div>
                  <p className="font-medium text-[#1C1917]">
                    {lang === 'ur' ? seg.labelUr : seg.labelEn}
                  </p>
                  <p dir="ltr" className="font-mono text-[11px] text-[#78716C] tabular-nums">
                    PKR {seg.amountB.toFixed(1)}B · {seg.pct.toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-[#A8A29E]">
            {lang === 'ur'
              ? 'ماخذ: پنجاب بجٹ FY 2026–27 اور P&D ADP کتاب۔'
              : 'Source: Punjab FY 2026–27 Budget Presentation & P&D ADP Book.'}
          </p>
        </details>
      </div>
    </section>
  );
}
