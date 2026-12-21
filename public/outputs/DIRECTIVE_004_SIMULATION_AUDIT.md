# Emo-AI — Source Inspection Directive 004: Simulation Orchestration, State Initialization & Execution Audit

No source files, equations, configurations, architectures, or experiment results were modified.

**Downloadable simulation source:** `/d003/src/emo_ai/simulation.py` (`public/d003/src/emo_ai/simulation.py`, 259 lines).

---

## 1. Complete, Unabridged Source: `src/emo_ai/simulation.py`

```python
"""Simulation runner preserving atomic snapshots and full reproducibility metadata."""

from __future__ import annotations

from dataclasses import dataclass, field
import hashlib
import importlib.metadata
import pathlib
import platform
import subprocess
import time
import numpy as np
from numpy.typing import NDArray

from .state import AffectSnapshot, ArchitectureType, EmoState
from .coordinates import BoundaryPolicy, compute_axis_conflict, compute_relative_excursion
from .provenance import ObservationEvent, ProvenancePolicy, evaluate_provenance_gate
from .baselines import BaselineConfig
from .primary_dynamics import PrimaryConfig
from .escalation import EscalationConfig, escalation_dim, update_hybrid_mode
from .integration import IntegrationDiagnostics, IntegrationMethod, integrate_step


@dataclass(frozen=True)
class SimulationConfig:
    architecture: ArchitectureType = ArchitectureType.A
    primary: PrimaryConfig = field(default_factory=PrimaryConfig)
    baseline: BaselineConfig = field(default_factory=BaselineConfig)
    escalation: EscalationConfig = field(default_factory=EscalationConfig)
    boundary_policy: BoundaryPolicy = BoundaryPolicy.STRICT_EXACT
    provenance_policy: ProvenancePolicy = ProvenancePolicy.STRICT_CORROBORATED
    integration_method: IntegrationMethod = IntegrationMethod.RK4
    dt: float = 1.0
    seed: int = 0
    subject_id: str = "subject_0"


@dataclass
class SimulationResult:
    snapshots: list[AffectSnapshot]
    E_hist: NDArray[np.float64]
    B_hist: NDArray[np.float64]
    P_hist: NDArray[np.float64]
    mode_hist: NDArray[np.int64]
    t_hist: NDArray[np.float64]
    diagnostics: IntegrationDiagnostics
    wall_time_sec: float
    final_state: EmoState


def get_reproducibility_metadata() -> dict:
    src_dir = pathlib.Path(__file__).resolve().parent
    hasher = hashlib.sha256()
    for p in sorted(src_dir.glob("*.py")):
        hasher.update(p.name.encode())
        hasher.update(p.read_bytes())

    git_commit = "no_git_repo"
    try:
        res = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            cwd=str(src_dir.parent.parent),
            capture_output=True,
            text=True,
            timeout=2,
        )
        if res.returncode == 0:
            git_commit = res.stdout.strip()
    except Exception:
        pass

    deps = {}
    for pkg in ("numpy", "scipy", "hypothesis", "pytest", "SALib", "PyYAML", "matplotlib"):
        try:
            deps[pkg] = importlib.metadata.version(pkg)
        except importlib.metadata.PackageNotFoundError:
            deps[pkg] = "not_installed"

    return {
        "python_version": platform.python_version(),
        "git_commit": git_commit,
        "engine_sha256": hasher.hexdigest()[:16],
        "spec_version": "0.1-audit-aligned",
        "dependencies": deps,
    }


def _make_snapshot(
    subject_id: str,
    arch: ArchitectureType,
    state: EmoState,
    u: NDArray[np.float64],
    boundary_policy: BoundaryPolicy,
    accepted_count: int,
    rejected_count: int,
) -> AffectSnapshot:
    exc = compute_relative_excursion(state.E, state.B, policy=boundary_policy)
    conflict = compute_axis_conflict(state.E)
    return AffectSnapshot(
        subject_id=subject_id,
        architecture=arch.value,
        t=state.t,
        epoch=state.epoch,
        sequence=state.sequence,
        E=tuple(float(x) for x in state.E),
        B=tuple(float(x) for x in state.B),
        D=tuple(float(x) for x in exc.D),
        R_pos=tuple(float(x) for x in exc.R_pos),
        R_neg=tuple(float(x) for x in exc.R_neg),
        axis_conflict=tuple(float(x) for x in conflict),
        P=tuple(float(x) for x in state.P),
        mode=state.mode,
        zero_pos_headroom=tuple(bool(x) for x in exc.zero_pos_headroom),
        zero_neg_headroom=tuple(bool(x) for x in exc.zero_neg_headroom),
        effective_impulse=tuple(float(x) for x in u),
        accepted_evidence_count=accepted_count,
        rejected_uncorroborated_count=rejected_count,
    )


def build_time_grid(duration: float, dt: float, events: list[ObservationEvent], custom_times: list[float] | None = None) -> list[float]:
    if custom_times is not None:
        times = sorted({0.0, *[float(t) for t in custom_times if 0.0 <= t <= duration], float(duration)})
        return times
    n_steps = max(1, int(np.ceil(duration / dt)))
    grid = {round(min(k * dt, duration), 10) for k in range(n_steps + 1)}
    for ev in events:
        if 0.0 <= ev.t_start <= duration:
            grid.add(round(ev.t_start, 10))
        if 0.0 <= ev.t_end <= duration:
            grid.add(round(ev.t_end, 10))
    grid.add(round(duration, 10))
    return sorted(grid)


def run_simulation(
    initial_state: EmoState,
    events: list[ObservationEvent],
    duration: float,
    cfg: SimulationConfig,
    custom_times: list[float] | None = None,
) -> SimulationResult:
    """Run deterministic simulation over [0, duration] preserving atomic snapshots."""
    t_wall_start = time.perf_counter()
    p_dim = escalation_dim(cfg.architecture)
    if initial_state.P.shape[0] != p_dim:
        P_init = np.zeros(p_dim, dtype=np.float64)
        if initial_state.P.shape[0] == 1:
            P_init[:] = initial_state.P[0]
    else:
        P_init = initial_state.P.copy()

    state = EmoState(
        E=initial_state.E,
        B=initial_state.B,
        t=0.0,
        P=P_init,
        mode=initial_state.mode if cfg.architecture == ArchitectureType.C else 0,
        dwell_on_time=initial_state.dwell_on_time,
        dwell_off_time=initial_state.dwell_off_time,
        baseline_dwell_time=initial_state.baseline_dwell_time,
        epoch=initial_state.epoch,
        sequence=0,
    )

    times = build_time_grid(duration, cfg.dt, events, custom_times=custom_times)
    diag = IntegrationDiagnostics()

    accepted_count = 0
    rejected_count = 0
    snapshots: list[AffectSnapshot] = [
        _make_snapshot(cfg.subject_id, cfg.architecture, state, np.zeros(6), cfg.boundary_policy, 0, 0)
    ]

    E_list = [state.E.copy()]
    B_list = [state.B.copy()]
    P_list = [state.P.copy()]
    m_list = [state.mode]
    t_list = [0.0]

    for idx in range(len(times) - 1):
        t0, t1 = times[idx], times[idx + 1]
        step_dt = t1 - t0
        if step_dt <= 1e-12:
            continue

        # Aggregate active events covering midpoint of [t0, t1]
        t_mid = 0.5 * (t0 + t1)
        u_step = np.zeros(6, dtype=np.float64)
        perm_esc = False
        perm_base = False
        for ev in events:
            if ev.t_start <= t_mid <= ev.t_end and ev.t_end > ev.t_start:
                dec = evaluate_provenance_gate(ev, policy=cfg.provenance_policy)
                if dec.permitted_for_primary:
                    u_step += dec.effective_impulse
                    accepted_count += 1
                else:
                    rejected_count += 1
                perm_esc = perm_esc or dec.permitted_for_escalation
                perm_base = perm_base or dec.permitted_for_baseline

        # Baseline dwell increases while elevated displacement is sustained under trusted input
        disp = np.abs(state.E - state.B)
        if perm_base and np.any(disp >= cfg.baseline.min_displacement):
            new_base_dwell = state.baseline_dwell_time + step_dt
        else:
            new_base_dwell = 0.0

        E_next, B_next, P_next = integrate_step(
            state.E, state.B, state.P, step_dt, u_step,
            cfg.architecture, state.mode, perm_esc, perm_base, new_base_dwell,
            cfg.primary, cfg.baseline, cfg.escalation, cfg.boundary_policy,
            cfg.integration_method, diag,
        )

        new_mode = state.mode
        new_dwell_on = state.dwell_on_time
        new_dwell_off = state.dwell_off_time
        if cfg.architecture == ArchitectureType.C:
            new_mode, new_dwell_on, new_dwell_off = update_hybrid_mode(
                state.mode, state.dwell_on_time, state.dwell_off_time,
                float(P_next[0]), step_dt, perm_esc, cfg.escalation,
            )

        state = EmoState(
            E=E_next,
            B=B_next,
            t=t1,
            P=P_next,
            mode=new_mode,
            dwell_on_time=new_dwell_on,
            dwell_off_time=new_dwell_off,
            baseline_dwell_time=new_base_dwell,
            epoch=state.epoch + (1 if new_mode != state.mode else 0),
            sequence=state.sequence + 1,
        )
        snapshots.append(
            _make_snapshot(cfg.subject_id, cfg.architecture, state, u_step, cfg.boundary_policy, accepted_count, rejected_count)
        )
        E_list.append(state.E.copy())
        B_list.append(state.B.copy())
        P_list.append(state.P.copy())
        m_list.append(state.mode)
        t_list.append(t1)

    wall = time.perf_counter() - t_wall_start
    return SimulationResult(
        snapshots=snapshots,
        E_hist=np.vstack(E_list),
        B_hist=np.vstack(B_list),
        P_hist=np.vstack(P_list),
        mode_hist=np.array(m_list, dtype=np.int64),
        t_hist=np.array(t_list, dtype=np.float64),
        diagnostics=diag,
        wall_time_sec=wall,
        final_state=state,
    )
```

---

## 2. Dependency Map (Orchestration Calls from `simulation.py`)

All directly called modules were read in full (**Directly verified**).

| Module | Symbols Used by `simulation.py` | Orchestration Responsibility |
| :--- | :--- | :--- |
| `src/emo_ai/state.py` | `AffectSnapshot`, `ArchitectureType`, `EmoState` | State container, `[0,1]` & shape validation (`__post_init__`), defensive copies, atomic snapshot record. |
| `src/emo_ai/coordinates.py` | `BoundaryPolicy`, `compute_axis_conflict`, `compute_relative_excursion` | Read-only snapshot metrics `D, R_pos, R_neg, zero_*_headroom, axis_conflict` (also called inside `integration.py` for `_rhs` / `EXACT` midpoint). |
| `src/emo_ai/provenance.py` | `ObservationEvent`, `ProvenancePolicy`, `evaluate_provenance_gate` | Event schema validation (`__post_init__`), provenance filtering, impulse weighting, and `(primary, escalation, baseline)` permissions. |
| `src/emo_ai/baselines.py` | `BaselineConfig` (`compute_baseline_derivative` called via `integration.py`) | Holds `min_displacement`, `min_dwell_time`, `tau_B`, `clamp_min/max`, `policy`; computes `dB/dt` without `P`. |
| `src/emo_ai/primary_dynamics.py` | `PrimaryConfig` (`primary_derivative`, `exact_primary_step` called via `integration.py`) | Holds `(lambda_0, kappa_0, beta_coupling)`; computes `dE/dt` and exact uncoupled exponential step. |
| `src/emo_ai/escalation.py` | `EscalationConfig`, `escalation_dim`, `update_hybrid_mode` (`compute_modulated_primary_params`, `compute_escalation_derivative` called via `integration.py`) | Escalation vector dimension (`A/B1/C -> 1, B2 -> 3, B3 -> 6`), modulation law, `dP/dt`, and Arch `C` hysteresis/dwell mode transitions. |
| `src/emo_ai/integration.py` | `IntegrationDiagnostics`, `IntegrationMethod`, `integrate_step` | Advances `(E, B, P)` across `step_dt` under frozen `(u, mode, perm_esc, perm_base)` and records diagnostics. |

---

## 3. Initial-Condition Table (**Directly verified**)

| Field | Source & Default | Validation Rules | Behavior in `run_simulation()` (`simulation.py:145–164`) |
| :--- | :--- | :--- | :--- |
| **`E(0)`** | Required arg on `EmoState` / `EmoState.create` | `validate_vector6`: shape `(6,)`, finite, in `[0.0, 1.0]^6` (`state.py:23–31, 50`) | Copied verbatim via `EmoState` construction (`state.py:66`). |
| **`B(0)`** | Required arg on `EmoState` / `EmoState.create` | `validate_vector6`: shape `(6,)`, finite, in `[0.0, 1.0]^6` (`state.py:23–31, 51`) | Copied verbatim (`state.py:67`). |
| **`P(0)`** | `EmoState` default `np.zeros(1)`; `EmoState.create` default `P=0.0` (`state.py:41, 76`). **Configurable** via `initial_state` (e.g., `P6` sets `P=0.65` in `excitation_protocols.py:25, 117`). | 1D, shape in `(1, 3, 6)`, finite, in `[0.0, 1.0]` (`state.py:52–58`). | **Shape check (`simulation.py:146–151`):** if `shape[0] == p_dim`, copied. If mismatch & `shape[0] == 1`, **silently broadcast** to `p_dim`. If mismatch & `shape[0] in (3, 6)` (e.g., `B2`/`B3` state passed to `B1`), **silently reset to zeros** with no warning or diagnostic. |
| **`mode`** | Default `0` (`state.py:42, 77`) | Must be in `(0, 1)` (`state.py:61–62`) | Kept if `cfg.architecture == C`; otherwise **silently forced to `0`** (`simulation.py:158`). |
| **`dwell_on_time`, `dwell_off_time`, `baseline_dwell_time`** | Default `0.0` (`state.py:43–45, 78–80`) | Must be `>= 0.0` (`state.py:63–64`) — note: finiteness is *not* explicitly checked on dwell timers. | Copied verbatim from `initial_state` (`simulation.py:159–161`). |
| **`epoch`** | Default `0` (`state.py:46, 81`) | Unvalidated `int` | Copied verbatim (`simulation.py:162`); increments by `1` whenever `new_mode != state.mode` (`simulation.py:235`). |
| **`t`, `sequence`** | Default `0.0`, `0` (`state.py:40, 47`) | `t` finite & `>= 0.0` (`state.py:59–60`) | **Always overwritten to `0.0` and `0`** at simulation start (`simulation.py:156, 163`), even if `initial_state` came from a prior run. |
| **Observer / Evidence counts** | Not stored on `EmoState` | N/A | Initialized to `0, 0`; initial snapshot uses `u = np.zeros(6)` (`simulation.py:169–173`). |

*Summary answer on `P(0)`:* Initial escalation is **not always zero**—it defaults to `0.0`, is **configurable** on `EmoState`, is **supplied by experiment protocols** (e.g., `P6` in `excitation_protocols.py:25` uses `0.65`, while `P1–P5, P7` use `0.0`), and is **not reconstructed automatically** from prior history unless the caller explicitly passes a prior `final_state` (with the shape-mismatch caveat above).

---

## 4. Provenance & Permission Decision Pathway (**Directly verified**)

Evaluated inside `run_simulation()` (`simulation.py:192–201`) by calling `evaluate_provenance_gate()` (`provenance.py:70–127`):

1. **Event representation (`provenance.py:35–58`):** `ObservationEvent` holds `t_start, t_end`, `source_type` (`EXTERNAL_OBSERVED | SUBJECT_REPORTED | MODEL_GENERATED`), `evidence_type` (`SENSOR | TOOL_LOG | HUMAN_CORROBORATED | SELF_APPRAISAL | SYNTHETIC`), `raw_appraisal` (validated in `[0, 1]^6`), `quality, confidence, uncertainty, significance` (all finite in `[0, 1]`), and `corroborated: bool = True`.
2. **Gate rules (`provenance.py:80–127`):**
   - If `policy == UNFILTERED_CONTROL` (lines 80–88): all three permissions = `True`, `weight = quality * confidence * (1 - uncertainty)`.
   - Anti-feedback rule (lines 91–98): if `source_type == MODEL_GENERATED and not corroborated` -> all three permissions = `False`, impulse = `0`.
   - Quality/confidence/uncertainty threshold (lines 100–107): if `quality < 0.25 or confidence < 0.25 or uncertainty > 0.85` -> all three permissions = `False`, impulse = `0`.
   - Weighting (lines 109–112): `1.0` for `BINARY_TRUSTED_ONLY`, else `quality * confidence * (1 - uncertainty)`.
   - Baseline permission (lines 114–119):
     ```python
     can_shift_baseline = (
         event.corroborated
         and event.source_type != SourceType.MODEL_GENERATED
         and event.quality >= 0.5
         and event.confidence >= 0.5
     )
     ```
   - Accepted event returns `permitted_for_primary = True`, `permitted_for_escalation = True`, `permitted_for_baseline = can_shift_baseline`, `effective_impulse = weight * appraisal`.
3. **Independence of permissions:**
   - `permitted_for_primary` and `permitted_for_escalation` are **NOT independent** in `provenance.py`: they are always equal (`False/False` or `True/True`).
   - `permitted_for_baseline` **IS stricter and distinct**: it can be `False` while `primary`/`escalation` are `True` (e.g., corroborated `MODEL_GENERATED`, uncorroborated `EXTERNAL_OBSERVED`/`SUBJECT_REPORTED`, or `quality/confidence` in `[0.25, 0.5)`).
4. **Timing:** Permissions are evaluated **once per step** at `t_mid = 0.5 * (t0 + t1)` and **frozen** across the entire `integrate_step()` interval (`simulation.py:188–215`).
5. **Can model-generated outputs indirectly influence escalation without corroboration?**
   - **Directly verified:** Under `STRICT_CORROBORATED` / `BINARY_TRUSTED_ONLY`, **no** if `corroborated=False` (`provenance.py:91–98`). However, if a `MODEL_GENERATED` event has `corroborated=True` and passes thresholds, it **can** drive primary `E` and escalation `P` (though not baseline `B`, line 116). Also, if an event carries `source_type=EXTERNAL_OBSERVED` or `SUBJECT_REPORTED`, `corroborated=False` is **not** blocked from primary or escalation (`provenance.py:91` checks only `SourceType.MODEL_GENERATED`).
   - **Unresolved:** Upstream tagging accuracy (whether an LLM caller could mislabel a self-generated claim as `EXTERNAL_OBSERVED` or set `corroborated=True`) is outside `simulation.py`/`provenance.py`.

---

## 5. Actual Per-Step Execution Sequence (`simulation.py:181–245`, **Directly verified**)

For each adjacent pair `(t0, t1)` in `build_time_grid(...)` with `step_dt = t1 - t0 > 1e-12`:

1. **Midpoint event & permission sampling (188–201):** Compute `t_mid = 0.5 * (t0 + t1)`. Loop over all `events`; for every event with `t_start <= t_mid <= t_end` and `t_end > t_start`, call `evaluate_provenance_gate(ev, cfg.provenance_policy)`. Accumulate `u_step += dec.effective_impulse` (unclipped sum), increment step-level `accepted_count` or `rejected_count`, and combine permissions via logical OR (`perm_esc |= ...`, `perm_base |= ...`).
2. **Baseline dwell update (204–208):** Using **start-of-step** `state.E` and `state.B`, compute `disp = |state.E - state.B|`. If `perm_base and np.any(disp >= min_displacement)`, set `new_base_dwell = state.baseline_dwell_time + step_dt`; else hard-reset to `0.0`.
3. **ODE step (210–215):** Call `integrate_step(state.E, state.B, state.P, step_dt, u_step, cfg.architecture, state.mode, perm_esc, perm_base, new_base_dwell, ...)`:
   - `EULER` / `RK4` / `RK45`: call `_rhs()` with simultaneous `(E_safe, B_safe, P_safe)` per stage (`integration.py:37–63, 117–167`).
   - `EXACT` (`integration.py:90–115`): sequential operator split—midpoint Euler for `P_mid, B_mid`, exact exponential for `E_next` (using `B_mid, P_mid`), then `E_mid = 0.5*(E+E_next)` to advance `P_next, B_next` with `dt * dP_mid`, `dt * dB_mid`. Falls back to `RK4` if `beta_eff != 0`.
   - All methods clip `(E_next, B_next, P_next)` to `[0, 1]` at return (`integration.py:181`).
4. **Hybrid mode update (217–224):** Only for `ArchitectureType.C`, call `update_hybrid_mode(state.mode, state.dwell_on_time, state.dwell_off_time, float(P_next[0]), step_dt, perm_esc, cfg.escalation)` using **new** `P_next[0]` and **current** `perm_esc`.
5. **Atomic state commit (226–237):** Construct new immutable `EmoState` with `t=t1`, `epoch += (new_mode != state.mode)`, `sequence += 1`.
6. **Recording (238–245):** Append `AffectSnapshot` (derived from committed end-of-step `state` and `u_step`) and append copies to `E_hist, B_hist, P_hist, mode_hist, t_hist`. **Intermediate RK4/RK45/EXACT substeps are NOT recorded.**

---

## 6. Architectural Invariant Audit

| Invariant | Status | Basis (**Directly verified**) |
| :--- | :--- | :--- |
| Six independent primary directional coordinates | **Confirmed by source** | `validate_vector6` enforces shape `(6,)` everywhere (`state.py:23–31, 50–51`); `primary_derivative` operates elementwise (`primary_dynamics.py:45`). |
| Opposing coordinates do not cancel | **Confirmed by source** | No signed difference feeds back into dynamics; `compute_axis_conflict` and `compute_non_destructive_net_summary` are read-only diagnostics (`coordinates.py:112–121`; `simulation.py:98`). |
| Each coordinate has its own adaptive baseline | **Confirmed by source** | `B` has shape `(6,)`, `tau_B` shape `(6,)`, and `coord_gate` gates `dB` coordinate-wise (`baselines.py:22, 65–66`). |
| Escalation does not directly migrate baseline | **Confirmed by source** | `compute_baseline_derivative` takes no `P` argument (`baselines.py:44–50`; `integration.py:61, 113`). *(Indirect coupling via `E(P)` remains, by design.)* |
| Escalation permission does not disable recovery | **Confirmed by source** | When `perm_esc=False`, `_subset_drive` becomes `0.0` while `-alpha_down * P` remains active (`escalation.py:143–144`); primary `-lam * (E - B)` remains active (`primary_dynamics.py:45`). |
| Baseline permission does not authorize escalation | **Confirmed by source** | `perm_base` and `perm_esc` are passed separately (`simulation.py:212`); `compute_escalation_derivative` takes only `permitted_esc` (`integration.py:62`). |
| Provenance restrictions remain effective throughout execution | **Partially supported** | Uncorroborated `MODEL_GENERATED` is blocked every step (`provenance.py:91–98`). **Caveat:** `corroborated=False` on `EXTERNAL_OBSERVED`/`SUBJECT_REPORTED` still drives primary & escalation; overlapping events OR permissions; upstream mislabeling is out of scope. |
| `E, B, P` remain inside `[0, 1]` | **Confirmed by source** | Validated in `EmoState.__post_init__` (`state.py:50–58`) and clipped on every `integrate_step` return (`integration.py:181`). *(Note: `B_next` clipping is not logged to `diag.clip_events`.)* |
| Architecture `B1` retains original state structure | **Confirmed by source** | `escalation_dim(B1) == 1` (`escalation.py:95–96`); `mode` forced to `0` (`simulation.py:158`). |

---

## 7. Specific Concerns (A–F) & Identified Implementation Risks

*(All findings below are **Directly verified** from source unless tagged **Inference** or **Unresolved**.)*

1. **A. Silent `P(0)` shape-mismatch zeroing (`simulation.py:146–150`) — High risk for cross-architecture reuse:**
   Passing a `P` vector of shape `(3,)` or `(6,)` into `B1` silently zeroes `P_init` with no warning or diagnostic. Passing `(1,)` into `B2`/`B3` silently broadcasts it. Valid nonzero `P(0)` with matching shape (e.g., `P6` `0.65`) enters cleanly and is preserved.
2. **B. `custom_times` bypasses event-boundary insertion (`simulation.py:121–133`) — Moderate risk:**
   When `custom_times is not None` (used by `P7_IRREGULAR_TIMING`), `build_time_grid` returns early at line 124 without adding `ev.t_start`/`ev.t_end`. Events shorter than the gap between custom sample times and not straddling a midpoint can be missed or distorted.
3. **B. Frozen midpoint permissions & OR-aggregation (`simulation.py:188–201`) — Moderate risk:**
   Permissions are frozen across `[t0, t1]` and combined via `or` across overlapping events. Overlapping corroborated events sum `u_step` without clipping to `[0, 1]`, and `accepted_count`/`rejected_count` increment per step rather than per unique event.
4. **C. Hybrid mode 1-step transition delay (`simulation.py:210–224`, `escalation.py:225–251`) — Low/design risk:**
   Mode transitions occur *after* `integrate_step()` using `P_next[0]`, so a threshold crossing during step `k` only affects dynamics starting on step `k+1`. This guarantees piecewise-constant mode inside each step, at the cost of a one-step lag. *(Directly verified.)*
5. **D. Baseline dwell double-advancement in RK4/RK45 & global `np.any` (`simulation.py:204–208`; `integration.py:133, 138, 143, 156`) — Moderate risk:**
   - `simulation.py:206` already adds `+ step_dt` to `state.baseline_dwell_time` *before* calling `integrate_step()`. Inside `RK4`/`RK45`, `integration.py` adds another `+0.5*dt` / `+dt` / `+t_local` during substeps—so effective dwell seen by `compute_baseline_derivative` runs up to `2 * step_dt` ahead of start-of-step (and jumps immediately across `min_dwell_time` on step boundaries).
   - Because `simulation.py:205` uses `np.any(disp >= min_displacement)`, one displaced axis keeps the global dwell timer running; another axis crossing `min_displacement` later immediately inherits that accumulated dwell (though calm coordinates `< min_displacement` remain gated by `coord_gate` in `baselines.py:65`).
   - Any single gap step with `perm_base=False` resets `new_base_dwell` to `0.0`.
6. **E. State consistency across subsystems (`integration.py:37–63, 90–115`) — Low/method-dependent:**
   Under `EULER`/`RK4`/`RK45`, `E, B, P` are evaluated simultaneously at each stage. Under `EXACT`, `E_next` sees Euler-midpoint `(B_mid, P_mid)`, and `P_next, B_next` then see `E_mid = 0.5*(E + E_next)`. *Also note:* `integration.py:102–107` falls back from `EXACT` to `RK4` when `beta_eff != 0.0` **without** logging a note to `diag.notes` despite its comment.
7. **F. Incomplete diagnostic logging (`integration.py:171–181`) — Low/moderate risk:**
   `diag.clip_events` checks `E_next` and `P_next` for `<-1e-12` or `>1+1e-12` (line 177), **but omits `B_next`**, so any `B_next` overshoot is clipped silently at line 181. Non-finite values and `RK45` failures raise exceptions (`FloatingPointError`, `RuntimeError`) after incrementing counters rather than returning partial `SimulationResult`.
8. **Silent `t`/`sequence` reset on continuation (`simulation.py:156, 163`) — Low risk:**
   Passing a prior `final_state` resets `t=0.0` and `sequence=0` while retaining `epoch` and dwell timers.
9. **Uncorroborated non-model sources permitted for escalation (`provenance.py:91, 121–125`) — Policy/unresolved:**
   `corroborated=False` blocks `MODEL_GENERATED`, but does **not** block `EXTERNAL_OBSERVED` or `SUBJECT_REPORTED` from driving primary/escalation (only baseline is gated on `corroborated=True`). Confirm whether that is intended by specification.
10. **Unresolved:** Whether `evidence_type` (e.g., `SYNTHETIC` or `SELF_APPRAISAL`) should ever restrict escalation independently of `source_type`/`corroborated` — `evaluate_provenance_gate()` does not inspect `event.evidence_type` at all.

---

## 8. Test Coverage Audit (**Directly verified** from `tests/*.py`)

*(Note: `pytest` was not re-run during this read-only inspection; test names below are verified directly from source.)*

### Currently Covered
- `test_state_integrity.py`: `test_six_coordinate_canonical_shape`, `test_invalid_primary_vectors_rejected`, `test_state_defensive_copy_and_immutability`.
- `test_provenance.py`: `test_uncorroborated_model_generated_claim_cannot_drive_state`, `test_low_confidence_or_high_uncertainty_blocked`.
- `test_baselines.py`: `test_frozen_baseline_never_moves`, `test_baseline_requires_dwell_and_permission`, `test_baseline_respects_clamp_boundaries`.
- `test_escalation.py`: `test_unsupported_model_claims_cannot_escalate`, `test_b2_axis_isolation_vs_b1_global_spillover`, `test_hybrid_mode_hysteresis_and_recovery`.
- `test_numerical_stability.py`: `test_rk4_euler_exact_convergence_on_architecture_a`, `test_euler_large_dt_instability_detected_and_logged`.
- `test_directive_002.py`: `test_baseline_independence_from_escalation_and_opposing_direction_preservation`, `test_provenance_rejection_and_numerical_convergence_under_stabilized_law`, `test_hypothesis_bounded_stabilized_modulation_invariants`.
- `test_directive_003.py`: `test_experiment_a_misspecified_p6_fails_and_joint_degrades_conditioning`, `test_experiment_b_pareto_operating_region_and_initial_p_stability`, `test_experiment_c_zero_oracle_suite_replaces_p6_cleanly`, `test_experiment_d_subthreshold_structural_rank_deficiency_vs_full_local_rank`.

### Missing Tests (Directly Tied to Risks Above)
1. `P_init` shape-mismatch behavior (`B2`/`B3` `EmoState` passed to `B1`, or scalar `P` passed to `B2`/`B3`).
2. `custom_times` with short events strictly between custom sample timestamps (event-skipping check).
3. Overlapping events: `u_step > 1.0` summation behavior and mixed `(accepted + rejected)` OR-permission timing.
4. `baseline_dwell_time` advancement inside `RK4`/`RK45` substeps (`+step_dt + t_local` double-count check) and cross-coordinate dwell inheritance under `np.any`.
5. Continuation run from a prior `final_state` (`t`, `sequence` reset vs. `epoch`/dwell preservation).
6. `B_next` overshoot logging into `diag.clip_events` and `EXACT -> RK4` fallback note logging when `beta_coupling != 0`.
7. Corroborated `MODEL_GENERATED` event and uncorroborated `EXTERNAL_OBSERVED`/`SUBJECT_REPORTED` event behavior through `run_simulation()`.
8. `evidence_type == SELF_APPRAISAL` / `SYNTHETIC` behavior (currently unchecked by the gate).
