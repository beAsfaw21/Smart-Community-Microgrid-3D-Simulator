import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { runMicrogridSimulation } from './src/engine/microgridEngine';
import { DEFAULT_SIMULATION_PARAMS, INITIAL_RESEARCH_TASKS } from './src/data/adamaDefaults';
import type { ResearchTask, ScenarioId, SimulationParams } from './src/types/microgrid';

const PORT = 3000;
const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || '';

let savedTeamTasks: ResearchTask[] = [...INITIAL_RESEARCH_TASKS];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'adama-microgrid-digital-twin' });
  });

  app.get('/api/backend-status', async (_req, res) => {
    if (PYTHON_BACKEND_URL) {
      try {
        const resp = await fetch(`${PYTHON_BACKEND_URL}/health`, { signal: AbortSignal.timeout(1500) });
        if (resp.ok) {
          res.json({
            activeEngine: 'Python FastAPI (PyPSA / pandapower / Pyomo + HiGHS / scikit-learn)',
            pythonFastApiConfigured: true,
            message: `Connected to Python FastAPI backend at ${PYTHON_BACKEND_URL}.`,
          });
          return;
        }
      } catch {
        // Fallback cleanly to prototype TS solver
      }
    }
    res.json({
      activeEngine: 'Prototype Physics & Equity-Dispatch Solver (Node/TS)',
      pythonFastApiConfigured: false,
      message:
        'Python scientific packages (PyPSA/pandapower/Pyomo) are provided in backend/main.py; running transparent prototype TS solver in the web sandbox.',
    });
  });

  app.post('/api/simulate', async (req, res) => {
    const body = req.body as { params?: Partial<SimulationParams>; scenarioId?: ScenarioId };
    const mergedParams: SimulationParams = { ...DEFAULT_SIMULATION_PARAMS, ...(body?.params ?? {}) };
    const scenarioId: ScenarioId = body?.scenarioId ?? 'A';

    if (PYTHON_BACKEND_URL) {
      try {
        const pyResp = await fetch(`${PYTHON_BACKEND_URL}/simulate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ params: mergedParams, scenarioId }),
          signal: AbortSignal.timeout(5000),
        });
        if (pyResp.ok) {
          const data = await pyResp.json();
          res.json(data);
          return;
        }
      } catch {
        // Fallback to prototype TS solver
      }
    }

    const result = runMicrogridSimulation(mergedParams, scenarioId);
    res.json(result);
  });

  app.get('/api/team-progress', (_req, res) => {
    res.json({ tasks: savedTeamTasks });
  });

  app.post('/api/team-progress', (req, res) => {
    const { tasks } = req.body as { tasks?: ResearchTask[] };
    if (Array.isArray(tasks)) {
      savedTeamTasks = tasks;
      res.json({ ok: true, count: savedTeamTasks.length });
    } else {
      res.status(400).json({ error: 'Expected tasks array' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Adama Microgrid Digital Twin server listening on http://localhost:${PORT}`);
  });
}

startServer();
