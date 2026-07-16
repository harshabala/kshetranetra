import http from 'k6/http';
import { check, sleep } from 'k6';
import { Gauge, Rate, Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL.replace(/\/$/, '');
const metricsToken = __ENV.METRICS_TOKEN || '';
const queueDepthUrl = __ENV.QUEUE_DEPTH_URL || '';
const providerCostUrl = __ENV.PROVIDER_COST_URL || '';

export const options = {
  scenarios: { staging_resolve: { executor: 'constant-vus', vus: Number(__ENV.VUS || 2), duration: __ENV.DURATION || '1m' } },
  thresholds: {
    resolve_latency: ['p(95)<5000'],
    resolve_failures: ['rate<0.02'],
  },
};

export const resolveLatency = new Trend('resolve_latency', true);
// A Counter's `rate` is events/second, not failures/requests. Use Rate so the
// threshold below is a true failure ratio across every attempted resolution.
export const resolveFailures = new Rate('resolve_failures');
export const queueDepth = new Gauge('queue_depth');
export const providerCostUsd = new Gauge('provider_cost_usd');

function sampleOptionalMetric(url, field, metric) {
  if (!url) return;
  const response = http.get(url, { headers: metricsToken ? { Authorization: `Bearer ${metricsToken}` } : {} });
  if (response.status === 200) {
    const value = Number(response.json(field));
    if (Number.isFinite(value)) metric.add(value);
  }
}

export default function () {
  // A read-only readiness request establishes the staging baseline. A caller
  // may supply STAGING_RESOLVE_URL only when its fixture endpoint is safe and
  // deterministic; this avoids creating real game sessions during load tests.
  const url = __ENV.STAGING_RESOLVE_URL || `${baseUrl}/api/readyz`;
  const response = http.get(url, { tags: { operation: 'resolve' } });
  resolveLatency.add(response.timings.duration);
  const ok = check(response, { 'resolve response is successful': (r) => r.status >= 200 && r.status < 300 });
  resolveFailures.add(!ok);
  sampleOptionalMetric(queueDepthUrl, 'queue_depth', queueDepth);
  sampleOptionalMetric(providerCostUrl, 'cost_usd', providerCostUsd);
  sleep(Number(__ENV.THINK_TIME_SECONDS || 1));
}
