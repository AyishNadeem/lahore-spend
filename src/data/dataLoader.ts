import { PublicMoneyRecord } from '../types/publicMoney';
import { parsePublicMoneyCsv } from '../utils/csvParser';
import { VERIFIED_RECORDS } from './verifiedData';

export const DEFAULT_DATA_PATH = `${import.meta.env.BASE_URL}data/lahore_public_money_verified.json`;

export interface LoadedDataset {
  records: PublicMoneyRecord[];
  sourceLabel: string;
}

export async function loadPublicMoneyDataset(
  url: string = DEFAULT_DATA_PATH,
): Promise<LoadedDataset> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    if (url.endsWith('.json')) {
      const json = (await response.json()) as PublicMoneyRecord[];
      if (!Array.isArray(json) || json.length === 0) {
        throw new Error('Empty JSON dataset');
      }
      return {
        records: json,
        sourceLabel: url,
      };
    }

    const text = await response.text();
    const parsed = parsePublicMoneyCsv(text);
    if (parsed.length === 0) {
      throw new Error('Empty CSV dataset');
    }
    return {
      records: parsed,
      sourceLabel: url,
    };
  } catch {
    return {
      records: VERIFIED_RECORDS,
      sourceLabel: 'Bundled verified records (offline snapshot)',
    };
  }
}
