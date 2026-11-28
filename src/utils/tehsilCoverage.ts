import { PublicMoneyRecord } from '../types/publicMoney';
import { BOUNDARY_TEHSIL_NAMES } from '../data/tehsilRegistry';

const TAGGED = new Set<string>(BOUNDARY_TEHSIL_NAMES);
const DISTRICT = 'Lahore District-Wide';

export interface CoverageBucket {
  count: number;
  taggedCount: number;
  districtWideCount: number;
  taggedPct: number;
  districtWidePct: number;
  taggedPkr: number;
  districtWidePkr: number;
  districtWidePkrPct: number;
}

export interface TaggingQueueItem {
  id: string;
  gs_no?: string;
  type: PublicMoneyRecord['type'];
  title: string;
  department: string;
  sector: string;
  amount_pkr: number;
  area: string;
  source_url: string;
  priority: 'high' | 'normal';
}

function bucket(recs: PublicMoneyRecord[]): CoverageBucket {
  const tagged = recs.filter((r) => TAGGED.has(r.tehsil || ''));
  const district = recs.filter((r) => (r.tehsil || '') === DISTRICT);
  const total = recs.length || 1;
  const taggedPkr = tagged.reduce((s, r) => s + (r.amount_pkr || 0), 0);
  const districtPkr = district.reduce((s, r) => s + (r.amount_pkr || 0), 0);
  const allPkr = recs.reduce((s, r) => s + (r.amount_pkr || 0), 0) || 1;
  return {
    count: recs.length,
    taggedCount: tagged.length,
    districtWideCount: district.length,
    taggedPct: Math.round((1000 * tagged.length) / total) / 10,
    districtWidePct: Math.round((1000 * district.length) / total) / 10,
    taggedPkr,
    districtWidePkr: districtPkr,
    districtWidePkrPct: Math.round((1000 * districtPkr) / allPkr) / 10,
  };
}

export function computeTehsilCoverage(records: PublicMoneyRecord[]) {
  const schemes = records.filter((r) => r.type === 'scheme');
  const tenders = records.filter((r) => r.type === 'tender');
  return {
    all: bucket(records),
    schemes: bucket(schemes),
    tenders: bucket(tenders),
  };
}

export function buildTaggingQueue(
  records: PublicMoneyRecord[],
  limit = 40,
): TaggingQueueItem[] {
  return records
    .filter((r) => (r.tehsil || '') === DISTRICT)
    .map((r) => ({
      id: r.id,
      gs_no: r.gs_no,
      type: r.type,
      title: r.title,
      department: r.department,
      sector: r.sector,
      amount_pkr: r.amount_pkr || 0,
      area: r.area,
      source_url: r.source_url,
      priority:
        (r.amount_pkr || 0) >= 1_000_000_000
          ? ('high' as const)
          : ('normal' as const),
    }))
    .sort((a, b) => b.amount_pkr - a.amount_pkr)
    .slice(0, limit);
}
