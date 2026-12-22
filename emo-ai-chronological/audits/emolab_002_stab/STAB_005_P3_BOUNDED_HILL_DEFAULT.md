# STAB-005 — P3: BOUNDED_HILL as Stabilized Default

**Status:** Implemented and verified; P3 rollback point recorded.  
**Authorization:** User authorized P1–P4 in order on 2026-12-21.  
**Scope:** P3 only. P4 remains pending.

## Baseline and preservation

- P3 pre-change commit: `f426ce9ac620512e623dcd8443b1673b974bbe65` (P1 and P2 complete).
- Preserved tag: `pre-p3-20261221`.
- P3 rollback bundle: `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P3_20261221.bundle`.
- Bundle SHA-256: `2454bd64a9e5e5036fdfe341afbfdeeac7f10827d7fbe8f0d9c2ebc83507400f`.
- Historical experiment reports and result artifacts were not rewritten. Test-generated reproducibility-only changes to two counterexample JSONs were restored after testing.

## Changes

1. Changed `EscalationConfig.modulation_law` default from `ORIGINAL` to `BOUNDED_HILL`.
2. Retained `ORIGINAL`, `MICHAELIS_MENTEN`, and `EXP_SATURATING` as explicit selectable laws.
3. The fully specified stabilized default parameters are `delta_lambda_max=0.50`, `delta_kappa_max=0.60`, `K_lambda=0.35` (`k_sat_lambda=0.35` in code), `K_kappa=0.25` (`k_sat_kappa=0.25` in code), and Hill exponent `n=1.0` (`hill_n=1.0` in code).
4. Updated all four escalation YAML examples (B1/B2/B3/C) to explicitly select `BOUNDED_HILL` and the stabilized parameters, and to use `CLAMPED_BASELINE`. The Architecture A baseline YAML remains `STRICT_EXACT`.
5. Pinned the historical ORIGINAL feedback-ablation and timestep reference experiments to `ModulationLaw.ORIGINAL`, including every causal ablation in the feedback-stability investigation. This prevents the default change from silently changing the historical experiment's meaning.
6. Updated the YAML test loader so an omitted boundary policy uses the architecture-dependent `SimulationConfig` default rather than forcing `STRICT_EXACT`.
7. Updated the live implementation README with current defaults and explicit historical-reproduction guidance. Historical reports are intentionally left unchanged.
8. Added `test_p3_bounded_hill_default.py` to verify default selection, monotonic/positive response, the 3.2x theoretical relative gain ceiling, explicit ORIGINAL formula reproduction, and continued availability of all four laws.

## Numerical contract

For the default Hill law:

`lambda(P) = lambda_0 * (1 - delta_lambda_max * P^n/(K_lambda^n + P^n))`

`kappa(P) = kappa_0 * (1 + delta_kappa_max * P^n/(K_kappa^n + P^n))`

Because `delta_lambda_max=0.50` and `delta_kappa_max=0.60`, the asymptotic relative modulation gain `(kappa/lambda)/(kappa_0/lambda_0)` is bounded above by `1.60/0.50 = 3.2`. With `P` restricted to `[0,1]`, the realized gain is no greater than that theoretical bound. This bounds modulation gain; it does not establish global stability or solve parameter identifiability.

## Verification

- Test environment: Python 3.14.10; pinned dependencies in `/tmp/emolab-p1p4-venv`.
- P3 targeted suite (P3 tests + Directive 002 + Directive 003 + YAML config/counterexample tests): **19 passed**.
- Full post-P3 suite: **99 passed**.
- Historical experiment modules and engine module passed `py_compile`.
- `git diff --check`: passed before commit.

## File hashes at P3 verification

- `escalation.py`: `45698ac4bc6a4327076ce868762c749bddce6a07069d17c249ebf6ae9bf9aa5d`
- `test_p3_bounded_hill_default.py`: `2a59be1bea756a8cb3798a0ebcd1cd2f1692354cdd134e79ff894087ac1be5c0`
- `feedback_stability.py`: `94e3156c7792a9d746679d4ae07ab0de36cd17a2a44f3a367bd9cef35d34d69e`
- `timestep_analysis.py`: `501348da022f622c28876f993b9a823bd2c6d46138624bc9bf35eeabf6a23acf`
- Engine fingerprint: `4cfc17850f50f7d5`.

## Rollback

To restore the P2-complete state immediately before P3, use tag `pre-p3-20261221` or bundle `EMOLAB_PRE_P3_20261221.bundle`. The P3 commit is separate and can be reverted without undoing P1/P2.

## Files changed in P3

- `06_IMPLEMENTATION/emo_ai_lab_live/src/emo_ai/escalation.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/configs/escalation_global.yaml`
- `06_IMPLEMENTATION/emo_ai_lab_live/configs/escalation_axis.yaml`
- `06_IMPLEMENTATION/emo_ai_lab_live/configs/escalation_directional.yaml`
- `06_IMPLEMENTATION/emo_ai_lab_live/configs/escalation_hybrid.yaml`
- `06_IMPLEMENTATION/emo_ai_lab_live/experiments/feedback_stability.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/experiments/timestep_analysis.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_configs_and_counterexamples.py`
- `06_IMPLEMENTATION/emo_ai_lab_live/tests/test_p3_bounded_hill_default.py` (new)
- `06_IMPLEMENTATION/emo_ai_lab_live/README.md`
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P3_20261221.bundle` (new)
- `08_CHANGE_CONTROL/rollback/EMOLAB_PRE_P3_20261221.bundle.sha256` (new)
- `08_CHANGE_CONTROL/stabilization/STAB_005_P3_BOUNDED_HILL_DEFAULT.md` (this record)
