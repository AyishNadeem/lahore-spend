/**
 * Stable Lahore ADM3 identifiers for joining boundaries ↔ statistics.
 * Display names match existing record.tehsil values and URL params.
 */

export type TehsilCode =
  | 'LHR-CITY'
  | 'LHR-MODEL'
  | 'LHR-CANTT'
  | 'LHR-SHALIMAR'
  | 'LHR-RAIWIND'
  | 'LHR-DISTRICT';

export interface TehsilEntry {
  code: TehsilCode;
  /** Canonical English name used in verified records & share URLs */
  name: string;
  /** Has a polygon in lahoreTehsilsGeo.json */
  hasBoundary: boolean;
  admLevel: 'ADM3' | 'pseudo';
  parentDistrict: 'Lahore';
}

export const TEHSIL_REGISTRY: readonly TehsilEntry[] = [
  {
    code: 'LHR-CITY',
    name: 'Lahore City',
    hasBoundary: true,
    admLevel: 'ADM3',
    parentDistrict: 'Lahore',
  },
  {
    code: 'LHR-MODEL',
    name: 'Model Town',
    hasBoundary: true,
    admLevel: 'ADM3',
    parentDistrict: 'Lahore',
  },
  {
    code: 'LHR-CANTT',
    name: 'Cantt',
    hasBoundary: true,
    admLevel: 'ADM3',
    parentDistrict: 'Lahore',
  },
  {
    code: 'LHR-SHALIMAR',
    name: 'Shalimar',
    hasBoundary: true,
    admLevel: 'ADM3',
    parentDistrict: 'Lahore',
  },
  {
    code: 'LHR-RAIWIND',
    name: 'Raiwind',
    hasBoundary: true,
    admLevel: 'ADM3',
    parentDistrict: 'Lahore',
  },
  {
    code: 'LHR-DISTRICT',
    name: 'Lahore District-Wide',
    hasBoundary: false,
    admLevel: 'pseudo',
    parentDistrict: 'Lahore',
  },
] as const;

export const BOUNDARY_TEHSIL_NAMES = TEHSIL_REGISTRY.filter((t) => t.hasBoundary).map(
  (t) => t.name,
);

const byName = new Map(TEHSIL_REGISTRY.map((t) => [t.name, t]));
const byCode = new Map(TEHSIL_REGISTRY.map((t) => [t.code, t]));

export function resolveTehsilName(tehsil?: string | null): string {
  if (!tehsil || tehsil === 'All') return 'Lahore District-Wide';
  return byName.has(tehsil) ? tehsil : 'Lahore District-Wide';
}

export function tehsilCodeFromName(tehsil?: string | null): TehsilCode {
  const name = resolveTehsilName(tehsil);
  return byName.get(name)?.code ?? 'LHR-DISTRICT';
}

export function tehsilNameFromCode(code: string): string | undefined {
  return byCode.get(code as TehsilCode)?.name;
}

export function tehsilEntryFromName(tehsil?: string | null): TehsilEntry {
  return byName.get(resolveTehsilName(tehsil))!;
}

/** Choropleth indicator documentation (map legend / footnotes). */
export const CHOROPLETH_INDICATOR = {
  id: 'total_published_pkr',
  nameEn: 'Total published amount',
  nameUr: 'شائع شدہ کل رقم',
  unit: 'PKR',
  yearCoverageEn:
    'Verified FY 2026–27 Lahore ADP schemes + multi-year tenders (Dec 2023–Nov 2026 archive)',
  yearCoverageUr:
    'تصدیق شدہ FY 2026–27 لاہور ADP منصوبے اور کثیر سالہ ٹینڈرز (آرکائیو 2023–2026)',
  geographicCoverageEn:
    'Lahore district: five tehsils (OSM ADM3 relations City, Model Town, Cantt, Shalimar, Raiwind)',
  geographicCoverageUr:
    'ضلع لاہور: پانچ تحصیلیں (OSM حدود: سٹی، ماڈل ٹاؤن، کینٹ، شالیمار، رائیونڈ)',
  methodologyEn:
    'Sum of amount_pkr for records whose tehsil field matches the polygon. Join uses stable tehsil_code via registry; display names remain for URLs. Untagged “Lahore” rows are District-Wide (no polygon). Absence of tagged rows is No data, not zero. Boundaries: OpenStreetMap admin relations (ODbL), not PBS 2017 two-tehsil split.',
  methodologyUr:
    'ہر تحصیل کے ریکارڈز کی amount_pkr کا مجموعہ۔ جوڑ tehsil_code سے۔ خالی = ڈیٹا نہیں۔ حدود: OpenStreetMap (ODbL)۔',
  sourceEn:
    'Stats: PSCA, LDA, WASA, LWMC, IDAP & Punjab ADP books. Boundaries: © OpenStreetMap contributors (ODbL). Basemap: Esri World Light Gray (no API key).',
  sourceUr:
    'شماریات: سرکاری نوٹس/ADP۔ حدود: OpenStreetMap (ODbL)۔ بیس میپ: Esri (بغیر API کی)۔',
} as const;
