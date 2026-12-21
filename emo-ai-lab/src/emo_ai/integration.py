"""Controlled numerical integration methods (Euler, RK4, RK45, Exact/Split) with failure logging."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
import numpy as np
from numpy.typing import NDArray
from scipy.integrate import solve_ivp

from .state import ArchitectureType
from .coordinates import BoundaryPolicy, compute_relative_excursion
from .baselines import BaselineConfig, compute_baseline_derivative
from .primary_dynamics import PrimaryConfig, exact_primary_step, primary_derivative
from .escalation import (
    EscalationConfig,
    compute_escalation_derivative,
    compute_modulated_primary_params,
)


class IntegrationMethod(str, Enum):
    EXACT = "exact"   # Analytical exponential for A (beta==0); Strang/operator-split for B1/B2/B3/C
    EULER = "euler"
    RK4 = "rk4"
    RK45 = "rk45"


@dataclass
class IntegrationDiagnostics:
    clip_events: int = 0
    non_finite_events: int = 0
    solver_failures: int = 0
    notes: list[str] = field(default_factory=list)


def _rhs(
    E: NDArray[np.float64],
    B: NDArray[np.float64],
    P: NDArray[np.float64],
    u: NDArray[np.float64],
    arch: ArchitectureType,
    mode: int,
    permitted_esc: bool,
    permitted_base: bool,
    base_dwell: float,
    primary_cfg: PrimaryConfig,
    base_cfg: BaselineConfig,
    esc_cfg: EscalationConfig,
    boundary_policy: BoundaryPolicy,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    E_safe = np.clip(E, 0.0, 1.0)
    B_safe = np.clip(B, 0.0, 1.0)
    P_safe = np.clip(P, 0.0, 1.0)

    exc = compute_relative_excursion(E_safe, B_safe, policy=boundary_policy)
    lam, kap, b_override, beta_eff = compute_modulated_primary_params(
        primary_cfg, B_safe, P_safe, arch, mode, esc_cfg
    )
    dE = primary_derivative(E_safe, B_safe, u, lam, kap, beta_coupling=beta_eff, B_eff_override=b_override)
    dB = compute_baseline_derivative(E_safe, B_safe, permitted_base, base_dwell, base_cfg)
    dP = compute_escalation_derivative(P_safe, exc.R_pos, u, arch, mode, permitted_esc, esc_cfg)
    return dE, dB, dP


def integrate_step(
    E: NDArray[np.float64],
    B: NDArray[np.float64],
    P: NDArray[np.float64],
    dt: float,
    u: NDArray[np.float64],
    arch: ArchitectureType,
    mode: int,
    permitted_esc: bool,
    permitted_base: bool,
    base_dwell: float,
    primary_cfg: PrimaryConfig,
    base_cfg: BaselineConfig,
    esc_cfg: EscalationConfig,
    boundary_policy: BoundaryPolicy,
    method: IntegrationMethod,
    diag: IntegrationDiagnostics,
) -> tuple[NDArray[np.float64], NDArray[np.float64], NDArray[np.float64]]:
    """Advance (E, B, P) by dt under constant (u, mode, permissions) over this step."""
    if not np.isfinite(dt) or dt < 0.0:
        raise ValueError(f"dt must be finite and >= 0.0, got {dt}")
    if dt == 0.0:
        return E.copy(), B.copy(), P.copy()

    if np.iscomplexobj(u):
        raise ValueError(f"u must be real-valued with shape (6,), got dtype {np.asarray(u).dtype}")
    try:
        u_arr = np.asarray(u, dtype=np.float64)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"u must be a real numeric vector of shape (6,), got {type(u).__name__}") from exc
    if u_arr.shape != (6,):
        raise ValueError(f"u must have shape (6,), got {u_arr.shape}")
    if not np.all(np.isfinite(u_arr)):
        diag.non_finite_events += 1
        raise FloatingPointError(f"Non-finite input vector u encountered under {method.value}: {u_arr}")

    p_dim = P.shape[0]

    if method == IntegrationMethod.EXACT:
        # Exact analytical step for uncoupled E when beta == 0; midpoint update for P & B
        dE0, dB0, dP0 = _rhs(
            E, B, P, u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        # Half-step P, B for midpoint modulation
        P_mid = np.clip(P + 0.5 * dt * dP0, 0.0, 1.0)
        B_mid = np.clip(B + 0.5 * dt * dB0, 0.0, 1.0)
        lam, kap, b_override, beta_eff = compute_modulated_primary_params(
            primary_cfg, B_mid, P_mid, arch, mode, esc_cfg
        )
        if np.any(beta_eff != 0.0):
            # Coupled primary matrix -> fall back cleanly to RK4 and log note once
            fallback_note = "EXACT fell back to RK4 (non-zero beta_eff)"
            if fallback_note not in diag.notes:
                diag.notes.append(fallback_note)
            return integrate_step(
                E, B, P, dt, u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
                primary_cfg, base_cfg, esc_cfg, boundary_policy, IntegrationMethod.RK4, diag,
            )
        E_next = exact_primary_step(E, B_mid, u_arr, dt, lam, kap, B_eff_override=b_override)
        # Exact exponential update for B & P holding E_mid fixed
        E_mid = 0.5 * (E + E_next)
        exc_mid = compute_relative_excursion(E_mid, B_mid, policy=boundary_policy)
        dP_mid = compute_escalation_derivative(P_mid, exc_mid.R_pos, u_arr, arch, mode, permitted_esc, esc_cfg)
        dB_mid = compute_baseline_derivative(E_mid, B_mid, permitted_base, base_dwell, base_cfg)
        P_next = P + dt * dP_mid
        B_next = B + dt * dB_mid

    elif method == IntegrationMethod.EULER:
        dE, dB, dP = _rhs(
            E, B, P, u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        E_next = E + dt * dE
        B_next = B + dt * dB
        P_next = P + dt * dP

    elif method == IntegrationMethod.RK4:
        k1E, k1B, k1P = _rhs(
            E, B, P, u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        k2E, k2B, k2P = _rhs(
            E + 0.5 * dt * k1E, B + 0.5 * dt * k1B, P + 0.5 * dt * k1P,
            u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        k3E, k3B, k3P = _rhs(
            E + 0.5 * dt * k2E, B + 0.5 * dt * k2B, P + 0.5 * dt * k2P,
            u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        k4E, k4B, k4P = _rhs(
            E + dt * k3E, B + dt * k3B, P + dt * k3P,
            u_arr, arch, mode, permitted_esc, permitted_base, base_dwell,
            primary_cfg, base_cfg, esc_cfg, boundary_policy,
        )
        E_next = E + (dt / 6.0) * (k1E + 2.0 * k2E + 2.0 * k3E + k4E)
        B_next = B + (dt / 6.0) * (k1B + 2.0 * k2B + 2.0 * k3B + k4B)
        P_next = P + (dt / 6.0) * (k1P + 2.0 * k2P + 2.0 * k3P + k4P)

    elif method == IntegrationMethod.RK45:
        y0 = np.concatenate([E, B, P])

        def ivp_fun(_t_local: float, y: NDArray[np.float64]) -> NDArray[np.float64]:
            dE, dB, dP = _rhs(
                y[:6], y[6:12], y[12:12 + p_dim], u_arr, arch, mode,
                permitted_esc, permitted_base, base_dwell,
                primary_cfg, base_cfg, esc_cfg, boundary_policy,
            )
            return np.concatenate([dE, dB, dP])

        sol = solve_ivp(ivp_fun, (0.0, dt), y0, method="RK45", rtol=1e-8, atol=1e-10)
        if not sol.success:
            diag.solver_failures += 1
            diag.notes.append(f"RK45 failed at dt={dt}: {sol.message}")
            raise RuntimeError(f"RK45 integration failed: {sol.message}")
        y1 = sol.y[:, -1]
        E_next, B_next, P_next = y1[:6], y1[6:12], y1[12:12 + p_dim]
    else:
        raise ValueError(f"Unknown integration method {method}")

    for arr in (E_next, B_next, P_next):
        if not np.all(np.isfinite(arr)):
            diag.non_finite_events += 1
            raise FloatingPointError(f"Non-finite state encountered under {method.value}: {arr}")

    # Track domain boundary clips explicitly rather than silently hiding overshoot
    if (
        np.any(E_next < -1e-12)
        or np.any(E_next > 1.0 + 1e-12)
        or np.any(B_next < -1e-12)
        or np.any(B_next > 1.0 + 1e-12)
        or np.any(P_next < -1e-12)
        or np.any(P_next > 1.0 + 1e-12)
    ):
        diag.clip_events += 1
        diag.notes.append(
            f"Overshoot clipped under {method.value} (dt={dt}): "
            f"max_E={np.max(E_next):.6f}, min_E={np.min(E_next):.6f}, "
            f"max_B={np.max(B_next):.6f}, min_B={np.min(B_next):.6f}, "
            f"max_P={np.max(P_next):.6f}, min_P={np.min(P_next):.6f}"
        )

    return np.clip(E_next, 0.0, 1.0), np.clip(B_next, 0.0, 1.0), np.clip(P_next, 0.0, 1.0)
