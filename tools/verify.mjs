import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('GB target-region English UI labels and fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  const t = messages.en;
  for (const field of Object.keys(t)) assert.ok(t[field]?.trim(), 'en ' + field);
  for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  assert.equal(detectLanguage(['en-GB']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'pt-BR']), 'en');
  assert.equal(detectLanguage([], 'fr-CA'), 'en');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const stripped = html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g, '')
    .replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.en.checkUpdate, 'Check for updates and install');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.en.fixedVersion, /never updates itself/i);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', t => {
  const names = JSON.parse(read('tools/directory-names.json'));
  const expectedLocales = 'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort();
  assert.deepEqual(Object.keys(names).sort(), expectedLocales);
  if (Object.values(names).every(name => name === '')) {
    return t.skip('Starter only. Fill all 18 names in tools/directory-names.json before publishing.');
  }
  validateDirectoryNames(names, 'uk-state-pension-ni');
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/uk-state-pension-ni/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/uk-state-pension-ni/');
    assert.equal(u.searchParams.get('t'),'uk-state-pension-ni');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///uk-state-pension-ni/index.html','http://localhost/uk-state-pension-ni/',
    'https://example.org/uk-state-pension-ni/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:uk-state-pension-ni:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html+'fetch(url)',version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html+'localStorage.clear()',version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('UK State Pension Class 3 NI payback calculations and edge cases', () => {
  const { calculateBreakdown, parseHashState, buildHashState, formatPaybackDuration } = createRequire(import.meta.url)('../app.js');

  // 1. Standard 2026/27 gross (0% tax): 25 -> 28 yrs, cost = 3 * £956.80 = £2,870.40, gain = 3/35 * £241.30 * 52 = £1,075.5086/yr
  const base = calculateBreakdown({ currentYears: 25, yearsToBuy: 3, taxRate: 0, taxYear: 2026, customCost: null });
  assert.equal(base.totalCost, 2870.40);
  assert.equal(base.addedEffectiveYears, 3);
  assert.ok(Math.abs(base.annualNetGain - 1075.508571) < 0.01);
  assert.ok(Math.abs(base.paybackYears - 2.668877) < 0.001);
  assert.equal(formatPaybackDuration(base.paybackMonths), '2 yrs 8 mos');

  // 2. Basic-rate 20% tax slows payback from 2.67 yrs to 3.34 yrs
  const tax20 = calculateBreakdown({ currentYears: 25, yearsToBuy: 3, taxRate: 20, taxYear: 2026, customCost: null });
  assert.ok(Math.abs(tax20.paybackYears - (base.paybackYears / 0.8)) < 0.001);
  assert.equal(formatPaybackDuration(tax20.paybackMonths), '3 yrs 4 mos');

  // 3. 35-year cap: 33 existing + 5 bought -> only 2 years add pension
  const capped = calculateBreakdown({ currentYears: 33, yearsToBuy: 5, taxRate: 0, taxYear: 2026, customCost: null });
  assert.equal(capped.addedEffectiveYears, 2);
  assert.equal(capped.wastedYears, 3);
  assert.equal(capped.cappedAfter, 35);

  // 4. Below 10-year minimum: 6 existing + 2 bought = 8 < 10 -> £0 added payout
  const below10 = calculateBreakdown({ currentYears: 6, yearsToBuy: 2, taxRate: 0, taxYear: 2026, customCost: null });
  assert.equal(below10.belowMinimum, true);
  assert.equal(below10.annualNetGain, 0);
  assert.equal(below10.paybackYears, Infinity);

  // 5. Unlocking 10-year minimum: 8 existing + 2 bought = 10 -> unlocks all 10 years
  const unlock = calculateBreakdown({ currentYears: 8, yearsToBuy: 2, taxRate: 0, taxYear: 2026, customCost: null });
  assert.equal(unlock.unlockedMinimum, true);
  assert.equal(unlock.addedEffectiveYears, 10);
  assert.ok(unlock.paybackYears < 1);

  // 6. Custom partial-year cost override & 2025/26 preset
  const partial = calculateBreakdown({ currentYears: 20, yearsToBuy: 1, taxRate: 0, taxYear: 2025, customCost: 450 });
  assert.equal(partial.totalCost, 450);
  assert.equal(partial.isCustomCost, true);
  assert.equal(partial.defaultCost, 923);

  // 7. Hash round-trip and invalid clamping (LAW-SPEC §3.1 allows 0..50 qualifying years, capped at 35 for pension)
  const hash = buildHashState({ currentYears: 22, yearsToBuy: 4, taxRate: 40, taxYear: 2025, customCost: 1200.5 });
  const parsed = parseHashState(hash);
  assert.deepEqual(parsed, { schemaVersion: 1, currentYears: 22, yearsToBuy: 4, taxRate: 40, taxYear: 2025, customCost: 1200.5 });
  const clamped = parseHashState('#years=99&buy=-5&tax=999&ty=1999&cost=-10');
  assert.deepEqual(clamped, { schemaVersion: 1, currentYears: 50, yearsToBuy: 1, taxRate: 0, taxYear: 2026, customCost: null });
});

test('calculator-kit descriptor, independent Oracles, LAW_META, and reviewDue banner logic', () => {
  const app = createRequire(import.meta.url)('../app.js');
  const CK = createRequire(import.meta.url)('../calc-kit.js');
  const DESC = createRequire(import.meta.url)('../calc-descriptor.js');
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const engine = CK.createCalculatorEngine(DESC);

  assert.equal(app.LAW_META.region, 'GB');
  assert.equal(app.LAW_META.effectiveFrom, '2026-04-06');
  assert.equal(app.LAW_META.effectiveTo, '2027-04-05');
  assert.equal(app.LAW_META.reviewDue, '2027-04-01');
  assert.equal(app.LAW_META.timeZone, 'Europe/London');
  assert.equal(app.checkReviewDue(new Date('2027-04-01T12:00:00Z')).due, false);
  assert.equal(app.checkReviewDue(new Date('2027-04-02T12:00:00Z')).due, true);

  for (const oc of oracleDoc.cases) {
    const res = engine.evaluate(oc.input, { evaluationDate: oc.evaluationDate });
    assert.equal(res.actionsAllowed, true, oc.id + ' should succeed');
    for (const [k, exp] of Object.entries(oc.expected)) {
      const got = typeof res.snapshot.outputs[k] === 'bigint'
        ? res.snapshot.outputs[k].toString()
        : res.snapshot.outputs[k];
      assert.equal(got, exp, `${oc.id}.${k}`);
    }
  }

  // Invalid inputs must retract instead of silently clamping (UK-STATE-PENSION-NI-P2-001)
  for (const bad of [
    { qualifyingYears: '25', yearsToBuy: '-1', taxRate: '0', customCostPence: '' },
    { qualifyingYears: '25', yearsToBuy: '0', taxRate: '0', customCostPence: '' },
    { qualifyingYears: '25', yearsToBuy: '1.5', taxRate: '0', customCostPence: '' },
    { qualifyingYears: '51', yearsToBuy: '3', taxRate: '0', customCostPence: '' },
    { qualifyingYears: '25', yearsToBuy: '3', taxRate: '0', customCostPence: '-5' }
  ]) {
    const res = engine.evaluate(bad, { evaluationDate: '2026-04-06' });
    assert.equal(res.actionsAllowed, false, JSON.stringify(bad) + ' must retract');
  }

  // LAW-SPEC Case 5: 40 qualifying years accepted and capped at 35/35 (£241.30/wk)
  const c40 = app.calculateBreakdown({ currentYears: 40, yearsToBuy: 3, taxRate: 0, taxYear: 2026, customCost: null });
  assert.equal(c40.effectiveBefore, 35);
  assert.equal(c40.weeklyBefore, 241.3);
  assert.equal(c40.alreadyFull, true);
  assert.equal(c40.wastedYears, 8);
});

test('non-destructive v1 <-> v2 storage migration and rollback preservation', () => {
  const {
    LEGACY_STORAGE_KEY,
    STORAGE_KEY_V2,
    migrateStorageV1ToV2,
    projectV2ToV1
  } = createRequire(import.meta.url)('../app.js');

  function memStore(init = {}) {
    const m = new Map(Object.entries(init));
    return {
      getItem: k => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(String(k), String(v)),
      removeItem: k => m.delete(k)
    };
  }

  // 1. Clean v1 -> v2 migration preserves v1 untouched
  const v1 = { schemaVersion: 1, currentYears: 22, yearsToBuy: 4, taxRate: 20, taxYear: 2025, customCost: 1200.5 };
  const s1 = memStore({ [LEGACY_STORAGE_KEY]: JSON.stringify(v1) });
  const r1 = migrateStorageV1ToV2(s1);
  assert.equal(r1.status, 'migrated');
  assert.deepEqual(r1.state, { ...v1, schemaVersion: 2 });
  assert.deepEqual(JSON.parse(s1.getItem(LEGACY_STORAGE_KEY)), v1);

  // 2. Idempotent second run
  assert.equal(migrateStorageV1ToV2(s1).status, 'already-v2');

  // 3. Lossless edit in v2 -> project back to v1 -> remove v2 -> re-upgrade v2
  const editedV2 = { ...r1.state, yearsToBuy: 6, customCost: null };
  const proj = projectV2ToV1(editedV2);
  assert.equal(proj.lossless, true);
  s1.setItem(STORAGE_KEY_V2, JSON.stringify(editedV2));
  s1.setItem(LEGACY_STORAGE_KEY, JSON.stringify(proj.v1State));
  s1.removeItem(STORAGE_KEY_V2);
  const reup = migrateStorageV1ToV2(s1);
  assert.equal(reup.status, 'migrated');
  assert.deepEqual(reup.state, editedV2);

  // 4. Corrupt v2 and future schemaVersion v2 are never overwritten by v1
  const sCorrupt = memStore({ [LEGACY_STORAGE_KEY]: JSON.stringify(v1), [STORAGE_KEY_V2]: '{bad' });
  assert.equal(migrateStorageV1ToV2(sCorrupt).status, 'corrupt-v2-preserved');
  assert.equal(sCorrupt.getItem(STORAGE_KEY_V2), '{bad');

  const future = { ...v1, schemaVersion: 9 };
  const sFuture = memStore({ [LEGACY_STORAGE_KEY]: JSON.stringify(v1), [STORAGE_KEY_V2]: JSON.stringify(future) });
  assert.equal(migrateStorageV1ToV2(sFuture).status, 'unsupported-future-schema-preserved');
  assert.deepEqual(JSON.parse(sFuture.getItem(STORAGE_KEY_V2)), future);
});

test('Help Share this app button and data-region GB are preserved', () => {
  const html = read('index.html');
  assert.match(html, /<html[^>]*\bdata-region="GB"/);
  assert.match(html, /id="helpShareApp"/);
  assert.match(read('app.js'), /helpShareApp/);
  assert.match(read('locales.js'), /"shareApp"\s*:/);
});
