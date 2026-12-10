import { useEffect, useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { TestSuiteSummary } from '../shared/types';
import { AnimatedNumber } from './ui/animated-number';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Skeleton } from './ui/skeleton';

interface HealthStatus {
  status: string;
  liveGeminiConfigured: boolean;
  cache: {
    entries: number;
    maxEntries: number;
    ttlMinutes: number;
  };
  timestamp: string;
}

export function SystemHealthView() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [testSummary, setTestSummary] = useState<TestSuiteSummary | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setHealth(await res.json());
      }
    } catch {
      // ignore initial health fetch failure
    }
  };

  const runTests = async (showToast = false) => {
    setIsRunningTests(true);
    setError(null);
    try {
      const res = await fetch('/api/system-health/run-tests', {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error(`Test runner returned status ${res.status}`);
      }
      const data = (await res.json()) as TestSuiteSummary;
      setTestSummary(data);
      if (showToast) {
        toast.success(`Executed ${data.passed}/${data.total} server tests (${data.totalDurationMs} ms)`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to execute test suite.';
      setError(msg);
      if (showToast) toast.error(msg);
    } finally {
      setIsRunningTests(false);
    }
  };

  useEffect(() => {
    loadHealth();
    runTests(false);
  }, []);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>System Health &amp; Live Verification Suite</CardTitle>
            <CardDescription>
              Executes real unit, integration, adversarial security, error-handling, and accessibility assertions on the server
            </CardDescription>
          </div>

          <Button
            onClick={() => {
              loadHealth();
              runTests(true);
            }}
            disabled={isRunningTests}
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRunningTests ? 'Running Real Tests...' : 'Run Automated Test Suite'}</span>
          </Button>
        </CardHeader>
      </Card>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card delayIndex={0}>
          <CardContent>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Live Gemini Grounding Key
            </p>
            <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 mt-1.5">
              {health === null
                ? 'Checking...'
                : health.liveGeminiConfigured
                  ? 'Configured (Server-Side Only)'
                  : 'Not Set (Demo Mode Available)'}
            </p>
          </CardContent>
        </Card>

        <Card delayIndex={1}>
          <CardContent>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Research Response Cache
            </p>
            <p className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50 mt-1.5 tabular-nums">
              {health
                ? `${health.cache.entries} / ${health.cache.maxEntries} entries (${health.cache.ttlMinutes}m TTL)`
                : 'Loading...'}
            </p>
          </CardContent>
        </Card>

        <Card delayIndex={2}>
          <CardContent>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Actual Automated Test Results
            </p>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5">
              {testSummary ? (
                <>
                  <AnimatedNumber value={testSummary.passed} />/
                  <span className="font-mono tabular-nums">{testSummary.total}</span>{' '}
                  passed (<span className="font-mono tabular-nums">{testSummary.totalDurationMs}</span> ms)
                </>
              ) : isRunningTests ? (
                'Executing...'
              ) : (
                'Not yet run'
              )}
            </p>
          </CardContent>
        </Card>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-4 text-xs text-rose-700 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {isRunningTests && !testSummary && (
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      )}

      {testSummary && (
        <Card aria-live="polite" className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Executed Test Case Breakdown</CardTitle>
              <CardDescription className="font-mono tabular-nums">
                Executed at {new Date(testSummary.executedAt).toLocaleTimeString()} · {testSummary.passed} passed · {testSummary.failed} failed
              </CardDescription>
            </div>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-[#27272A] bg-zinc-50 dark:bg-[#18181B] text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  <th scope="col" className="py-3 px-4 w-28">
                    Result
                  </th>
                  <th scope="col" className="py-3 px-4 w-32">
                    Suite
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Test Case &amp; Detail
                  </th>
                  <th scope="col" className="py-3 px-4 w-28 text-right">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80 dark:divide-[#27272A] text-xs">
                {testSummary.results.map((tc) => (
                  <tr
                    key={tc.id}
                    className="hover:bg-zinc-50 dark:hover:bg-[#18181B]/50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      {tc.passed ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Passed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Failed</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-zinc-700 dark:text-zinc-300 font-medium">
                      {tc.suite}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
                        {tc.name}
                      </p>
                      <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {tc.detail}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-600 dark:text-zinc-300 tabular-nums">
                      {tc.durationMs.toFixed(2)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
