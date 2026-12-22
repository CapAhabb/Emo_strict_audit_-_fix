import express from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Request, Response } from 'express';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, '.observatory_data');
const EXPERIMENTS_DIR = path.resolve(DATA_DIR, 'experiments');
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

fs.mkdirSync(EXPERIMENTS_DIR, { recursive: true });

function resolvePythonBin(): string {
  const candidates = [
    process.env.EMO_AI_PYTHON || '',
    '/tmp/p1p4_venv/bin/python',
    'python3',
    'python',
  ].filter(Boolean);
  for (const bin of candidates) {
    if (bin.startsWith('/')) {
      if (fs.existsSync(bin)) return bin;
    } else {
      return bin;
    }
  }
  return 'python3';
}

const PYTHON_BIN = resolvePythonBin();

interface EngineReply {
  ok: boolean;
  data?: Record<string, unknown>;
  error?: string;
  kind?: string;
}

function callEngine(op: string, payload: unknown = {}, timeoutMs = 30000): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON_BIN, ['-m', 'wrapper.cli'], {
      cwd: ROOT_DIR,
      shell: false,
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    });

    let stdout = '';
    let stderr = '';
    let settled = false;
    const maxBytes = 16 * 1024 * 1024;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`Engine call '${op}' timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      if (stdout.length > maxBytes) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          child.kill('SIGKILL');
          reject(new Error('Engine response exceeded size limit'));
        }
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!stdout.trim()) {
        reject(new Error(`Engine returned empty output${stderr ? `: ${stderr.slice(0, 400)}` : ''}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as EngineReply;
        if (!parsed.ok) {
          const err = new Error(parsed.error || 'Engine error') as Error & { status?: number };
          err.status = parsed.kind === 'validation' ? 400 : 500;
          reject(err);
          return;
        }
        resolve(parsed.data || {});
      } catch {
        reject(new Error(`Failed to parse engine JSON output: ${stdout.slice(0, 240)}`));
      }
    });

    child.stdin.write(JSON.stringify({ op, payload }));
    child.stdin.end();
  });
}

function safeExperimentPath(id: string): string | null {
  if (!ID_PATTERN.test(id)) return null;
  const target = path.resolve(EXPERIMENTS_DIR, `${id}.json`);
  if (!target.startsWith(EXPERIMENTS_DIR + path.sep)) return null;
  return target;
}

function saveExperiment(record: Record<string, unknown>): Record<string, unknown> {
  const rawId = typeof record.id === 'string' && ID_PATTERN.test(record.id)
    ? record.id
    : `exp-${crypto.randomBytes(5).toString('hex')}`;
  const stored: Record<string, unknown> = {
    ...record,
    id: rawId,
    created_at: typeof record.created_at === 'string' ? record.created_at : new Date().toISOString(),
  };
  const filePath = safeExperimentPath(rawId);
  if (!filePath) throw new Error('Invalid experiment id');
  fs.writeFileSync(filePath, JSON.stringify(stored), 'utf8');
  return stored;
}

function listExperimentSummaries(): Array<Record<string, unknown>> {
  const files = fs.readdirSync(EXPERIMENTS_DIR).filter((f) => f.endsWith('.json'));
  const items: Array<Record<string, unknown>> = [];
  for (const file of files) {
    const filePath = path.resolve(EXPERIMENTS_DIR, file);
    if (!filePath.startsWith(EXPERIMENTS_DIR + path.sep)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
      const snaps = Array.isArray(parsed.snapshots) ? parsed.snapshots : [];
      const anoms = Array.isArray(parsed.anomalies) ? parsed.anomalies : [];
      const cfg = (parsed.config || {}) as Record<string, unknown>;
      const evs = Array.isArray(parsed.events) ? parsed.events : [];
      items.push({
        id: parsed.id,
        kind: parsed.kind || 'simulation',
        title: parsed.title || parsed.id,
        scenario: parsed.scenario || null,
        seed: parsed.seed ?? cfg.seed ?? 0,
        created_at: parsed.created_at || null,
        architecture: cfg.architecture || 'A',
        integration_method: cfg.integration_method || 'rk4',
        provenance_policy: cfg.provenance_policy || 'strict_corroborated',
        duration: parsed.duration ?? 0,
        n_steps: snaps.length,
        n_events: evs.length,
        anomaly_count: anoms.filter((a) => {
          const item = a as Record<string, unknown>;
          return item.severity === 'warning' || item.severity === 'critical';
        }).length,
      });
    } catch {
      // Skip malformed entry
    }
  }
  items.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  return items;
}

// Authoritative server-side live session state (updated strictly by Python engine outputs)
interface LiveSession {
  config: Record<string, unknown>;
  state: Record<string, unknown>;
  snapshots: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  diagnostics: {
    clip_events: number;
    non_finite_events: number;
    solver_failures: number;
    notes: string[];
  };
  capabilities: Record<string, unknown>;
}

let session: LiveSession | null = null;
const MAX_LIVE_SNAPSHOTS = 1200;

async function ensureSession(): Promise<LiveSession> {
  if (session) return session;
  const initData = await callEngine('init', {
    config: {
      architecture: 'B3',
      integration_method: 'rk4',
      dt: 0.5,
      provenance_policy: 'strict_corroborated',
      baseline: { policy: 'gated_slow_ema', tau_B: [120, 120, 120, 120, 120, 120], min_dwell_time: 8, min_displacement: 0.1 },
    },
    initial_state: {
      E: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2],
      B: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2],
    },
  });
  session = {
    config: initData.config as Record<string, unknown>,
    state: initData.state as Record<string, unknown>,
    snapshots: [initData.snapshot as Record<string, unknown>],
    events: [],
    diagnostics: initData.diagnostics as LiveSession['diagnostics'],
    capabilities: initData.capabilities as Record<string, unknown>,
  };
  return session;
}

function handleError(res: Response, err: unknown): void {
  const e = err as Error & { status?: number };
  res.status(e.status || 500).json({ ok: false, error: e.message || 'Internal error' });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/observatory/info', async (_req: Request, res: Response) => {
    try {
      const info = await callEngine('info');
      res.json({ ok: true, data: info });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/observatory/state', async (_req: Request, res: Response) => {
    try {
      const live = await ensureSession();
      res.json({
        ok: true,
        data: {
          config: live.config,
          state: live.state,
          latest_snapshot: live.snapshots[live.snapshots.length - 1],
          snapshots: live.snapshots,
          events: live.events,
          diagnostics: live.diagnostics,
          capabilities: live.capabilities,
        },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/reset', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const initData = await callEngine('init', {
        config: body.config,
        initial_state: body.initial_state,
      });
      session = {
        config: initData.config as Record<string, unknown>,
        state: initData.state as Record<string, unknown>,
        snapshots: [initData.snapshot as Record<string, unknown>],
        events: [],
        diagnostics: initData.diagnostics as LiveSession['diagnostics'],
        capabilities: initData.capabilities as Record<string, unknown>,
      };
      res.json({
        ok: true,
        data: {
          config: session.config,
          state: session.state,
          latest_snapshot: session.snapshots[0],
          snapshots: session.snapshots,
          events: session.events,
          diagnostics: session.diagnostics,
          capabilities: session.capabilities,
        },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/event', async (req: Request, res: Response) => {
    try {
      const live = await ensureSession();
      const body = (req.body || {}) as Record<string, unknown>;
      const currentT = Number(live.state.t || 0);
      const evalRes = await callEngine('evaluate_event', {
        config: body.config || live.config,
        current_t: currentT,
        event: body.event || body,
      });
      const evaluated = evalRes.event as Record<string, unknown>;
      live.events.push(evaluated);
      if (live.events.length > 400) {
        live.events = live.events.slice(-400);
      }
      res.json({ ok: true, data: { event: evaluated, events: live.events } });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/step', async (req: Request, res: Response) => {
    try {
      const live = await ensureSession();
      const body = (req.body || {}) as Record<string, unknown>;
      const lastSnap = live.snapshots[live.snapshots.length - 1] || {};
      const stepRes = await callEngine('step', {
        config: body.config || live.config,
        state: live.state,
        duration: body.duration,
        events: live.events,
        accepted_count: Number(lastSnap.accepted_evidence_count || 0),
        rejected_count: Number(lastSnap.rejected_uncorroborated_count || 0),
      });
      const deltaSnaps = (stepRes.snapshots || []) as Array<Record<string, unknown>>;
      const stepDiag = stepRes.diagnostics as LiveSession['diagnostics'];

      live.config = stepRes.config as Record<string, unknown>;
      live.state = stepRes.state as Record<string, unknown>;
      live.snapshots.push(...deltaSnaps);
      if (live.snapshots.length > MAX_LIVE_SNAPSHOTS) {
        live.snapshots = live.snapshots.slice(-MAX_LIVE_SNAPSHOTS);
      }
      live.diagnostics.clip_events += stepDiag.clip_events || 0;
      live.diagnostics.non_finite_events += stepDiag.non_finite_events || 0;
      live.diagnostics.solver_failures += stepDiag.solver_failures || 0;
      for (const note of stepDiag.notes || []) {
        if (!live.diagnostics.notes.includes(note)) {
          live.diagnostics.notes.push(note);
        }
      }

      res.json({
        ok: true,
        data: {
          config: live.config,
          state: live.state,
          delta_snapshots: deltaSnaps,
          latest_snapshot: stepRes.latest_snapshot,
          snapshots: live.snapshots,
          events: live.events,
          diagnostics: live.diagnostics,
          summary: stepRes.summary,
          wall_time_sec: stepRes.wall_time_sec,
        },
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/simulate', async (req: Request, res: Response) => {
    try {
      const simRes = await callEngine('simulate', req.body || {});
      const saved = req.body && req.body.save === false ? simRes : saveExperiment(simRes);
      res.json({ ok: true, data: saved });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/save-session', async (req: Request, res: Response) => {
    try {
      const live = await ensureSession();
      const title = typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim().slice(0, 120)
        : `Live session · t=${Number(live.state.t || 0).toFixed(1)}s`;
      const saved = saveExperiment({
        id: `live-${crypto.randomBytes(4).toString('hex')}`,
        kind: 'live_session',
        title,
        config: live.config,
        initial_state: live.snapshots[0] || live.state,
        events: live.events,
        duration: Number(live.state.t || 0),
        snapshots: live.snapshots,
        final_state: live.state,
        diagnostics: live.diagnostics,
        capabilities: live.capabilities,
      });
      res.json({ ok: true, data: saved });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/observatory/fuzz', async (req: Request, res: Response) => {
    try {
      const fuzzRes = await callEngine('fuzz', req.body || {}, 60000);
      const saved = req.body && req.body.save === false ? fuzzRes : saveExperiment(fuzzRes);
      res.json({ ok: true, data: saved });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/observatory/experiments', (_req: Request, res: Response) => {
    try {
      res.json({ ok: true, data: listExperimentSummaries() });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/observatory/experiments/:id', (req: Request, res: Response) => {
    try {
      const filePath = safeExperimentPath(req.params.id);
      if (!filePath || !fs.existsSync(filePath)) {
        res.status(404).json({ ok: false, error: 'Experiment not found' });
        return;
      }
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      res.json({ ok: true, data });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.delete('/api/observatory/experiments/:id', (req: Request, res: Response) => {
    try {
      const filePath = safeExperimentPath(req.params.id);
      if (!filePath || !fs.existsSync(filePath)) {
        res.status(404).json({ ok: false, error: 'Experiment not found' });
        return;
      }
      fs.unlinkSync(filePath);
      res.json({ ok: true, data: { deleted: req.params.id } });
    } catch (err) {
      handleError(res, err);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // In middleware mode with HMR disabled behind an HTTPS iframe proxy, Vite 6's
    // /@vite/client still attempts a WebSocket connect to port 24678 and throws an
    // unhandled rejection. Return a minimal client shim preserving CSS style helpers.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
        export class ErrorOverlay extends HTMLElement {}
        export function createHotContext() {
          return {
            data: {},
            accept() {},
            acceptExports() {},
            dispose() {},
            prune() {},
            invalidate() {},
            decline() {},
            on() {},
            off() {},
            send() {},
          };
        }
        export function injectQuery(url, queryToInject) {
          if (url[0] !== '.' && url[0] !== '/') return url;
          const pathname = url.replace(/[?#].*$/, '');
          const { search, hash } = new URL(url, 'http://vite.dev');
          return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + hash;
        }
        const sheetsMap = new Map();
        export function updateStyle(id, content) {
          let style = sheetsMap.get(id);
          if (!style) {
            style = document.createElement('style');
            style.setAttribute('type', 'text/css');
            style.setAttribute('data-vite-dev-id', id);
            style.textContent = content;
            document.head.appendChild(style);
            sheetsMap.set(id, style);
          } else {
            style.textContent = content;
          }
        }
        export function removeStyle(id) {
          const style = sheetsMap.get(id);
          if (style) {
            document.head.removeChild(style);
            sheetsMap.delete(id);
          }
        }
      `);
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Emo-AI Neural Observatory listening on http://localhost:${PORT} (python=${PYTHON_BIN})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
