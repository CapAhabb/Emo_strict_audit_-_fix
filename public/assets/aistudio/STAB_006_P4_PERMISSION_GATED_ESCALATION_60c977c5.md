# STAB-006 — P4: Active Corroborated-Event Escalation Gate

**Status:** Implemented and verified; P4 rollback point recorded.  
**Authorization:** User authorized P1–P4 in order on 2026-12-21.  
**Scope:** P4 only. No P5–P8 work authorized or performed.

## Baseline and preservation

- P4 pre-change commit: `787eb122018849df93e6a87fd89355e5e425fcbb` (P1–P3 complete).
- Preserved tag: `pre-p4-20261221`.
- P4 rollback bundle: `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P4_20261221.bundle`.
- Bundle SHA-256: `9bc6ef0e625ae6ef1e551bebf9a27f6f2381c02361ee10721b7be09d5afab1b2`.
- P1, P2, and P3 commits and their rollback bundles remain intact.
- Historical result JSONs rewritten with current runtime metadata during tests were restored; historical result payloads were not changed.

## Changes

1. Standard provenance policies now grant `permitted_for_escalation=True` only to corroborated events that pass quality/confidence/uncertainty checks. Primary acceptance remains separate: an uncorroborated external/subject-reported event may still drive primary E when accepted, but it cannot drive P or baseline migration.
2. `UNFILTERED_CONTROL` deliberately continues to bypass provenance restrictions as a negative control; it is not the standard runtime policy.
3. Simulation now aggregates two separate impulse vectors per interval: `u_step` for accepted primary input and `u_esc_step` for escalation-permitted input. `u_step` is incremented only inside the `permitted_for_primary` branch; rejected/quarantined events never enter the primary sum and carry zero effective impulse.
4. `integrate_step` accepts an optional `u_escalation` vector. Existing direct callers remain compatible: if omitted, the existing `u` vector is used for both channels. Simulation supplies the separately gated vector.
5. The escalation ODE and P1 EXACT closed-form update use only `u_escalation` for the shock component. The relative-excursion feedback component is enabled only while at least one active event permits escalation. With no active permitted event, P follows pure decay at `alpha_down` (or `alpha_down_mode1` for Architecture C mode 1).
6. This separate channel prevents an uncorroborated event from contributing shock input merely because a different corroborated event happens to be active in the same interval.
7. Updated the live mathematical specification with interval-midpoint `g_esc(t)`, separate `u_i^esc(t)`, explicit pure-decay behavior, and the non-implemented research-only `allow_unforced_r_feedback` note. Updated the live README to match. Historical upstream/canonical artifacts remain untouched.
8. `perm_base` remains a step-wide Boolean OR across active events (`perm_base = perm_base or dec.permitted_for_baseline`). Coordinate-local permission/dwell semantics and the possible cross-event baseline-gate interaction are explicitly deferred to P7; P4 did not silently change this behavior.
9. Added `test_p4_permission_gated_escalation.py` covering residual high excursion with no event, active-event shutoff and exact decay, uncorroborated primary-only acceptance, negative-control preservation, mixed-event channel isolation, and proof that rejected model-generated impulses do not alter the accepted-primary-only result.

## Mathematical contract

For each integration interval, `g_esc(t)=1` only if at least one active event covering the interval midpoint is permitted for escalation by the provenance policy. Otherwise `g_esc(t)=0`.

The primary aggregate `u_step` contains only impulses from events whose provenance decision sets `permitted_for_primary=True`; rejected/quarantined events are not added. The baseline permission aggregate remains step-wide OR and is left for P7.

The escalation drive is:

`F_S(t) = relative-excursion feedback + shock_eta * sum(u_i^esc) + coincidence term`.

When `g_esc(t)=0`, the drive is disabled and:

`dP/dt = -alpha_down * P`.

Under the EXACT solver's frozen decay coefficient, `P_next = P * exp(-alpha_down * dt)`. Architecture C mode 1 uses `alpha_down_mode1`. Residual high `R_pos` by itself cannot autonomously replenish escalation. No unforced-feedback research flag was added.

## Verification

- Test environment: Python 3.14.10; pinned dependencies in `/tmp/emolab-p1p4-venv`.
- P4 targeted suite: **19 passed** after adding the rejected/quarantined-primary-impulse isolation regression.
- Full post-P4 suite: **105 passed** (final full-suite rerun after the regression addition).
- `py_compile` passed for integration, simulation, provenance, and escalation modules.
- `git diff --check`: passed before commit.

## File hashes at P4 verification

- `integration.py`: `699182d85e9ca8b910cc5d5c711c4effa61a3065b559aa9eb5a9788952b14f04`
- `simulation.py`: `abf1dbaa6b94e161fb2d76a4a1cb2bccc9f5c6e0c14dc51dc0c6ad70d089704f`
- `provenance.py`: `3d0accd43822ba20a43124d2b83092eadbfa782762ce262ff46733f2b6c06725`
- `escalation.py`: `71aace35c2f0b3f3fe0d0763b3973d9adbe4a73087ae98714c5bfa48c23afab9`
- `test_p4_permission_gated_escalation.py` (final 6-regression file): `a279f931c691f16f852a4385ed548c0e0d21399cb8b0ed30c1f408319d644c4e`
- `MATHEMATICAL_SPECIFICATION.md` (final §5.1 clarification): `5d7226fd1ceec6bd52bfcc3bcef21e371964ef9cbed5e2430af4bbf8190ea3d2`
- `README.md` (final P4 gate and P7 note): `0ca553e184c0758581b8a508e01127108ce758f50f048a8772dfad860c13da77`
- Engine fingerprint: `0761d5ea7cdfa73a` (unchanged by the final regression/documentation-only closeout).

## Rollback

To restore the P3-complete state immediately before P4, use tag `pre-p4-20261221` or bundle `EMOLAB_PRE_P4_20261221.bundle`. The P4 commit is separate and can be reverted without undoing P1–P3.

## Files changed in P4

- `06_IMPLEMENTATION/emo_ai_lab_live/MATHEMATICAL_SPECIFICATION.md`
- `06_IMPLEMENTATION/emo_ai_lab_live/README.md`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/escalation.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/integration.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/provenance.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/simulation.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_p4_permission_gated_escalation.py` (new)
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P4_20261221.bundle` (new)
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P4_20261221.bundle.sha256` (new)
- `08_CHANGE_CONTROL/stabilization/STAB_006_P4_PERMISSION_GATED_ESCALATION.md` (this record)
