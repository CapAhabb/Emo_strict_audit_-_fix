"""Adaptive baseline dynamics (UNRESOLVED-02 isolated behind BaselinePolicy)."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
import numpy as np
from numpy.typing import NDArray


class BaselinePolicy(str, Enum):
    """Isolates UNRESOLVED-02 baseline update law (missing closed-form equation in PDF/Notes)."""

    FROZEN = "frozen"
    GATED_SLOW_EMA = "gated_slow_ema"
    BOUNDED_ANCHOR = "bounded_anchor"


@dataclass(frozen=True)
class BaselineConfig:
    policy: BaselinePolicy = BaselinePolicy.GATED_SLOW_EMA
    tau_B: NDArray[np.float64] = field(default_factory=lambda: np.full(6, 600.0, dtype=np.float64))
    tau_anchor: NDArray[np.float64] = field(default_factory=lambda: np.full(6, 3600.0, dtype=np.float64))
    B_anchor: NDArray[np.float64] = field(default_factory=lambda: np.full(6, 0.25, dtype=np.float64))
    min_dwell_time: float = 30.0
    min_displacement: float = 0.10
    clamp_min: float = 0.05
    clamp_max: float = 0.95

    def __post_init__(self) -> None:
        for name in ("tau_B", "tau_anchor", "B_anchor"):
            arr = np.asarray(getattr(self, name), dtype=np.float64).copy()
            if arr.shape != (6,):
                raise ValueError(f"{name} must have shape (6,), got {arr.shape}")
            object.__setattr__(self, name, arr)
        if np.any(self.tau_B <= 0.0):
            raise ValueError("tau_B must be > 0")
        if np.any(self.tau_anchor <= 0.0):
            raise ValueError("tau_anchor must be > 0")
        if self.min_dwell_time < 0.0 or self.min_displacement < 0.0:
            raise ValueError("dwell_time and min_displacement must be >= 0")


def compute_baseline_derivative(
    E: NDArray[np.float64],
    B: NDArray[np.float64],
    permitted_for_baseline: bool,
    baseline_dwell_time: float,
    cfg: BaselineConfig,
) -> NDArray[np.float64]:
    """Compute dB/dt strictly independent of escalation state P(t)."""
    if cfg.policy == BaselinePolicy.FROZEN:
        return np.zeros(6, dtype=np.float64)

    disp = np.abs(E - B)
    gate = (
        permitted_for_baseline
        and (baseline_dwell_time >= cfg.min_dwell_time)
        and bool(np.any(disp >= cfg.min_displacement))
    )

    dB = np.zeros(6, dtype=np.float64)
    if gate:
        # Coordinate-wise displacement gate so calm coordinates don't drift when only one axis shifted
        coord_gate = (disp >= cfg.min_displacement).astype(np.float64)
        dB += coord_gate * (E - B) / cfg.tau_B

    if cfg.policy == BaselinePolicy.BOUNDED_ANCHOR:
        dB -= (B - cfg.B_anchor) / cfg.tau_anchor

    # Respect domain boundaries smoothly
    for i in range(6):
        if B[i] <= cfg.clamp_min and dB[i] < 0.0:
            dB[i] = 0.0
        if B[i] >= cfg.clamp_max and dB[i] > 0.0:
            dB[i] = 0.0

    return dB
