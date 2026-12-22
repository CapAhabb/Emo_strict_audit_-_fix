# Emo-AI Directive 002 — Immutable Reference Baseline Audit

**Engine Integrity Hash (Pre-Directive 002):** `5131031b660c6368`  
**Verified Baseline Test Suite:** `29 passed in 13.72s`  
**Scope:** Exact mathematical equations, parameters, units, defaults, reproduced metrics, and code-vs-specification discrepancies of the existing Reference Engine (`Architecture A` & `B1` focus) prior to any Directive 002 experimental extensions.

---

## 1. Exact Implemented Governing Equations (Verified Against Source Code)

All state variables lie in $[0, 1]$ (`src/emo_ai/state.py`):
- Primary directional coordinates: $\mathbf{E}(t) \in [0, 1]^6$ indexed by $\mathcal{I} = \{+X, -X, +Y, -Y, +Z, -Z\}$.
- Adaptive directional baselines: $\mathbf{B}(t) \in [0, 1]^6$.
- Global escalation pressure (`B1`): $P(t) \in [0, 1]$.

### 1.1 Provenance Gate & Effective Stimulus (`src/emo_ai/provenance.py`, `simulation.py`)
For each event $e$ active at interval midpoint $t_{\text{mid}} = \frac{1}{2}(t_0 + t_1)$ with $t_{\text{start}} \le t_{\text{mid}} \le t_{\text{end}}$ and $t_{\text{end}} > t_{\text{start}}$:
Under `STRICT_CORROBORATED`:
$$g_{\text{perm}}(e) = \begin{cases} 0 & \text{if } \big(\text{source\_type}=\text{MODEL\_GENERATED} \land \neg\text{corroborated}\big) \lor (q < 0.25) \lor (c < 0.25) \lor (\sigma > 0.85) \\ 1 & \text{otherwise} \end{cases}$$
$$u_i(t_{\text{mid}}) = \sum_{e \text{ active}} g_{\text{perm}}(e)\, q_e\, c_e\, (1 - \sigma_e)\, a_{e,i}$$
and `perm_esc = any(dec.permitted_for_escalation for active events)`, `perm_base = any(dec.permitted_for_baseline for active events)`.

### 1.2 Relative Headroom Ratios (`src/emo_ai/coordinates.py`)
Under `STRICT_EXACT`:
$$D_i = E_i - B_i$$
$$R_i^+ = \begin{cases} \min\!\left(1,\, \dfrac{E_i - B_i}{1 - B_i}\right) & \text{if } E_i > B_i \text{ and } 1 - B_i > 10^{-15} \\ 0 & \text{otherwise (with } \text{zero\_pos\_headroom}_i = \text{True when } B_i \ge 1 - 10^{-15}\text{)} \end{cases}$$
$$R_i^- = \begin{cases} \min\!\left(1,\, \dfrac{B_i - E_i}{B_i}\right) & \text{if } E_i < B_i \text{ and } B_i > 10^{-15} \\ 0 & \text{otherwise (with } \text{zero\_neg\_headroom}_i = \text{True when } B_i \le 10^{-15}\text{)} \end{cases}$$

### 1.3 Primary Activation ODE (`src/emo_ai/primary_dynamics.py`)
For each coordinate $i \in \{0,\dots,5\}$ (default $\beta_{ij} = 0$):
$$\frac{dE_i}{dt} = -\lambda_i(P)\,\big(E_i(t) - B_i(t)\big) + \kappa_i(P)\,u_i(t)\,\big(1 - E_i(t)\big)$$

### 1.4 Original Modulation Laws (`src/emo_ai/escalation.py`, lines 161–162)
For `Architecture B1` ($p_6 = [P, P, P, P, P, P]$):
$$\lambda_i(P) = \frac{\lambda_{i,0}}{1 + m_{\lambda,i}\,P(t)}, \qquad \kappa_i(P) = \kappa_{i,0}\,\big(1 + m_{\kappa,i}\,P(t)\big)$$
Note that the steady-state input-to-decay gain ratio under constant $u_i$ is:
$$\frac{\kappa_i(P)}{\lambda_i(P)} = \frac{\kappa_{i,0}}{\lambda_{i,0}}\,\big(1 + m_{\kappa,i}\,P\big)\big(1 + m_{\lambda,i}\,P\big)$$
which is **superlinear (quadratic) in $P$**, and for steady input $u_i > 0$, the coupled equilibrium satisfies:
$$E_i^*(P) = \frac{\lambda_i(P)\,B_i + \kappa_i(P)\,u_i}{\lambda_i(P) + \kappa_i(P)\,u_i}$$

### 1.5 Escalation Accumulation ODE (`B1`, `src/emo_ai/escalation.py`, lines 78–118)
$$F_{\mathcal{I}}(R^+, u) = \sum_{i=0}^5 w_i \cdot \max\!\big(0,\, R_i^+ - \theta_{\text{rel},i}\big)^p + \eta \sum_{i=0}^5 u_i + \gamma_{\text{co}} \sum_{0 \le i < j < 6} R_i^+ R_j^+$$
$$\frac{dP}{dt} = \alpha_{\text{up}}\,\big(\mathbb{I}_{\text{perm\_esc}}\,F_{\mathcal{I}}(R^+, u)\big)\,\big(1 - P(t)\big) - \alpha_{\text{down}}\,P(t)$$

### 1.6 Adaptive Baseline ODE (`src/emo_ai/baselines.py`)
Under default `GATED_SLOW_EMA`:
$$\frac{dB_i}{dt} = g_{\text{base}}(t)\,\mathbb{I}\!\big(|E_i - B_i| \ge \delta_{\min}\big)\,\frac{E_i - B_i}{\tau_{B,i}}$$
where $g_{\text{base}}(t) = 1$ iff `perm_base` is True, `baseline_dwell_time >= min_dwell_time`, and $\max_j |E_j - B_j| \ge \delta_{\min}$. $P(t)$ does not enter $dB_i/dt$.

---

## 2. Complete Parameter Inventory, Units, Bounds, and Defaults

Time is measured in **seconds ($\text{s}$)**; all state coordinates ($E_i, B_i, P, u_i, R_i^\pm$) are **dimensionless in $[0, 1]$** (except multi-event additive $u_i \ge 0$).

| Parameter | Symbol | Units | Enforced Bounds | Code Default | Module |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Base recovery rate | $\lambda_{i,0}$ | $\text{s}^{-1}$ | $(0, \infty)$ | `0.05` ($\tau = 20\,\text{s}$) | `primary_dynamics.py` |
| Base input sensitivity | $\kappa_{i,0}$ | $\text{s}^{-1}$ | $[0, \infty)$ | `0.20` | `primary_dynamics.py` |
| Cross-coord coupling | $\beta_{ij}$ | $\text{s}^{-1}$ | finite (`diag=0`) | `0.0` | `primary_dynamics.py` |
| Escalation rise rate | $\alpha_{\text{up}}$ | $\text{s}^{-1}$ | $[0, \infty)$ | `0.08` | `escalation.py` |
| Escalation decay rate | $\alpha_{\text{down}}$ | $\text{s}^{-1}$ | $(0, \infty)$ | `0.005` ($\tau = 200\,\text{s}$) | `escalation.py` |
| Relative excursion threshold | $\theta_{\text{rel},i}$ | dimensionless | finite | `0.30` | `escalation.py` |
| Coordinate drive weight | $w_i$ | dimensionless | finite | `1.0` | `escalation.py` |
| Excess excursion exponent | $p$ | dimensionless | $[1.0, \infty)$ | `1.5` | `escalation.py` |
| Direct shock coupling | $\eta$ | dimensionless | finite | `0.20` | `escalation.py` |
| Coincidence coupling | $\gamma_{\text{co}}$ | dimensionless | finite | `0.25` | `escalation.py` |
| Recovery suppression gain | $m_{\lambda,i}$ | dimensionless | finite | `2.0` | `escalation.py` |
| Sensitivity boost gain | $m_{\kappa,i}$ | dimensionless | finite | `1.5` | `escalation.py` |
| Baseline timescale | $\tau_{B,i}$ | $\text{s}$ | $(0, \infty)$ | `600.0` | `baselines.py` |
| Baseline dwell threshold | $T_{B,\min}$ | $\text{s}$ | $[0, \infty)$ | `30.0` | `baselines.py` |
| Baseline min displacement | $\delta_{\min}$ | dimensionless | $[0, \infty)$ | `0.10` | `baselines.py` |

---

## 3. Verified Baseline Reproduction & Code-vs-Spec Discrepancies

Re-executed directly against the unmodified engine (`5131031b660c6368`):

1. **`SC05_PROLONGED_MODERATE` (`u = 0.28` on `+X` for `120s`, then `120s` recovery; `lambda_0=0.05, kappa_0=0.20`):**
   - Unescalated steady-state target at $P=0, B=0.20$: $E^*(0) = \frac{0.05(0.20) + 0.20(0.28)}{0.05 + 0.20(0.28)} = 0.62264$ ($R^+ = 0.5283$).
   - Reproduced `B1` trajectory: **`max_E_+X = 0.909073`**, **`max_P = 0.861875`**, **`final_B_+X = 0.289662`**, **`final_E_+X = 0.333965`**, **`final_P = 0.473007`**.
   - At peak $P = 0.86188$: $\lambda(P) = 0.05 / 2.72375 = 0.018357\,\text{s}^{-1}$ ($2.72\times$ slower recovery) and $\kappa(P) = 0.20 \times 2.2928 = 0.45856\,\text{s}^{-1}$ ($2.29\times$ stronger drive), raising $\kappa/\lambda$ by **$6.245\times$** and driving steady-state $E^*$ past $0.90$.
2. **Baseline Identifiability Benchmark (`experiments/sensitivity_analysis.py`):**
   - Nominal parameter vector `[lambda_0=0.05, kappa_0=0.30, alpha_up=0.07, alpha_down=0.005, theta_rel=0.30, mod_lambda=2.0, mod_kappa=1.5]`, 2 pulses (`[0,20]@0.80`, `[45,60]@0.55`), `t in {0,5,...,120}`, observing `E_+X(t)` only (`P` latent).
   - Reproduced **Condition Number:** **`837.5304`**.
   - Reproduced Singular Values: `[1.37856, 0.40248, 0.08033, 0.04611, 0.01569, 0.003415, 0.001646]`.
   - Right-singular vector of smallest mode `SV[6]=0.001646`: dominated by **`theta_rel (-0.906)`** and **`mod_kappa (-0.336)`**.
   - Reproduced 5 Collinear Pairs (`|r| > 0.85`):
     `(lambda_0, mod_kappa): -0.9765`, `(kappa_0, mod_kappa): -0.9713`, `(lambda_0, kappa_0): +0.9682`, `(lambda_0, mod_lambda): +0.9057`, `(kappa_0, mod_lambda): +0.8630`.

### Documented Discrepancies Between Earlier Docs and Actual Source Code
1. **Instantaneous vs. Latched `perm_esc` (`simulation.py` lines 190–200 vs. `MATHEMATICAL_SPECIFICATION.md` §5.1):** `simulation.py` resets `perm_esc = False` on every step with no active event (`t_mid` not inside any `ObservationEvent`), so $F_{\mathcal{I}}$ is forced to `0.0` during post-pulse recovery even when $R_i^+(t) > \theta_{\text{rel},i}$ from lingering primary activation. Thus $P(t)$ immediately decays at $-\alpha_{\text{down}} P$ once external input stops—good for stopping runaway self-ignition after stimulus removal, **but** it means `theta_rel` has zero effect during zero-input recovery tails.
2. **Relative-Scaled Jacobian vs. Raw Jacobian (`sensitivity_analysis.py` line 88):** The identifiability audit computes the **log-parameter-scaled** sensitivity matrix $J_{tj} = \theta_j \frac{\partial E(t)}{\partial \theta_j}$, which is proper for comparing parameters with different units/scales ($\text{s}^{-1}$ vs dimensionless), though the earlier report did not state this normalization explicitly.
3. **`SC05_PROLONGED_MODERATE` Expected-Note vs. Implementation (`scenarios.py` line 98):** `scenarios.py` retained an un-updated note expecting `E_+X < 0.70`, which the actual coupled `B1` ODE violated (`0.909073`)—directly motivating Investigation A.
4. **Baseline Coupling in `SC05`:** Under `BaselineConfig` defaults (`GATED_SLOW_EMA`), `B_+X` drifted from `0.20` to `0.289662` during the 120s prolonged pulse (`>30s` dwell above `0.10`), whereas `sensitivity_analysis.py` (`t <= 60s` pulses) kept `B` virtually unchanged (`0.20`—wait: pulse 1 is 20s `< 30s`, pulse 2 is 15s `< 30s`, so `B` stays frozen at `0.20` in `sensitivity_analysis.py`!).

---

## 4. Baseline Invariant Preservation Checklist
- Existing files `src/emo_ai/*` and `results/counterexamples/ce_*.json` are preserved cleanly. Any experimental modulation variants added for Directive 002 will extend `EscalationConfig` behind explicit opt-in enum/policy fields (`ModulationLaw.ORIGINAL_UNBOUNDED` as default) so the original reference engine remains 100% bit-for-bit reproducible.
