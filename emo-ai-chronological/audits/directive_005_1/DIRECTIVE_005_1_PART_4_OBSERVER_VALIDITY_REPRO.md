# Emo-AI — Directive 005.1 (Part 4 of 5)

## Observer Architecture, Experiment Validity, and Reproducibility

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations.
- **Current engine metadata:** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

---

## `001` — Observer Architecture Audit

### Determination

**The intended intuitive observer / perception / appraisal layer does NOT exist in the current repository.** Do not implement it during this audit.

Repository-wide search (`src/`, `experiments/`, `tests/`, `*.md`) for `observer`, `perception`, `perceive`, `intuit`, `gut feel`, `suggest`, `memory_elig`, `cognitive mem`, `decision_auth`, and `truth` returned **zero code modules or classes**. The sole reference to an observer anywhere in the repository is one forward-looking sentence in `EXPERIMENT_REPORT.md:212`: *"whether observer-derived 6-coordinate semantics transfer cleanly to self-state correspondence."*

### Checklist of Required Observer Capabilities

| Intended Capability | Present in Repo? | Actual Mechanism / Evidence |
| --- | :---: | --- |
| Perception inputs (raw cues) | **No** | Callers directly supply pre-scored 6-vectors (`raw_appraisal`) inside `ObservationEvent` (`src/emo_ai/provenance.py:36-58`). |
| Cue interpretation / pattern recognition | **No** | No parser, encoder, classifier, or cue-to-appraisal mapping exists. |
| Appraisal generation | **No** | `raw_appraisal: tuple[float, float, float, float, float, float]` is an externally provided input field, not computed. |
| Confidence estimation | **No** | `confidence: float = 1.0` (`provenance.py:45`) is externally supplied and only range-checked `[0, 1]`. |
| Uncertainty estimation | **No** | `uncertainty: float = 0.0` (`provenance.py:46`) is externally supplied and only range-checked `[0, 1]`. |
| Suggestion / impression generation | **No** | No impression, hypothesis, or suggestion object exists. |
| Separation: observer output vs. subject affect | **No** | Because no observer layer exists, accepted `effective_impulse` passes straight into `integrate_step()` (`simulation.py:194-215`). |
| Direct observer-to-state mutation pathway | **N/A (none exists as a module)** | Any caller passing `corroborated=True` (default on `ObservationEvent`, `provenance.py:47`) drives `E`, `B`, `P` directly via `u_step`. |

### Layer Distinction (What Actually Exists)

| Conceptual Layer | Repository Status | Exact Location |
| --- | --- | --- |
| **Passive observation** | Present as immutable input DTO only | `ObservationEvent` (`src/emo_ai/provenance.py:36-58`) |
| **Pre-scored external appraisal** | Supplied by caller (synthetic scripts / tests) | `raw_appraisal`, `quality`, `confidence`, `uncertainty`, `corroborated`, `significance` (`provenance.py:43-48`) |
| **Actual observer computation** | **Absent** | — |
| **Provenance / admissibility filter** | Present (rule-based gate, not perception/truth adjudication) | `evaluate_provenance_gate()` (`src/emo_ai/provenance.py:70-127`) |
| **Subject affective dynamics** | Present (6-coord `E`, 6-coord `B`, escalation `P`) | `primary_dynamics.py`, `baselines.py`, `escalation.py`, `integration.py` |
| **Historical logs (simulation output)** | Present — **NOT cognitive memory** | `AffectSnapshot`, `SimulationResult.snapshots`, `E_hist`, `B_hist`, `P_hist` (`state.py:100-121`, `simulation.py:39-48`) |
| **Memory** | **Absent in code** (conceptual formula only in audit doc) | `SPECIFICATION_AUDIT.md:44` (`memory_eligibility` equation only) |
| **Decision process** | **Absent in code** (`update_hybrid_mode()` is a deterministic hysteresis regime switch, not a decision authority) | `update_hybrid_mode()` (`src/emo_ai/escalation.py:225-251`) |

*Epistemic note:* Because `ObservationEvent` accepts `quality=1.0, confidence=1.0, uncertainty=0.0, corroborated=True` by default, externally supplied confidence and uncertainty must **not** be treated as independently estimated by an observer.

---

## `002` — Experiment Validity Reassessment

*(Defect IDs refer to Directive 005.1 Part 2: `001a` custom_times omits event bounds; `002a` RK4/RK45 dwell double-advance; `003a` EXACT midpoint Euler / stall; `009` post-step hybrid mode lag.)*

| Experiment / Analysis | Primary Artifact | Classification | Affected by Defects? | Rationale & Quantitative Evidence |
| --- | --- | --- | --- | --- |
| **`Opt4`** (`[P1, P4, P5, P6]`) | `d002_identifiability_2x2.json`, `d003_exp_c_protocol_opt.json`, `d003_exp_d_identifiability_levels.json` | **`VALID WITH QUALIFICATIONS`** | No (`001a`, `002a`, `003a` do **not** trigger) | Uses `RK4`, `dt = 1.0`, `BaselinePolicy.FROZEN` (`identifiability_analysis.py:84-87`); excludes `P7`. Qualified because: (1) JSON artifacts lack **all** reproducibility metadata, and (2) `P6` assumes oracle initial `P(0)`. |
| **`ZeroOracle_Eopt4`** | `d003_exp_c_protocol_opt.json`, `d003_exp_d_identifiability_levels.json` | **`VALID WITH QUALIFICATIONS`** | No (`001a`, `002a`, `003a` do **not** trigger) | Uses `RK4`, `dt = 1.0`, `BaselinePolicy.FROZEN`; excludes `P7` (`ORIGINAL`: `[P2,P4,P5,P10]`, `BOUNDED_HILL_std`: `[P2,P4,P10,P11]`, `BOUNDED_HILL_n2_K45`: `[P2,P4,P8,P10]`). Qualified because JSON lacks **all** reproducibility metadata. |
| **`P7_IRREGULAR_TIMING`** | `d002_identifiability_2x2.json` (`single_protocol_*`), `d003_exp_c_protocol_opt.json` (`single_protocol_metrics`) | **`INVALIDATED BY CONFIRMED DEFECT`** (`REQUIRES RERUN`) | **Yes — `001a`** | `ev0 [2.000, 6.968] @ 0.72` gets **`0` midpoint hits** (`eff_dur = 0.000`); `max|E_custom - E_dt1_bounds| = 0.3818` (`ORIGINAL`) / `0.3790` (`BOUNDED_HILL`); collinear pairs shift (`0 → 1` under `ORIGINAL`: `alpha_up, theta_rel r=0.9249`). Must rerun after `build_time_grid` preserves event boundaries. |
| **`SC11_IRREGULAR_INTERVALS`** | `20261218T014733Z_951911_scenarios.json` | **`VALID WITH QUALIFICATIONS`** | Latent `001a` (did not trigger here) | Event `[10.0, 15.0]` happens to coincide with `custom_times`; live comparison vs `dt = 1.0` gives `max|dE| = 5.3e-5`, `max|dP| = 1.0e-6`, `B = 0.200000`, `clips = 0`. Qualified because: (1) pass check tests only `finite_ok`, (2) `custom_times` design is fragile, and (3) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`SC12_LONG_DURATION`** | `20261218T014733Z_951911_scenarios.json` | **`VALID WITH QUALIFICATIONS`** | Latent `003a` (small-`dt` accuracy intact) | Uses `EXACT`, `dt = 1.0`, `BOUNDED_ANCHOR`, `10001` steps. Live comparison vs `RK45` gives `max|dE| = 3.637e-4`, `max|dB| = 2.366e-10`, `max|dP| = 5.613e-4` (`final_B = 0.246891` in both, `clips = 0`). Qualified because: (1) pass check tests only `finite_ok`, (2) `EXACT` is midpoint Euler on `B`/`P`, and (3) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`EXACT` timestep analysis** | `20261218T014941Z_1b6dae_timestep_analysis.json` | **`VALID WITH QUALIFICATIONS`** | Latent `003a` | Stored rows (`dt ∈ {1.0, 0.1, 0.01}`, `alpha_down = 0.002`) match `O(dt^2)` midpoint behavior (`dt=1.0: max_E_err=0.000583, max_P_err=0.000962`; `dt=0.1: 6e-6 / 1e-5`; `dt=0.01: 0.0 / 0.0`; stiff `dt=1.0: max_E_err=0.006492, clips=0`). Qualified because: (1) `EXACT` is misdescribed as exponential when it is `O(dt^2)` midpoint Euler, (2) does not test `alpha_down * dt >= 2.0` stall, (3) omits `RK45` in stiff table, and (4) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`. |
| **`Architecture C` comparisons** | `20261218T015430Z_8a9eb9_architecture_comparison.json` | **`VALID WITH QUALIFICATIONS`** | Latent `009` (no `002a` trigger) | All 6 `_make_episode` runs had `B` strictly constant at `0.2` (zero dwell crossings → `002a` did not trigger). `truth_C/C` beats `truth_C/B1` (`RMSE 0.005716` vs `0.023621`). Qualified because: (1) `dt = 2.0` incurs up to `2.0s` post-step mode-flip lag (`009`), (2) stored `engine_sha256 = "5131031b660c6368"` ≠ current `"8b0a88a388d7ae29"`, and (3) JSON omits configs, seeds, and episodes. |
| **`GATED_SLOW_EMA` feedback stability** | `d002_feedback_stability.json` | **`VALID WITH QUALIFICATIONS`** | **Minor `002a`** (does not overturn ranking) | Live check on prolonged probe (`300s @ 0.28 + 200s @ 0`, `GATED_SLOW_EMA`, `dt = 1.0`): `RK4` (`maxE=0.95528, E500=0.47134, B500=0.46730, P500=0.32969`) vs `RK45` (`maxE=0.95527, E500=0.47122, B500=0.46719, P500=0.32969`) — `~1.2e-4` diff, preserving `M0 > M2 > M1 > M3 > M4`. Qualified because: (1) `d002_feedback_stability.json` has **no reproducibility metadata**, and (2) `feedback_stability.py` mixes `dt = 1.0` and `dt = 0.5` across probes. |

*Notice:* **`results/counterexamples/ce_*.json`** match the current engine hash (`8b0a88a388d7ae29`), whereas the 5 Directive 001 JSONs carry an **earlier hash (`5131031b660c6368`)** whose exact source snapshot is unavailable because there is no `.git` history.

---

## `003` — Reproducibility Audit

### Per-Artifact Metadata Matrix (All 13 JSON Artifacts)

| Artifact | Exp ID | Timestamp | `git_commit` | `engine_sha256` | `python` / `deps` / `spec` | `cfg` / `init` / `events` / `method` / `dt` / `seed` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `counterexamples/ce_stiff_euler_clipping.json` | `CE02_STIFF_EULER_INSTABILITY` | No | `no_git_repo` | `8b0a88a388d7ae29` (matches current) | Yes | Only `dt`, `lambda_0`, `kappa_0` (no `events`, `init`, `seed`, full `cfg`) |
| `counterexamples/ce_unfiltered_self_reinforcement.json` | `CE01_UNFILTERED_PROVENANCE_ABUSE` | No | `no_git_repo` | `8b0a88a388d7ae29` (matches current) | Yes | Only `policy` (no `events`, `init`, `dt`, `method`, `seed`) |
| `metrics/20261218T014733Z_951911_scenarios.json` | `scenarios` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing full `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T014856Z_ec2873_history_experiment.json` | `history_experiment` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing full `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T014941Z_1b6dae_timestep_analysis.json` | `timestep_analysis` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Has per-row `dt` & `method`; missing `cfg`, `init`, `events`, `seed` |
| `metrics/20261218T015036Z_5cd3b6_sensitivity_identifiability.json` | `sensitivity_identifiability` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/20261218T015430Z_8a9eb9_architecture_comparison.json` | `architecture_comparison` | Yes | `no_git_repo` | **`5131031b660c6368`** (mismatch!) | Yes | Missing `cfg`, `init`, `events`, `method`, `dt`, `seed` |
| `metrics/d002_feedback_stability.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d002_identifiability_2x2.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_a_initial_conditions.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_b_stability_surface.json` | **No** | **No** | **No** | **No** | **No** | Only `initial_p_stability` key; missing metadata/cfg/seed |
| `metrics/d003_exp_c_protocol_opt.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |
| `metrics/d003_exp_d_identifiability_levels.json` | **No** | **No** | **No** | **No** | **No** | Missing all (`cfg`, `init`, `events`, `method`, `dt`, `seed`) |

### Checklist Summary Across the 13 Reproducibility Criteria

1. **Source revision (`git_commit`):** Absent everywhere (`no_git_repo`).
2. **Source file hashes (`engine_sha256`):** Present in 7/13 JSONs; **mismatches current engine** in 5/13 Directive 001 JSONs (`5131031b660c6368` vs `8b0a88a388d7ae29`); absent in all 6 Directive 002/003 JSONs.
3. **Experiment identifier:** Present in 7/13 JSONs; absent in all 6 Directive 002/003 JSONs (filename only).
4. **Configuration (`SimulationConfig`):** Not serialized in any JSON (must reconstruct from source scripts / YAML).
5. **Initial state `E(0), P(0), mode`:** Not serialized in any JSON.
6. **Initial baseline `B(0)`:** Not serialized in any JSON.
7. **Event inputs:** Not serialized in any JSON.
8. **Integration method:** Only in `timestep_analysis.json` rows; absent elsewhere.
9. **Timestep `dt`:** Only in `ce_stiff_euler_clipping.json` and `timestep_analysis.json` rows; absent elsewhere.
10. **Random seed:** Not serialized in any JSON (hardcoded in scripts).
11. **Dependency versions:** Recorded in 7/13 JSONs (`numpy 2.4.6`, `scipy 1.17.1`, `hypothesis 6.177.1`, `pytest 8.4.2`, `SALib 1.6.0`, `PyYAML 6.0.5`, `matplotlib 3.11.2`); absent in all 6 Directive 002/003 JSONs.
12. **Software/spec version (`spec_version`):** `"0.1-audit-aligned"` in 7/13 JSONs; absent in all 6 Directive 002/003 JSONs.
13. **Output artifacts & execution conditions:** Plots exist in `results/plots/` without hashes or links from metric JSONs; OS/CPU/BLAS/thread count not recorded anywhere.

### Results That Cannot Be Independently Reconstructed From Stored Bytes Alone

- **Exact byte-for-byte provenance of the 5 Directive 001 JSONs** (`5131031b660c6368`): impossible to verify which source revision produced them because no Git repository or snapshot archive exists.
- **Standalone reconstruction of any Directive 002 or Directive 003 JSON** (`d002_*.json`, `d003_*.json`): impossible from the JSON file alone; requires reading the matching experiment script and assuming current source matches run-time source.

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p4_pre_manifest.json`):** `81` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
- **`ADDED`: `[]`, `REMOVED`: `[]`, `CHANGED`: `[]`, `EXACT_MATCH`: `True`.**

---

## Part 4 Completion Status

Part 4 of 5 (observer architecture, experiment validity, and reproducibility audit) is complete. No files in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 5 of 5**.
