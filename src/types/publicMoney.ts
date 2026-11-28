export type RecordType = 'tender' | 'scheme';

export type RecordStatus =
  | 'Advertised'
  | 'Awarded'
  | 'Budgeted'
  | 'Published'
  | 'Unknown';

export type YoyDiffTag =
  | 'New in FY 2026–27'
  | 'Cost Revised'
  | 'Expenditure Increased'
  | 'No Expenditure Delta'
  | 'Carry-Over Unchanged';

export interface YoyComparison {
  matched_25_26: boolean;
  prev_est_cost_pkr: number | null;
  prev_spent_pkr: number | null;
  prev_budget_pkr: number | null;
  cost_delta_pkr: number | null;
  spent_delta_pkr: number | null;
  diff_tag: YoyDiffTag | string;
}

export interface BidEntry {
  bidder: string;
  amount_pkr: number;
  rank: string;
}

export interface BidSummary {
  procedure: string;
  estimate_pkr: number | null;
  awarded_pkr: number | null;
  bids: BidEntry[];
  disqualified_bidders?: string[];
}

export interface DisclosureFlags {
  has_estimate_or_budget: boolean;
  has_evaluation_or_award: boolean;
  has_location: boolean;
  has_primary_pdf: boolean;
}

/** Structured portal / e-PADS / PPRA fields (tenders). */
export type ProcurementPortal =
  | 'psca'
  | 'epads'
  | 'ppra'
  | 'lwmc'
  | 'idap'
  | 'lda'
  | 'wasa'
  | 'other';

export interface ProcurementMeta {
  portal?: ProcurementPortal | string;
  tender_ref?: string;
  closing_date?: string | null;
  procedure?: string | null;
  notice_url?: string | null;
  evaluation_url?: string | null;
  /** Repo-relative path when a PDF is archived locally */
  local_pdf?: string | null;
  epads_ref?: string | null;
  ppra_ref?: string | null;
}

export interface PublicMoneyRecord {
  id: string;
  gs_no?: string;
  title: string;
  type: RecordType;
  department: string;
  adp_sector_raw?: string;
  sector: string;
  amount_pkr: number;
  total_cost_pkr?: number;
  spent_pkr?: number;
  cap_pkr?: number;
  rev_pkr?: number;
  approval_status?: string;
  status: RecordStatus;
  area: string;
  tehsil?: string;
  corridor?: string;
  published_date: string;
  progress: string;
  source_name: string;
  source_url: string;
  is_sample: boolean;
  notes: string;
  yoy?: YoyComparison;
  bid_summary?: BidSummary;
  linked_ids?: string[];
  disclosure?: DisclosureFlags;
  procurement?: ProcurementMeta;
}

export interface SectorSummary {
  sector: string;
  totalPkr: number;
  tenderPkr: number;
  schemePkr: number;
  count: number;
}
