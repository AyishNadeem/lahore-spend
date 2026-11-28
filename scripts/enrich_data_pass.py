#!/usr/bin/env python3
"""
Data pass 1–3:
  1) Tehsil coverage + tagging queue JSON
  2) Multi-agency eval vault index (+ optional LWMC PDF fetch)
  3) procurement{} fields on tenders (e-PADS / PPRA / portal refs)

Usage:
  python3 scripts/enrich_data_pass.py
  python3 scripts/enrich_data_pass.py --fetch-lwmc
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.request
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DATA_JSON = ROOT / "src" / "data" / "lahore_public_money_verified.json"
QUEUE_JSON = ROOT / "src" / "data" / "tehsil_tagging_queue.json"
COVERAGE_JSON = ROOT / "src" / "data" / "tehsil_coverage.json"
PSCA_DIR = ROOT / "sources" / "psca_evals"
PSCA_MANIFEST = PSCA_DIR / "manifest.json"
VAULT_ROOT = ROOT / "sources" / "eval_vault"
VAULT_INDEX = VAULT_ROOT / "index.json"

AGENCY_FOLDERS = ("psca", "lda", "lwmc", "wasa", "idap")

# Explicit e-PADS enrichment for known non-PSCA (and key PSCA) tenders
PROCUREMENT_OVERRIDES: dict[str, dict[str, Any]] = {
    "LDA-UD-2026-ROHI": {
        "portal": "epads",
        "tender_ref": "LDA-UD-2026-ROHI",
        "closing_date": "2026-11-20",
        "procedure": "Single Stage Two Envelope (e-PADS)",
        "notice_url": "https://lda.gop.pk/resource-center/tenders-advertisement",
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "LDA-UD-2026-BKD": {
        "portal": "epads",
        "tender_ref": "LDA-UD-2026-BKD",
        "closing_date": "2026-11-20",
        "procedure": "Single Stage Two Envelope (e-PADS)",
        "notice_url": "https://lda.gop.pk/resource-center/tenders-advertisement",
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "LDA-UD-2026-FER1": {
        "portal": "epads",
        "tender_ref": "LDA-UD-2026-FER1",
        "closing_date": "2026-11-19",
        "procedure": "e-PADS Open Tender",
        "notice_url": "https://lda.gop.pk/resource-center/tenders-advertisement",
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "LDA-UD-2026-FER2": {
        "portal": "epads",
        "tender_ref": "LDA-UD-2026-FER2",
        "closing_date": "2026-11-19",
        "procedure": "e-PADS Open Tender",
        "notice_url": "https://lda.gop.pk/resource-center/tenders-advertisement",
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "WASA-LHR-2026-CGWC": {
        "portal": "epads",
        "tender_ref": "WASA-LHR-2026-CGWC",
        "closing_date": "2026-10-21",
        "procedure": "e-PADS Open Competitive Bidding",
        "notice_url": "https://ep.punjab.gov.pk/",
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "LWMC-2026-WEIGHBRIDGE": {
        "portal": "lwmc",
        "tender_ref": "LWMC-2026-WEIGHBRIDGE",
        "closing_date": "2026-10-13",
        "procedure": "Single Stage Two Envelope (e-PADS)",
        "notice_url": "https://www.lwmc.com.pk/storage/tender-notices/1792042301_1310202603121105415477257532.pdf",
        "evaluation_url": None,
        "epads_ref": "ep.punjab.gov.pk",
        "ppra_ref": None,
    },
    "IDAP-2026-PQ-56": {
        "portal": "idap",
        "tender_ref": "IDAP-2026-PQ-56",
        "closing_date": None,
        "procedure": "Contractor Prequalification",
        "notice_url": "https://www.idap.pk/details/contractors",
        "epads_ref": None,
        "ppra_ref": None,
    },
}

DEADLINE_RE = re.compile(
    r"(?:deadline|bid submission|submission)\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})",
    re.I,
)


def parse_deadline(notes: str) -> str | None:
    m = DEADLINE_RE.search(notes or "")
    if not m:
        return None
    raw = m.group(1).replace(",", "")
    # Already ISO
    if re.match(r"\d{4}-\d{2}-\d{2}", raw):
        return raw
    # e.g. Nov 20 2026 / Oct 13 2026
    months = {
        "jan": 1,
        "january": 1,
        "feb": 2,
        "february": 2,
        "mar": 3,
        "march": 3,
        "apr": 4,
        "april": 4,
        "may": 5,
        "jun": 6,
        "june": 6,
        "jul": 7,
        "july": 7,
        "aug": 8,
        "august": 8,
        "sep": 9,
        "sept": 9,
        "september": 9,
        "oct": 10,
        "october": 10,
        "nov": 11,
        "november": 11,
        "dec": 12,
        "december": 12,
    }
    parts = raw.split()
    if len(parts) == 3:
        mon = months.get(parts[0].lower())
        if mon:
            return f"{int(parts[2]):04d}-{mon:02d}-{int(parts[1]):02d}"
    return None


def agency_from_department(dept: str) -> str:
    d = (dept or "").lower()
    if "psca" in d or "safe cities" in d:
        return "psca"
    if "lda" in d or "development authority" in d:
        return "lda"
    if "lwmc" in d or "waste" in d:
        return "lwmc"
    if "wasa" in d:
        return "wasa"
    if "idap" in d:
        return "idap"
    return "other"


def portal_from_record(rec: dict[str, Any]) -> str:
    url = (rec.get("source_url") or "").lower()
    name = (rec.get("source_name") or "").lower()
    if "ep.punjab" in url or "e-pads" in name or "epads" in name:
        return "epads"
    if "ppra" in url or "ppra" in name:
        return "ppra"
    if "psca.gop" in url:
        return "psca"
    if "lwmc" in url:
        return "lwmc"
    if "idap" in url:
        return "idap"
    if "lda.gop" in url:
        return "epads"
    return agency_from_department(rec.get("department", ""))


def build_coverage(records: list[dict[str, Any]]) -> dict[str, Any]:
    tagged_names = {
        "Lahore City",
        "Model Town",
        "Cantt",
        "Shalimar",
        "Raiwind",
    }

    def bucket(recs: list[dict[str, Any]]) -> dict[str, Any]:
        tagged = [r for r in recs if (r.get("tehsil") or "") in tagged_names]
        district = [
            r for r in recs if (r.get("tehsil") or "") == "Lahore District-Wide"
        ]
        other = [
            r
            for r in recs
            if (r.get("tehsil") or "") not in tagged_names
            and (r.get("tehsil") or "") != "Lahore District-Wide"
        ]
        total = len(recs) or 1
        tagged_pkr = sum(r.get("amount_pkr") or 0 for r in tagged)
        district_pkr = sum(r.get("amount_pkr") or 0 for r in district)
        all_pkr = sum(r.get("amount_pkr") or 0 for r in recs) or 1
        return {
            "count": len(recs),
            "tagged_count": len(tagged),
            "district_wide_count": len(district),
            "other_or_missing_count": len(other),
            "tagged_pct": round(100 * len(tagged) / total, 1),
            "district_wide_pct": round(100 * len(district) / total, 1),
            "tagged_pkr": tagged_pkr,
            "district_wide_pkr": district_pkr,
            "district_wide_pkr_pct": round(100 * district_pkr / all_pkr, 1),
        }

    schemes = [r for r in records if r.get("type") == "scheme"]
    tenders = [r for r in records if r.get("type") == "tender"]
    return {
        "as_of": date.today().isoformat(),
        "all": bucket(records),
        "schemes": bucket(schemes),
        "tenders": bucket(tenders),
        "note": (
            "Tagged = one of five Lahore tehsils. District-Wide = official filing "
            "lists only 'Lahore' without a verifiable sub-locality. Absence of a "
            "tag is No data for choropleth joins, not zero spend."
        ),
    }


def build_tagging_queue(records: list[dict[str, Any]], limit: int = 80) -> dict[str, Any]:
    queue = []
    for r in records:
        if (r.get("tehsil") or "") != "Lahore District-Wide":
            continue
        queue.append(
            {
                "id": r.get("id"),
                "gs_no": r.get("gs_no"),
                "type": r.get("type"),
                "title": r.get("title"),
                "department": r.get("department"),
                "sector": r.get("sector"),
                "amount_pkr": r.get("amount_pkr") or 0,
                "area": r.get("area"),
                "source_url": r.get("source_url"),
                "suggested_action": "Review ADP/tender text for road, UC, hospital, or town name; map to tehsil_code or confirm District-Wide.",
                "priority": "high"
                if (r.get("amount_pkr") or 0) >= 1_000_000_000
                else "normal",
            }
        )
    queue.sort(key=lambda x: x["amount_pkr"], reverse=True)
    return {
        "as_of": date.today().isoformat(),
        "total_district_wide": len(queue),
        "queue_size": min(limit, len(queue)),
        "items": queue[:limit],
    }


def match_psca_local(rec: dict[str, Any], manifest: dict[str, Any]) -> str | None:
    url = rec.get("source_url") or ""
    for fname, meta in manifest.items():
        if meta.get("source_url") == url:
            return f"sources/psca_evals/{fname}"
    # basename fallback
    base = url.rsplit("/", 1)[-1]
    if base and (PSCA_DIR / base).exists():
        return f"sources/psca_evals/{base}"
    return None


def enrich_procurement(records: list[dict[str, Any]], vault_locals: dict[str, str]) -> int:
    touched = 0
    psca_manifest = {}
    if PSCA_MANIFEST.exists():
        psca_manifest = json.loads(PSCA_MANIFEST.read_text())

    for rec in records:
        if rec.get("type") != "tender":
            continue
        rid = rec.get("id") or ""
        override = PROCUREMENT_OVERRIDES.get(rid, {})
        procedure = (
            override.get("procedure")
            or (rec.get("bid_summary") or {}).get("procedure")
            or ""
        )
        closing = override.get("closing_date")
        if closing is None and "closing_date" not in override:
            closing = parse_deadline(rec.get("notes") or "")

        local_pdf = vault_locals.get(rid) or match_psca_local(rec, psca_manifest)
        portal = override.get("portal") or portal_from_record(rec)

        procurement = {
            "portal": portal,
            "tender_ref": override.get("tender_ref") or rid,
            "closing_date": closing,
            "procedure": procedure or None,
            "notice_url": override.get("notice_url")
            or (
                rec.get("source_url")
                if not str(rec.get("source_url", "")).lower().endswith(".pdf")
                or "evaluation" not in (rec.get("source_name") or "").lower()
                else None
            ),
            "evaluation_url": override.get("evaluation_url")
            if "evaluation_url" in override
            else (
                rec.get("source_url")
                if str(rec.get("source_url", "")).lower().endswith(".pdf")
                else None
            ),
            "local_pdf": local_pdf,
            "epads_ref": override.get("epads_ref"),
            "ppra_ref": override.get("ppra_ref"),
        }
        # Prefer evaluation URL when source is an eval PDF
        if (
            not procurement["evaluation_url"]
            and str(rec.get("source_url", "")).lower().endswith(".pdf")
            and "evaluation" in (rec.get("source_name") or "").lower()
        ):
            procurement["evaluation_url"] = rec.get("source_url")
        if not procurement["notice_url"]:
            procurement["notice_url"] = rec.get("source_url")

        rec["procurement"] = procurement
        touched += 1
    return touched


def build_vault_index(
    records: list[dict[str, Any]], fetch_lwmc: bool
) -> tuple[dict[str, Any], dict[str, str]]:
    VAULT_ROOT.mkdir(parents=True, exist_ok=True)
    for ag in AGENCY_FOLDERS:
        (VAULT_ROOT / ag).mkdir(parents=True, exist_ok=True)

    psca_manifest = {}
    if PSCA_MANIFEST.exists():
        psca_manifest = json.loads(PSCA_MANIFEST.read_text())

    entries: list[dict[str, Any]] = []
    vault_locals: dict[str, str] = {}

    # Index all stored PSCA PDFs
    for fname, meta in sorted(psca_manifest.items()):
        local_rel = f"sources/psca_evals/{fname}"
        entries.append(
            {
                "agency": "psca",
                "filename": fname,
                "record_id": None,
                "remote_url": meta.get("source_url"),
                "local_file": local_rel,
                "status": "stored",
                "title": meta.get("title"),
                "date": meta.get("date"),
            }
        )

    # Link tenders into vault
    for rec in records:
        if rec.get("type") != "tender":
            continue
        agency = agency_from_department(rec.get("department", ""))
        rid = rec.get("id")
        url = rec.get("source_url")
        local = match_psca_local(rec, psca_manifest)

        # Attempt LWMC notice download into vault
        if (
            fetch_lwmc
            and rid == "LWMC-2026-WEIGHBRIDGE"
            and url
            and str(url).lower().endswith(".pdf")
        ):
            dest = VAULT_ROOT / "lwmc" / "LWMC-2026-WEIGHBRIDGE_notice.pdf"
            try:
                req = urllib.request.Request(
                    url,
                    headers={"User-Agent": "LPMD-eval-vault/1.0 (civic archive)"},
                )
                with urllib.request.urlopen(req, timeout=60) as resp:
                    dest.write_bytes(resp.read())
                local = f"sources/eval_vault/lwmc/{dest.name}"
                print(f"  fetched {dest}")
            except Exception as exc:  # noqa: BLE001
                print(f"  LWMC fetch failed: {exc}")

        # Check agency folder for existing file named by record id
        if not local:
            for ag in AGENCY_FOLDERS:
                folder = VAULT_ROOT / ag
                for p in folder.glob(f"{rid}*"):
                    local = f"sources/eval_vault/{ag}/{p.name}"
                    break
                if local:
                    break

        status = "stored" if local else ("linked" if url else "pending")
        if local:
            vault_locals[rid] = local

        # Avoid duplicating every PSCA stored file as a second row when already in manifest
        if agency == "psca" and local and local.startswith("sources/psca_evals/"):
            # annotate matching PSCA entry with record_id when URL matches
            for e in entries:
                if e.get("remote_url") == url:
                    e["record_id"] = rid
                    break
            continue

        entries.append(
            {
                "agency": agency,
                "filename": Path(local).name if local else None,
                "record_id": rid,
                "remote_url": url,
                "local_file": local,
                "status": status,
                "title": rec.get("title"),
                "date": rec.get("published_date"),
            }
        )

    # Placeholder pending rows for agency portals without stored eval PDFs yet
    for agency, note in [
        ("lda", "Awaiting downloadable Final Evaluation PDFs from LDA / e-PADS."),
        ("wasa", "Awaiting downloadable evaluation packages from WASA / e-PADS."),
        ("idap", "IDAP prequalification pages; evaluation PDFs when published."),
    ]:
        if not any(e["agency"] == agency and e.get("record_id") for e in entries):
            entries.append(
                {
                    "agency": agency,
                    "filename": None,
                    "record_id": None,
                    "remote_url": None,
                    "local_file": None,
                    "status": "pending",
                    "title": note,
                    "date": None,
                }
            )

    by_status = {}
    by_agency = {}
    for e in entries:
        by_status[e["status"]] = by_status.get(e["status"], 0) + 1
        by_agency[e["agency"]] = by_agency.get(e["agency"], 0) + 1

    index = {
        "as_of": date.today().isoformat(),
        "note": (
            "PSCA evaluations are stored under sources/psca_evals/. "
            "Other agencies are registered here as linked (portal URL) or pending "
            "until a downloadable evaluation PDF is archived locally."
        ),
        "counts": {"by_status": by_status, "by_agency": by_agency, "total": len(entries)},
        "entries": entries,
    }
    return index, vault_locals


def write_agency_readmes() -> None:
    VAULT_ROOT.mkdir(parents=True, exist_ok=True)
    for ag in AGENCY_FOLDERS:
        (VAULT_ROOT / ag).mkdir(parents=True, exist_ok=True)
    readme = VAULT_ROOT / "README.md"
    readme.write_text(
        """# Evaluation PDF vault

Multi-agency archive for Lahore Spend.

| Folder | Agency | Status |
|---|---|---|
| `../psca_evals/` | Punjab Safe Cities Authority | **Stored** (50+ Final Evaluation PDFs) |
| `lda/` | Lahore Development Authority | Linked / pending evaluations |
| `lwmc/` | Lahore Waste Management Company | Notice PDFs when downloadable |
| `wasa/` | WASA Lahore | Linked via e-PADS |
| `idap/` | IDAP | Prequalification / pending |

Canonical machine index: `index.json`.

Rebuild:

```bash
python3 scripts/enrich_data_pass.py
python3 scripts/enrich_data_pass.py --fetch-lwmc
```
""",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--fetch-lwmc",
        action="store_true",
        help="Attempt to download the LWMC weighbridge notice PDF into the vault",
    )
    args = parser.parse_args()

    records: list[dict[str, Any]] = json.loads(DATA_JSON.read_text())
    print(f"Loaded {len(records)} records")

    coverage = build_coverage(records)
    QUEUE_JSON.parent.mkdir(parents=True, exist_ok=True)
    COVERAGE_JSON.write_text(json.dumps(coverage, indent=2) + "\n", encoding="utf-8")
    print(
        f"Coverage: {coverage['all']['tagged_pct']}% tagged · "
        f"{coverage['all']['district_wide_pct']}% district-wide"
    )

    queue = build_tagging_queue(records)
    QUEUE_JSON.write_text(json.dumps(queue, indent=2) + "\n", encoding="utf-8")
    print(f"Tagging queue: {queue['queue_size']} of {queue['total_district_wide']}")

    write_agency_readmes()
    index, vault_locals = build_vault_index(records, fetch_lwmc=args.fetch_lwmc)
    VAULT_INDEX.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
    print(
        f"Vault index: {index['counts']['total']} entries · "
        f"{index['counts']['by_status']}"
    )

    n = enrich_procurement(records, vault_locals)
    DATA_JSON.write_text(
        json.dumps(records, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Enriched procurement on {n} tenders → {DATA_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
