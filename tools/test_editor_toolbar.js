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
const closeList = (app.match(/\[(DOM\.[^\[\]]*?)\]\.forEach\(btn => \{\s*if \(btn\) btn\.addEventListener\('click', _closeFloorMenu\)/) || [])[1] || '';
ok('picking Make a QR sign closes the menu', /DOM\.qrSignBtn\b/.test(closeList), closeList);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
