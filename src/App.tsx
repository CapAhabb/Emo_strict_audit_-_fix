import { useEffect, useState } from 'react';

interface ArtifactFile {
  id: string;
  label: string;
  path: string;
  filename: string;
  url: string;
  mime: string;
}

const DEFAULT_OUTPUTS: ArtifactFile[] = [
  {
    id: 'p1-p4-strict-audit-report',
    label: 'P1–P4 Strict Re-Audit & Remediation Report (153/153 passing)',
    path: 'outputs/EMO_AI_P1_P4_STRICT_AUDIT_REPORT.md',
    filename: 'EMO_AI_P1_P4_STRICT_AUDIT_REPORT.md',
    url: '/outputs/EMO_AI_P1_P4_STRICT_AUDIT_REPORT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'p1-p4-strict-remediation-patch',
    label: 'P1–P4 Strict Remediation Diff Patch (S-01..S-04, D-01..D-04)',
    path: 'outputs/emo_ai_p1p4_strict_remediation.patch',
    filename: 'emo_ai_p1p4_strict_remediation.patch',
    url: '/outputs/emo_ai_p1p4_strict_remediation.patch',
    mime: 'text/plain;charset=utf-8',
  },
  {
    id: 'p1-p4-strict-remediation-sha256',
    label: 'P1–P4 Strict Remediation SHA-256 Receipt',
    path: 'outputs/EMO_AI_P1_P4_STRICT_REMEDIATION_SHA256.txt',
    filename: 'EMO_AI_P1_P4_STRICT_REMEDIATION_SHA256.txt',
    url: '/outputs/EMO_AI_P1_P4_STRICT_REMEDIATION_SHA256.txt',
    mime: 'text/plain;charset=utf-8',
  },
  {
    id: 'p5-p8-stabilization-proposal',
    label: 'P5–P8 Stabilization Proposal (Validated, No Code Changed)',
    path: 'outputs/EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md',
    filename: 'EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md',
    url: '/outputs/EMO_AI_P5_P8_STABILIZATION_PROPOSAL.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'p1-p4-audit-handoff',
    label: 'P1–P4 Audit Handoff Report (p1-p4-stabilization)',
    path: 'outputs/EMO_AI_P1_P4_AUDIT_HANDOFF.md',
    filename: 'EMO_AI_P1_P4_AUDIT_HANDOFF.md',
    url: '/outputs/EMO_AI_P1_P4_AUDIT_HANDOFF.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'p1-p4-diff-patch',
    label: 'P1–P4 Unified Diff Patch (main..p1-p4-handoff-complete)',
    path: 'outputs/emo_ai_p1_p4_diff.patch',
    filename: 'emo_ai_p1_p4_diff.patch',
    url: '/outputs/emo_ai_p1_p4_diff.patch',
    mime: 'text/plain;charset=utf-8',
  },
  {
    id: 'p1-p4-git-log',
    label: 'P1–P4 Git Log & Diffstat',
    path: 'outputs/emo_ai_p1_p4_git_log.txt',
    filename: 'emo_ai_p1_p4_git_log.txt',
    url: '/outputs/emo_ai_p1_p4_git_log.txt',
    mime: 'text/plain;charset=utf-8',
  },
  {
    id: 'p1-p4-sha256-receipt',
    label: 'P1–P4 Handoff SHA-256 Receipt',
    path: 'outputs/EMO_AI_P1_P4_SHA256.txt',
    filename: 'EMO_AI_P1_P4_SHA256.txt',
    url: '/outputs/EMO_AI_P1_P4_SHA256.txt',
    mime: 'text/plain;charset=utf-8',
  },
  {
    id: 'independent-audit-emolab-002-p1-p4',
    label: 'Independent Audit — EMOLAB-002 (P1–P4)',
    path: 'outputs/INDEPENDENT_AUDIT_EMOLAB_002_P1_P4.md',
    filename: 'INDEPENDENT_AUDIT_EMOLAB_002_P1_P4.md',
    url: '/outputs/INDEPENDENT_AUDIT_EMOLAB_002_P1_P4.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'math-stabilization-playbook',
    label: 'Math Stabilization Playbook (P1–P8)',
    path: 'outputs/EMO_AI_MATH_STABILIZATION_PLAYBOOK.md',
    filename: 'EMO_AI_MATH_STABILIZATION_PLAYBOOK.md',
    url: '/outputs/EMO_AI_MATH_STABILIZATION_PLAYBOOK.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'repository-002-reconstruction-report',
    label: 'REPOSITORY-002 — Complete Bundle Report',
    path: 'outputs/RECONSTRUCTION_REPORT_REPOSITORY_002.md',
    filename: 'RECONSTRUCTION_REPORT_REPOSITORY_002.md',
    url: '/outputs/RECONSTRUCTION_REPORT_REPOSITORY_002.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-01-integrity',
    label: 'Directive 007 (1/7) — Repository Integrity',
    path: 'outputs/DIRECTIVE_007_01_REPOSITORY_INTEGRITY_REPORT.md',
    filename: 'DIRECTIVE_007_01_REPOSITORY_INTEGRITY_REPORT.md',
    url: '/outputs/DIRECTIVE_007_01_REPOSITORY_INTEGRITY_REPORT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-02-architecture',
    label: 'Directive 007 (2/7) — Architectural Consistency',
    path: 'outputs/DIRECTIVE_007_02_ARCHITECTURAL_CONSISTENCY_REPORT.md',
    filename: 'DIRECTIVE_007_02_ARCHITECTURAL_CONSISTENCY_REPORT.md',
    url: '/outputs/DIRECTIVE_007_02_ARCHITECTURAL_CONSISTENCY_REPORT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-03-traceability',
    label: 'Directive 007 (3/7) — Audit Traceability Matrix',
    path: 'outputs/DIRECTIVE_007_03_AUDIT_TRACEABILITY_MATRIX.md',
    filename: 'DIRECTIVE_007_03_AUDIT_TRACEABILITY_MATRIX.md',
    url: '/outputs/DIRECTIVE_007_03_AUDIT_TRACEABILITY_MATRIX.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-04-missing',
    label: 'Directive 007 (4/7) — Missing-Document Register',
    path: 'outputs/DIRECTIVE_007_04_MISSING_DOCUMENT_REGISTER.md',
    filename: 'DIRECTIVE_007_04_MISSING_DOCUMENT_REGISTER.md',
    url: '/outputs/DIRECTIVE_007_04_MISSING_DOCUMENT_REGISTER.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-05-contradictions',
    label: 'Directive 007 (5/7) — Contradiction Register',
    path: 'outputs/DIRECTIVE_007_05_CONTRADICTION_REGISTER.md',
    filename: 'DIRECTIVE_007_05_CONTRADICTION_REGISTER.md',
    url: '/outputs/DIRECTIVE_007_05_CONTRADICTION_REGISTER.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-06-prioritized',
    label: 'Directive 007 (6/7) — Prioritized Findings',
    path: 'outputs/DIRECTIVE_007_06_PRIORITIZED_FINDINGS.md',
    filename: 'DIRECTIVE_007_06_PRIORITIZED_FINDINGS.md',
    url: '/outputs/DIRECTIVE_007_06_PRIORITIZED_FINDINGS.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-007-07-next-steps',
    label: 'Directive 007 (7/7) — Recommended Next Steps',
    path: 'outputs/DIRECTIVE_007_07_RECOMMENDED_NEXT_STEPS.md',
    filename: 'DIRECTIVE_007_07_RECOMMENDED_NEXT_STEPS.md',
    url: '/outputs/DIRECTIVE_007_07_RECOMMENDED_NEXT_STEPS.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'repository-001-reconstruction-report',
    label: 'REPOSITORY-001 — Reconstruction Report',
    path: 'outputs/RECONSTRUCTION_REPORT_REPOSITORY_001.md',
    filename: 'RECONSTRUCTION_REPORT_REPOSITORY_001.md',
    url: '/outputs/RECONSTRUCTION_REPORT_REPOSITORY_001.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-006-1-batch1-report',
    label: 'Directive 006.1 — Batch 1 Execution Report',
    path: 'outputs/DIRECTIVE_006_1_BATCH1_EXECUTION_REPORT.md',
    filename: 'DIRECTIVE_006_1_BATCH1_EXECUTION_REPORT.md',
    url: '/outputs/DIRECTIVE_006_1_BATCH1_EXECUTION_REPORT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-006-correction-plan',
    label: 'Directive 006 — Correction Plan',
    path: 'outputs/DIRECTIVE_006_CORRECTION_PLAN.md',
    filename: 'DIRECTIVE_006_CORRECTION_PLAN.md',
    url: '/outputs/DIRECTIVE_006_CORRECTION_PLAN.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-complete-bundle',
    label: 'Directive 005.1 (All 1–5 Combined)',
    path: 'outputs/DIRECTIVE_005_1_COMPLETE_BUNDLE.md',
    filename: 'DIRECTIVE_005_1_COMPLETE_BUNDLE.md',
    url: '/outputs/DIRECTIVE_005_1_COMPLETE_BUNDLE.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-reaudit-report',
    label: 'Directive 005.1 (Final) — Re-Audit Report',
    path: 'outputs/DIRECTIVE_005_1_REAUDIT_REPORT.md',
    filename: 'DIRECTIVE_005_1_REAUDIT_REPORT.md',
    url: '/outputs/DIRECTIVE_005_1_REAUDIT_REPORT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-part-4-observer-repro',
    label: 'Directive 005.1 (4/5) — Observer, Validity & Repro',
    path: 'outputs/DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md',
    filename: 'DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md',
    url: '/outputs/DIRECTIVE_005_1_PART_4_OBSERVER_VALIDITY_REPRO.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-part-3-numerical',
    label: 'Directive 005.1 (3/5) — Numerical Verification',
    path: 'outputs/DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md',
    filename: 'DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md',
    url: '/outputs/DIRECTIVE_005_1_PART_3_NUMERICAL_VERIFICATION.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-part-2-defects',
    label: 'Directive 005.1 (2/5) — Defect Reassessment',
    path: 'outputs/DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md',
    filename: 'DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md',
    url: '/outputs/DIRECTIVE_005_1_PART_2_DEFECT_REASSESSMENT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-1-part-1-baseline',
    label: 'Directive 005.1 (1/5) — Baseline & Architecture',
    path: 'outputs/DIRECTIVE_005_1_PART_1_BASELINE.md',
    filename: 'DIRECTIVE_005_1_PART_1_BASELINE.md',
    url: '/outputs/DIRECTIVE_005_1_PART_1_BASELINE.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-005-observer-integrity-audit',
    label: 'Directive 005 — Observer & Integrity Audit',
    path: 'outputs/DIRECTIVE_005_OBSERVER_AND_INTEGRITY_AUDIT.md',
    filename: 'DIRECTIVE_005_OBSERVER_AND_INTEGRITY_AUDIT.md',
    url: '/outputs/DIRECTIVE_005_OBSERVER_AND_INTEGRITY_AUDIT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'directive-004-simulation-audit',
    label: 'Directive 004 — Simulation Audit',
    path: 'outputs/DIRECTIVE_004_SIMULATION_AUDIT.md',
    filename: 'DIRECTIVE_004_SIMULATION_AUDIT.md',
    url: '/outputs/DIRECTIVE_004_SIMULATION_AUDIT.md',
    mime: 'text/markdown;charset=utf-8',
  },
  {
    id: 'experiment-report-003',
    label: 'Directive 003 — Full Report',
    path: 'EXPERIMENT_REPORT_003.md',
    filename: 'EXPERIMENT_REPORT_003.md',
    url: '/EXPERIMENT_REPORT_003.md',
    mime: 'text/markdown;charset=utf-8',
  },
];

const SOURCE_FILES: ArtifactFile[] = [
  {
    id: 'escalation',
    label: 'escalation.py',
    path: 'src/emo_ai/escalation.py',
    filename: 'escalation.py',
    url: '/d003/src/emo_ai/escalation.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'primary_dynamics',
    label: 'primary_dynamics.py',
    path: 'src/emo_ai/primary_dynamics.py',
    filename: 'primary_dynamics.py',
    url: '/d003/src/emo_ai/primary_dynamics.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'integration',
    label: 'integration.py',
    path: 'src/emo_ai/integration.py',
    filename: 'integration.py',
    url: '/d003/src/emo_ai/integration.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'simulation',
    label: 'simulation.py',
    path: 'src/emo_ai/simulation.py',
    filename: 'simulation.py',
    url: '/d003/src/emo_ai/simulation.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'exp_a',
    label: 'd003_exp_a_initial_conditions.py',
    path: 'experiments/d003_exp_a_initial_conditions.py',
    filename: 'd003_exp_a_initial_conditions.py',
    url: '/d003/experiments/d003_exp_a_initial_conditions.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'exp_b',
    label: 'd003_exp_b_stability_surface.py',
    path: 'experiments/d003_exp_b_stability_surface.py',
    filename: 'd003_exp_b_stability_surface.py',
    url: '/d003/experiments/d003_exp_b_stability_surface.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'exp_c',
    label: 'd003_exp_c_protocol_opt.py',
    path: 'experiments/d003_exp_c_protocol_opt.py',
    filename: 'd003_exp_c_protocol_opt.py',
    url: '/d003/experiments/d003_exp_c_protocol_opt.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'exp_d',
    label: 'd003_exp_d_identifiability_levels.py',
    path: 'experiments/d003_exp_d_identifiability_levels.py',
    filename: 'd003_exp_d_identifiability_levels.py',
    url: '/d003/experiments/d003_exp_d_identifiability_levels.py',
    mime: 'text/x-python;charset=utf-8',
  },
  {
    id: 'tests',
    label: 'test_directive_003.py',
    path: 'tests/test_directive_003.py',
    filename: 'test_directive_003.py',
    url: '/d003/tests/test_directive_003.py',
    mime: 'text/x-python;charset=utf-8',
  },
];

export default function App() {
  const [outputs, setOutputs] = useState<ArtifactFile[]>(DEFAULT_OUTPUTS);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_OUTPUTS[0].id);
  const [cache, setCache] = useState<Record<string, string>>({});
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'select'>('idle');
  const [preEl, setPreEl] = useState<HTMLPreElement | null>(null);

  useEffect(() => {
    fetch('/outputs/index.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((items: ArtifactFile[] | null) => {
        if (Array.isArray(items) && items.length > 0) {
          setOutputs(items);
          setSelectedId(items[0].id);
        }
      })
      .catch(() => {
        // Keep bundled fallback list
      });
  }, []);

  const allFiles = [...outputs, ...SOURCE_FILES];
  const active = allFiles.find((f) => f.id === selectedId) ?? allFiles[0];
  const content = cache[active.id] ?? '';

  useEffect(() => {
    if (cache[active.id] !== undefined) return;
    fetch(active.url)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) =>
        setCache((prev) => ({ ...prev, [active.id]: text }))
      )
      .catch(() =>
        setCache((prev) => ({ ...prev, [active.id]: '' }))
      );
  }, [active, cache]);

  const selectAllPreviewText = () => {
    if (!preEl) return;
    const range = document.createRange();
    range.selectNodeContents(preEl);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 1800);
      return;
    } catch {
      // Fallback for sandboxed iframes where navigator.clipboard is denied
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = content;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) {
        setCopyState('copied');
        setTimeout(() => setCopyState('idle'), 1800);
        return;
      }
    } catch {
      // Fall through to manual selection helper
    }
    selectAllPreviewText();
    setCopyState('select');
    setTimeout(() => setCopyState('idle'), 3500);
  };

  const renderGroup = (title: string, files: ArtifactFile[], showLabel?: boolean) => (
    <div>
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </div>
      <div className="divide-y divide-slate-100">
        {files.map((file) => {
          const isSelected = file.id === active.id;
          return (
            <div
              key={file.id}
              className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(file.id)}
                className="text-left min-w-0 flex-1 cursor-pointer"
              >
                <div
                  className={`text-xs truncate ${
                    showLabel ? 'font-sans' : 'font-mono'
                  } ${
                    isSelected
                      ? 'font-semibold text-slate-900'
                      : 'text-slate-700'
                  }`}
                >
                  {showLabel ? file.label : file.path}
                </div>
                {showLabel && (
                  <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                    {file.filename}
                  </div>
                )}
              </button>
              <a
                href={file.url}
                download={file.filename}
                className="shrink-0 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-200/70 transition-colors"
              >
                DL
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Emo-AI — Outputs (.md) &amp; Source Files
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Preview, copy, or download every Markdown output and the Directive 003 Python files.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/outputs/emo_ai_p1p4_strict_remediation.bundle"
              download="emo_ai_p1p4_strict_remediation.bundle"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              Strict Bundle (.bundle, 6.7 MB)
            </a>
            <a
              href="/outputs/emo_ai_p1p4_strict_remediation.patch"
              download="emo_ai_p1p4_strict_remediation.patch"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              Strict Diff (.patch)
            </a>
            <a
              href="/outputs/EMO_AI_P1_P4_CODE_HANDOFF.zip"
              download="EMO_AI_P1_P4_CODE_HANDOFF.zip"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              P1–P4 Handoff (.zip, 25 MB)
            </a>
            <a
              href="/outputs/emo_ai_p1_p4.bundle"
              download="emo_ai_p1_p4.bundle"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              Prior Bundle (.bundle, 5.5 MB)
            </a>
            <a
              href="/outputs/emo_ai_p1_p4_diff.patch"
              download="emo_ai_p1_p4_diff.patch"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              Prior Diff (.patch)
            </a>
            <a
              href="/outputs/EMO_AI_P1_P4_SHA256.txt"
              download="EMO_AI_P1_P4_SHA256.txt"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              P1–P4 SHA-256
            </a>
            <a
              href="/outputs/EMO_AI_REPOSITORY_002.zip"
              download="EMO_AI_REPOSITORY_002.zip"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              Repo v2 (.zip)
            </a>
            <a
              href="/outputs/EMO_AI_REPOSITORY_002.sha256.txt"
              download="EMO_AI_REPOSITORY_002.sha256.txt"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              Repo v2 SHA-256
            </a>
            <a
              href="/directive_003_code.zip"
              download="directive_003_code.zip"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
            >
              D003 Code (.zip)
            </a>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          <nav className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden divide-y divide-slate-200">
            {renderGroup('Markdown Outputs', outputs, true)}
            {renderGroup('Directive 003 Python Files', SOURCE_FILES, false)}
          </nav>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50">
              <span className="text-xs font-mono font-medium text-slate-800 truncate">
                {active.path}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={active.url}
                  download={active.filename}
                  className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
                >
                  Download {active.filename}
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!content}
                  className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {copyState === 'copied'
                    ? 'Copied'
                    : copyState === 'select'
                    ? 'Selected — press Ctrl/Cmd+C'
                    : 'Copy'}
                </button>
              </div>
            </div>
            <pre
              ref={setPreEl}
              className="p-5 text-xs leading-relaxed font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap max-h-[75vh] overflow-y-auto"
            >
              {content || 'Loading file…'}
            </pre>
          </section>
        </div>
      </div>
    </main>
  );
}
