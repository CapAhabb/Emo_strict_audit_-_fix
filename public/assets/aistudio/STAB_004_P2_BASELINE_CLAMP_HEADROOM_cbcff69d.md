# STAB-004 — P2: Baseline Hard Clamps and Bounded Headroom

**Status:** Implemented and verified; P2 rollback point recorded.  
**Authorization:** User authorized P1–P4 in order on 2026-12-21.  
**Scope:** P2 only. P3–P4 remain pending.

## Baseline and preservation

- P2 pre-change commit: `a9db78ab6f041b47f8575bbb29426e2a96fe3331` (P1 complete).
- Preserved tag: `pre-p2-20261221`.
- P2 rollback bundle: `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P2_20261221.bundle`.
- Bundle SHA-256: `f2aa4b43daf2964d66c33a03570811ed0628a115648aa3d224f229a9c1decd42`.
- P1 commit and original pre-P1 rollback bundle remain intact.
- Original handoff ZIP and archived historical source/results were not modified; test-generated reproducibility-only edits to two counterexample JSONs were restored after verification.

## Changes

1. `BaselineConfig` now rejects invalid clamp intervals; required invariant is `0 < clamp_min < clamp_max < 1`.
2. `integrate_step` now hard-clamps B to the configured interval for every non-FROZEN baseline policy, regardless of integration method. FROZEN remains exempt so strict-boundary diagnostics remain possible.
3. A baseline hard clamp increments `clip_events` and records the raw E/B/P extrema plus the configured interval in `IntegrationDiagnostics.notes`.
4. `_rhs` and the EXACT midpoint excursion calculation now use the same `BaselineConfig.clamp_min/clamp_max` values as the baseline state clamp.
5. `SimulationConfig` now selects `CLAMPED_BASELINE` by default for escalation-coupled architectures B1/B2/B3/C. Architecture A retains `STRICT_EXACT` by default. Explicit `STRICT_EXACT` remains available as a diagnostic override.
6. Snapshot headroom metrics now use the same configured clamp interval as the engine.
7. Updated the old D8 regression expectation: adaptive baseline overshoot is now clamped to `clamp_max=0.95`, not merely to the global `[0,1]` state domain.
8. Added `test_p2_baseline_clamps.py` for EULER/EXACT/RK45 hard clamps, FROZEN exemption, bounded positive/negative headroom, default/explicit policy selection, and invalid clamp configuration.
9. P2 testing exposed a large-step P1 gate issue: using provisional `B_mid` for the displacement gate could move the midpoint to E and then close its own gate. The EXACT closed-form B gate now measures displacement against the step-start B while retaining midpoint E. This correction is included and tested in this P2 commit; P1 history remains preserved.

## Numerical contract

For adaptive policies, the returned B state is in `[clamp_min, clamp_max]`. Any raw B value outside that interval is diagnosed before clamping. `STRICT_EXACT` remains an explicit headroom diagnostic mode, but it does not disable the adaptive-state hard clamp. FROZEN states are not hard-clamped.

With the default interval `[0.05,0.95]`, either directional headroom denominator is at least `0.05`, bounding the corresponding unnormalized gain by `20x`. This is a mathematical bound from the configured interval, not a claim that all model behavior is stable.

## Verification

- Test environment: Python 3.14.10; pinned dependencies in `/tmp/emolab-p1p4-venv`.
- P2 targeted suite (P2 tests + baseline + coordinates + Directive 006.1): **48 passed**.
- Full post-P2 suite: **95 passed**.
- `git diff --check`: passed before commit.

## File hashes at P2 verification

- `baselines.py`: `89607b55477318fe2bd57fbb02d1e3c983e518c84ef323a5783090a42a00af39`
- `integration.py`: `32bc284c15a72f63c036a13349fd8e12e35759d87e145551e3f709b4f647284f`
- `simulation.py`: `ca0b6410dfc2d78255a105ff0acbd520f546888ee0ebdfcac8b790b94a9a0af6`
- `test_p2_baseline_clamps.py`: `21f3c5bba459988ab54841798a6ce146e01e8f02ab122ea48c2c8946080793b9`
- Engine fingerprint: `dd2d9c0ccd4a1651`.

## Rollback

To restore the P1-complete state immediately before P2, use tag `pre-p2-20261221` or bundle `EMOLAB_PRE_P2_20261221.bundle`. The P2 commit is separate and can be reverted without undoing P1.

## Files changed in P2

- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/baselines.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/simulation.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_directive_006_batch1.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_p2_baseline_clamps.py` (new)
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P2_20261221.bundle` (new)
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P2_20261221.bundle.sha256` (new)
- `08_CHANGE_CONTROL/stabilization/STAB_004_P2_BASELINE_CLAMP_HEADROOM.md` (this record)
