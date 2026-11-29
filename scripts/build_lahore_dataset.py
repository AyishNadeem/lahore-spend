#!/usr/bin/env python3
"""
Extracts verified Lahore-exclusive Annual Development Programme (ADP) schemes
from the official Government of Punjab P&D Board ADP PDFs (FY 2026-27 and FY 2025-26),
computes exact Year-over-Year (YoY) cost & expenditure diffs, assigns honest
Tehsil/Corridor geography tags where specified in titles, links high-level ADP
allocations to verified Lahore tender notices, and outputs JSON + CSV files.

Usage:
  python3 scripts/build_lahore_dataset.py \
    --adp26 /tmp/adp_26_27.pdf \
    --adp25 /tmp/adp_25_26.pdf
"""

import argparse
import csv
import json
import os
import re
import sys
import zlib
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verified_tenders import VERIFIED_TENDERS as BASE_VERIFIED_TENDERS


PPIC3_SCHEME = "ADP-012819202502029"

# Tender title keywords that clearly sit under PPIC3 / PSCA field infrastructure.
PPIC3_INFRA_KEYWORDS = (
    "guyed mast",
    "tower",
    "dark fiber",
    "optical fiber",
    "microwave links",
    "lte-a sites",
    "earthing",
    "grounding of surveillance",
    "access control devices",
    "voltage protection",
    "fencing of psca",
    "women hostel boundary",
    "peb gym",
    "gym & mosque",
    "mosque at psca",
    "at psca hq",
    "maintenance work at mdc",
    "mdc, pmu and drc",
)


def ensure_link(tender: Dict[str, Any], scheme_id: str) -> None:
    links = tender.setdefault("linked_ids", [])
    if scheme_id not in links:
        links.append(scheme_id)


def apply_high_confidence_tender_links(tenders: List[Dict[str, Any]]) -> None:
    """Attach only strong scheme↔tender joins before reverse-indexing."""
    for t in tenders:
        title = (t.get("title") or "").lower()
        tid = t.get("id") or ""
        dept = (t.get("department") or "").lower()

        if tid.startswith("PSCA") or "psca" in dept:
            if any(k in title for k in PPIC3_INFRA_KEYWORDS):
                ensure_link(t, PPIC3_SCHEME)
            if "antivirus" in title or "endpoint security" in title:
                ensure_link(t, PPIC3_SCHEME)

        # Exact ADP title matches already encoded on some rows; keep helpers for rebuilds.
        if tid in ("CNW-LHR-2026-PND-CORR", "CNW-LHR-2026-PND-OFF"):
            ensure_link(t, "ADP-011698202207167")
        if tid == "CNW-LHR-2026-PPMU":
            ensure_link(t, "ADP-012819202510988")
        if tid == "WASA-LHR-2025-LWWMP":
            ensure_link(t, "ADP-011898201810478")
        if tid == "IDAP-2026-PQ-56":
            ensure_link(t, "ADP-015319202506350")


def parse_adp_pdf(path: str, is_26: bool) -> Dict[str, Dict[str, Any]]:
    with open(path, "rb") as f:
        data = f.read()
    streams = re.findall(b"stream\r?\n(.*?)\r?\nendstream", data, re.S)
    schemes: Dict[str, Dict[str, Any]] = {}

    for s in streams:
        try:
            dec = zlib.decompress(s).decode("latin1", errors="ignore")
        except Exception:
            continue
        if "Scheme Information" not in dec:
            continue

        blocks = re.findall(r"BT\s*(.*?)\s*ET", dec, re.S)
        items: List[Tuple[float, float, str]] = []
        sector = ""

        for b in blocks:
            m_pos = re.search(
                r"(?:1\s+0\s+0\s+1\s+|)([0-9.-]+)\s+([0-9.-]+)\s+(?:Td|TD|Tm)", b
            )
            if not m_pos:
                continue
            x, y = float(m_pos.group(1)), float(m_pos.group(2))
            texts = re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)", b)
            txt = "".join(
                t.replace("\\(", "(").replace("\\)", ")").replace("\\\\", "\\")
                for t in texts
            ).strip()
            if not txt:
                continue
            if y > 750 and x < 450 and "PKR" not in txt:
                sector = (sector + " " + txt).strip()
            elif y < 695:
                items.append((x, y, txt))

        items.sort(key=lambda t: (-t[1], t[0]))
        anchors = sorted(
            [it for it in items if it[0] < 43 and re.fullmatch(r"\d{1,5}", it[2])],
            key=lambda t: -t[1],
        )

        for i, (ax, ay, gs_no) in enumerate(anchors):
            y_top = ay + 5.0
            y_bot = anchors[i + 1][1] + 5.0 if i + 1 < len(anchors) else 25.0
            row_items = [it for it in items if y_bot <= it[1] <= y_top]

            col_info = sorted(
                [it for it in row_items if 43 <= it[0] < 192], key=lambda t: (-t[1], t[0])
            )
            col_cost = [it for it in row_items if 192 <= it[0] < 242]
            col_exp = [it for it in row_items if 242 <= it[0] < 293]
            col_cap = [it for it in row_items if 293 <= it[0] < 340]
            col_rev = [it for it in row_items if 340 <= it[0] < 386]
            col_gtot = [it for it in row_items if 386 <= it[0] < 438]

            info_text = re.sub(r"\s+", " ", " ".join(it[2] for it in col_info)).strip()
            m_meta = re.search(r"(\d{10,16})\s*/\s*([^/]+?)\s*/\s*(.+)$", info_text)
            if not m_meta:
                continue

            sid = m_meta.group(1).strip()
            approval = m_meta.group(2).strip()
            location = re.sub(r"\s*(Total|Sub-Total).*$", "", m_meta.group(3)).strip()
            title = info_text[: m_meta.start()].strip()
            if "Sub-Total" in title or "Total" in gs_no:
                continue

            def parse_num(col: List[Tuple[float, float, str]]) -> float:
                if not col:
                    return 0.0
                col.sort(key=lambda t: (-t[1], t[0]))
                raw = col[0][2].replace(",", "").strip()
                if raw in ("-", "", "0", "0.000"):
                    return 0.0
                try:
                    val = float(raw)
                    return val if val >= 0 else 0.0
                except ValueError:
                    return 0.0

            canon = (
                (sid[0:2] + sid[4:6] + sid[8:10] + sid[10:])
                if (is_26 and len(sid) == 15)
                else sid
            )
            schemes[sid] = {
                "gs": gs_no,
                "id": sid,
                "canon": canon,
                "title": title,
                "approval": approval,
                "location": location,
                "sector_raw": re.sub(r"\s+", " ", sector).strip(),
                "est_cost_m": parse_num(col_cost),
                "accum_exp_m": parse_num(col_exp),
                "cap_m": parse_num(col_cap),
                "rev_m": parse_num(col_rev),
                "gtot_m": parse_num(col_gtot),
            }
    return schemes


def map_sector_and_dept(sector_raw: str, title: str) -> Tuple[str, str]:
    sr = sector_raw.lower()
    tl = title.lower()

    if "specialized health" in sr:
        return "Health", "Specialized Health Care & Medical Education Department"
    if "primary" in sr or "population" in sr:
        return "Health", "Primary & Secondary Healthcare Department"
    if "school education" in sr or "literacy" in sr:
        return "Education", "School Education Department, Punjab"
    if "higher education" in sr:
        return "Education", "Higher Education Department, Punjab"
    if "skills" in sr:
        return "Education", "Skills Development & Entrepreneurship Department"
    if "transport" in sr:
        return "Roads & Transport", "Transport Department, Punjab"
    if "communication" in sr:
        if any(k in tl for k in ["hospital", "health", "medical"]):
            return "Health", "Communication & Works (C&W) Department, Punjab"
        if any(k in tl for k in ["college", "school", "university"]):
            return "Education", "Communication & Works (C&W) Department, Punjab"
        if any(k in tl for k in ["police", "court", "jail", "judicial"]):
            return "Public Safety & IT", "Communication & Works (C&W) Department, Punjab"
        return "Roads & Transport", "Communication & Works (C&W) Department, Punjab"
    if "housing" in sr or "hud" in sr:
        if any(k in tl for k in ["wasa", "water", "sewerage", "drain", "storm", "tube well", "tubewell", "filtration", "sanitation", "wastewater", "disposal"]):
            return "Water & Sanitation", "WASA Lahore / HUD&PHE Department"
        if any(k in tl for k in ["road", "bridge", "underpass", "flyover", "ring road", "tepa", "chowk", "corridor", "carpeting"]):
            return "Roads & Transport", "HUD&PHE / TEPA / LDA Lahore"
        if any(k in tl for k in ["park", "green", "horticulture", "pha"]):
            return "Environment & Waste", "PHA / HUD&PHE Department"
        return "Local Civic & Sports", "HUD&PHE Department, Punjab"
    if "irrigation" in sr:
        return "Water & Sanitation", "Irrigation Department, Punjab"
    if "environment" in sr or "forestry" in sr:
        return "Environment & Waste", f"{sector_raw} Department, Punjab"
    if "police" in sr or "home" in sr or "judiciary" in sr or "prosecution" in sr:
        return "Public Safety & IT", f"{sector_raw} Department, Punjab"
    if "planning" in sr or "services" in sr or "information" in sr or "board of revenue" in sr:
        if any(k in tl for k in ["it", "digital", "software", "data", "safe cit", "system", "cyber", "smart"]):
            return "Public Safety & IT", f"{sector_raw} Department, Punjab"
        return "Public Safety & IT", f"{sector_raw} Department, Punjab"
    return "Local Civic & Sports", f"{sector_raw} Department, Punjab"


def infer_tehsil_and_corridor(title: str, location: str) -> Tuple[str, str, str]:
    tl = title.lower()
    # Specific Lahore localities -> Tehsil + Corridor
    city_rules = [
        (["walled city", "circular road", "circular rd", "akbari mandi", "shahalam", "shah alam", "bhati", "lohari", "taxali", "mori gate", "dehli gate", "delhi gate", "sheranwala"], "Lahore City", "Circular Road / Walled City"),
        (["lady willingdon", "mayo hospital", "anarkali", "gcu", "government college university", "katchery", "haji camp", "laxmi", "mcleod", "chauburji", "data darbar", "badami bagh", "ravi", "shahdara", "minar-e-pakistan", "greater iqbal", "iqbal park", "mozang", "nabha", "gawal mandi", "patiala", "tolinton", "museum", "secretariat", "high court", "king edward", "fatima jinnah", "ganga ram"], "Lahore City", "Central Lahore / Ravi Corridor"),
        (["ferozepur", "ichhra", "shadman", "mazang", "jail road", "gulberg", "liberty", "main boulevard", "gaddafi", "nishtar park", "model town", "garden town", "faisal town", "barkat market", "johar town", "township", "kot lakhpat", "quaid-e-azam industrial", "punjab university", "jinnah hospital", "children hospital", "childrens hospital", "sheikh zayed", "services hospital", "pic", "punjab institute of cardiology", "walton", "khalid butt"], "Model Town", "Ferozepur Road / Model Town"),
        (["qurban lines", "cantt", "cavalry", "dha", "bedian", "airport", "allama iqbal", "burki", "barki", "garhi shahu", "dharmpura", "mughalpura", "harbanspura", "canal", "askari", "fortress", "cmh", "governor", "mall road", "davis road", "egerton", "abbott road", "abbot road", "chamba", "bagh-e-jinnah", "lawrence", "race course", "jillani"], "Cantt", "Canal Bank / Cantt"),
        (["shalimar", "baghbanpura", "lakhodair", "mahmood booti", "mehmod booti", "daroghawala", "singhpura", "gt road", "g.t. road", "wagah", "tajpura", "salamtpura", "salamatpura", "shadbagh", "misri shah", "china scheme", "gujjarpura", "saggian", "uet", "kot khawaja saeed"], "Shalimar", "GT Road / Shalimar"),
        (["raiwind", "nishtar town", "gajjumatta", "gajjumata", "valencia", "pine avenue", "kahna", "chung", "thokar", "multan road", "shahpur kanjra", "sundar", "lake city", "bahria", "manga", "jatti umra", "kamahan", "lidher", "rohi nullah", "butcher khana", "ring road", "southern loop", "green town", "wapda town"], "Raiwind", "Raiwind / Southern Corridor"),
    ]
    for keywords, tehsil, corridor in city_rules:
        for kw in keywords:
            if kw in tl:
                return f"{tehsil} Tehsil, Lahore", tehsil, corridor

    return "Lahore District", "Lahore District-Wide", "District-Wide"


def parse_approval_date(approval: str) -> Tuple[str, bool]:
    ap = approval.strip()
    if "un-approved" in ap.lower() or "unapproved" in ap.lower():
        return "2026-06-16", False
    m = re.match(r"(\d{2})-(\d{2})-(\d{4})", ap)
    if m:
        dd, mm, yyyy = m.group(1), m.group(2), m.group(3)
        return f"{yyyy}-{mm}-{dd}", True
    return "2026-06-16", True


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--adp26", default="/tmp/adp_26_27.pdf")
    parser.add_argument("--adp25", default="/tmp/adp_25_26.pdf")
    args = parser.parse_args()

    VERIFIED_TENDERS: List[Dict[str, Any]] = json.loads(json.dumps(BASE_VERIFIED_TENDERS))
    apply_high_confidence_tender_links(VERIFIED_TENDERS)

    # Build tender reverse-link index
    tender_links_by_adp: Dict[str, List[str]] = {}
    for t in VERIFIED_TENDERS:
        for adp_id in t.get("linked_ids", []):
            tender_links_by_adp.setdefault(adp_id, []).append(t["id"])

    yoy_stats = Counter()

    if os.path.exists(args.adp26) and os.path.exists(args.adp25):
        s26 = parse_adp_pdf(args.adp26, True)
        s25 = parse_adp_pdf(args.adp25, False)

        by_canon25: Dict[str, List[Dict[str, Any]]] = {}
        for v in s25.values():
            by_canon25.setdefault(v["canon"], []).append(v)

        # Filter strictly Lahore-exclusive schemes (location is Lahore only; exclude multi-district bundles)
        lahore_schemes = [
            v
            for v in s26.values()
            if re.fullmatch(r"Lahore", v["location"].strip(), re.I)
        ]

        adp_records: List[Dict[str, Any]] = []

        for v in lahore_schemes:
            rec_id = f"ADP-{v['id']}"
            sector, department = map_sector_and_dept(v["sector_raw"], v["title"])
            area, tehsil, corridor = infer_tehsil_and_corridor(v["title"], v["location"])
            pub_date, is_approved = parse_approval_date(v["approval"])

            est_pkr = round(v["est_cost_m"] * 1_000_000)
            spent_pkr = round(v["accum_exp_m"] * 1_000_000)
            budget_pkr = round(v["gtot_m"] * 1_000_000)
            cap_pkr = round(v["cap_m"] * 1_000_000)
            rev_pkr = round(v["rev_m"] * 1_000_000)

            # Match against FY 2025-26 ADP Book
            cands = by_canon25.get(v["canon"], [])
            prev: Optional[Dict[str, Any]] = None
            if len(cands) == 1:
                prev = cands[0]
            elif len(cands) > 1:
                prev = next(
                    (c for c in cands if c["sector_raw"][:8].lower() == v["sector_raw"][:8].lower()),
                    cands[0],
                )

            if prev is None:
                diff_tag = "New in FY 2026–27"
                yoy = {
                    "matched_25_26": False,
                    "prev_est_cost_pkr": None,
                    "prev_spent_pkr": None,
                    "prev_budget_pkr": None,
                    "cost_delta_pkr": None,
                    "spent_delta_pkr": None,
                    "diff_tag": diff_tag,
                }
            else:
                prev_cost = round(prev["est_cost_m"] * 1_000_000)
                prev_spent = round(prev["accum_exp_m"] * 1_000_000)
                prev_budget = round(prev["gtot_m"] * 1_000_000)
                cost_delta = est_pkr - prev_cost
                spent_delta = spent_pkr - prev_spent

                if abs(cost_delta) >= 50_000:
                    diff_tag = "Cost Revised"
                elif spent_delta >= 50_000:
                    diff_tag = "Expenditure Increased"
                elif prev_budget > 0:
                    diff_tag = "No Expenditure Delta"
                else:
                    diff_tag = "Carry-Over Unchanged"

                yoy = {
                    "matched_25_26": True,
                    "prev_est_cost_pkr": prev_cost,
                    "prev_spent_pkr": prev_spent,
                    "prev_budget_pkr": prev_budget,
                    "cost_delta_pkr": cost_delta,
                    "spent_delta_pkr": spent_delta,
                    "diff_tag": diff_tag,
                }

            yoy_stats[diff_tag] += 1

            if not is_approved:
                status = "Unknown"
                progress = "Not published"
            elif spent_pkr > 0 and est_pkr > 0:
                pct = min(100, round((spent_pkr / est_pkr) * 100))
                status = "Published"
                progress = f"{pct}% financial progress (PKR {v['accum_exp_m']:.2f}M spent of {v['est_cost_m']:.2f}M est.)"
            else:
                status = "Budgeted"
                progress = f"0% financial progress (approved {v['approval']})"

            linked_ids = list(tender_links_by_adp.get(rec_id, []))
            tl = v["title"].lower()
            if "wasa" in department.lower() and ("circular" in tl or "walled city" in tl) and "WASA-LHR-2026-CGWC" not in linked_ids:
                linked_ids.append("WASA-LHR-2026-CGWC")
            if "nawaz sharif medical district" in tl and "IDAP-2026-PQ-56" not in linked_ids:
                linked_ids.append("IDAP-2026-PQ-56")
            if "p&d board" in tl and "up-lifting" in tl.replace("uplifting", "up-lifting"):
                for tid in ("CNW-LHR-2026-PND-CORR", "CNW-LHR-2026-PND-OFF"):
                    if tid not in linked_ids:
                        linked_ids.append(tid)
            if "punjab performance management unit" in tl or "ppmu" in tl:
                if "CNW-LHR-2026-PPMU" not in linked_ids:
                    linked_ids.append("CNW-LHR-2026-PPMU")
            if "water and waste water management" in tl or "lwwmp" in tl:
                if "WASA-LHR-2025-LWWMP" not in linked_ids:
                    linked_ids.append("WASA-LHR-2025-LWWMP")
            if "ppic 3" in tl or "ppic3" in tl:
                for tid in ("PSCA/13/23rd November/26-27", "PSCA/2025-05-22-AV"):
                    if tid not in linked_ids:
                        linked_ids.append(tid)

            notes_parts = [
                f"Punjab ADP 2026-27 (GS {v['gs']}, {v['sector_raw']}).",
                f"Approval: {v['approval']}.",
                f"Total Est. Cost: PKR {v['est_cost_m']:,.3f}M; Accum. Exp. up to June 2026: PKR {v['accum_exp_m']:,.3f}M; FY 2026-27 Provision: PKR {v['gtot_m']:,.3f}M (Cap. {v['cap_m']:,.3f}M + Rev. {v['rev_m']:,.3f}M).",
            ]
            if yoy["matched_25_26"]:
                notes_parts.append(
                    f"YoY vs FY 2025-26 ADP: Prev. Est. Cost PKR {prev['est_cost_m']:,.3f}M, Prev. Accum. Exp. PKR {prev['accum_exp_m']:,.3f}M ({diff_tag})."
                )
            else:
                notes_parts.append("YoY: Not present in FY 2025-26 ADP Book (New in FY 2026-27).")

            adp_records.append(
                {
                    "id": rec_id,
                    "gs_no": v["gs"],
                    "title": v["title"],
                    "type": "scheme",
                    "department": department,
                    "adp_sector_raw": v["sector_raw"],
                    "sector": sector,
                    "amount_pkr": budget_pkr,
                    "total_cost_pkr": est_pkr,
                    "spent_pkr": spent_pkr,
                    "cap_pkr": cap_pkr,
                    "rev_pkr": rev_pkr,
                    "approval_status": "Approved" if is_approved else "Un-Approved",
                    "status": status,
                    "area": area,
                    "tehsil": tehsil,
                    "corridor": corridor,
                    "published_date": pub_date,
                    "progress": progress,
                    "source_name": f"Punjab ADP 2026-27 Book (GS {v['gs']})",
                    "source_url": "https://pnd.punjab.gov.pk/system/files/ADP%202026-27%20Book.pdf",
                    "is_sample": False,
                    "notes": " ".join(notes_parts),
                    "yoy": yoy,
                    "linked_ids": linked_ids,
                    "disclosure": {
                        "has_estimate_or_budget": est_pkr > 0 or budget_pkr > 0,
                        "has_evaluation_or_award": False,
                        "has_location": tehsil != "Lahore District-Wide",
                        "has_primary_pdf": True,
                    },
                }
            )

        # Sort ADP records by FY 2026-27 budget descending so flagship items appear first
        adp_records.sort(key=lambda r: (-r["amount_pkr"], -r["total_cost_pkr"], r["id"]))
    else:
        existing_path = "src/data/lahore_public_money_verified.json"
        if not os.path.exists(existing_path):
            raise FileNotFoundError(
                f"ADP PDFs not found ({args.adp26}, {args.adp25}) and no cached {existing_path} exists."
            )
        with open(existing_path, "r", encoding="utf-8") as f:
            existing_data = json.load(f)
        adp_records = [r for r in existing_data if r.get("type") == "scheme"]
        for r in adp_records:
            rec_id = r["id"]
            linked_ids = [
                lid
                for lid in r.get("linked_ids", [])
                if not lid.startswith(("PSCA", "LDA", "WASA", "LWMC", "IDAP", "CNW"))
            ]
            for tid in tender_links_by_adp.get(rec_id, []):
                if tid not in linked_ids:
                    linked_ids.append(tid)
            tl = r.get("title", "").lower()
            dept = r.get("department", "").lower()
            if "wasa" in dept and ("circular" in tl or "walled city" in tl) and "WASA-LHR-2026-CGWC" not in linked_ids:
                linked_ids.append("WASA-LHR-2026-CGWC")
            if "nawaz sharif medical district" in tl and "IDAP-2026-PQ-56" not in linked_ids:
                linked_ids.append("IDAP-2026-PQ-56")
            if "p&d board" in tl and ("up-lifting" in tl or "uplifting" in tl):
                for tid in ("CNW-LHR-2026-PND-CORR", "CNW-LHR-2026-PND-OFF"):
                    if tid not in linked_ids:
                        linked_ids.append(tid)
            if "punjab performance management unit" in tl or (
                "ppmu" in tl and "performance" in tl
            ):
                if "CNW-LHR-2026-PPMU" not in linked_ids:
                    linked_ids.append("CNW-LHR-2026-PPMU")
            if "water and waste water management" in tl or "lwwmp" in tl:
                if "WASA-LHR-2025-LWWMP" not in linked_ids:
                    linked_ids.append("WASA-LHR-2025-LWWMP")
            if "ppic 3" in tl or "ppic3" in tl:
                for tid in ("PSCA/13/23rd November/26-27", "PSCA/2025-05-22-AV"):
                    if tid not in linked_ids:
                        linked_ids.append(tid)
            r["linked_ids"] = linked_ids
            diff_tag = (r.get("yoy") or {}).get("diff_tag")
            if diff_tag:
                yoy_stats[diff_tag] += 1
        adp_records.sort(key=lambda r: (-r["amount_pkr"], -r.get("total_cost_pkr", 0), r["id"]))

    # Ensure bidirectional links for auto-linked schemes
    adp_by_id = {r["id"]: r for r in adp_records}
    for t in VERIFIED_TENDERS:
        for aid in list(t.get("linked_ids", [])):
            if aid in adp_by_id and t["id"] not in adp_by_id[aid]["linked_ids"]:
                adp_by_id[aid]["linked_ids"].append(t["id"])
    for a in adp_records:
        for tid in a["linked_ids"]:
            for t in VERIFIED_TENDERS:
                if t["id"] == tid and a["id"] not in t["linked_ids"]:
                    t["linked_ids"].append(a["id"])

    all_records = VERIFIED_TENDERS + adp_records

    os.makedirs("public/data", exist_ok=True)
    os.makedirs("src/data", exist_ok=True)

    json_paths = [
        "public/data/lahore_public_money_verified.json",
        "src/data/lahore_public_money_verified.json",
    ]
    for jp in json_paths:
        with open(jp, "w", encoding="utf-8") as f:
            json.dump(all_records, f, ensure_ascii=False, indent=2)

    csv_headers = [
        "id",
        "title",
        "type",
        "department",
        "sector",
        "amount_pkr",
        "total_cost_pkr",
        "spent_pkr",
        "status",
        "approval_status",
        "area",
        "tehsil",
        "corridor",
        "published_date",
        "progress",
        "yoy_diff_tag",
        "yoy_cost_delta_pkr",
        "yoy_spent_delta_pkr",
        "linked_ids",
        "source_name",
        "source_url",
        "is_sample",
        "notes",
    ]
    with open("public/data/lahore_public_money_verified.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(csv_headers)
        for r in all_records:
            yoy = r.get("yoy") or {}
            writer.writerow([
                r["id"],
                r["title"],
                r["type"],
                r["department"],
                r["sector"],
                r["amount_pkr"],
                r.get("total_cost_pkr", 0),
                r.get("spent_pkr", 0),
                r["status"],
                r.get("approval_status", ""),
                r["area"],
                r.get("tehsil", ""),
                r.get("corridor", ""),
                r["published_date"],
                r["progress"],
                yoy.get("diff_tag", ""),
                yoy.get("cost_delta_pkr", ""),
                yoy.get("spent_delta_pkr", ""),
                ";".join(r.get("linked_ids", [])),
                r["source_name"],
                r["source_url"],
                "false",
                r["notes"],
            ])

    print(f"Wrote {len(VERIFIED_TENDERS)} tenders + {len(adp_records)} Lahore ADP schemes = {len(all_records)} total verified records.")
    print("YoY Stats:", dict(yoy_stats))
    print("Tehsil counts:", dict(Counter(r["tehsil"] for r in all_records)))


if __name__ == "__main__":
    main()
