import { Lang, UI_COPY } from '../i18n/translations';
import { PublicMoneyRecord } from '../types/publicMoney';
import { formatPkrCompact } from '../utils/formatters';

interface KpiOverviewProps {
  records: PublicMoneyRecord[];
  totalRecordsCount?: number;
  hasActiveFilters?: boolean;
  lang: Lang;
}

export function KpiOverview({
  records,
  totalRecordsCount,
  hasActiveFilters = false,
  lang,
}: KpiOverviewProps) {
  const tenders = records.filter((r) => r.type === 'tender');
  const schemes = records.filter((r) => r.type === 'scheme');

  const totalTenderValue = tenders.reduce((sum, r) => sum + r.amount_pkr, 0);
  const totalSchemeBudget = schemes.reduce((sum, r) => sum + r.amount_pkr, 0);
  const awardedTenders = tenders.filter((r) => r.status === 'Awarded').length;
  const advertisedTenders = tenders.filter((r) => r.status === 'Advertised').length;
  const revisedCount = schemes.filter(
    (r) => r.yoy?.diff_tag === 'Cost Revised',
  ).length;
  const unknownCount = records.filter((r) => r.status === 'Unknown').length;

  const cards =
    lang === 'ur'
      ? [
          {
            label: 'ٹینڈرز',
            value: `${tenders.length}`,
            detail: `${advertisedTenders} مشتہر · ${awardedTenders} ایوارڈ`,
          },
          {
            label: 'ٹینڈر مالیت',
            value: formatPkrCompact(totalTenderValue),
            detail: 'شائع شدہ تخمینہ / بولیاں',
          },
          {
            label: 'ADP اسکیمیں',
            value: `${schemes.length}`,
            detail: `${formatPkrCompact(totalSchemeBudget)} FY 26–27`,
          },
          {
            label: 'لاگت نظرثانی',
            value: `${revisedCount}`,
            detail: 'YoY تخمینہ تبدیل',
          },
          {
            label: 'غیر واضح',
            value: `${unknownCount}`,
            detail: 'غیر منظور / غیر شائع',
          },
        ]
      : [
          {
            label: 'Tenders',
            value: `${tenders.length}`,
            detail: `${advertisedTenders} advertised · ${awardedTenders} awarded`,
          },
          {
            label: 'Tender value',
            value: formatPkrCompact(totalTenderValue),
            detail: 'Published estimates & bids',
          },
          {
            label: 'ADP schemes',
            value: `${schemes.length}`,
            detail: `${formatPkrCompact(totalSchemeBudget)} FY 26–27 budget`,
          },
          {
            label: 'Cost revised',
            value: `${revisedCount}`,
            detail: 'YoY estimate changed',
          },
          {
            label: 'Unconfirmed',
            value: `${unknownCount}`,
            detail: 'Un-Approved or unpublished',
          },
        ];

  return (
    <section
      id="overview"
      aria-labelledby="overview-heading"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="overview-heading"
          className={`font-serif text-2xl font-semibold tracking-tight text-[#1C1917] ${
            lang === 'ur' ? 'font-urdu' : ''
          }`}
        >
          {UI_COPY[lang].summaryHeading}
        </h2>
        <p className="text-xs text-[#78716C]">
          {hasActiveFilters && totalRecordsCount
            ? lang === 'ur'
              ? `${totalRecordsCount} میں سے ${records.length}`
              : `${records.length} of ${totalRecordsCount} records`
            : lang === 'ur'
              ? `${records.length} مصدقہ ریکارڈز`
              : `${records.length} verified records`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[#E5E2DC] bg-[#E5E2DC] sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="bg-white px-4 py-4 sm:px-5 sm:py-5">
            <p className="text-[11px] font-medium tracking-wide text-[#78716C] uppercase">
              {card.label}
            </p>
            <p
              dir="ltr"
              className={`mt-2 font-mono text-2xl font-medium tracking-tight text-[#1C1917] tabular-nums ${
                lang === 'ur' ? 'text-right' : ''
              }`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-xs leading-snug text-[#78716C]">{card.detail}</p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-[#A8A29E]">
        {lang === 'ur'
          ? 'ماخذ: PSCA، LDA، WASA، LWMC، IDAP اور پنجاب ADP کتابیں۔ تفصیل نیچے ڈیٹا نوٹس میں۔'
          : 'Sources: PSCA, LDA, WASA, LWMC, IDAP notices & Punjab ADP books. Full notes at the bottom of the page.'}
      </p>
    </section>
  );
}
