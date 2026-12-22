/**
 * test_editor_toolbar.js - the map editor's top bar after the 19 Nov 2026
 * cleanup (Jace: "remove the resets. we can now hide the capture and navigate
 * tool and the stamp & place and rename floor but keep them on the code ...
 * i agree on the analytics comment you suggested").
 *
 * Run: node tools/test_editor_toolbar.js <repo-root>
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = process.argv[2] || '.';
let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra !== undefined ? '  -> ' + extra : '')); }
};
const read = (p) => fs.readFileSync(path.resolve(ROOT, p), 'utf8');
const html = read('wayfinding-app/index.html');
const app = read('wayfinding-app/js/app.js');

// ── Removed: Reset, Clear Walls, New Map ──────────────────────────────────────
for (const id of ['resetBtn', 'clearWallsBtn', 'newMapBtn']) {
  ok(`index.html has no #${id}`, !html.includes(`id="${id}"`));
}
const left = app.match(/\bresetBtn\b|\bclearWallsBtn\b|\bnewMapBtn\b|\bDOM\.clearBtn\b|function clearWalls\(|function reset\(|function clearGridState\(/g);
ok('app.js has no reference to the removed buttons or their functions', !left, left && left.join(', '));
const titleM = app.match(/mobileMenuBtn\.title\s*=\s*open\s*\?\s*'[^']*'\s*:\s*'([^']*)'/);
ok("the ... button's title no longer mentions reset", !!titleM && !/reset/i.test(titleM[1]), titleM && titleM[1]);
const menuTag = (html.match(/<button id="mobileMenuBtn"[^>]*>/) || [''])[0];
ok("the ... button's starting title in the markup no longer mentions reset", !!menuTag && !/reset/i.test(menuTag), menuTag);

// ── Hidden but kept: Navigate, Capture, Stamp & Places, Rename floor ─────────
const css = read('wayfinding-app/css/app.css');
const tagOf = (id) => (html.match(new RegExp(`<[a-z]+[^>]*\\bid="${id}"[^>]*>`)) || [null])[0];
const hidden = {
  navModeBtn: 'setNavMode', captureModeBtn: 'setCaptureMode',
  stampModeBtn: 'setToolsPanel', dockStamp: 'setToolsPanel', renameFloorBtn: 'renameCurrentFloor',
};
for (const [id, fn] of Object.entries(hidden)) {
  const tag = tagOf(id);
  ok(`#${id} is still in the markup`, !!tag);
  ok(`#${id} carries editor-hidden`, !!tag && /class="[^"]*\beditor-hidden\b/.test(tag), tag);
  ok(`${fn}() is still in app.js`, app.includes(`function ${fn}(`));
}
ok('.editor-hidden is display:none !important',
  /(^|\n)\.editor-hidden\s*\{\s*display:\s*none\s*!important;?\s*\}/.test(css));

// ── QR signs from the More menu (Gen QR lived inside the hidden Navigate) ────
const menuStart = html.indexOf('id="floorActionsMenu"');
const menuEnd = html.indexOf('</div>\n      </div>', menuStart);
const menu = menuStart >= 0 && menuEnd > menuStart ? html.slice(menuStart, menuEnd) : '';
const qrTag = (menu.match(/<button[^>]*id="qrSignBtn"[^>]*>([\s\S]*?)<\/button>/) || [])[1];
ok('the More menu has a qrSignBtn', qrTag !== undefined);
ok('labelled "Make a QR sign"', (qrTag || '').replace(/<[^>]+>/g, '').trim() === 'Make a QR sign', qrTag);
ok('openQrSignMaker() exists', /function openQrSignMaker\(/.test(app));
ok('Gen QR opens it', /DOM\.genQRBtn\.addEventListener\('click',\s*openQrSignMaker\)/.test(app));
ok('Make a QR sign opens it', /DOM\.qrSignBtn\.addEventListener\('click',\s*openQrSignMaker\)/.test(app));
const closeList = (app.match(/\[((?:DOM\.|\$\(')[^\[\]]*?)\]\.forEach\(btn => \{\s*if \(btn\) btn\.addEventListener\('click', _closeFloorMenu\)/) || [])[1] || '';
ok('picking Make a QR sign closes the menu', /DOM\.qrSignBtn\b/.test(closeList), closeList);
ok('picking Analytics closes the menu', /\$\('analyticsLink'\)/.test(closeList), closeList);
ok('Publish is no longer in the menu-closing list', !/publishCloudBtn/.test(closeList), closeList);

// ── The bar: Offices first-class, Publish on the bar, More with Analytics ────
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const barStart = html.indexOf('<div class="header-actions">');
const barEnd = html.indexOf('</header>', barStart);
const bar = barStart >= 0 && barEnd > barStart ? html.slice(barStart, barEnd) : '';
const pubAt = html.indexOf('id="publishCloudBtn"');
ok('Publish is not inside the More menu', pubAt >= 0 && !(pubAt > menuStart && pubAt < menuEnd));
const pubM = bar.match(/<button id="publishCloudBtn"[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/);
ok('Publish sits on the bar as btn btn-publish', !!pubM && /\bbtn\b/.test(pubM[1]) && /\bbtn-publish\b/.test(pubM[1]), pubM && pubM[1]);
ok('labelled "Publish"', !!pubM && strip(pubM[2]) === 'Publish', pubM && pubM[2]);
const moreM = html.match(/<button id="floorActionsBtn"[^>]*>([\s\S]*?)<\/button>/);
const moreLbl = moreM ? strip(moreM[1].replace(/<span class="menu-only-lbl">[\s\S]*?<\/span>/g, '')) : '';
ok('the menu button reads "More ▾"', moreLbl === 'More ▾', moreLbl);
const anaM = menu.match(/<a\b[^>]*href="admin\.html"[^>]*>([\s\S]*?)<\/a>/);
ok('More has an Analytics link to admin.html', !!anaM && strip(anaM[1]) === 'Analytics', anaM && anaM[1]);
ok('no bare analytics icon left on the bar', !/btn-admin/.test(bar.slice(0, menuStart - barStart) + bar.slice(menuEnd - barStart)));
const order = ['previewCitizenBtn', 'mapHistoryBtn', 'href="admin.html"', 'qrSignBtn', 'dupFloorBtn', 'exportFloorsBtn', 'deployFloorsBtn', 'exportStampsBtn', 'deployStampsBtn']
  .map(k => menu.indexOf(k.includes('=') ? k : `id="${k}"`));
ok('More items in order: Preview, History, Analytics, QR sign, Duplicate, Export/Deploy floors, Export/Deploy stamps',
  order.every(i => i >= 0) && order.every((v, i) => i === 0 || v > order[i - 1]), order.join(','));
const secStart = html.indexOf('id="headerSecondary"');
const secEnd = html.indexOf('</div>', secStart);
const sec = html.slice(secStart, secEnd);
ok('Offices comes before Walls', sec.indexOf('id="officesBtn"') >= 0 && sec.indexOf('id="officesBtn"') < sec.indexOf('id="wallModeBtn"'));
const offTag = tagOf('officesBtn') || '';
ok('Offices is not a ghost button', !/btn-ghost/.test(offTag), offTag);
const labelOf = (id) => { const m = html.match(new RegExp(`<button id="${id}"[^>]*>([\\s\\S]*?)<\\/button>`)); return m ? strip(m[1]) : null; };
for (const [id, want] of [['undoBtn', 'Undo'], ['redoBtn', 'Redo'], ['wallModeBtn', 'Walls'], ['selectModeBtn', 'Select'],
  ['officesBtn', 'Offices'], ['previewCitizenBtn', 'Preview as citizen'], ['mapHistoryBtn', 'Version history']]) {
  ok(`#${id} reads "${want}"`, labelOf(id) === want, labelOf(id));
}
const emoji = /\p{Extended_Pictographic}/u;
const labels = [...bar.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => strip(m[2]));
const withEmoji = labels.filter(l => emoji.test(l));
ok('no emoji in any bar or More label', labels.length > 10 && withEmoji.length === 0, withEmoji.join(' | '));
const titles = [...bar.matchAll(/title="([^"]*)"/g)].map(m => m[1]).filter(t => emoji.test(t));
ok('no emoji in their titles either', titles.length === 0, titles.join(' | '));
const syncTexts = [...app.matchAll(/DOM\.syncBtn\.textContent\s*=\s*([^;]+);/g)].map(m => m[1]);
ok('Sync never puts an emoji back on the bar', syncTexts.length > 0 && !syncTexts.some(t => emoji.test(t)), syncTexts.join(' | '));
const openRule = css.match(/body\.view-admin\.editor-menu-open[^{]*#publishCloudBtn[^{]*\{([^}]*)\}/);
const pubOrder = openRule && openRule[1].match(/order:\s*(\d+)/);
ok('on a phone, the open menu shows Publish before Home (order < 50)',
  !!openRule && /display:\s*(inline-)?flex/.test(openRule[1]) && !!pubOrder && Number(pubOrder[1]) < 50, openRule && openRule[1]);
ok('on a phone, the closed header hides Publish', /body\.view-admin \.header-actions > #publishCloudBtn[^{]*\{\s*display:\s*none/.test(css)
  || /body\.view-admin \.header-actions > #publishCloudBtn,[\s\S]*?\{ display: none; \}/.test(css));
ok('the citizen view hides Publish', /body\.view-user #publishCloudBtn/.test(css));

// ── Minors from the final review (Jace, 22 Dec 2026: "fix the minor ones too")
{
  const vm = require('vm');
  const liftFn = (name) => {
    const i = app.indexOf(`function ${name}(`);
    if (i < 0) return null;
    let depth = 0, k = app.indexOf('{', i);
    for (; k < app.length; k++) {
      if (app[k] === '{') depth++;
      else if (app[k] === '}') { depth--; if (depth === 0) break; }
    }
    return app.slice(i, k + 1);
  };

  // Make a QR sign: from a menu there is no pointer cell, and the blue dot is
  // the Ground-Floor entrance (73,37) whatever floor is on screen.
  const qr = liftFn('openQrSignMaker');
  const qrRun = (hover, navMode, floor) => {
    const shown = {};
    const ctx = {
      renderer: { _hoverCell: hover }, NAV: { position: { row: 73, col: 37 } },
      STATE: { currentFloor: floor, navMode }, GRID_ROWS: 75, GRID_COLS: 75,
      DOM: { qrGenFloorInput: {}, qrGenRowInput: {}, qrGenColInput: {}, qrGenLabel: {}, qrGenCanvas: {}, qrGenModal: { style: {} } },
      _fillFloorSelect() {}, _floorLabel: (f) => 'F' + f,
      navGenerateQR(f, r, c) { shown.f = f; shown.r = r; shown.c = c; },
    };
    vm.createContext(ctx); vm.runInContext(qr, ctx); ctx.openQrSignMaker();
    return shown;
  };
  if (qr) {
    const a = qrRun(null, false, 2);
    ok('from the menu, the QR maker starts at the middle of the floor on screen', a.r === 37 && a.c === 37 && a.f === 2, JSON.stringify(a));
    const b = qrRun({ row: 5, col: 6 }, false, 2);
    ok('a cell under the pointer still wins', b.r === 5 && b.c === 6, JSON.stringify(b));
    const c = qrRun(null, true, 1);
    ok('in Navigate (Gen QR) it still starts at the blue dot', c.r === 73 && c.c === 37, JSON.stringify(c));
  }
  const qrTitle = (tagOf('qrSignBtn') || '').match(/title="([^"]*)"/);
  ok("Make a QR sign's tooltip no longer says \"where you are\"", !!qrTitle && !/where you are/i.test(qrTitle[1]), qrTitle && qrTitle[1]);

  // Save PNG: the floor list's values are the internal indexes, so the file
  // name must use the value as it is (it read one floor low).
  const save = liftFn('saveQrPng');
  ok('saveQrPng() exists, and Save PNG runs it', !!save && /DOM\.qrSaveBtn\.addEventListener\('click',\s*saveQrPng\)/.test(app));
  if (save) {
    const link = {};
    const ctx = {
      DOM: { qrGenFloorInput: { value: '1' }, qrGenRowInput: { value: '73' }, qrGenColInput: { value: '37' },
        qrGenCanvas: { querySelector: () => ({ toDataURL: () => 'data:' }) } },
      document: { createElement: () => Object.assign(link, { click() { link.clicked = true; } }) },
    };
    vm.createContext(ctx); vm.runInContext(save, ctx); ctx.saveQrPng();
    ok('the Ground Floor (index 1) saves as qr_f1_r73_c37.png', link.download === 'qr_f1_r73_c37.png' && link.clicked, link.download);
  }

  // The ... button is for phones: .btn (display:inline-flex) came after
  // .btn-mobile-menu (display:none), so it showed on a computer too.
  const btnAt = css.indexOf('\n.btn {');
  const hides = [...css.matchAll(/\n\.btn-mobile-menu\s*\{[^}]*display:\s*none/g)].map(m => m.index);
  ok('on a computer the ... button stays hidden (its display:none comes after .btn)', btnAt >= 0 && hides.some(i => i > btnAt), `btn@${btnAt} hide@${hides}`);

  // The bar's Offices button shows when Offices is on, like Walls and Select.
  const se = read('wayfinding-app/js/spot_editor.js');
  const rp = (se.match(/function refreshPanel\(\)\s*\{[\s\S]*?\n  \}/) || [''])[0];
  ok("the bar's Offices button is marked active with the dock's", /'officesBtn'/.test(rp) && /classList\.toggle\('active'/.test(rp), rp.slice(0, 80));

  ok('hints name the button as it reads now ("Walls", not "Wall Mode")',
    !/<strong>Wall Mode<\/strong>/.test(html) && !/<strong>Wall Mode<\/strong>/.test(app));

  for (const cls of ['floor-action-publish', 'btn-admin', 'menu-only-lbl']) {
    ok(`no leftover CSS for .${cls}`, !css.includes('.' + cls));
  }
}

// A double tap on the bar's Publish must not start two publishes (final
// review, 22 Dec 2026: the menu used to close on the first tap).
{
  const vm = require('vm');
  const lift = (src, name) => {
    const i = src.indexOf(`function ${name}(`);
    if (i < 0) return null;
    const start = src.lastIndexOf('async ', i) === i - 6 ? i - 6 : i;
    let depth = 0, k = src.indexOf('{', i);
    for (; k < src.length; k++) {
      if (src[k] === '{') depth++;
      else if (src[k] === '}') { depth--; if (depth === 0) break; }
    }
    return src.slice(start, k + 1);
  };
  const body = lift(app, '_publishFromBar');
  ok('_publishFromBar() exists', !!body);
  ok('the bar button runs it', /DOM\.publishCloudBtn\.addEventListener\('click',\s*_publishFromBar\)/.test(app));
  if (body) {
    let calls = 0, finish;
    const ctx = {
      DOM: { publishCloudBtn: { disabled: false } },
      publishMapToCloud(force) { calls++; ctx.force = force; return new Promise(r => { finish = r; }); },
    };
    vm.createContext(ctx);
    vm.runInContext(body, ctx);
    vm.runInContext('_publishFromBar(); _publishFromBar();', ctx);
    ok('a second tap while publishing does nothing', calls === 1, calls);
    ok('the button is disabled while it runs', ctx.DOM.publishCloudBtn.disabled === true);
    ok('it publishes without force', ctx.force === false);
    finish();
    setTimeout(() => {
      ok('the button comes back when it finishes', ctx.DOM.publishCloudBtn.disabled === false);
      console.log(`\n${pass} passed, ${fail} failed`);
      process.exit(fail ? 1 : 0);
    }, 0);
    return;
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
