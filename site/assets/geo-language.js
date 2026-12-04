const traceURL = 'https://robbierao-visitor-analytics.fengguirao.workers.dev/cdn-cgi/trace';

export function languageFromTrace(text) {
  const country = text.split(/\r?\n/).filter(line => line.startsWith('loc='));
  return country.length === 1 && country[0] === 'loc=CN' ? 'zh' : 'en';
}

export async function detectRegionalLanguage() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(traceURL, {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    if (!response.ok || !response.headers.get('Content-Type')?.startsWith('text/plain')) return 'en';
    const body = await response.text();
    return controller.signal.aborted ? 'en' : languageFromTrace(body);
  } catch {
    return 'en';
  } finally {
    clearTimeout(timeout);
  }
}
