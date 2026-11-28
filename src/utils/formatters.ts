import { RecordStatus } from '../types/publicMoney';

export function formatPkrCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Not published';
  }
  if (amount >= 1_000_000_000) {
    return `PKR ${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `PKR ${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `PKR ${(amount / 1_000).toFixed(0)}K`;
  }
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function formatPkrSignedCompact(delta: number): string {
  if (!Number.isFinite(delta) || delta === 0) {
    return 'PKR 0';
  }
  const sign = delta > 0 ? '+' : '-';
  const abs = Math.abs(delta);
  if (abs >= 1_000_000_000) {
    return `${sign}PKR ${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}PKR ${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}PKR ${(abs / 1_000).toFixed(0)}K`;
  }
  return `${sign}PKR ${abs.toLocaleString('en-PK')}`;
}

export function formatPkrExact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Amount not published';
  }
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatPublishedDate(isoOrText: string): string {
  if (!isoOrText || isoOrText === 'Date not published') {
    return 'Date not published';
  }
  const parsed = new Date(`${isoOrText}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrText;
  }
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStatusDefinition(status: RecordStatus, lang: 'en' | 'ur' = 'en'): string {
  if (lang === 'ur') {
    switch (status) {
      case 'Advertised':
        return 'بولی کے لیے سرکاری اشتہار شائع ہو چکا ہے؛ حتمی ٹھیکہ ابھی شائع نہیں ہوا۔';
      case 'Awarded':
        return 'جائزہ رپورٹ میں کم ترین اہل بولی دہندہ اور منظوری شائع ہو چکی ہے۔';
      case 'Budgeted':
        return 'اس مالی سال کے سالانہ ترقیاتی پروگرام (ADP) میں رقم مختص کر دی گئی ہے۔';
      case 'Published':
        return 'منصوبے کی تفصیلات اور اب تک کے اخراجات سرکاری دستاویز میں شائع ہیں۔';
      case 'Unknown':
      default:
        return 'عوامی ریکارڈ موجود ہے، لیکن منظوری یا حتمی نتیجہ کھلے ذرائع میں واضح نہیں۔';
    }
  }

  switch (status) {
    case 'Advertised':
      return 'A public notice inviting bids has been published. An award decision has not yet appeared in the source feed.';
    case 'Awarded':
      return 'A contract award or bidder selection notice appears in the published source summary.';
    case 'Budgeted':
      return 'Funds are allocated in the Annual Development Programme (ADP) budget book for this financial year.';
    case 'Published':
      return 'Scheme details and periodic updates appear in published planning documents.';
    case 'Unknown':
    default:
      return 'Publicly visible record exists, but current tender or award status could not be confirmed from open feeds.';
  }
}

export function getStatusTextColor(status: RecordStatus): string {
  switch (status) {
    case 'Awarded':
    case 'Published':
      return 'text-[#14532D]';
    case 'Advertised':
    case 'Budgeted':
      return 'text-[#1E3A8A]';
    case 'Unknown':
    default:
      return 'text-[#78350F]';
  }
}
