const ORIGIN = 'https://uratnadi.id';
const errors = [];

async function check(url, opts = {}) {
  const res = await fetch(url, {
    redirect: 'manual',
    headers: { 'User-Agent': 'uratnadi-live-audit/2.0', Accept: 'text/html,*/*' },
  });
  const loc = res.headers.get('location');
  const body = opts.readBody ? await res.text() : '';
  return { status: res.status, headers: res.headers, location: loc, body };
}

const home = await check(`${ORIGIN}/`, { readBody: true });
if (home.status !== 200) errors.push(`GET / expected 200, got ${home.status}`);
if (!home.body.includes(`rel="canonical" href="${ORIGIN}/"`)) errors.push('GET / missing canonical URL');
if (/name=["']robots["'][^>]*noindex/i.test(home.body)) errors.push('GET / has accidental noindex');

const requiredHeaders = [
  'strict-transport-security',
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'permissions-policy',
];
for (const h of requiredHeaders) {
  if (!home.headers.get(h)) errors.push(`GET / missing security header: ${h}`);
}

for (const p of [
  '/tools/',
  '/tools/tdee-protein/',
  '/tools/one-rm/',
  '/tools/running-pace/',
  '/tools/body-metrics/',
  '/tools/breathing/',
  '/tools/sleep-recovery/',
  '/exercises/',
  '/exercises/bench-press/',
  '/exercises/squat/',
  '/guide/',
  '/data/exercises.json',
  '/robots.txt',
  '/sitemap-index.xml',
  '/sitemap-0.xml',
  '/.well-known/security.txt',
  '/favicon.svg',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/og-image.png',
]) {
  const r = await check(`${ORIGIN}${p}`);
  if (r.status !== 200) errors.push(`GET ${p} expected 200, got ${r.status}`);
}

const notFound = await check(`${ORIGIN}/non-existent-audit-path-404`, { readBody: true });
if (notFound.status !== 404) errors.push(`GET /404-test expected 404, got ${notFound.status}`);
if (!notFound.body.includes('noindex')) errors.push('404 page missing noindex meta');

const httpApex = await check('http://uratnadi.id/');
if (httpApex.status !== 301 || httpApex.location !== `${ORIGIN}/`) {
  errors.push(`http://uratnadi.id/ expected 301 -> ${ORIGIN}/, got ${httpApex.status} -> ${httpApex.location}`);
}

const wwwHttps = await check('https://www.uratnadi.id/tools/tdee-protein/');
if (wwwHttps.status !== 301 || wwwHttps.location !== `${ORIGIN}/tools/tdee-protein/`) {
  errors.push(`https://www.uratnadi.id expected 301 -> ${ORIGIN}/tools/tdee-protein/, got ${wwwHttps.status} -> ${wwwHttps.location}`);
}

console.log('Live Site Audit Summary:', {
  home: home.status,
  notFound: notFound.status,
  httpRedirect: `${httpApex.status} -> ${httpApex.location}`,
  wwwRedirect: `${wwwHttps.status} -> ${wwwHttps.location}`,
  securityHeadersPresent: `${requiredHeaders.filter((h) => home.headers.get(h)).length}/${requiredHeaders.length}`,
});

if (errors.length) {
  console.error('LIVE AUDIT FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('All live production assertions passed.');
