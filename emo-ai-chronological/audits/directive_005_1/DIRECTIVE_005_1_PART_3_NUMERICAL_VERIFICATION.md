# Emo-AI — Directive 005.1 (Part 3 of 5)

## Independent Numerical Verification and Stress Testing

- **Repository:** `/app/applet/emo-ai-lab`
- **Audit type:** Strictly read-only (**Modification authorization: NONE**)
- **Canonical v0.1 architecture (Dec 18, 2026 decision):** 3 paired axes (`X, Y, Z`), 6 independent directional coordinates `E(t) ∈ [0, 1]^6`, 6 adaptive baselines `B(t) ∈ [0, 1]^6`, non-canceling opposing activations.
- **Independent references used (no `emo_ai` calls inside reference math):**
  1. **Closed-form analytical solutions** for exponential decay of `E(t)` and `P(t)`, constant-input `E(t)`, zero-input invariance, equilibrium invariance, and attractor convergence.
  2. **Exact 2×2 matrix exponential** (`scipy.linalg.expm`) for linear coupled `(E(t), B(t))` baseline migration with `u = 0`.
  3. **Independent high-order adaptive ODE solver** (`scipy.integrate.solve_ivp(..., method="DOP853", rtol=1e-13, atol=1e-15)`) with standalone re-implemented RHS equations for coupled antisymmetric `beta_coupling` and the full nonlinear `B1` `(E, B, P)` system.
- **Runtime environment:** Isolated venv `/tmp/d005_venv` (`Python 3.11.2`, `numpy==2.4.6`, `scipy==1.17.1`), executed with `PYTHONDONTWRITEBYTECODE=1`.
- **Reproducibility metadata:** `git_commit = "no_git_repo"`, `engine_sha256 = "8b0a88a388d7ae29"`, `spec_version = "0.1-audit-aligned"`.

### Reference Limitations

- Analytical closed-form solutions hold only over intervals with piecewise-constant `(u, lam, kap, B, mode, permissions)` and uncoupled `beta_coupling = 0`.
- `DOP853` (`rtol=1e-13, atol=1e-15`) provides ~12–13 accurate digits on smooth segments, but `max(0, R_pos - theta_rel)**1.5` has only `C^1` smoothness at `R_pos = theta_rel`, and `baseline_dwell_time >= min_dwell_time` / `disp >= min_displacement` / `update_hybrid_mode` are piecewise-discontinuous gates that limit high-order Runge–Kutta convergence across switching times.
- Engine midpoint sampling (`ev.t_start <= t_mid <= ev.t_end`) introduces `O(dt)` switching bias whenever `custom_times` omits event boundaries (quantified in Part 2 §`001`).

---

## `001` — Analytical Verification

### 1.1 Exponential decay of `E(t)` (`Arch A`, `FROZEN` baseline, `u = 0`, `E0 = 0.9`, `B = 0.2`, `lam = 0.05`, `T = 50`, `dt = 1.0`)

- **Closed-form reference:** `E(50) = 0.2 + 0.7 * exp(-2.5) = 0.257459499037`

| Solver | Actual `E(50)` | Abs error | Rel error |
| --- | ---: | ---: | ---: |
| `euler` | `0.253861482694` | `3.598e-03` | `1.398e-02` |
| `rk4` | `0.257459506837` | `7.800e-09` | `3.030e-08` |
| `rk45` | `0.257459499038` | `1.554e-12` | `6.035e-12` |
| `exact` | `0.257459499037` | `5.551e-17` | `2.156e-16` |

### 1.2 Exponential decay of `P(t)` (`Arch B1`, `FROZEN` baseline, `u = 0`, `P0 = 0.9`, `alpha_down = 0.005`, `T = 100`)

- **Closed-form reference:** `P(100) = 0.9 * exp(-0.5) = 0.545877593741`

| `dt` | Solver | Actual `P(100)` | Abs error | Rel error |
| ---: | --- | ---: | ---: | ---: |
| `1.0` | `euler` | `0.545193392842` | `6.842e-04` | `1.253e-03` |
| `1.0` | `rk4` | `0.545877593743` | `1.427e-12` | `2.615e-12` |
| `1.0` | `rk45` | `0.545877593741` | `0.000e+00` | `0.000e+00` |
| `1.0` | `exact` | `0.545878735261` | `1.142e-06` | `2.091e-06` |
| `20.0` | `euler` | `0.531441000000` | `1.444e-02` | `2.645e-02` |
| `20.0` | `rk4` | `0.545877840981` | `2.472e-07` | `4.529e-07` |
| `20.0` | `rk45` | `0.545877593956` | `2.147e-10` | `3.933e-10` |
| `20.0` | `exact` | `0.546368188784` | **`4.906e-04`** | **`8.987e-04`** |

*Finding:* `exact` is **not** analytically exact for `P(t)` — it uses 2nd-order explicit midpoint Euler (`integration.py:114`), producing ~`430×` larger error when `dt` increases `20×` (`20² = 400`).

### 1.3 Coupled first-order baseline migration (`Arch A`, `GATED_SLOW_EMA`, `min_dwell=0`, `min_disp=0`, `u = 0`, `lam = 0.05`, `tau_B = 100`, `E0 = 0.8`, `B0 = 0.2`, `T = 50`, `dt = 1.0`)

- **Exact 2×2 matrix exponential reference (`expm`):** `E(50) = 0.324893534184`, `B(50) = 0.295021293163`

| Solver | Actual `E(50)` | `E` abs / rel err | Actual `B(50)` | `B` abs / rel err |
| --- | ---: | ---: | ---: | ---: |
| `euler` | `0.322665363280` | `2.228e-03` / `6.858e-03` | `0.295466927344` | `4.456e-04` / `1.511e-03` |
| `rk4` | `0.324893542663` | `8.479e-09` / `2.610e-08` | `0.295021291467` | `1.696e-09` / `5.748e-09` |
| `rk45` | `0.324893534186` | `1.715e-12` / `5.278e-12` | `0.295021293163` | `3.428e-13` / `1.162e-12` |
| `exact` | `0.324911850119` | `1.832e-05` / `5.638e-05` | `0.295037424491` | `1.613e-05` / `5.468e-05` |

### 1.4 Constant-input response (`Arch A`, `FROZEN` baseline, `u = 0.8`, `lam = 0.05`, `kap = 0.20`, `E0 = 0.2`, `B = 0.2`, `T = 40`, `dt = 1.0`)

- **Analytical reference:** `k_eff = 0.21`, `E_star = 0.809523809524`, `E(40) = 0.809386747536`

| Solver | Actual `E(40)` | Abs error | Rel error |
| --- | ---: | ---: | ---: |
| `euler` | `0.809474823259` | `8.808e-05` | `1.088e-04` |
| `rk4` | `0.809386725297` | `2.224e-08` | `2.748e-08` |
| `rk45` | `0.809386747515` | `2.110e-11` | `2.607e-11` |
| `exact` | `0.809386747536` | `1.110e-16` | `1.372e-16` |

*Note on default `GATED_SLOW_EMA` baseline:* With `SimulationConfig()` defaults (`min_dwell_time = 30.0`, `tau_B = 600.0`), `B` begins migrating upward at `t = 30.0s`, moving `E(40)` to `~0.8108` (`+1.4e-3` above fixed-`B` `E_star`) and `E(300)` to `0.863931` (`+0.0544` above fixed-`B` `E_star`).

### 1.5 Zero-input invariance, 1.6 Equilibrium invariance, and 1.9 Attractor convergence

- **Zero-input (`B1`, `E0 = B0 = 0.2`, `P0 = 0.0`, `u = 0`, `T = 50`, `dt = 1.0`):** `max|E-0.2| = 0.000e+00`, `max|B-0.2| = 0.000e+00`, `max|P| = 0.000e+00` across all 4 solvers.
- **Equilibrium (`Arch A`, `FROZEN` baseline, `E0 = E_star = 0.809523809524`, `u = 0.8`, `B = 0.2`, `T = 50`, `dt = 1.0`):** `max|E - E_star| = 0.000e+00` across all 4 solvers.
- **Attractor convergence (`Arch A`, `FROZEN` baseline, `u = 0.8`, `T = 300`, `dt = 1.0`):** `RK4 = 0.809523809524`, `abs_err = 3.331e-16` relative to `E_star`.

### 1.7 Boundary excursion policies (`E = [1.0, 0.0, 0.5, 0.5, 0.9, 0.1]`, `B = [1.0, 0.0, 1.0, 0.0, 0.5, 0.5]`)

| Policy | `R_pos` | `R_neg` | `zero_pos_headroom` | `zero_neg_headroom` |
| --- | --- | --- | --- | --- |
| `strict_exact` | `[0.0, 0.0, 0.0, 0.5, 0.8, 0.0]` | `[0.0, 0.0, 0.5, 0.0, 0.0, 0.8]` | `[T, F, T, F, F, F]` | `[F, T, F, T, F, F]` |
| `clamped_baseline` | `[1.0, 0.0, 0.0, 0.4737, 0.8, 0.0]` | `[0.0, 1.0, 0.4737, 0.0, 0.0, 0.8]` | `[F, F, F, F, F, F]` | `[F, F, F, F, F, F]` |
| `epsilon_regularized` | `[0.0, 0.0, 0.0, 0.5, 0.8, 0.0]` | `[0.0, 0.0, 0.5, 0.0, 0.0, 0.8]` | `[F, F, F, F, F, F]` | `[F, F, F, F, F, F]` |

All policies produce strictly finite outputs in `[0, 1]`.

### 1.8 Coupled antisymmetric damped trajectory (`Arch A`, `beta[0,1]=+0.15`, `beta[1,0]=-0.15`, `E0=[0.8,0.2,...]`, `B=0.2`, `T=40`, `dt=1.0`)

- **Independent `DOP853` (`rtol=1e-13, atol=1e-15`) reference:** `E[0] = 0.3998398615`, `E[1] = 0.0877065057`

| Solver | `E[0]` | `E[1]` | `max_traj_abs` | `rel_err(E[0])` | Fallback `notes` |
| --- | ---: | ---: | ---: | ---: | --- |
| `euler` | `0.3963830813` | `0.0880391521` | `6.276e-03` | `8.645e-03` | `[]` |
| `rk4` | `0.3998398827` | `0.0877065224` | `3.462e-07` | `5.303e-08` | `[]` |
| `rk45` | `0.3998398615` | `0.0877065057` | `3.797e-10` | `3.162e-11` | `[]` |
| `exact` | `0.3998398827` | `0.0877065224` | `3.462e-07` | `5.303e-08` | `[]` (silent RK4 fallback) |

---

## `002` — Timestep Convergence

### 2.1 Smooth uncoupled `Arch A` (`FROZEN` baseline, `u = 0.8`, `lam = 0.05`, `kap = 0.20`, `E0 = 0.2`, `B = 0.2`, `T = 40`) vs exact analytical trajectory

| Solver | `dt` | `E_end` | `max_err` | `rel_err` | Emp. order `p` | `ms` | `clips` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `euler` | `10.00` | `0.600000000000` | `2.651e-01` | `3.275e-01` | — | `1.97` | **`2`** |
| `euler` | `5.00` | `0.809523809500` | `2.438e-01` | `3.011e-01` | `0.12` | `2.84` | `0` |
| `euler` | `2.00` | `0.809512497233` | `5.809e-02` | `7.176e-02` | `1.57` | `6.57` | `0` |
| `euler` | `1.00` | `0.809474823259` | `2.574e-02` | `3.180e-02` | `1.17` | `12.40` | `0` |
| `euler` | `0.50` | `0.809438532212` | `1.232e-02` | `1.521e-02` | `1.06` | `25.38` | `0` |
| `euler` | `0.25` | `0.809414749483` | `6.018e-03` | `7.435e-03` | `1.03` | `51.14` | `0` |
| `euler` | `0.10` | `0.809398475958` | `2.375e-03` | `2.934e-03` | `1.01` | `129.73` | `0` |
| `rk4` | `10.00` | `0.807718044767` | `3.952e-02` | `4.881e-02` | — | `3.25` | `0` |
| `rk4` | `5.00` | `0.809355795507` | `5.498e-03` | `6.792e-03` | `2.85` | `4.90` | `0` |
| `rk4` | `2.00` | `0.809386322528` | `8.148e-05` | `1.007e-04` | `4.60` | `11.62` | `0` |
| `rk4` | `1.00` | `0.809386725297` | `4.326e-06` | `5.344e-06` | `4.24` | `23.02` | `0` |
| `rk4` | `0.50` | `0.809386746263` | `2.476e-07` | `3.059e-07` | `4.13` | `45.47` | `0` |
| `rk4` | `0.25` | `0.809386747460` | `1.483e-08` | `1.832e-08` | `4.06` | `92.83` | `0` |
| `rk4` | `0.10` | `0.809386747534` | `3.698e-10` | `4.568e-10` | `4.03` | `246.46` | `0` |
| `rk45` | `10.00` | `0.809386742161` | `5.374e-09` | `6.639e-09` | — | `32.59` | `0` |
| `rk45` | `5.00` | `0.809386743029` | `5.190e-09` | `6.411e-09` | `0.05` | `37.63` | `0` |
| `rk45` | `2.00` | `0.809386747198` | `4.595e-09` | `5.676e-09` | `0.13` | `68.32` | `0` |
| `rk45` | `1.00` | `0.809386747515` | `2.403e-09` | `2.968e-09` | `0.94` | `103.81` | `0` |
| `rk45` | `0.50` | `0.809386747535` | `5.703e-11` | `7.045e-11` | `5.40` | `176.52` | `0` |
| `rk45` | `0.25` | `0.809386747536` | `7.075e-12` | `8.740e-12` | `3.01` | `303.24` | `0` |
| `rk45` | `0.10` | `0.809386747536` | `8.160e-14` | `1.008e-13` | `4.87` | `697.17` | `0` |
| `exact` | `10.00` | `0.809386747536` | `5.551e-17` | `6.857e-17` | — | `2.88` | `0` |
| `exact` | `5.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `3.83` | `0` |
| `exact` | `2.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `8.05` | `0` |
| `exact` | `1.00` | `0.809386747536` | `1.110e-16` | `1.371e-16` | — | `15.57` | `0` |
| `exact` | `0.50` | `0.809386747536` | `2.220e-16` | `2.743e-16` | — | `31.66` | `0` |
| `exact` | `0.25` | `0.809386747536` | `2.220e-16` | `2.743e-16` | — | `62.36` | `0` |
| `exact` | `0.10` | `0.809386747536` | `3.331e-16` | `4.114e-16` | — | `157.24` | `0` |

*Takeaway:* Theoretical orders confirmed cleanly (`euler` `O(dt^1)`, `rk4` `O(dt^4)`, `rk45` adaptive tolerance-limited, `exact` machine precision). At `dt = 10.0`, `euler` violates its linear stability bound (`k_eff * dt = 2.1 > 2.0`) and clips twice.

### 2.2 Coupled nonlinear `B1` (`E, B, P`, `u = 0.8`, `tau_B = 100`, `min_dwell = 0`, `min_disp = 0`, `T = 60`) vs independent `DOP853`

- **Independent `DOP853` (`rtol=1e-13, atol=1e-15`) reference:** `E = 0.9763519915`, `B = 0.5158007823`, `P = 0.8709138738`

| Solver | `dt` | `E_end` | `B_end` | `P_end` | `maxE` | `maxB` | `maxP` | Emp. order `p` | `ms` | `clips` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `euler` | `10.00` | `0.89616899` | `0.49156977` | `0.90058373` | `2.35e-01` | `3.72e-02` | `1.84e-01` | — | `3.07` | **`3`** |
| `euler` | `5.00` | `0.97656224` | `0.52016801` | `0.89225281` | `2.26e-01` | `1.17e-02` | `7.72e-02` | `0.06` | `4.69` | `0` |
| `euler` | `2.00` | `0.97672599` | `0.51720465` | `0.87891622` | `5.38e-02` | `2.84e-03` | `2.00e-02` | `1.57` | `10.37` | `0` |
| `euler` | `1.00` | `0.97653984` | `0.51649119` | `0.87490948` | `2.37e-02` | `1.28e-03` | `9.53e-03` | `1.18` | `21.61` | `0` |
| `euler` | `0.50` | `0.97644595` | `0.51614196` | `0.87290659` | `1.13e-02` | `6.12e-04` | `4.64e-03` | `1.07` | `47.30` | `0` |
| `euler` | `0.25` | `0.97639896` | `0.51597019` | `0.87190850` | `5.51e-03` | `3.00e-04` | `2.29e-03` | `1.04` | `83.07` | `0` |
| `rk4` | `10.00` | `1.00000000` | `0.51532712` | `0.87529359` | `1.22e-01` | `2.56e-03` | `8.02e-02` | — | `6.50` | **`4`** |
| `rk4` | `5.00` | `0.97636265` | `0.51601681` | `0.87137481` | `6.00e-03` | `3.36e-04` | `7.18e-03` | `4.08` | `9.53` | `0` |
| `rk4` | `2.00` | `0.97635222` | `0.51580413` | `0.87091944` | `8.09e-05` | `5.59e-06` | `9.49e-05` | `4.72` | `23.89` | `0` |
| `rk4` | `1.00` | `0.97635188` | `0.51580000` | `0.87091215` | `1.23e-05` | `9.27e-07` | `2.15e-05` | **`2.14`** | `46.01` | `0` |
| `rk4` | `0.50` | `0.97635201` | `0.51580092` | `0.87091416` | `9.86e-07` | `1.64e-07` | `3.43e-06` | **`2.65`** | `87.87` | `0` |
| `rk4` | `0.25` | `0.97635199` | `0.51580075` | `0.87091380` | `3.48e-07` | `4.33e-08` | `9.33e-07` | **`1.88`** | `176.50` | `0` |
| `rk45` | `10.00` | `0.97635198` | `0.51580078` | `0.87091387` | `7.87e-09` | `2.68e-10` | `2.00e-09` | — | `73.69` | `0` |
| `rk45` | `5.00` | `0.97635198` | `0.51580078` | `0.87091387` | `9.99e-09` | `3.21e-10` | `2.15e-09` | `-0.34` | `83.08` | `0` |
| `rk45` | `2.00` | `0.97635199` | `0.51580078` | `0.87091387` | `1.72e-08` | `1.91e-09` | `4.23e-08` | `-1.57` | `126.60` | `0` |
| `rk45` | `1.00` | `0.97635199` | `0.51580078` | `0.87091387` | `1.71e-08` | `2.07e-09` | `4.29e-08` | `-0.02` | `210.72` | `0` |
| `rk45` | `0.50` | `0.97635199` | `0.51580078` | `0.87091387` | `1.57e-08` | `2.05e-09` | `4.30e-08` | `-0.00` | `394.47` | `0` |
| `rk45` | `0.25` | `0.97635199` | `0.51580078` | `0.87091387` | `1.71e-08` | `2.24e-09` | `4.69e-08` | `-0.12` | `632.23` | `0` |
| `exact` | `10.00` | `0.97447915` | `0.50622373` | `0.85223658` | `2.21e-02` | `1.11e-02` | `6.27e-02` | — | `3.64` | `0` |
| `exact` | `5.00` | `0.97587856` | `0.51322063` | `0.86713976` | `8.84e-03` | `3.05e-03` | `1.39e-02` | `2.18` | `7.01` | `0` |
| `exact` | `2.00` | `0.97627510` | `0.51537095` | `0.87034971` | `1.50e-03` | `5.11e-04` | `2.29e-03` | `1.97` | `14.40` | `0` |
| `exact` | `1.00` | `0.97633245` | `0.51569006` | `0.87077126` | `4.02e-04` | `1.32e-04` | `6.17e-04` | `1.89` | `28.73` | `0` |
| `exact` | `0.50` | `0.97634722` | `0.51577382` | `0.87088047` | `9.39e-05` | `3.22e-05` | `1.36e-04` | `2.19` | `57.89` | `0` |
| `exact` | `0.25` | `0.97635078` | `0.51579387` | `0.87090522` | `2.50e-05` | `8.25e-06` | `3.72e-05` | `1.86` | `114.61` | `0` |

*Key insight:* All four solvers converge toward the independent `DOP853` reference on this smooth-gated problem, **but**:
- `rk4` order drops from `~4` to `~2` below `dt = 2.0` due to the non-smooth `max(0, R_pos - 0.30)**1.5` threshold crossing (`C^1`, not `C^4`).
- `exact` exhibits clean **2nd-order (`O(dt^2)`)** midpoint-split convergence (`p = 1.86–2.19`).
- `rk45` saturates at `~4.7e-8` (its internal `rtol=1e-8, atol=1e-10` limit, not `dt`).

---

## `003` — Cross-Integrator Comparison

Method-derived expected discrepancy bounds (relative to `rk45`, `rtol=1e-8`): `O(dt)` (`~1e-2`–`2e-1`) for `euler`, `O(dt^2)` (`~1e-4`–`1e-2`) for `exact` (midpoint-split), and `O(dt^4)` (`~1e-6`–`1e-3`, degraded to `O(dt^2)` across `R_pos = theta_rel` and discontinuous across dwell gates) for `rk4`.

### 3.1 `B1` (`T = 60`, trusted `[0, 30]` amp `0.8` + uncorroborated `MODEL_GENERATED` `[10, 20]` amp `0.5`)

| `dt` | Solver | `E_end` | `B_end` | `P_end` | `dE` vs `rk45` | `dB` vs `rk45` | `dP` vs `rk45` | `acc` / `rej` | `dw_end` | `clips` |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: | ---: | ---: |
| `1.0` | `euler` | `0.578052` | `0.200000` | `0.571898` | `2.39e-02` | `5.95e-09` | `9.07e-03` | `30 / 10` | `0.0` | `0` |
| `1.0` | `rk4` | `0.578139` | **`0.200207`** | `0.564378` | `9.94e-05` | **`2.07e-04`** | `1.80e-05` | `30 / 10` | `0.0` | `0` |
| `1.0` | `rk45` | `0.578039` | `0.200000` | `0.564384` | `0` | `0` | `0` | `30 / 10` | `0.0` | `0` |
| `1.0` | `exact` | `0.577903` | `0.200000` | `0.563994` | `3.83e-04` | `5.95e-09` | `6.02e-04` | `30 / 10` | `0.0` | `0` |
| `4.0` | `euler` | `0.579948` | `0.200000` | `0.600952` | `1.54e-01` | `0` | `4.84e-02` | `9 / 3` | `0.0` | `0` |
| `4.0` | `rk4` | `0.578152` | `0.200000` | `0.564904` | `2.06e-03` | `0` | `2.01e-03` | `9 / 3` | `0.0` | `0` |
| `4.0` | `rk45` | `0.578039` | `0.200000` | `0.564384` | `0` | `0` | `0` | `9 / 3` | `0.0` | `0` |
| `4.0` | `exact` | `0.576372` | `0.200000` | `0.559551` | `4.74e-03` | `0` | `6.89e-03` | `9 / 3` | `0.0` | `0` |

*Discrepancy explanation:* At `dt = 1.0`, **`rk4` uniquely shifted `B_end` to `0.200207`** (vs `0.200000` for `euler`, `exact`, and `rk45`) because `RK4` evaluates `k2, k3, k4` with `new_base_dwell + {0.5, 0.5, 1.0}` — crossing `min_dwell_time = 30.0` during step `[29, 30]` (Part 2 §`002a`). Event acceptance/rejection counts match across all 4 solvers for a given `dt` (`30/10` at `dt=1.0`, `9/3` at `dt=4.0`).

### 3.2 `Arch C` hybrid mode (`T = 80`, `P0 = 0.45`, `alpha_down_mode1 = 0.05`, surge `[0, 15]` amp `0.9`)

| `dt` | Solver | `E_end` | `P_end` | `dE` vs `rk45` | `dP` vs `rk45` | Mode flips `(t, new_mode)` | `epoch` | `clips` |
| ---: | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| `1.0` | `euler` | `0.305075` | `0.100733` | `2.26e-02` | `5.06e-03` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `rk4` | `0.309468` | `0.104667` | `1.78e-05` | `5.56e-06` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `rk45` | `0.309468` | `0.104667` | `0` | `0` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `1.0` | `exact` | `0.309470` | `0.104705` | `1.24e-04` | `3.21e-04` | `[(8.0, 1), (45.0, 0)]` | `2` | `0` |
| `4.0` | `euler` | `0.297001` | `0.104349` | `1.50e-01` | `1.06e-01` | **`[(12.0, 1), (44.0, 0)]`** | `2` | **`1`** |
| `4.0` | `rk4` | `0.308903` | `0.109705` | `9.98e-03` | `3.06e-03` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |
| `4.0` | `rk45` | `0.308852` | `0.109484` | `0` | `0` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |
| `4.0` | `exact` | `0.308926` | `0.110232` | `1.92e-03` | `4.86e-03` | `[(8.0, 1), (44.0, 0)]` | `2` | `0` |

*Discrepancy explanation:* All 4 solvers agree on flip times at `dt = 1.0` (`8.0` and `45.0`), whereas at `dt = 4.0` `euler` lags entry by one step (`t = 12.0` vs `8.0`) and clips once.

---

## `004` — Boundary and Stress Testing

### 4.1 `EmoState` boundaries & non-finite inputs
- `E[0] ∈ {0.0, 1.0, 1e-12, 1-1e-12}` → **`ACCEPTED`**.
- `E[0] ∈ {-1e-12, 1+1e-12, NaN, +Inf, -Inf}` → **`REJECTED (ValueError)`**.
- *(Non-finite `u` in `integrate_step` verified in Part 2 §`004c`: raises `ValueError` with `non_finite_events=0` under `RK4`/`EXACT` and `FloatingPointError` with `non_finite_events=1` under `EULER`.)*

### 4.2 Extreme input amplitude `u` (`Arch A`, `dt = 1.0`, single step from `E = 0.2, B = 0.2`)

| `u` | `euler` (`clips`) | `rk4` (`clips`) | `rk45` (`clips`) | `exact` (`clips`) |
| ---: | --- | --- | --- | --- |
| `1e-12` | `0.200000` (`0`) | `0.200000` (`0`) | `0.200000` (`0`) | `0.200000` (`0`) |
| `1.0` | `0.360000` (`0`) | `0.341562` (`0`) | `0.341567` (`0`) | `0.341567` (`0`) |
| `10.0` | `1.000000` (**`1`**) | `0.993667` (`0`) | `0.880012` (`0`) | `0.880012` (`0`) |
| `100.0` | `1.000000` (**`1`**) | `1.000000` (**`1`**) | `0.998005` (`0`) | `0.998005` (`0`) |
| `1e6` | `1.000000` (**`1`**) | `1.000000` (**`1`**) | `1.000000` (`0`) | `1.000000` (`0`) |

### 4.3 Long simulation (`T = 10000`, `dt = 10.0`, `1000` steps, `B1`, `ev [0, 5000]` amp `0.8`)

| Solver | `E_end` | `B_end` | `P_end` | Finite | `clips` | Wall time (`ms`) |
| --- | ---: | ---: | ---: | :---: | ---: | ---: |
| `euler` | `0.881608` | `0.881608` | `0.000000` | `True` | **`250`** | `322.5` |
| `rk4` | `0.900031` | `0.900031` | `0.000000` | `True` | **`498`** | `752.1` |
| `rk45` | `0.895358` | `0.895358` | `0.000000` | `True` | `0` | `3975.1` |
| `exact` | `0.895656` | `0.895656` | `0.000000` | `True` | `0` | `429.1` |

*Finding:* At `dt = 10.0`, **`rk4` clips on 498 of 1000 steps** (nearly every forced step under elevated `P`) and drifts `+0.0047` above `rk45`, while `exact` stays clip-free and is `~9.3×` faster than `rk45`.

### 4.4 Extreme `dt` (`B1`, `E0 = 0.9`, `B = 0.2`, `P0 = 0.8`, `u = 0`, `alpha_down = 0.005`)

| `dt` | `euler` (`E, P, clips`) | `rk4` (`E, P, clips`) | `rk45` (`E, P, clips`) | `exact` (`E, P, clips`) |
| ---: | --- | --- | --- | --- |
| `-1.0` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `0.0` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `1e-4` | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) | `0.9000, 0.8000` (`0`) |
| `500.0` | **`0.0000, 0.0000`** (`1`) | **`0.0000, 0.0000`** (`1`) | `0.2000, 0.0657` (`0`) | `0.2000,` **`0.8000`** (`0`) |

### 4.5 Extreme decay parameters at `dt = 1.0`

**4.5a Unmodulated `Arch A` (`E0 = 0.9, B = 0.2, u = 0, dt = 1.0`):**

| `lam * dt` | Exact `E` | `euler` (`c`) | `rk4` (`c`) | `rk45` (`c`) | `exact` (`c`) |
| ---: | ---: | --- | --- | --- | --- |
| `1e-9` | `0.900000` | `0.900000` (`0`) | `0.900000` (`0`) | `0.900000` (`0`) | `0.900000` (`0`) |
| `0.5` | `0.624571` | `0.550000` (`0`) | `0.624740` (`0`) | `0.624571` (`0`) | `0.624571` (`0`) |
| `1.9` | `0.304698` | **`0.000000`** (`1`) | `0.297225` (`0`) | `0.304698` (`0`) | `0.304698` (`0`) |
| `2.0` | `0.294735` | **`0.000000`** (`1`) | `0.266667` (`0`) | `0.294735` (`0`) | `0.294735` (`0`) |
| `2.5` | `0.257459` | **`0.000000`** (`1`) | **`0.170833`** (`0`) | `0.257460` (`0`) | `0.257459` (`0`) |
| `5.0` | `0.204717` | **`0.000000`** (`1`) | **`0.000000`** (`1`) | `0.204717` (`0`) | `0.204717` (`0`) |

**4.5b Coupled `B1` (`E0 = 0.9, B = 0.2, P0 = 0.9, u = 0, dt = 1.0`, `lam = alpha_down`):**
- At `lam = alpha_down = 2.5`: true `P(1) = 0.0739`; `rk45` gives `P = 0.0739` (`c=0`), `euler`/`rk4` clip `P` to `0.0000` (`c=1`), and **`exact` stalls `P` at `0.9000` (`c=0`)**.
- At `lam = alpha_down = 5.0`: true `P(1) = 0.0061`; `rk45` gives `P = 0.0061` (`c=0`), `euler`/`rk4` clip `P` to `0.0000` (`c=1`), and **`exact` stalls `P` at `0.9000` (`c=0`)**.
*(Because `B1` scales `lam_eff = lam / (1 + 2*P)`, `exact`'s stalled `P` also changes `E(1)` relative to `rk45`: `0.2575` vs `0.3402` at `2.5`, and `0.2047` vs `0.2130` at `5.0`.)*

### 4.6 Near-threshold dwell, 4.7 Near-critical mode transitions, 4.8–4.10 Events

- **4.6 Near-threshold dwell (`integrate_step`, `dt = 1.0`, `E = 0.8, B = 0.2`):**
  - `dw = 29.999`: `euler = 0.20000000`, `exact = 0.20000000`, **`rk4 = 0.20080821`**, **`rk45 = 0.20097406`**.
  - `dw = 30.000`: `euler = 0.20100000`, `rk4 = 0.20097461`, `rk45 = 0.20097461`, `exact = 0.20097480`.
  - `dw = 30.001`: identical to `30.000`.
- **4.7 Near-critical mode transition (`Arch C`, `dt = 1.0`, zero-amp trusted event):**
  - `P0 = 0.849999 / 0.850000 / 0.850001` → `P1 = 0.845760 / 0.845761 / 0.845762`, **`mode = 0`, `epoch = 0`** (post-step check misses `theta_crit = 0.85` because `P` decayed during `[0, 1]`).
  - `P0 = 0.8542 / 0.8543 / 0.8545` → `P1 = 0.849940 (m=0) / 0.850039 (m=1, ep=1) / 0.850238 (m=1, ep=1)`.
- **4.8 Opposing simultaneous activations (`+X = 0.9, -X = 0.8`, `T = 10`, `dt = 1.0`, `B1`):**
  - `E+X = 0.858248`, `E-X = 0.833211`, **`axis_conflict C_X = 0.833211`**, `P = 0.425574` (non-canceling confirmed!).
- **4.9 Irregular short spike (`[2.001, 2.002]`, `custom_times = [0, 2, 5, 10]` vs uniform+bounds):**
  - `custom`: `acc = 0`, `maxE = 0.20000000` (completely missed).
  - `unif+bounds`: `acc = 1`, `maxE = 0.20014398`.
- **4.10 Overlapping same-coordinate events (`2 × amp = 0.8` on `[0, 5]`, `B1`, `dt = 1.0`):**
  - `u_step[0] = 1.60` (unclipped additive sum), `E_end = 0.820092`, `P_end = 0.163127`, `acc = 10`, `clips = 0`.

---

## Valid Operating Envelope

| Solver | Safe operating regime | Degraded regime | Failing / invalid regime |
| --- | --- | --- | --- |
| `euler` | `k_eff * dt <= 0.2`, `alpha_down * dt <= 0.2`, small `u` | `0.2 < k_eff * dt < 1.5` (large `O(dt)` error, delayed mode flips) | `k_eff * dt >= 2.0` or `alpha_down * dt >= 1.0` (oscillation/clipping) |
| `rk4` | Smooth segments, `k_eff * dt <= 1.0`, `alpha_down * dt <= 1.0`, no dwell straddling | Threshold crossings (`O(dt^2)`), dwell straddling (double-advance bug) | `k_eff * dt >= 2.78` (e.g. `dt = 10` in long `B1` runs: 498/1000 clips; `lam*dt = 5.0` clips) |
| `rk45` | Smooth/stiff/high-`u`/long runs (`clips = 0` everywhere tested; `~4–9×` slower than `exact`/`rk4`) | Dwell straddling inside `run_simulation` (double-advance bug), `C^1`/gate switching | Invalid `u = NaN/Inf` (raises `ValueError` before `non_finite_events` counter) |
| `exact` | Uncoupled `Arch A` with `beta = 0` (machine precision for all `dt > 0`); coupled `B1` at small `alpha_down * dt <= 0.1` and `dt / tau_B <= 0.1` | Coupled `B1/B2/B3/C` with moderate `dt` (`O(dt^2)` midpoint-Euler error); silent RK4 fallback if `beta_eff != 0` | `alpha_down * dt >= 2.0` (`P` completely stalls at `P(0)`, `clips = 0`) or `dt / tau_B >= 2.0` (`B` collapses to `0.0`, `clips = 0`) |

**Common invalid regimes for all solvers:**
- `custom_times` omitting event boundaries (silently drops/distorts events).
- `dt < 0` (silently returns unchanged state).
- `u = NaN / Inf` (inconsistent exception & `non_finite_events` counter).

---

## Untested Behaviors & Limitations

- Full multi-axis `B2` (3D) and `B3` (6D) long-run convergence sweeps against independent `DOP853` (Part 3 tested `A`, `B1`, and `C` directly).
- `BOUNDED_ANCHOR` baseline policy long-horizon stability & `clamp_min`/`clamp_max` boundary switching.
- Non-default `ModulationLaw` variants (`MICHAELIS_MENTEN`, `EXP_SATURATING`, `BOUNDED_HILL`) under `DOP853` convergence (note `hill_n > 1` with `p6 = 0`).
- Memory footprint and floating-point drift past `T = 10000` (e.g., `10^5+` steps).
- Multithreaded/concurrent reproducibility (engine is single-threaded deterministic).

---

## Read-Only Preservation & Manifest Verification

- **Pre-audit manifest (`/tmp/d005_1_p3_pre_manifest.json`):** `81` files.
- **Post-audit scan of `/app/applet/emo-ai-lab`:** `81` files.
- **`ADDED`: `[]`, `REMOVED`: `[]`, `CHANGED`: `[]`, `EXACT_MATCH`: `True`.**

---

## Part 3 Completion Status

Part 3 of 5 (independent numerical verification and stress testing) is complete. No files in `/app/applet/emo-ai-lab` were modified. Awaiting **Directive 005.1 — Part 4 of 5**.
