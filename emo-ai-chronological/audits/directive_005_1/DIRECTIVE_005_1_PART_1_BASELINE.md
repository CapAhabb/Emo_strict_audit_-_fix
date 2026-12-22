# Emo-AI — Directive 005.1 (Part 1 of 5): Context, Architecture & Repository Baseline

**Repository:** `/app/applet/emo-ai-lab`  
**Audit Type:** Strictly read-only (`Modification authorization: NONE`)  
**Canonical v0.1 Authority Applied:** December 18, 2026 design resolution — 3 paired axes (`X, Y, Z`), 6 independent directional state coordinates `E(t) = [E+X, E-X, E+Y, E-Y, E+Z, E-Z] in [0, 1]^6`, 6 adaptive baselines `B(t) in [0, 1]^6`, non-canceling. Twelve dimensions are **not** part of canonical v0.1. Recursive Adaptive State Spaces are a separate unauthorized research extension.  
**Pre/Post Read-Only Check:** `76` files recorded before and after inspection; **exact SHA-256 manifest match (`True`)**. Zero files created or modified inside `/app/applet/emo-ai-lab/`.

---

## 1. Objectives Assessment (001 — Answers at Part 1 Baseline)

| # | Objective Question | Part 1 Status | Concise Finding |
| :- | :--- | :--- | :--- |
| 1 | Does the corrected architecture change Directive 005 findings? | **Clarifies #1 only; execution findings unchanged** | Removes the 6-vs-12 *architectural ambiguity* raised in Directive 005 (now closed conceptually as 6 coordinates). Does **not** change the absence of an intuitive observer layer or any simulation/integration/provenance defect. |
| 2 | Does `B1` conform to the six-coordinate architecture? | **Conforming (geometry & non-cancellation)** | `dim(E) = 6`, `dim(B) = 6`, `dim(P) = 1`, ordering `(+X, -X, +Y, -Y, +Z, -Z)`, opposing activations never cancel. |
| 3 | Does documentation record the Dec 18, 2026 decision? | **Incomplete** | Docs use the 6-coordinate model per Directive 001, but do **not** record the Dec 18, 2026 design resolution or the exclusion of Recursive Adaptive State Spaces. |
| 4 | Do implementation defects remain? | **Yes (unchanged from Directive 005)** | `build_time_grid(custom_times)`, `RK4`/`RK45` baseline dwell double-advance, `EXACT` midpoint-Euler `B`/`P` update, silent `EXACT -> RK4` fallback, `B_next` clip omission, `NaN` `u` bypassing `non_finite_events`, and silent `P_init`/`mode` resets remain present (no modifications authorized). |
| 5 | Can numerical behavior be independently verified? | **Yes (environment active)** | Exact pinned packages from `requirements.lock.txt` run in `/tmp/d005_venv` (outside repo) with `PYTHONDONTWRITEBYTECODE=1`. *(Tests deferred/covered in later directive parts; Directive 005 ran `41 passed, 1 deselected`.)* |
| 6 | Do previous research results remain valid? | **Mixed (unchanged from Directive 005)** | `Opt4` and `ZeroOracle_Eopt4` unaffected by 6-coord/12-channel resolution or `P7 custom_times`; `P7` standalone & subsets with `P7`, `SC11`, and large-`dt` `EXACT` claims remain impacted until corrected. |
| 7 | Is the repository ready for controlled corrections? | **Pending later directive parts & authorization** | Baseline hashes and read-only guardrails are established; no Git repo exists, so external snapshots/manifests must track changes when authorized. |

---

## 2. Repository Baseline & Environment Inventory (002)

- **Repository Path:** `/app/applet/emo-ai-lab`
- **Git Availability:** **Absent** (no `.git` in `emo-ai-lab/` or `/app/applet/`; `get_reproducibility_metadata()` reports `"git_commit": "no_git_repo"`). No commit history or revisions invented.
- **Total Tracked Files (excluding `.venv`, `__pycache__`, `.pytest_cache`, `.git`, `.hypothesis`):** **`76`**
  - Root docs & manifests: `14` (`11` `*.md`, `pyproject.toml`, `requirements.txt`, `requirements.lock.txt`)
  - `configs/`: `6` (`5` core YAMLs + `configs/experiments/directive_003.yaml`)
  - `src/emo_ai/`: `10` Python modules
  - `experiments/`: `14` Python modules (including `__init__.py`)
  - `tests/`: `12` Python test modules
  - `results/`: `20` artifacts (`2` counterexample JSONs, `11` metrics JSONs, `7` PNG plots)
- **Combined Engine SHA-256 (`src/emo_ai/*.py`, matching `simulation.py:51–57`):**
  - Full: `8b0a88a388d7ae2907b861c74e040ed4be42f9fb4d4897b8f09da50866e21e8b`
  - Prefix (16-char): `8b0a88a388d7ae29`
- **Python & Test Environment:**
  - Isolated venv: `/tmp/d005_venv/bin/python` — **Python `3.11.2`** (system `/usr/bin/python3` is also `3.11.2` without scientific packages)
  - Installed versions: `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`, `pandas==3.1.2`
  - Safe temporary location outside repository: `/tmp/` (pre-audit manifest saved to `/tmp/d005_1_pre_manifest.json`).

### 2.1 Core Source-File SHA-256 Hashes (`src/emo_ai/`)

| File | Bytes | Full SHA-256 |
| :--- | ---: | :--- |
| `src/emo_ai/__init__.py` | 1,255 | `6897742598d638666f9d34dddbeece425c12627649707f22186f02a201f2dfbd` |
| `src/emo_ai/baselines.py` | 2,830 | `7c608f762877bd55368f65b77a31d4592fdfc9b6266cde923cfafc119cbfa025` |
| `src/emo_ai/coordinates.py` | 4,675 | `f7e69743274ce9cb5d1b80565b23b23ba27a5fca374d784dcf7b2e4866992bd6` |
| `src/emo_ai/escalation.py` | 11,095 | `9ab5332fbb430b3e49c5bed6de020cef2e626e9ecc2e17bfbfc51a30d5303d5c` |
| `src/emo_ai/integration.py` | 7,431 | `26f431388578b2e162b54483dab49ec6f382341768918f549a8d1a7bc64dfc17` |
| `src/emo_ai/metrics.py` | 2,289 | `b1d340b1d9036e03b926c1601d79050fe4c3918c18c4776355a4d3d5b9e22ba2` |
| `src/emo_ai/primary_dynamics.py` | 3,145 | `1d330c2c9af13fbb31a9a336147aec41d71ddcd70b2e386b31a34214c40badc6` |
| `src/emo_ai/provenance.py` | 4,423 | `94e74486a0dde6c1636442e258e0fa2d7b38a00c0575e6ab1bb23e6f87e53049` |
| `src/emo_ai/simulation.py` | 9,193 | `baced9de6acfd1908db8c52144d948ae753572357a51104c8745e6bb77af1b5a` |
| `src/emo_ai/state.py` | 4,490 | `3ff4fcd033fc5452628b3608c95758e6e0a86db9721a535c75bb7fe7bdab79a8` |

### 2.2 Complete Repository File Inventory (`76` Files, `sha256[:12]`)

<details>
<summary>Expand all 76 files with sizes and SHA-256 prefixes</summary>

```text
EXCITATION_PROTOCOL_DESIGN.md | 7031 | e2bb293e4d41
EXPERIMENT_DIRECTIVE_002_BASELINE.md | 9759 | 41684d406c92
EXPERIMENT_PROTOCOL.md | 4590 | d76e409a21ea
EXPERIMENT_REPORT.md | 21503 | 0fa86911944e
EXPERIMENT_REPORT_002.md | 8079 | d42e59aa1c72
EXPERIMENT_REPORT_003.md | 20656 | c7ddf9d5dfcf
FEEDBACK_STABILITY_ANALYSIS.md | 7056 | 358d67efbcb6
MATHEMATICAL_SPECIFICATION.md | 9842 | a1b45f217a90
PARAMETER_IDENTIFIABILITY_ANALYSIS.md | 8104 | 2cef3cdda6c5
README.md | 2625 | 52b8b6538c6a
SPECIFICATION_AUDIT.md | 9016 | 04cabeccbd9c
configs/baseline.yaml | 402 | d06f4793fc3a
configs/escalation_axis.yaml | 513 | 7466117b4076
configs/escalation_directional.yaml | 512 | c25e8bb13818
configs/escalation_global.yaml | 513 | 30c2743399b0
configs/escalation_hybrid.yaml | 683 | bce12e4ecd3e
configs/experiments/directive_003.yaml | 1871 | 1a58491b46c7
experiments/__init__.py | 83 | 9aa0d21aed56
experiments/architecture_comparison.py | 8964 | 0fb82d771adf
experiments/cli.py | 2920 | 40095a01551e
experiments/d003_exp_a_initial_conditions.py | 16610 | ccde3958eac0
experiments/d003_exp_b_stability_surface.py | 15744 | 6c6fb9f50858
experiments/d003_exp_c_protocol_opt.py | 16510 | b8e991490574
experiments/d003_exp_d_identifiability_levels.py | 11479 | c78031c63890
experiments/excitation_protocols.py | 6133 | 2dd11d2359b4
experiments/feedback_stability.py | 12319 | 9aeb47266903
experiments/history_experiments.py | 8404 | 0ba33a235734
experiments/identifiability_analysis.py | 18794 | 39bb57104966
experiments/scenarios.py | 14020 | c259a73aaa85
experiments/sensitivity_analysis.py | 5203 | 87f5b243be42
experiments/timestep_analysis.py | 4280 | 2ab456997fb9
pyproject.toml | 549 | f2f061346972
requirements.lock.txt | 381 | 83596e61b8d6
requirements.txt | 110 | 8ae41b8cf0e7
results/counterexamples/ce_stiff_euler_clipping.json | 625 | 4b1b504052cf
results/counterexamples/ce_unfiltered_self_reinforcement.json | 747 | a9d0656762a2
results/metrics/20261218T014733Z_951911_scenarios.json | 23393 | 444f56b97730
results/metrics/20261218T014856Z_ec2873_history_experiment.json | 5384 | 8030d4ed2a0e
results/metrics/20261218T014941Z_1b6dae_timestep_analysis.json | 5703 | 01258e08f3a5
results/metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json | 3046 | 4f22208aa97d
results/metrics/20261218T015430Z_8a9eb9_architecture_comparison.json | 9618 | 08b809fa73b6
results/metrics/d002_feedback_stability.json | 17333 | bb558f9fcfbf
results/metrics/d002_identifiability_2x2.json | 142032 | ae66f0b32cf2
results/metrics/d003_exp_a_initial_conditions.json | 46538 | 0fc811211db4
results/metrics/d003_exp_b_stability_surface.json | 15326 | 8c78ccd627ce
results/metrics/d003_exp_c_protocol_opt.json | 108070 | d744204640c8
results/metrics/d003_exp_d_identifiability_levels.json | 20573 | 17a39e54d2aa
results/plots/20261218T014848Z_subject_a_vs_b.png | 162566 | 93cc1006bfb2
results/plots/d002_feedback_stability.png | 231137 | dafc8c610550
results/plots/d002_identifiability_2x2.png | 120554 | ff4a00d743dd
results/plots/d003_exp_a_initial_conditions.png | 80416 | 1be3ea35f9a8
results/plots/d003_exp_b_stability_surface.png | 163780 | 9698497e8626
results/plots/d003_exp_c_protocol_opt.png | 125128 | 11e569c91583
results/plots/d003_exp_d_identifiability_levels.png | 144614 | a8d99b6ad5c9
src/emo_ai/__init__.py | 1255 | 6897742598d6
src/emo_ai/baselines.py | 2830 | 7c608f762877
src/emo_ai/coordinates.py | 4675 | f7e69743274c
src/emo_ai/escalation.py | 11095 | 9ab5332fbb43
src/emo_ai/integration.py | 7431 | 26f431388578
src/emo_ai/metrics.py | 2289 | b1d340b1d903
src/emo_ai/primary_dynamics.py | 3145 | 1d330c2c9af1
src/emo_ai/provenance.py | 4423 | 94e74486a0dd
src/emo_ai/simulation.py | 9193 | baced9de6acf
src/emo_ai/state.py | 4490 | 3ff4fcd033fc
tests/test_baselines.py | 1414 | 72ac5ae415ba
tests/test_configs_and_counterexamples.py | 5987 | e79027966bf2
tests/test_coordinates.py | 3269 | 0285e6cfa701
tests/test_directive_002.py | 10636 | 8f9aa647b1d5
tests/test_directive_003.py | 9055 | 1d1b503a0563
tests/test_escalation.py | 3204 | 25d3b25dc35d
tests/test_numerical_stability.py | 2485 | fc7d9267919f
tests/test_primary_dynamics.py | 1782 | 505cecf664cc
tests/test_properties.py | 3474 | 642e3bd9f042
tests/test_provenance.py | 1451 | e4718585252b
tests/test_state_integrity.py | 1474 | 970407750e2e
tests/test_stateful_sequences.py | 3267 | e82119141c21
```

</details>

---

## 3. Read-Only Preservation & File-Writing Scan (003)

- **Tests that write files inside repo:** `1` test only:
  - `tests/test_configs_and_counterexamples.py:78, 99, 127` (`test_counterexample_serialization_on_negative_controls`) creates `results/counterexamples/` and writes `ce_unfiltered_self_reinforcement.json` and `ce_stiff_euler_clipping.json`.
  - When running `pytest` read-only in later parts, use `PYTHONDONTWRITEBYTECODE=1 -p no:cacheprovider -k "not test_counterexample_serialization_on_negative_controls"`.
- **Experiment scripts that write files inside repo:** `cli.py`, `history_experiments.py`, `feedback_stability.py`, `identifiability_analysis.py`, `d003_exp_a_initial_conditions.py`, `d003_exp_b_stability_surface.py`, `d003_exp_c_protocol_opt.py`, `d003_exp_d_identifiability_levels.py` (all write JSON metrics and/or PNG plots under `results/`). Do not invoke their `__main__` entrypoints during read-only audits.
- **Safe temporary location:** `/tmp/` (outside `/app/applet/emo-ai-lab`).
- **Pre/Post State Verification:** Pre-manifest `/tmp/d005_1_pre_manifest.json` (`76` files) compared identically against post-inspection scan (`76` files, `EXACT_MATCH: True`).

---

## 4. Architecture Consistency Audit (004 — Canonical Six-Coordinate v0.1)

| Layer / Check | Verified Behavior | Exact Source Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Canonical ordering & axes** | `COORD_NAMES = ("+X", "-X", "+Y", "-Y", "+Z", "-Z")`, `AXIS_NAMES = ("X", "Y", "Z")`, `AXIS_PAIRS = ((0, 1), (2, 3), (4, 5))` | `state.py:10–12` | **Conforming** |
| **`dim(E) = 6`, `dim(B) = 6`** | `validate_vector6()` enforces exact `shape == (6,)`, finite, in `[0.0, 1.0]` for `E`, `B`, `raw_appraisal`, and coordinates inputs. | `state.py:23–31, 50–51`; `coordinates.py:51–52, 114, 120`; `provenance.py:54` | **Conforming** |
| **Config parameter shapes** | `lambda_0`, `kappa_0`, `tau_B`, `tau_anchor`, `B_anchor`, `theta_rel`, `weights`, `mod_lambda`, `mod_kappa`, `delta_lambda_max`, `delta_kappa_max`, `mode1_attractor_shift` all enforce `shape == (6,)`; coupling matrices enforce `(6, 6)` with zeroed diagonal. All 6 YAML files supply length-6 vectors (or scalar broadcast in `directive_003.yaml`, expanded explicitly in experiment loaders). | `primary_dynamics.py:22–28`; `baselines.py:31–35`; `escalation.py:65–74`; `configs/*.yaml` | **Conforming** |
| **Non-cancellation** | Opposing poles `(E_+k, E_-k)` remain independent in `primary_dynamics.py`, `baselines.py`, `escalation.py`, `integration.py`. `compute_non_destructive_net_summary()` is exported for read-only diagnostics only and is **never** imported or called by dynamics, simulation, or experiments. `compute_axis_conflict()` computes `min(E_+k, E_-k)` for snapshots/tests only. | `coordinates.py:112–121`; `simulation.py:98` | **Conforming** |
| **Unexpected 12-element vectors?** | **None.** Every `"12"` in code is either: (a) ODE concatenation `[E(6), B(6), P(p_dim)]` (`y[:6], y[6:12], y[12:12+p_dim]`), (b) total state-count accounting `12 + dim(P)`, or (c) the negative unit test rejecting `[0.0] * 12`. | `integration.py:155, 167`; `architecture_comparison.py:189`; `test_state_integrity.py:21` | **Conforming** |
| **Serialized result artifacts** | Scanned all `13` JSON files under `results/` (`76` vector keys: `E`, `B`, `final_E`, `final_B`, `max_E`, `min_E`, `sd_E`, `rmssd_E`, `R_pos_initial`, `R_neg_initial`): **`0` non-6 lengths**. | `results/**/*.json` | **Conforming** |
| **Silent broadcasting / truncation / expansion** | **None for `E` or `B`.** *Separate from `E`/`B`:* **`P` (escalation state)** allows `shape[0] in (1, 3, 6)` in `EmoState`, and `simulation.py:146–151` silently zeros `(3,)/(6,)` when mismatched to `B1`/`B2`, silently broadcasts `(1,)` to `(3,)/(6,)` for `B2`/`B3`, and retains unused `P` under `A`. | `state.py:53–54`; `simulation.py:146–151, 158` | **E/B: Conforming; P: Nonconforming (silent conversion)** |

---

## 5. Documentation Assessment (005 — Separated Status)

- **A. Conceptual decision:** **Resolved.** December 18, 2026 resolution confirms canonical v0.1 = 3 paired axes, 6 independent directional coordinates `E(t) in [0, 1]^6`, 6 baselines `B(t) in [0, 1]^6`, non-canceling; 12 dimensions excluded from v0.1; Recursive Adaptive State Spaces excluded as an unauthorized separate research extension.
- **B. Documentation:** **Incomplete (outdated / missing explicit resolution records).**
  - Existing docs (`README.md`, `MATHEMATICAL_SPECIFICATION.md`, `SPECIFICATION_AUDIT.md`, `EXPERIMENT_REPORT*.md`) consistently describe the 6-coordinate model.
  - **Missing / requiring later update (not edited here):**
    1. No document records the **December 18, 2026** final architectural resolution or explicitly distinguishes **Recursive Adaptive State Spaces** as a separate unauthorized research extension.
    2. `SPECIFICATION_AUDIT.md:51–55` still leaves `CONFLICT-01` inside `"Conflicting or Ambiguous Documentation"` citing Directive 001 rather than the Dec 18 resolution.
    3. `README.md:13–62` omits `11` repository files added after initial setup (`d003_exp_a..d`, `excitation_protocols.py`, `feedback_stability.py`, `identifiability_analysis.py`, `test_configs_and_counterexamples.py`, `test_directive_002.py`, `test_directive_003.py`, `configs/experiments/directive_003.yaml`).
    4. Code comments in `integration.py:103` (`"log note once"`) and `integration.py:109` (`"Exact exponential update for B & P"`) do not match implementation behavior.
- **C. Implementation:** **Conforming** for canonical 6-coordinate `E`/`B` geometry, non-cancellation, and `B1` state dimensionality; **Partially Conforming** overall due to the previously audited execution/diagnostic defects in `simulation.py`, `integration.py`, `provenance.py`, and `baselines.py` (awaiting later parts/authorization).
- **D. Historical specifications (no contents inferred for missing files):**
  - `SPECIFICATION_AUDIT.md:4–6` references three external documents **not present inside `emo-ai-lab/`**: `Emo_AI_Master_Detail_Specification_Michael_E_Anderson_AIL.pdf`, `docs/Emo_AI_Theoretical_Architecture_Notes.md`, and `docs/Emo_AI_Computational_Embodiment_and_Dynamical_Correspondence.md`.
  - Recorded historical items in `SPECIFICATION_AUDIT.md`: `CONFLICT-01` (6 coords vs. 12 channels — now closed conceptually), `CONFLICT-02` (signed `[-1,1]^3` figure vs. `[0,1]^6` unipolar math), `CONFLICT-03` (discrete AR(1) vs. continuous ODE vs. irregular timestamps), `CONFLICT-04` (AIL shorthand polarity vs. unipolar math), and `UNRESOLVED-01` through `UNRESOLVED-06`.

---

*End of Directive 005.1 — Part 1 of 5. Strictly read-only; zero repository modifications performed. Waiting for Part 2.*
