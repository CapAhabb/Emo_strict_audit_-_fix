# Emo-AI Mathematical Experiment Laboratory

Reproducible Python experimental environment for formalizing, fuzzing, stress-testing, and comparing candidate mathematical architectures for **Emo-AI** (Coding Directive 001).

## Scope & Rules
- Preserves the canonical **6-coordinate directional state space**:
  `E(t) = [E_+X, E_-X, E_+Y, E_-Y, E_+Z, E_-Z] in [0, 1]^6`
  paired with 6 adaptive baselines `B(t) in [0, 1]^6`.
- Strictly separates **primary-state behavior**, **adaptive baseline migration**, **provenance/evidence gating**, and **experimental escalation architectures** (`A`, `B1`, `B2`, `B3`, `C`).
- Never silently resolves missing or conflicting specification items; unresolved choices are isolated behind explicit configurable policies and documented in `SPECIFICATION_AUDIT.md`.
- No UI, chatbot, or classifier wrapper; built solely to expose mathematical flaws, boundary defects, numerical instabilities, parameter unidentifiability, and architectural trade-offs.

## Repository Layout
```text
emo-ai-lab/
├── README.md
├── SPECIFICATION_AUDIT.md
├── MATHEMATICAL_SPECIFICATION.md
├── EXPERIMENT_PROTOCOL.md
├── pyproject.toml
├── requirements.txt
├── requirements.lock.txt
├── configs/
│   ├── baseline.yaml
│   ├── escalation_global.yaml
│   ├── escalation_axis.yaml
│   ├── escalation_directional.yaml
│   └── escalation_hybrid.yaml
├── src/emo_ai/
│   ├── __init__.py
│   ├── state.py
│   ├── coordinates.py
│   ├── baselines.py
│   ├── primary_dynamics.py
│   ├── escalation.py
│   ├── provenance.py
│   ├── integration.py
│   ├── simulation.py
│   └── metrics.py
├── experiments/
│   ├── cli.py
│   ├── scenarios.py
│   ├── history_experiments.py
│   ├── timestep_analysis.py
│   ├── sensitivity_analysis.py
│   └── architecture_comparison.py
├── tests/
│   ├── test_state_integrity.py
│   ├── test_coordinates.py
│   ├── test_baselines.py
│   ├── test_primary_dynamics.py
│   ├── test_escalation.py
│   ├── test_provenance.py
│   ├── test_numerical_stability.py
│   ├── test_properties.py
│   └── test_stateful_sequences.py
└── results/
    ├── reports/
    ├── counterexamples/
    ├── metrics/
    └── plots/
```

## Quickstart
```bash
cd emo-ai-lab
.venv/bin/pytest -v
.venv/bin/python -m experiments.cli --help
.venv/bin/python -m experiments.cli run-all
```
