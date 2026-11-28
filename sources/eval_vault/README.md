# Evaluation PDF vault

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
