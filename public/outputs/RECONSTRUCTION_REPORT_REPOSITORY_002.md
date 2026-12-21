# Emo-AI — Repository Reconstruction Report (`REPOSITORY-002`)

**Packaged:** December 21, 2026  
**Archive Filename:** `EMO_AI_REPOSITORY_002.zip`  
**External Checksum Receipt:** `EMO_AI_REPOSITORY_002.sha256.txt` *(delivered outside ZIP to prevent self-hash circularity — resolves Directive 007 `INT-02` / `CTR-07`)*  
**Mode:** Preservation, organization, diff generation, and packaging (**zero source modifications**)

## What Is New in `REPOSITORY-002` (vs. `REPOSITORY-001`)
1. Includes **all 7 separate Directive 007 Markdown reports** (`02_AUDITS/audit_007/`, `05_WORKERS/gemini/findings/`, `09_SOURCE_ARCHIVE/public/outputs/`).
2. Unpacks **all 9 Directive 003 focus Python files** directly into `06_IMPLEMENTATION/snapshots/d003_focus_source/` alongside `directive_003_code.zip`.
3. Adds **`06_IMPLEMENTATION/CODE_LINEAGE_AND_DIFFS.md`** plus exact unified `.patch` diffs (`D002 → D003` and `D005.1 → D006.1 Batch 1`).
4. Includes the non-canonical **Psychological Correspondence Working Note** (`04_RESEARCH/working_notes/PSYCHOLOGICAL_CORRESPONDENCE_DRAFT_2026-12-18.md`).
5. Resolves Directive 007 packaging findings:
   - **`INT-01`:** `PROJECT_MANIFEST.md` now lists both copied source mappings (`297`) **and** a dedicated Generated Administrative & Diff Documents section.
   - **`INT-02` / `CTR-07`:** External SHA-256 receipt delivered as `EMO_AI_REPOSITORY_002.sha256.txt`; prior standalone report archived distinctly as `REPOSITORY_001_PACKAGING_RECEIPT.md`.
   - **`MSG-03`:** Added cited-name-to-ingestion-filename cross-reference table in `SOURCE_REGISTER.md`.

## Summary Counts
- **Accessible source files preserved verbatim in `09_SOURCE_ARCHIVE/`:** `115`
- **Total copied source/canonical entries in `PROJECT_MANIFEST.md`:** `297`
- **Live `emo-ai-lab/` files:** `77` (untouched; post-D006.1 Batch 1 `engine_sha256 = 6847a3bc70e17ee9`)
- **Frozen D005.1 baseline tarball:** `76/76` (`engine_sha256 = 8b0a88a388d7ae29`)
- **Directive 003 focus Python files (unpacked + ZIP):** `9`
- **Directive 007 separate reports included:** `7`

*Verify final ZIP integrity and SHA-256 against the accompanying external receipt `EMO_AI_REPOSITORY_002.sha256.txt`.*

---

## Verified External Receipt Snapshot
```
EMO-AI REPOSITORY-002 PACKAGING RECEIPT
Archive:      EMO_AI_REPOSITORY_002.zip
Size:         9811639 bytes (9.36 MB)
SHA-256:      f14de8524c36712bc43628ef4baadd3f1a0217ab29a41c1cd3390c84e6d55cfd
CRC testzip:  PASS (None)
Files:        308 (308/308 SHA-256 verified)
Directories:  97 (all 10 root dirs + subdirs incl. empty dirs)
Sources:      115 unmodified originals in 09_SOURCE_ARCHIVE/
```
