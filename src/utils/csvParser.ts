import { PublicMoneyRecord, RecordStatus, RecordType } from '../types/publicMoney';

const EXPECTED_HEADERS = [
  'id',
  'title',
  'type',
  'department',
  'sector',
  'amount_pkr',
  'total_cost_pkr',
  'spent_pkr',
  'status',
  'approval_status',
  'area',
  'tehsil',
  'corridor',
  'published_date',
  'progress',
  'yoy_diff_tag',
  'yoy_cost_delta_pkr',
  'yoy_spent_delta_pkr',
  'linked_ids',
  'source_name',
  'source_url',
  'is_sample',
  'notes',
] as const;

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function normalizeType(value: string): RecordType {
  return value.toLowerCase() === 'scheme' ? 'scheme' : 'tender';
}

function normalizeStatus(value: string): RecordStatus {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'advertised') return 'Advertised';
  if (normalized === 'awarded') return 'Awarded';
  if (normalized === 'budgeted') return 'Budgeted';
  if (normalized === 'published') return 'Published';
  return 'Unknown';
}

function normalizeBoolean(value: string | undefined): boolean {
  if (!value) return false;
  const v = value.trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes' || v === 'sample';
}

function parseOptionalNumber(raw: string): number | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const n = Number(raw.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

export function parsePublicMoneyCsv(csvText: string): PublicMoneyRecord[] {
  const rawLines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (rawLines.length < 2) {
    return [];
  }

  const headers = splitCsvLine(rawLines[0]).map((h) => h.toLowerCase().trim());
  const indexOf = (name: string) => headers.indexOf(name);

  const records: PublicMoneyRecord[] = [];

  for (let i = 1; i < rawLines.length; i += 1) {
    const cols = splitCsvLine(rawLines[i]);
    if (cols.length < 4) continue;

    const get = (key: string, fallback = '') => {
      const idx = indexOf(key);
      if (idx === -1 || idx >= cols.length) return fallback;
      return cols[idx] || fallback;
    };

    const rawAmount = Number(get('amount_pkr', '0').replace(/[^0-9.-]/g, ''));
    const type = normalizeType(get('type', 'tender'));
    const progressRaw = get('progress', '');
    const totalCost = parseOptionalNumber(get('total_cost_pkr'));
    const spent = parseOptionalNumber(get('spent_pkr'));
    const tehsil = get('tehsil');
    const corridor = get('corridor');
    const approvalStatus = get('approval_status');
    const diffTag = get('yoy_diff_tag');
    const costDelta = parseOptionalNumber(get('yoy_cost_delta_pkr'));
    const spentDelta = parseOptionalNumber(get('yoy_spent_delta_pkr'));
    const linkedRaw = get('linked_ids');

    records.push({
      id: get('id', `ROW-${i}`),
      title: get('title', 'Untitled record'),
      type,
      department: get('department', 'Department not specified'),
      sector: get('sector', 'General'),
      amount_pkr: Number.isFinite(rawAmount) ? rawAmount : 0,
      total_cost_pkr: totalCost,
      spent_pkr: spent,
      approval_status: approvalStatus || undefined,
      status: normalizeStatus(get('status', 'Unknown')),
      area: get('area', 'Lahore (area not specified)'),
      tehsil: tehsil || undefined,
      corridor: corridor || undefined,
      published_date: get('published_date', 'Date not published'),
      progress:
        progressRaw.trim().length > 0
          ? progressRaw
          : type === 'scheme'
            ? 'Not published'
            : 'Not applicable',
      source_name: get('source_name', 'Public source not specified'),
      source_url: get('source_url', '#data-notes'),
      is_sample:
        indexOf('is_sample') === -1 ? false : normalizeBoolean(get('is_sample')),
      notes: get('notes', ''),
      linked_ids: linkedRaw
        ? linkedRaw
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined,
      yoy: diffTag
        ? {
            matched_25_26: diffTag !== 'New in FY 2026–27',
            prev_est_cost_pkr: null,
            prev_spent_pkr: null,
            prev_budget_pkr: null,
            cost_delta_pkr: costDelta ?? null,
            spent_delta_pkr: spentDelta ?? null,
            diff_tag: diffTag,
          }
        : undefined,
    });
  }

  return records;
}

function escapeCsvField(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toPublicMoneyCsv(records: PublicMoneyRecord[]): string {
  const headerLine = EXPECTED_HEADERS.join(',');
  const rows = records.map((record) => {
    const map: Record<string, string | number | boolean> = {
      id: record.id,
      title: record.title,
      type: record.type,
      department: record.department,
      sector: record.sector,
      amount_pkr: record.amount_pkr,
      total_cost_pkr: record.total_cost_pkr ?? 0,
      spent_pkr: record.spent_pkr ?? 0,
      status: record.status,
      approval_status: record.approval_status ?? '',
      area: record.area,
      tehsil: record.tehsil ?? '',
      corridor: record.corridor ?? '',
      published_date: record.published_date,
      progress: record.progress,
      yoy_diff_tag: record.yoy?.diff_tag ?? '',
      yoy_cost_delta_pkr: record.yoy?.cost_delta_pkr ?? '',
      yoy_spent_delta_pkr: record.yoy?.spent_delta_pkr ?? '',
      linked_ids: (record.linked_ids ?? []).join(';'),
      source_name: record.source_name,
      source_url: record.source_url,
      is_sample: record.is_sample,
      notes: record.notes,
    };
    return EXPECTED_HEADERS.map((key) => escapeCsvField(map[key])).join(',');
  });
  return [headerLine, ...rows].join('\n');
}
