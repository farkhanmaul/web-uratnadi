import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const SITE_ORIGIN = 'https://uratnadi.id';
const errors = [];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function assertExists(relPath) {
  const full = path.join(distDir, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file in dist: ${relPath}`);
    return null;
  }
  return fs.readFileSync(full, 'utf8');
}

const robotsTxt = assertExists('robots.txt');
const sitemapIndex = assertExists('sitemap-index.xml');
const sitemap0 = assertExists('sitemap-0.xml');
const securityTxt = assertExists('.well-known/security.txt');
const headersTxt = assertExists('_headers');
assertExists('_redirects');
assertExists('manifest.webmanifest');
assertExists('data/exercises.json');

const allowedCspHashes = new Set(
  headersTxt ? [...headersTxt.matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => m[1]) : []
);

if (robotsTxt !== null) {
  if (!/^User-agent:\s*\*/m.test(robotsTxt)) errors.push('robots.txt: missing User-agent: *');
  if (!/^Allow:\s*\//m.test(robotsTxt)) errors.push('robots.txt: missing Allow: /');
  if (!robotsTxt.includes(`Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`)) {
    errors.push(`robots.txt: missing Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`);
  }
}

if (sitemapIndex !== null && (!sitemapIndex.includes('<sitemapindex') || !sitemapIndex.includes(`${SITE_ORIGIN}/sitemap-0.xml`))) {
  errors.push('sitemap-index.xml: invalid sitemap index');
}

if (sitemap0 !== null) {
  if (!sitemap0.includes('<urlset') || !sitemap0.includes(`<loc>${SITE_ORIGIN}/</loc>`)) {
    errors.push(`sitemap-0.xml: missing homepage <loc>${SITE_ORIGIN}/</loc>`);
  }
  if (sitemap0.includes('/404')) errors.push('sitemap-0.xml: 404 page must not be listed in sitemap');
}

if (securityTxt !== null) {
  for (const field of ['Contact:', 'Expires:', 'Canonical:']) {
    if (!securityTxt.includes(field)) errors.push(`security.txt: missing ${field}`);
  }
}

const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file);
  const html = fs.readFileSync(file, 'utf8');
  const is404 = rel === '404.html';

  if (!/^<!doctype html>/i.test(html.trimStart())) errors.push(`${rel}: missing <!doctype html>`);
  if (!/<html[^>]*\blang=["'][a-z-]+["']/i.test(html)) errors.push(`${rel}: missing <html lang="...">`);
  if (!/<meta[^>]*charset=["']?utf-8["']?/i.test(html)) errors.push(`${rel}: missing UTF-8 charset meta`);
  if (!/<meta[^>]*name=["']viewport["']/i.test(html)) errors.push(`${rel}: missing viewport meta`);

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) errors.push(`${rel}: missing <title>`);
  else {
    const t = titleMatch[1].trim();
    if (titles.has(t)) errors.push(`${rel}: duplicate <title> "${t}" (also in ${titles.get(t)})`);
    titles.set(t, rel);
  }

  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (!descMatch || !descMatch[1].trim()) errors.push(`${rel}: missing meta description`);
  else {
    const d = descMatch[1].trim();
    if (descriptions.has(d)) errors.push(`${rel}: duplicate meta description (also in ${descriptions.get(d)})`);
    descriptions.set(d, rel);
  }

  const headings = [...html.matchAll(/<h([1-6])[\s>]/gi)].map((m) => Number(m[1]));
  const h1Count = headings.filter((h) => h === 1).length;
  if (h1Count !== 1) errors.push(`${rel}: expected exactly 1 <h1>, found ${h1Count}`);
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] > headings[i - 1] + 1) {
      errors.push(`${rel}: skipped heading level H${headings[i - 1]} -> H${headings[i]}`);
    }
  }

  const hasNoindex = /<meta[^>]*name=["']robots["'][^>]*noindex/i.test(html);
  if (is404 && !hasNoindex) errors.push(`${rel}: 404 page must have noindex`);
  if (is404 && !html.includes('href="/"')) errors.push(`${rel}: 404 page should link back to /`);
  if (!is404 && hasNoindex) errors.push(`${rel}: accidental noindex detected`);

  if (!is404) {
    const canMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    if (!canMatch) errors.push(`${rel}: missing canonical link`);
    else if (!canMatch[1].startsWith(SITE_ORIGIN + '/')) {
      errors.push(`${rel}: canonical "${canMatch[1]}" does not use ${SITE_ORIGIN}/`);
    }
  }

  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch (err) { errors.push(`${rel}: invalid JSON-LD (${err.message})`); }
  }

  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = m;
    if (/\bsrc=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
    const hash = 'sha256-' + crypto.createHash('sha256').update(body, 'utf8').digest('base64');
    if (!allowedCspHashes.has(hash)) {
      errors.push(`${rel}: inline <script> (${body.length}B, ${hash}) is not allowed by CSP in public/_headers`);
    }
  }

  for (const m of html.matchAll(/\bhref=["'](\/[^"'#?]*)["']/gi)) {
    const target = m[1];
    const clean = target.replace(/^\/+/, '');
    const candidates = clean === '' ? ['index.html'] : [clean, path.join(clean, 'index.html'), `${clean}.html`];
    if (!candidates.some((c) => fs.existsSync(path.join(distDir, c)))) {
      errors.push(`${rel}: broken internal link href="${target}"`);
    }
  }

  for (const m of html.matchAll(/<(?:script|link)[^>]+(?:src|href)=["'](https?:\/\/[^"']+)["']/gi)) {
    const url = m[1];
    if (!url.startsWith(SITE_ORIGIN) && !/rel=["']canonical["']/i.test(m[0])) {
      errors.push(`${rel}: unexpected third-party resource -> ${url}`);
    }
  }
}

console.log(`Site validation checked ${htmlFiles.length} HTML page(s), data endpoints, sitemap, robots.txt, and security.txt.`);
if (errors.length) {
  console.error('SITE VALIDATION FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('All HTML, SEO, schema, a11y, sitemap, robots, and internal link checks passed.');
