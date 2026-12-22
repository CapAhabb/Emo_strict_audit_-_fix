# Emo-AI — Directive 005.1 (Part 2 of 5)

## Reassessment of Previously Identified Simulation Defects

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) = [E+X, E-X, E+Y, E-Y, E+Z, E-Z] ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations. Twelve dimensions are **not** part of canonical v0.1. This decision is not reopened.
- **Runtime environment:** Isolated venv `/tmp/d005_venv` (`Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`, `hypothesis==6.177.1`, `pytest==8.4.2`, `SALib==1.6.0`, `PyYAML==6.0.5`, `matplotlib==3.11.2`), executed with `PYTHONDONTWRITEBYTECODE=1`.
- **Reproducibility metadata (`get_reproducibility_metadata()`):** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

---

## Executive Summary — Defect-by-Defect Classification Table (`001–009`)

| ID | Area / Sub-finding | Exact File & Lines | Function / Class | Severity | Classification |
| --- | --- | --- | --- | --- | --- |
| **001a** | `custom_times` omits event `t_start`/`t_end` boundaries; midpoint-only sampling distorts durations and drops events | `src/emo_ai/simulation.py:121-133, 188-193` | `build_time_grid()`, `run_simulation()` | **High** | `CONFIRMED` |
| **001b** | Zero-duration (`t_start == t_end`) and post-horizon events silently dropped without counter or note | `src/emo_ai/simulation.py:123, 193` | `build_time_grid()`, `run_simulation()` | **Low–Medium** | `REQUIRES SPECIFICATION DECISION` |
| **002a** | Pre-incremented `new_base_dwell` passed into `integrate_step` and advanced again inside `RK4`/`RK45` substeps (double-advancing dwell across step) | `src/emo_ai/simulation.py:204-215`; `src/emo_ai/integration.py:131-145, 153-158` | `run_simulation()`, `integrate_step()` | **High** | `CONFIRMED` |
| **002b** | Single-step dip below `min_displacement` or unauthenticated step resets `baseline_dwell_time` to `0.0` (no hysteresis/grace window) | `src/emo_ai/simulation.py:204-208` | `run_simulation()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **003a** | `EXACT` method comment claims "Exact exponential update for B & P", but executes explicit midpoint Euler (`P + dt * dP_mid`, `B + dt * dB_mid`), causing severe error and decay stalling at large `alpha_down * dt` or `dt / tau_B` | `src/emo_ai/integration.py:90-115` | `integrate_step()` | **High** | `CONFIRMED` |
| **003b** | `EXACT` fallback to `RK4` when `beta_eff != 0` logs no note despite comment `# ... and log note once` | `src/emo_ai/integration.py:102-107` | `integrate_step()` | **Low** | `CONFIRMED` |
| **004a** | `B` overshoot bypasses `BaselineConfig.clamp_max` (clipped only to `[0.0, 1.0]`) and is excluded from `clip_events` / `notes` | `src/emo_ai/integration.py:177-181`; `src/emo_ai/baselines.py:72-76` | `integrate_step()`, `compute_baseline_derivative()` | **Medium–High** | `CONFIRMED` |
| **004b** | `P` overshoot increments `clip_events`, but diagnostic note logs only `max_E` / `min_E` (omits `P`) | `src/emo_ai/integration.py:177-179` | `integrate_step()` | **Low** | `CONFIRMED` |
| **004c** | Non-finite `u` triggers `ValueError` inside `validate_vector6` under `RK4`/`EXACT` before line 172 (`non_finite_events == 0`), whereas `EULER` raises `FloatingPointError` with `non_finite_events == 1`; negative `dt` silently returns unchanged state | `src/emo_ai/integration.py:85-86, 171-174`; `src/emo_ai/state.py:23-31` | `integrate_step()`, `validate_vector6()` | **Medium** | `CONFIRMED` |
| **005** | Incompatible `initial_state.P` shapes silently broadcast (`len 1 → 3/6`) or zero-reset (`len 3/6 → 1/3/6`), and `mode` is silently reset to `0` for non-`C` architectures | `src/emo_ai/simulation.py:145-158` | `run_simulation()` | **Medium** | `CONFIRMED` |
| **006a** | `run_simulation()` resets `t=0.0` and `sequence=0` while preserving `epoch`, `dwell_*`, `baseline_dwell_time`, and `mode` (when `C`), breaking trajectory continuity | `src/emo_ai/simulation.py:153-164` | `run_simulation()` | **Medium–High** | `CONFIRMED` |
| **006b** | `SimulationResult` omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()` output | `src/emo_ai/simulation.py:38-49, 248-258` | `SimulationResult`, `run_simulation()` | **Medium** | `CONFIRMED` |
| **007a** | Overlapping/duplicate `event_id` impulses sum linearly without deduplication or clamping; `accepted_evidence_count` counts per-step-event evaluations, not unique events | `src/emo_ai/simulation.py:189-201` | `run_simulation()` | **Medium** | `CONFIRMED` |
| **007b** | `EvidenceType` and `significance` are accepted/validated on `ObservationEvent` but unused inside `evaluate_provenance_gate()`; `perm_esc` and `perm_base` use step-wide logical `OR` across active events | `src/emo_ai/provenance.py:19-25, 48-49, 70-127`; `src/emo_ai/simulation.py:200-201` | `evaluate_provenance_gate()`, `run_simulation()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **007c** | Strictness thresholds (`min_quality=0.25`, `min_confidence=0.25`, `max_uncertainty=0.85`, baseline `>= 0.5`), `model_generated` + `corroborated=True` permitting primary/escalation, and policy weighting semantics (`strict_corroborated` vs `binary_trusted_only` vs `unfiltered_control`) | `src/emo_ai/provenance.py:70-127` | `evaluate_provenance_gate()` | **Medium** | `REQUIRES SPECIFICATION DECISION` |
| **008** | Global scalar `baseline_dwell_time` gated via `np.any(disp >= min_displacement)` lets one long-held coordinate authorize immediate baseline drift on any newly displaced coordinate | `src/emo_ai/simulation.py:204-208`; `src/emo_ai/baselines.py:56-66` | `run_simulation()`, `compute_baseline_derivative()` | **Medium** | `CONFIRMED` (behavior) / `REQUIRES SPECIFICATION DECISION` (intended per-coordinate vs global dwell) |
| **009** | `update_hybrid_mode()` runs **after** `integrate_step()` using post-step `P_next[0]`, so even `P(0) >= theta_crit` integrates the full first step under `mode=0` before switching to `mode=1` | `src/emo_ai/simulation.py:210-224`; `src/emo_ai/escalation.py:225-251` | `run_simulation()`, `update_hybrid_mode()` | **Low–Medium** | `CONFIRMED` (timing) / `REQUIRES SPECIFICATION DECISION` (pre-step vs post-step semantics) |

**Architectural note (Directive 005 → 005.1):** None of the confirmed defects above are invalidated by the canonical 6-coordinate v0.1 architecture (`E, B ∈ [0, 1]^6`). All `001–009` findings operate inside the canonical 6-coordinate engine and remain directly applicable.

---

## Detailed Reassessment (`001–009`)

### `001` — Time-Grid and Event Boundaries

- **Exact file & lines:** `src/emo_ai/simulation.py:121-133` (`build_time_grid`), `src/emo_ai/simulation.py:188-193` (`run_simulation`)
- **Reproduction conditions:**
  - Coarse `custom_times = [0.0, 2.0, 5.0, 10.0]` vs uniform `dt = 1.0` (`custom_times=None`, which inserts event `t_start`/`t_end`) across boundary/outside/zero-duration events.
  - Benchmark protocol `P7_IRREGULAR_TIMING` (`duration=150.0`, `40` grid points, `5` events) compared against (a) `custom_times=None` (`dt=1.0` + exact event bounds) and (b) `custom_times` augmented with exact event bounds.
- **Expected behavior:** Event boundaries `[t_start, t_end]` are respected consistently across uniform and custom time grids so events are not silently skipped or stretched; invalid/dropped events are explicitly accounted for.
- **Actual behavior:**
  - When `custom_times is not None`, `build_time_grid()` returns only `{0.0, *[t in custom_times], duration}` and **omits** `ev.t_start` and `ev.t_end`.
  - Event activity uses midpoint sampling `ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start` (`simulation.py:193`).
  - Negative `t_start` is rejected in `ObservationEvent.__post_init__` (`Invalid event interval [-2.0, 3.0]`).
  - Zero-duration (`[2.0, 2.0]`) and post-horizon (`[12.0, 15.0]`) events are silently ignored with `accepted_evidence_count = 0`.
- **Numerical evidence:**

  | Case (`[0, 10]`, `coarse=[0,2,5,10]` vs `dt=1.0+bounds`) | `custom` accepted | `custom` max `E[0]` | `unif+bounds` accepted | `unif+bounds` max `E[0]` |
  | --- | ---: | ---: | ---: | ---: |
  | `zero_dur_[2,2]` | `0` | `0.200000` | `0` | `0.200000` |
  | `after_[12,15]` | `0` | `0.200000` | `0` | `0.200000` |
  | `partial_end_[8,15]` | `0` | `0.200000` | `2` | `0.412791` |
  | `narrow_miss_[2.1,2.9]` | `0` | `0.200000` | `1` | `0.294965` |
  | `exact_bounds_[2,5]` | `1` | `0.491868` | `3` | `0.492332` |
  | `straddle_wide_[1.0,3.0]` | `1` | `0.412733` | `2` | `0.412791` |

  **`P7_IRREGULAR_TIMING` per-event midpoint coverage (`duration=150.0`, `n_custom=40`, `5` events):**

  | Event | Interval `[t_start, t_end]` | Amp | Midpoint hits | Effective dur | True dur | Dur error |
  | --- | --- | ---: | ---: | ---: | ---: | ---: |
  | `ev0` | `[2.000, 6.968]` | `0.720` | **`0`** | **`0.000`** | `4.968` | **`-4.968`** |
  | `ev1` | `[23.207, 31.347]` | `0.250` | `2` | `3.050` | `8.140` | `-5.090` |
  | `ev2` | `[43.275, 50.179]` | `0.850` | `4` | `9.070` | `6.904` | `+2.166` |
  | `ev3` | `[68.827, 81.784]` | `0.400` | `4` | `17.130` | `12.957` | `+4.173` |
  | `ev4` | `[90.621, 100.802]` | `0.620` | `2` | `8.410` | `10.181` | `-1.771` |

  **Trajectory & identifiability discrepancies on `P7_IRREGULAR_TIMING`:**
  - Default `EscalationConfig` (`alpha_up=0.08`):
    - `custom` vs `dt=1.0+bounds`: `max|dE| = 0.292473`, `max|dB| = 0.000000`, `max|dP| = 0.078111`, `accepted = 12 vs 47`.
    - `custom` vs `custom+bounds`: `max|dE| = 0.293015`, `max|dB| = 0.000000`, `max|dP| = 0.080177`, `accepted = 12 vs 17`.
  - Nominal identifiability parameters (`experiments/identifiability_analysis.py`, `NOMINAL_ORIG` / `NOMINAL_STAB`, `alpha_up=0.07`):
    - `ORIGINAL`: `max|E_custom - E_dt1_bounds| = 0.381794`; collinear pairs (`|r| > 0.85`): `custom` has **`0`** (`max|r| = 0.7549`) → `dt=1.0+bounds` has **`1`**: `('alpha_up', 'theta_rel', r=0.9249)`.
    - `BOUNDED_HILL`: `max|E_custom - E_dt1_bounds| = 0.378952`; collinear pairs (`|r| > 0.85`): `custom` has **`1`**: `('kappa_0', 'delta_kappa_max', r=-0.8709)` → `dt=1.0+bounds` has **`1`**: `('alpha_up', 'theta_rel', r=0.9255)`.
  - *Note on Directive 005 delta:* The numbers above come from directly re-executing `_make_cfg` / `_protocol_jacobian` / `_analyze_jacobian` on `P7_IRREGULAR_TIMING` with `custom_times=None` vs `p7.sample_times` (using interpolated comparison at `r_c.t_hist`). The qualitative finding holds strongly — `ev0` is completely missed under `custom_times`, trajectory error exceeds `0.29–0.38` in `E`, and collinearity structure shifts materially.
- **Severity:** **High**
- **Research impact:** Any benchmark or experiment passing `custom_times` (specifically `P7_IRREGULAR_TIMING` in `identifiability_analysis.py` and `d003_exp_c_protocol_opt.py`) evaluates a distorted stimulus schedule, invalidating quantitative comparisons against uniform/event-bounded protocols.
- **Classification:** **001a: `CONFIRMED`**; **001b (zero-duration/out-of-horizon policy): `REQUIRES SPECIFICATION DECISION`**.

---

### `002` — Baseline Dwell Across Solvers

- **Exact file & lines:** `src/emo_ai/simulation.py:204-215`, `src/emo_ai/integration.py:131-145` (`RK4`), `src/emo_ai/integration.py:153-158` (`RK45`)
- **Reproduction conditions:**
  - `BaselineConfig` defaults: `min_dwell_time = 30.0`, `min_displacement = 0.1`, `tau_B = 600.0`.
  - Direct `integrate_step(..., E=[0.8,0.2,...], B=[0.2]*6, P=[0.0], permitted_base=True, base_dwell, dt)` across `EULER`, `RK4`, `RK45`, `EXACT`.
  - Full `run_simulation()` from `baseline_dwell_time = 25.0`, `dt = 4.0`, sustained trusted stimulus (end-of-step `new_base_dwell = 29.0 < 30.0`).
  - Full `run_simulation()` over `dt = 4.0` multi-step from `0.0` to `32.0`, plus interrupted gap (`28s → 1s empty → 20s`) and dip below `min_displacement` (`disp=0.05 < 0.10`, `dw=29.0`).
- **Expected behavior:** Consistent threshold semantics across solvers: if end-of-step dwell is `29.0 < 30.0`, `B` must remain strictly frozen at `0.2000000000` regardless of numerical integrator; substeps must not double-count `step_dt`.
- **Actual behavior:** `simulation.py:206` sets `new_base_dwell = state.baseline_dwell_time + step_dt` **before** calling `integrate_step(..., new_base_dwell, ...)`. Inside `integrate_step`:
  - `EULER` and `EXACT` hold `base_dwell = new_base_dwell` constant.
  - `RK4` adds `+ 0.5*dt` (`k2, k3`) and `+ dt` (`k4`) on top of `new_base_dwell`, evaluating dwell up to **`dwell_0 + 2*dt`**.
  - `RK45` adds `+ t_local` (`t_local ∈ [0, dt]`) on top of `new_base_dwell`, also spanning `[dwell_0 + dt, dwell_0 + 2*dt]`.
- **Numerical evidence:**

  **Direct `integrate_step` comparison (`B_0 = 0.2`):**

  | Case (`end = base_dwell + dt`) | `EULER` | `RK4` | `RK45` | `EXACT` |
  | --- | ---: | ---: | ---: | ---: |
  | `below (10, dt=4)` (`end=14.0`) | `0.2000000000` | `0.2000000000` | `0.2000000000` | `0.2000000000` |
  | `straddle (25, dt=4)` (`end=29.0`) | `0.2000000000` | `0.2000000000` | `0.2000000000` | `0.2000000000` |
  | `cross_end (26, dt=4)` (`end=30.0`) | `0.2000000000` | **`0.2005453333`** | **`0.2000000465`** | `0.2000000000` |
  | `above (35, dt=4)` (`end=39.0`) | `0.2040000000` | `0.2036136696` | `0.2036137283` | `0.2036253366` |
  | `straddle_big (25, dt=10)` (`end=35.0`) | `0.2000000000` | **`0.2061598958`** | **`0.2034326019`** | `0.2000000000` |

  **Full `run_simulation` double-advance reproduction (`dw_0 = 25.0, dt = 4.0, end_dw = 29.0 < 30.0`):**
  - `EULER`: `B[0] = 0.2000000000`
  - `EXACT`: `B[0] = 0.2000000000`
  - `RK4`: **`B[0] = 0.2033943182`** (moved despite `end_dw = 29.0 < 30.0`)
  - `RK45`: **`B[0] = 0.2030622183`** (moved despite `end_dw = 29.0 < 30.0`)

  **Multi-step `run_simulation` (`dt = 4.0`, `t = 0..32`):**
  - At `t = 28.0`: all 4 solvers at `B = 0.2000000000`.
  - At `t = 32.0` (`dw_end = 28.0` because first step `t=0..4` started at `E=B`): `EULER = 0.2000000000`, `EXACT = 0.2000000000`, **`RK4 = 0.2041756483`**, **`RK45 = 0.2025100774`**.

  **Interrupted dwell & dip:**
  - `28s on → 1s empty → 20s on`: `g1_dw = 27.0, B = 0.200000` → `g2_dw = 0.0` → `g3_dw = 20.0, B = 0.200000`.
  - `disp = 0.05 < 0.10` with `dw = 29.0`: `end_dw = 0.0, B = 0.200000`.
- **Severity:** **High**
- **Research impact:** Creates solver-dependent baseline adaptation onset times (up to `1*dt` early under `RK4`/`RK45` inside `run_simulation`) and breaks strict invariance of baseline locking prior to `min_dwell_time`.
- **Classification:** **002a: `CONFIRMED`**; **002b (hard reset vs grace/decay on dip/gap): `REQUIRES SPECIFICATION DECISION`**.

---

### `003` — `EXACT` Integration Semantics & Fallback Logging

- **Exact file & lines:** `src/emo_ai/integration.py:23, 90-115` (`integrate_step`)
- **Reproduction conditions:**
  - `P(0) = 0.9`, `u = 0`, `permitted_esc = False`, `permitted_base = False`, `ArchitectureType.B1`, `alpha_down ∈ {0.005, 0.01, 0.05}`, `dt ∈ {1, 10, 50, 100, 150, 200, 500}`.
  - `B(0) = 0.2`, `E = 0.8`, `lambda_0 = 1e-6`, `min_dwell_time = 0.0`, `base_dwell = 50.0`, `(tau_B, dt) ∈ {(600, 1), (10, 15), (10, 25), (10, 50)}`.
  - Coupled fallback check: `PrimaryConfig(beta_coupling[0,1]=0.05)` and `ArchitectureType.C, mode=1, EscalationConfig(mode1_coupling[0,1]=0.05)`.
- **Expected behavior:** Analytical exponential decay `P(t+dt) = P(t) * exp(-alpha_down * dt)` (and matching exponential relaxation for `B`), as implied by comment `integration.py:109` (`# Exact exponential update for B & P holding E_mid fixed`); coupled RK4 fallback logs a note per comment `integration.py:103` (`# Coupled primary matrix -> fall back cleanly to RK4 and log note once`).
- **Actual behavior:** Lines `114-115` execute **explicit midpoint Euler**: `P_next = P + dt * dP_mid`, `B_next = B + dt * dB_mid`, where `P_mid = np.clip(P + 0.5 * dt * dP0, 0.0, 1.0)`. When `0.5 * alpha_down * dt >= 1.0`, `P_mid` clips to `0.0`, making `dP_mid = 0.0`, so `P_next = P + 0 = P` (**complete decay stall with `clips = 0`**). Similarly, `B_mid` overshoots above `E_mid`, reversing the sign of `dB_mid` and driving `B_next` to `0.0` (with `clips = 0`). Both RK4 fallback paths return `diag.notes == []`.
- **Numerical evidence:**

  **`P` decay (`P(0) = 0.9`, `u = 0`, `clips = 0` for every row):**

  | `alpha_down` | `dt` | `EXACT` | `0.9 * exp(-a*dt)` | `abs_err` | Note |
  | ---: | ---: | ---: | ---: | ---: | --- |
  | `0.005` | `1.0` | `0.895511` | `0.895511` | `0.000000` | Matches at small `dt` |
  | `0.005` | `10.0` | `0.856125` | `0.856106` | `0.000019` | |
  | `0.005` | `50.0` | `0.703125` | `0.700921` | `0.002204` | |
  | `0.005` | `100.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.005` | `150.0` | `0.478125` | `0.425130` | `0.052995` | |
  | `0.005` | `200.0` | `0.450000` | `0.331091` | `0.118909` | Non-monotonic inflection |
  | `0.005` | `500.0` | **`0.900000`** | `0.073876` | **`0.826124`** | **Complete decay stall** |
  | `0.010` | `1.0` | `0.891045` | `0.891045` | `0.000000` | |
  | `0.010` | `10.0` | `0.814500` | `0.814354` | `0.000146` | |
  | `0.010` | `50.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.010` | `100.0` | `0.450000` | `0.331091` | `0.118909` | |
  | `0.010` | `150.0` | `0.562500` | `0.200817` | `0.361683` | **Rebounds upward** |
  | `0.010` | `200.0` | **`0.900000`** | `0.121802` | **`0.778198`** | **Complete decay stall** |
  | `0.010` | `500.0` | **`0.900000`** | `0.006064` | **`0.893936`** | **Complete decay stall** |
  | `0.050` | `1.0` | `0.856125` | `0.856106` | `0.000019` | |
  | `0.050` | `10.0` | `0.562500` | `0.545878` | `0.016622` | |
  | `0.050` | `50.0` | **`0.900000`** | `0.073876` | **`0.826124`** | **Complete decay stall** |
  | `0.050` | `100.0` | **`0.900000`** | `0.006064` | **`0.893936`** | **Complete decay stall** |
  | `0.050` | `150.0` | **`0.900000`** | `0.000498` | **`0.899502`** | **Complete decay stall** |
  | `0.050` | `200.0` | **`0.900000`** | `0.000041` | **`0.899959`** | **Complete decay stall** |
  | `0.050` | `500.0` | **`0.900000`** | `0.000000` | **`0.900000`** | **Complete decay stall** |

  **`B` relaxation (`E = 0.8, B = 0.2, lambda_0 = 1e-6`, `clips = 0` for all rows):**
  - `tau_B = 600.0, dt = 1.0`: `EXACT = 0.200999`, `true = 0.200999`, `abs_err = 0.000000`.
  - `tau_B = 10.0, dt = 15.0`: `EXACT = 0.424998`, `true = 0.666122`, `abs_err = 0.241124`.
  - `tau_B = 10.0, dt = 25.0`: **`EXACT = 0.000000`**, `true = 0.750749`, `abs_err = 0.750749` (clipped to `0.0`, **`clips = 0`**).
  - `tau_B = 10.0, dt = 50.0`: **`EXACT = 0.000000`**, `true = 0.795957`, `abs_err = 0.795957` (clipped to `0.0`, **`clips = 0`**).

  **RK4 fallback diagnostic logging:**
  - `beta_coupling != 0` → `notes = []`
  - `Arch C, mode=1, mode1_coupling != 0` → `notes = []`
- **Severity:** **High**
- **Research impact:** Method name and inline comment misrepresent explicit midpoint Euler as an exact exponential update. Large steps silently stall `P` decay or collapse `B` to `0.0` with zero diagnostic warnings. (Small-`dt` runs such as `dt=1.0, alpha_down=0.005` remain accurate to `~1e-6`.)
- **Classification:** **003a: `CONFIRMED`**; **003b: `CONFIRMED`**.

---

### `004` — Clipping and Non-Finite Diagnostics

- **Exact file & lines:** `src/emo_ai/integration.py:85-86, 171-181`, `src/emo_ai/baselines.py:72-76`, `src/emo_ai/state.py:23-31`
- **Reproduction conditions:** Euler overshoot on `E` (`u=[20,0,0,0,0,0]`, `kappa_0=0.2`, `dt=1.0`), `B` (`E=0.94, B=0.2, tau_B=0.2, clamp_max=0.95, dt=1.0`), `P` (`P=0.8, alpha_down=0.005, dt=500.0`); negative `dt = -5.0`; non-finite constructor inputs and non-finite `u` across `RK4`, `EXACT`, `EULER`.
- **Expected behavior:** Domain/configured limits (`clamp_min`/`clamp_max`) enforced consistently; all clipped arrays increment `clip_events` with accurate bounds reported; non-finite states increment `non_finite_events` uniformly; negative `dt` rejected.
- **Actual behavior & numerical evidence:**
  - **`E` clip (`E_raw = 3.400000`):** `En[0] = 1.0`, `clips = 1`, `notes = ['Overshoot clipped under euler (dt=1.0): max_E=3.400000, min_E=0.200000']`.
  - **`B` clip (`B_raw = 3.90`, `clamp_max = 0.95`):** **`Bn[0] = 1.0` (violates `clamp_max = 0.95`)**, **`clips = 0`**, **`notes = []`**.
  - **`P` clip (`P_raw = -1.20`):** `Pn[0] = 0.0`, `clips = 1`, `notes = ['Overshoot clipped under euler (dt=500.0): max_E=0.200000, min_E=0.200000']` (omits `P` values).
  - **Negative `dt = -5.0`:** silently returned unchanged `P = [0.3]`, `notes = []`.
  - **Constructor validation (properly rejects):**
    - `EmoState E=NaN` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]`
    - `EmoState B=Inf` → `ValueError: B contains NaN or Inf: [inf 0.2 0.2 0.2 0.2 0.2]`
    - `EmoState P=NaN` → `ValueError: P contains NaN or Inf: [nan]`
    - `ObservationEvent raw_appraisal=NaN` → `ValueError: raw_appraisal contains NaN or Inf: [nan  0.  0.  0.  0.  0.]`
  - **Non-finite `u` in `integrate_step`:**
    - `u=NaN (RK4)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=Inf (RK4)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=NaN (EXACT)` → `ValueError: E contains NaN or Inf: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 0`)
    - `u=NaN (EULER)` → `FloatingPointError: Non-finite state encountered under euler: [nan 0.2 0.2 0.2 0.2 0.2]` (`non_finite_events = 1`)
- **Severity:** **Medium–High** (`B` clamp/counter omission), **Medium** (non-finite counter bypass & negative `dt`), **Low** (`P` message text).
- **Research impact:** Undetected `B` overshoot outside `[clamp_min, clamp_max]` and inconsistent non-finite exception/counter handling weaken automated stability checks. Note: `primary_dynamics.py:45` also emits a numpy `RuntimeWarning: invalid value encountered in multiply` when `u` contains `Inf` and `1-E` or similar interacts with `NaN`.
- **Classification:** **004a, 004b, 004c: `CONFIRMED`**.

---

### `005` — Protocol State Transitions

- **Exact file & lines:** `src/emo_ai/simulation.py:145-158` (`run_simulation`)
- **Reproduction conditions:** Initialize `EmoState` with `P` shapes `(1,)`, `(3,)`, `(6,)` and `mode = 1`; call `run_simulation(..., duration=0.0, cfg=SimulationConfig(architecture=arch))` across all 5 architectures `A, B1, B2, B3, C`.
- **Expected behavior:** Incompatible `(initial_state.P.shape, cfg.architecture)` or non-zero `mode` on non-`C` architectures should raise an explicit error or perform a documented, explicit adapter transform.
- **Actual behavior:** Silent broadcast when `P.shape == (1,)`, silent zero-reset when `P.shape` is `(3,)` or `(6,)` and mismatched, and silent reset `mode → 0` for all architectures except `C`.
- **Numerical evidence (verbatim initial `P_hist[0]` / `mode_hist[0]`):**

  | Initial State | `→ A` | `→ B1` | `→ B2` | `→ B3` | `→ C` |
  | --- | --- | --- | --- | --- | --- |
  | `A_p065` (`[0.65], m=0`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65, 0.65, 0.65]/m=0` | `[0.65]*6/m=0` | `[0.65]/m=0` |
  | `B1_p065` (`[0.65], m=0`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65, 0.65, 0.65]/m=0` | `[0.65]*6/m=0` | `[0.65]/m=0` |
  | `B2_p3` (`[0.7,0.4,0.2], m=0`) | **`[0.0]/m=0`** | **`[0.0]/m=0`** | `[0.7, 0.4, 0.2]/m=0` | **`[0.0]*6/m=0`** | **`[0.0]/m=0`** |
  | `B3_p6` (`[0.9..0.4], m=0`) | **`[0.0]/m=0`** | **`[0.0]/m=0`** | **`[0.0]*3/m=0`** | `[0.9, 0.8, 0.7, 0.6, 0.5, 0.4]/m=0` | **`[0.0]/m=0`** |
  | `C_p065_m1` (`[0.65], m=1`) | `[0.65]/m=0` | `[0.65]/m=0` | `[0.65]*3/m=0` | `[0.65]*6/m=0` | `[0.65]/m=1` |

- **Severity:** **Medium**
- **Research impact:** Cross-architecture experiments can silently lose escalation history (`B2→B3`, `B3→B2`, `B2/B3→B1/C`) or fabricate uniform escalation (`B1→B2/B3`) without raising an exception or warning.
- **Classification:** **`CONFIRMED`** (exact reject-vs-explicit-transform policy requires owner decision).

---

### `006` — Continuation and Reproducibility Metadata

- **Exact file & lines:** `src/emo_ai/simulation.py:38-49` (`SimulationResult`), `src/emo_ai/simulation.py:153-164, 248-258` (`run_simulation`)
- **Reproduction conditions:** Pass a mid-run `EmoState(t=123.0, sequence=42, epoch=3, mode=0, dwell_on_time=2.0, dwell_off_time=1.0, baseline_dwell_time=15.0)` into `run_simulation(..., events=[], duration=2.0, cfg=B1, dt=1.0)`; inspect `SimulationResult` dataclass fields.
- **Expected behavior:** Either genuine continuation (`t`, `sequence`, event clock aligned with `initial_state`) or explicit rejection/fresh-run semantics; `SimulationResult` carries sufficient metadata (`cfg`, `seed`, `events`, `custom_times`, engine metadata) to reproduce runs from result objects alone.
- **Actual behavior & numerical evidence:**
  - `s0` snapshot: **`t = 0.0`, `seq = 0`**, while preserving **`epoch = 3`, `mode = 0`**.
  - Final state (`duration = 2.0`, no events): `t = 2.0`, `seq = 2`, `epoch = 3`, `mode = 0`, `dwell_on_time = 2.0`, `dwell_off_time = 1.0`, `baseline_dwell_time = 0.0` (note: `dwell_on_time`/`dwell_off_time` were not even cleared under `B1` because `update_hybrid_mode` only runs for `C`).
  - `SimulationResult` fields (verbatim): `['snapshots', 'E_hist', 'B_hist', 'P_hist', 'mode_hist', 't_hist', 'diagnostics', 'wall_time_sec', 'final_state']` — omits `cfg`, `seed`, `events`, `custom_times`, and `get_reproducibility_metadata()`.
- **Severity:** **Medium–High** (continuation), **Medium** (result metadata)
- **Research impact:** Chained runs break global timestamp/sequence monotonicity and event-time alignment; serialized `SimulationResult` objects cannot independently prove which config, seed, or events produced them.
- **Classification:** **006a, 006b: `CONFIRMED`**.

---

### `007` — Provenance and Event Aggregation

- **Exact file & lines:** `src/emo_ai/provenance.py:13-25, 48-49, 70-127` (`evaluate_provenance_gate`), `src/emo_ai/simulation.py:189-201` (`run_simulation`)
- **Reproduction conditions:** Duplicate `event_id='DUP'` × 2 active over `[0.0, 3.0]` (`raw_appraisal[0]=0.9`, `dt=1.0`); threshold boundary sweep on `quality`, `confidence`, `uncertainty`, `significance`; full cross-product of `SourceType × EvidenceType × corroborated`; policy comparison (`STRICT_CORROBORATED`, `BINARY_TRUSTED_ONLY`, `UNFILTERED_CONTROL`) at `q=0.8, c=0.5, u=0.2`.
- **Expected behavior:** Deduplication/aggregation bounds and exact weighting of `EvidenceType`, `significance`, and permission flags match the formal specification.
- **Actual behavior & numerical evidence:**
  - **Duplicate events (`event_id='DUP'` × 2 over `[0, 3]`, `dt=1.0`):** `u_step[0] = 1.80` (unclipped linear sum, no deduplication), `accepted_evidence_count = 6` (3 steps × 2 events).
  - **Thresholds (`STRICT_CORROBORATED`):**
    - `q=0.24` → `(F, F, F, 0.000)`; `q=0.25` → `(T, T, F, 0.250)`.
    - `c=0.24` → `(F, F, F, 0.000)`; `c=0.25` → `(T, T, F, 0.250)`.
    - `u=0.85` → `(T, T, T, 0.150)`; `u=0.86` → `(F, F, F, 0.000)`.
    - `q=0.49, c=0.50` → `(T, T, F, 0.245)`; `q=0.50, c=0.50` → `(T, T, T, 0.250)`.
    - `sig=0.0` vs `sig=1.0` → both identical `(T, T, T, 1.000)`.
  - **`SourceType × corroborated` (identical across all 5 `EvidenceType` values: `evidence_type_invariant = True`):**
    - `external_observed`, `corr=False`: `(prim=T, esc=T, base=F, w=1.0)`; `corr=True`: `(T, T, T, 1.0)`.
    - `subject_reported`, `corr=False`: `(T, T, F, 1.0)`; `corr=True`: `(T, T, T, 1.0)`.
    - `model_generated`, `corr=False`: `(F, F, F, 0.0)`; `corr=True`: `(T, T, F, 1.0)`.
  - **Policy comparison (`q=0.8, c=0.5, u=0.2`):**
    - `strict_corroborated`: `uncorr_MG = (F, F, F, 0.000)` | `corr_EXT = (T, T, T, 0.320)`
    - `binary_trusted_only`: `uncorr_MG = (F, F, F, 0.000)` | `corr_EXT = (T, T, T, 1.000)`
    - `unfiltered_control`: `uncorr_MG = (T, T, T, 0.320)` | `corr_EXT = (T, T, T, 0.320)`
  - Step-wide `perm_esc = perm_esc or dec.permitted_for_escalation` and `perm_base = perm_base or dec.permitted_for_baseline` (`simulation.py:200-201`) apply a single accepted event's permissions to the entire step's `u_step` aggregate.
- **Severity:** **Medium**
- **Research impact:** Duplicate events amplify forcing beyond `[0, 1]` without deduplication; unused `EvidenceType`/`significance` fields and step-wide `OR` aggregation mean epistemic guarantees depend strictly on policy definitions that are currently implicit or unfinalized (`UNRESOLVED-04`).
- **Classification:** **007a: `CONFIRMED`**; **007b, 007c: `REQUIRES SPECIFICATION DECISION`**.

---

### `008` — Baseline Coordinate Authorization

- **Exact file & lines:** `src/emo_ai/simulation.py:204-208` (`run_simulation`), `src/emo_ai/baselines.py:56-66` (`compute_baseline_derivative`)
- **Reproduction conditions:** Call `compute_baseline_derivative(E=[0.8, 0.2, 0.2, 0.2, 0.4, 0.2], B=[0.2]*6, permitted_for_baseline=True, baseline_dwell_time=35.0, cfg=BaselineConfig())` — representing `+X` held at `disp=0.6` for `35s >= 30s` and `+Z` newly shifted to `disp=0.2 >= 0.1`.
- **Expected behavior:** Specification-dependent: if dwell is coordinate-specific, `+Z` should wait `30s` before drifting; if dwell is global, `+Z` drifts immediately while `disp >= 0.1`.
- **Actual behavior & numerical evidence:**
  - `dB = [0.001, 0.0, 0.0, 0.0, 0.00033333, 0.0]`.
  - Global scalar `baseline_dwell_time` satisfies `35.0 >= 30.0` via `+X`, and `coord_gate = (disp >= 0.1)` enables immediate drift on `+Z` (`0.2 / 600.0 = 0.00033333`) with zero dwell time accumulated on `+Z`.
- **Severity:** **Medium**
- **Research impact:** Multi-axis simulations with staggered excitations allow baseline adaptation on newly excited coordinates earlier than `min_dwell_time`.
- **Classification:** **`CONFIRMED`** (observed global-dwell behavior) / **`REQUIRES SPECIFICATION DECISION`** (intended per-coordinate vs global dwell law).

---

### `009` — Hybrid Mode Transition Timing (Architecture C)

- **Exact file & lines:** `src/emo_ai/simulation.py:210-224` (`run_simulation`), `src/emo_ai/escalation.py:225-251` (`update_hybrid_mode`)
- **Reproduction conditions:**
  - `(a)` Critical entry: `P(0) = 0.90 >= theta_crit = 0.85`, `mode = 0`, `dt = 1.0`, `E = [0.8, 0.2, ...]`, active event `u[0] = 0.5`. Compare starting in `mode = 0` vs `mode = 1`.
  - `(b)` Dwell entry: `dwell_enter = 5.0`, `P(0) = 0.60 >= theta_on = 0.50`, `mode = 0`, `dt = 1.0`.
  - `(c)` Dwell exit (`1 → 0`): `dwell_exit = 10.0`, `P(0) = 0.15 <= theta_off = 0.20`, `mode = 1`, `dt = 2.0`, no events.
- **Expected behavior:** Specification-dependent: either post-step transition (current implementation: mode switches take effect on the *next* step) or pre-step critical transition (if `P(0) >= theta_crit` should govern step `[0, dt]`).
- **Actual behavior & numerical evidence:**
  - **`(a)` Critical entry (`P(0) = 0.90`, `dt = 1.0`):**
    - Starting `mode = 0`: `t=0 mode=0 ep=0 E+X=0.800000` → `t=1 P=0.898908 mode=1 ep=1 E+X=0.832042`.
    - Counterfactual starting `mode = 1`: `t=1 P=0.900778 mode=1 ep=0 E+X=0.850819`.
    - Difference over the single critical step `[0, 1]`: `ΔE+X = -0.018777`, `ΔP = -0.001870` because `[0, 1]` integrated under `mode = 0`.
  - **`(b)` Dwell entry (`dwell_enter = 5.0`, `dt = 1.0`):**
    - `t=4`: `mode=0, P=0.642272`.
    - `t=5`: flips to `mode=1, ep=1, P=0.653083, E+X=0.878214` (after integrating `[4, 5]` under `mode=0`).
    - `t=6`: `E+X=0.900664` (first step integrated under `mode=1`).
  - **`(c)` Dwell exit (`dwell_exit = 10.0`, `dt = 2.0`):**
    - `t=8`: `mode=1, P=0.146443`.
    - `t=10`: flips to `mode=0, ep=1, P=0.145567` (after integrating `[8, 10]` under `mode=1`).
    - `t=12`: `P=0.144118` (first step integrated under `mode=0`).
- **Severity:** **Low–Medium**
- **Research impact:** Mode transitions lag by up to one step `dt` relative to `P(0)` threshold crossings; small at `dt = 1.0`, material if large `dt` is used under Architecture C.
- **Classification:** **`CONFIRMED`** (post-step lag) / **`REQUIRES SPECIFICATION DECISION`** (intended discrete-event transition timing).

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p2_pre_manifest.json`):** `76` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
  - **`REMOVED`:** `[]`
  - **`CHANGED`:** `[]`
  - **`ALL_76_SHA256_MATCH`:** **`True`** (all 76 original files match byte-for-byte in size and SHA-256).
  - **`ADDED` (reported transparently, left untouched):** `['.pytest_cache/.gitignore', '.pytest_cache/CACHEDIR.TAG', '.pytest_cache/README.md', '.pytest_cache/v/cache/lastfailed', '.pytest_cache/v/cache/nodeids']` (pytest cache directory present on disk; no source, config, experiment, test, doc, or result file was added or modified).

---

## Part 2 Completion Status

Part 2 of 5 (reassessment of Directive 005 simulation defects `001–009`) is complete. No code, equations, configs, tests, docs, or result artifacts in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 3 of 5**.
