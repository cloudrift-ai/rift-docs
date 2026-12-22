const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {load} = require('cheerio');
const {redirects} = require('../vercel.json');

const origin = 'https://docs.cloudrift.ai';
const destination = '/getting_started';
assert.deepEqual(redirects.find(rule => rule.source === '/'), {
  source: '/',
  destination,
  permanent: true,
});
assert.ok(!redirects.some(rule => rule.source === destination));

const home = load(readFileSync('build/index.html'));
assert.ok(home('main h1').text().trim());
assert.ok(home(`main a[href="${destination}"]`).text().trim());

const guide = load(readFileSync(`build${destination}/index.html`));
assert.ok(guide('article p').text().includes('CloudRift'));
assert.ok(guide('article a[href="/setup/cli"]').length);
assert.equal(guide('link[rel="canonical"]').length, 1);
assert.equal(guide('link[rel="canonical"]').attr('href'), `${origin}${destination}`);

const sitemap = load(readFileSync('build/sitemap.xml'), {xmlMode: true});
const urls = sitemap('loc').map((_, loc) => sitemap(loc).text()).get();
assert.ok(urls.includes(`${origin}${destination}`));
assert.ok(!urls.includes(`${origin}/`));

for (const page of [home, guide]) {
  assert.equal(page('meta[http-equiv="refresh" i]').length, 0);
  assert.equal(page('script[src="https://www.googletagmanager.com/gtag/js?id=G-TXYSTN38XV"]').length, 1);
}
