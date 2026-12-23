# Changelog

All notable repository changes are recorded here. This is a cross-branch project ledger: entries identify the branch containing each commit, and each linked commit exposes the complete GitHub file-level change list. A changelog entry records repository history; it does not certify that code is correct, accepted, or release-ready.

## Unreleased

### Wrapper and Neural Observatory

- [7e57d80](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/7e57d80a4b46f59fc1f38d900f173187402fbd42) **`main`** — Added the Python engine wrapper/adapter, CLI, fuzzing support and wrapper tests; added the interactive neural-observatory application, visualization components and specifications, and associated research/audit artifacts. **167 files changed.** The linked commit is the authoritative file-by-file inventory. This records the actual location of the commit: it is on `main`, not currently on `test-wrapper`.

### P8 — Coordinate-local persistence

- [d31a586](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/d31a5866bd2e1c64415620b6492f456b0d952ce7) **`p8-coordinate-local-persistence`** — Added the P8 coordinate-local persistence specification, engine changes and P8 persistence tests. **7 files changed.** Its direct parent is P5–P7 commit `5a5ca60`; therefore this P8 branch contains the P5–P7 branch history as well as the P8 commit.
  
### P5–P7 — Coordinate independence

- [5a5ca60](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/5a5ca6021dcc0e38dd57d57280e0e990ffb02397) **`p5-p7-coordinate-independence`** — Updated the P5–P7 coordinate-independence verification record. **1 file changed.**
- [f2e0f11](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/f2e0f114ea9addccf89d5d9c0d1f98b05725008b) **`p5-p7-coordinate-independence`** — Added the P5–P7 coordinate-isolation and provenance-gate workstream, including its specifications, experiment/configuration material, implementation, results, rollback artifacts and tests. **97 files changed.**

### Project control and architecture documentation

- [943aa03](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/943aa032bf5c3c53320487ec730838a30f5ed025) **`bio-atlas-spatial-architecture`** — Standardized Project Control document IDs and filenames, moved the controlled documents into `00_PROJECT_CONTROL/`, and removed the inconsistent prior paths.
- [7b4aa62](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/7b4aa627df4d2fe234ffae6b6e0f6689429aafdb) **`bio-atlas-spatial-architecture`** — Added the contributor-handoff document; its original committed path/name was malformed and was corrected in `943aa03`.
- [13ada36](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/13ada36a19bf09d179249cbc5aa1727ffce5408d) **`bio-atlas-spatial-architecture`** — Added development and authorization rules covering permitted work by authorization state.
- [47b1f8f](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/47b1f8f5623a87d136c1028ab47f078138994605) **`bio-atlas-spatial-architecture`** — Added the architecture document register.
- [b9829a7](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/b9829a783e4977335685164cba2c6aafdf990710) **`bio-atlas-spatial-architecture`** — Added the document-control standard.
- [3688a11](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/3688a110b3d35dabb5338afd9c5b3ea2ee35674) **`bio-atlas-spatial-architecture`** — Added branch-baseline documentation.
- [05f2d8e](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/05f2d8e982e28a6dd0519ffc126dfbf0b23c2db3) **`bio-atlas-spatial-architecture`** — Added the project charter.
- [700a9b1](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/700a9b1af27fb22dcd86e6b1c035ba385f3a736e) **`bio-atlas-spatial-architecture`** — Added the initial architecture and documentation specification.

### Repository baseline and branch separation

- [69a3727](https://github.com/CapAhabb/Emo_strict_audit_-_fix/commit/69a3727a96120fe2c05f744243f1327e8d4ae77b) **branch point used by `main`, `test-wrapper`, and the P5–P7/P8 work** — Established the preserved repository snapshot and branch-separation approach, with the README/license attribution update. **300 files changed.** The linked commit is the full file inventory for this baseline snapshot.

## Branch placement notes

These notes describe the repository state observed when this changelog was assembled; they are not approvals to merge or move branches.

- `p5-p7-coordinate-independence` points to `5a5ca6021dcc0e38dd57d57280e0e990ffb02397`.
- `p8-coordinate-local-persistence` points to `d31a5866bd2e1c64415620b6492f456b0d952ce7` and descends from the P5–P7 head.
- `test-wrapper` points to `69a3727a96120fe2c05f744243f1327e8d4ae77b`; it does **not** currently contain wrapper commit `7e57d80`.
- Wrapper/observatory commit `7e57d80` is on `main` and is also in the ancestry of `bio-atlas-spatial-architecture`.
- No branch was merged, rebased, force-pushed, or otherwise moved while preparing this changelog.

## Interpretation and verification limits

- File counts above are GitHub's changed-file counts for the cited commits. The commit links are the complete file-level record; this changelog intentionally summarizes each commit rather than duplicating hundreds of paths.
- A commit containing tests or an audit report does not, by itself, establish that the current branch passes those tests or that the work is accepted.
- This is an Unreleased history ledger, not a release declaration.
