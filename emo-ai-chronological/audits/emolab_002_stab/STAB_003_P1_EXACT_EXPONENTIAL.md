# STAB-003 — P1: EXACT Solver Exponential Updates

**Status:** Implemented and verified; P1 rollback point recorded.  
**Authorization:** User authorized P1–P4 in order on 2026-12-21.  
**Scope:** P1 only. P2–P4 remain unmodified and pending.

## Baseline and preservation

- Pre-change Git commit: `a6cdeee3b5f518070a565726b03b55faa7eef120`.
- Preserved tag: `pre-p1p4-20261221`.
- Full rollback bundle: `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P1_P4_20261221.bundle`.
- Bundle SHA-256: `96d0f7f973691ad49200f5958e08b0a7d9783ae6d679d280258afe724c76ee0e`.
- Original `EMO_AI_REPOSITORY_002.zip` and `09_SOURCE_ARCHIVE/` were not modified.
- Live source baseline engine fingerprint before P1: `fd0caf0064a695d6` (distinct from playbook's `6847a3bc70e17ee9`).

## Changes

1. Replaced the explicit midpoint Euler updates for P and B in `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py` under `IntegrationMethod.EXACT` with frozen-coefficient closed-form exponential updates.
2. P update uses the existing escalation drive law evaluated at P=0 to recover the nonnegative forcing term, then solves `dP/dt = alpha_up*F*(1-P) - alpha_down*P` analytically over the step. Architecture C mode-1 decay rate is preserved.
3. B update uses coordinate-local displacement/dwell/provenance gates and analytically combines gated migration with the independent BOUNDED_ANCHOR restoring term.
4. Kept the existing exact primary E update and EXACT-to-RK4 fallback unchanged.
5. Added `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_p1_exact_exponential.py` with four regression tests: large-dt P decay, large-dt baseline migration, closed-gate anchor restoration, and frozen-baseline invariance.

## Numerical contract and limitation

The P and B formulas are exact for coefficients frozen over the step (`E_mid`, `R_pos`, and `u_arr`). They are not claimed to be the exact solution of the fully coupled system when those coefficients vary continuously inside the step. Dwell/gate threshold crossings and boundary clamp policy are separate concerns; P2 will address baseline hard clamps. P1 does not change the global `[0,1]` domain clipping behavior.

## Verification

- Test environment: Python 3.14.10; pinned lockfile dependencies installed in `/tmp/emolab-p1p4-venv` because the USB filesystem does not support the symlink required for an in-repository venv.
- Pre-change full suite: **84 passed**.
- P1 targeted plus Directive 006.1 regression suite: **38 passed**.
- Post-P1 full suite: **88 passed**.
- `git diff --check`: passed before commit.
- Tests rewrite reproducibility metadata in two historical counterexample JSONs; those generated metadata-only changes were restored after verification. Historical result payloads remain unchanged.

## Rollback

To return to the exact pre-P1 repository state, use the `pre-p1p4-20261221` tag or restore `EMOLAB_PRE_P1_P4_20261221.bundle`. P1 itself is committed separately; revert the P1 commit to undo only this stage while retaining the pre-existing repository history.

## File hashes at P1 verification

- `integration.py`: `4c2b1198b838d123bf00829e8761f324f1f48096227136335747a6dca5295ba4`
- `test_p1_exact_exponential.py`: `9abfaa971457ef713628eb0e447e04396b4bf22f6fbb9e89225340cc2a2f93ee`
- Engine fingerprint (first 16 hex chars of combined source hash): `3c630ff00f1efbf4`.

## Files changed in P1

- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_p1_exact_exponential.py` (new)
- `08_CHANGE_CONTROL/stabilization/STAB_003_P1_EXACT_EXPONENTIAL.md` (this record)
