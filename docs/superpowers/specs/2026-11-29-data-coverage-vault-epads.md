# Data Pass: Coverage · Vault · e-PADS Fields

**Date:** 2026-11-29  
**Scope:** Items 1–3 from data roadmap

## 1. Tehsil coverage rate + tagging queue

- Compute: tagged (named tehsil) vs `Lahore District-Wide` vs missing
- UI panel: rates by type (scheme/tender), PKR share untagged
- Queue: district-wide schemes ranked by amount for manual/RTI locality review
- Artifact: `src/data/tehsil_tagging_queue.json` (rebuildable)

## 2. Multi-agency evaluation vault

- Unified index at `sources/eval_vault/index.json`
- Agency folders: `psca` (symlink/alias to existing `sources/psca_evals`), `lda`, `lwmc`, `wasa`, `idap`
- Manifest entries: `agency`, `record_id`, `remote_url`, `local_file`, `status` (`stored` | `linked` | `pending`)
- Script: `scripts/build_eval_vault_index.py`
- No fabricating PDFs: store when downloadable; otherwise register portal URL as linked

## 3. e-PADS / PPRA structured fields

- New optional `procurement` on tender records:
  - `portal`, `tender_ref`, `closing_date`, `procedure`, `notice_url`, `evaluation_url`, `local_pdf`, `epads_ref`, `ppra_ref`
- Enrich known LDA/WASA/LWMC/IDAP/PSCA rows from existing notes + URLs
- Surface in record detail modal; keep notes as free text
