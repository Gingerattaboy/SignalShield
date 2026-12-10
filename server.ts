import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hasGeminiApiKey } from './server/geminiClient';
import { getCacheStats, rateLimitMiddleware } from './server/rateLimiter';
import {
  LiveServiceUnavailableError,
  RequestCancelledError,
  runResearchInvestigation,
} from './server/researchService';
import { runAutomatedTestSuite } from './server/testRunner';
import { computeFinancialMetrics } from './src/shared/financialCalculator';
import { quarantineUntrustedContent } from './src/shared/securityEngine';
import {
  FinancialInputSchema,
  ResearchRequestSchema,
  SecurityScanRequestSchema,
} from './src/shared/validation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Strict request body size cap (64kb)
  app.use(express.json({ limit: '64kb' }));

  // Handle JSON parse / payload too large cleanly
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err?.type === 'entity.too.large') {
        res.status(413).json({
          error: 'Request payload exceeds the 64 KB security size limit.',
          code: 'PAYLOAD_TOO_LARGE',
        });
        return;
      }
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Malformed JSON body.', code: 'INVALID_JSON' });
        return;
      }
      next(err);
    }
  );

  // Health & capabilities check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      liveGeminiConfigured: hasGeminiApiKey(),
      cache: getCacheStats(),
      timestamp: new Date().toISOString(),
    });
  });

  // Streaming SSE research endpoint with cancellation support
  app.post('/api/research/stream', rateLimitMiddleware, async (req, res) => {
    const parsed = ResearchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid research request.',
        issues: parsed.error.issues,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    });

    const sendEvent = (event: string, data: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      const investigation = await runResearchInvestigation(parsed.data, {
        signal: controller.signal,
        onProgress: (steps, activeStepId) => {
          sendEvent('progress', { steps, activeStepId });
        },
      });
      sendEvent('result', investigation);
    } catch (err) {
      if (err instanceof RequestCancelledError) {
        sendEvent('cancelled', { message: err.message });
      } else if (err instanceof LiveServiceUnavailableError) {
        sendEvent('error', {
          code: err.code,
          message: err.message,
          suggestDemoMode: true,
        });
      } else {
        sendEvent('error', {
          code: 'RESEARCH_FAILED',
          message:
            err instanceof Error ? err.message : 'Unable to complete research workflow.',
        });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Standard JSON research endpoint
  app.post('/api/research', rateLimitMiddleware, async (req, res) => {
    const parsed = ResearchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid research request.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const investigation = await runResearchInvestigation(parsed.data, {
        signal: controller.signal,
      });
      res.json(investigation);
    } catch (err) {
      if (err instanceof RequestCancelledError) {
        res.status(499).json({ error: err.message, code: err.code });
      } else if (err instanceof LiveServiceUnavailableError) {
        res.status(503).json({
          error: err.message,
          code: err.code,
          suggestDemoMode: true,
        });
      } else {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Research execution failed.',
          code: 'RESEARCH_FAILED',
        });
      }
    }
  });

  // Security Lab inspection & quarantine endpoint
  app.post('/api/security/scan', rateLimitMiddleware, (req, res) => {
    const parsed = SecurityScanRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid security scan input.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const result = quarantineUntrustedContent(
      parsed.data.documentText,
      parsed.data.declaredUrl
    );
    res.json(result);
  });

  // Deterministic financial ratio calculation endpoint
  app.post('/api/calculator', (req, res) => {
    const parsed = FinancialInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid financial figures.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }
    const metrics = computeFinancialMetrics(parsed.data, 'Custom Verified Inputs');
    res.json(metrics);
  });

  // System Health real automated test suite endpoint
  app.post('/api/system-health/run-tests', async (_req, res) => {
    const summary = await runAutomatedTestSuite();
    res.json(summary);
  });

  // Vite dev middleware vs static dist
  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SignalShield AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
