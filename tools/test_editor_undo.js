/**
 * test_editor_undo.js - Undo / Redo in the map editor keep one history per
 * floor (Jace, 2026-11-19: "does the undo and redo still do their part?").
 *
 * Measured before the change:
 *   - One history for all floors: paint on the Ground Floor, switch to the
 *     2nd Floor, press Undo, and the Ground Floor's walls were pasted onto
 *     the 2nd Floor.
 *   - Duplicate Floor said "Use Undo (Ctrl+Z) to restore", but it snapshotted
 *     the floor you were on, not the floor it overwrote, so Undo restored
 *     nothing.
 *
 * Run: node tools/test_editor_undo.js <repo-root>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = process.argv[2] || '.';
let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra !== undefined ? '  -> ' + extra : '')); }
};
const app = fs.readFileSync(path.resolve(ROOT, 'wayfinding-app/js/app.js'), 'utf8');

function lift(src, name) {
  const i = src.indexOf(`function ${name}(`);
  if (i < 0) return null;
  let depth = 0, k = src.indexOf('{', i);
  for (; k < src.length; k++) {
    if (src[k] === '{') depth++;
    else if (src[k] === '}') { depth--; if (depth === 0) break; }
  }
  return src.slice(i, k + 1);
}

const maxM = app.match(/const MAX_HISTORY\s*=\s*(\d+)/);
const ctx = {
  NODES: [0, 1, 2].map(() => ({ wall: false, cellType: 'open' })),
  STATE: { currentFloor: 0 },
  FLOOR_WALLS: {},
  MAX_HISTORY: maxM ? Number(maxM[1]) : 50,
  _afterWallRestore() {}, saveGridState() {}, _updateUndoRedoBtns() {},
};
vm.createContext(ctx);
const names = ['snapshotWalls', 'restoreWalls', '_historyFor', '_pushUndoForFloor', 'pushUndo', 'undo', 'redo'];
const missing = names.filter(n => !lift(app, n));
ok('the undo functions exist: ' + names.join(', '), missing.length === 0, 'missing ' + missing.join(', '));

if (!missing.length) {
  for (const n of names) vm.runInContext(lift(app, n), ctx);
  vm.runInContext(`
    var R = {};
    STATE.currentFloor = 1; pushUndo(); NODES[0].cellType = 'wall'; NODES[0].wall = true;
    STATE.currentFloor = 2; NODES.forEach(n => { n.cellType = 'open'; n.wall = false; });
    undo();
    R.f2Untouched = NODES[0].cellType === 'open';
    R.f2Empty = _historyFor(2).undo.length === 0;
    STATE.currentFloor = 1; NODES[0].cellType = 'wall'; NODES[0].wall = true;
    undo();
    R.f1Restored = NODES[0].cellType === 'open';
    R.f1Redo = _historyFor(1).redo.length === 1;

    _pushUndoForFloor(3, ['wall', 'door', 'open']);
    STATE.currentFloor = 3; NODES.forEach(n => { n.cellType = 'stair'; n.wall = false; });
    undo();
    R.dup = NODES.map(n => n.cellType).join();
    R.dupWall = NODES[0].wall === true && NODES[1].wall === false;

    _pushUndoForFloor(4, []);
    STATE.currentFloor = 4; NODES.forEach(n => { n.cellType = 'wall'; n.wall = true; });
    undo();
    R.emptyTarget = NODES.map(n => n.cellType).join();

    STATE.currentFloor = 3;
    for (let i = 0; i < 60; i++) pushUndo();
    R.cap = _historyFor(3).undo.length;
  `, ctx);
  const R = ctx.R;
  ok('undo on another floor leaves that floor untouched', R.f2Untouched);
  ok('the other floor has nothing to undo', R.f2Empty);
  ok('back on floor 1, undo restores its own snapshot', R.f1Restored);
  ok('and floor 1 can redo', R.f1Redo);
  ok("Duplicate Floor's overwrite is undone on the target floor", R.dup === 'wall,door,open', R.dup);
  ok('restored walls are walls again', R.dupWall);
  ok('a duplicate onto an empty floor undoes back to empty', R.emptyTarget === 'open,open,open', R.emptyTarget);
  ok('history is capped at 50 per floor', R.cap === 50, R.cap);
}

// Revert, version-history Restore, the conflict "discard" and Sync replace the
// whole map. An Undo kept from before would paste the discarded walls back
// (final review, 22 Dec 2026).
{
  const body = lift(app, '_clearAllHistory');
  ok('_clearAllHistory() exists', !!body);
  if (body) {
    let refreshed = 0;
    const c2 = { STATE: { currentFloor: 0 }, _updateUndoRedoBtns() { refreshed++; } };
    vm.createContext(c2);
    vm.runInContext(lift(app, '_historyFor'), c2);
    vm.runInContext(body, c2);
    vm.runInContext(`_historyFor(0).undo.push(1); _historyFor(2).redo.push(1); _clearAllHistory();`, c2);
    ok('it empties every floor\'s Undo and Redo',
      vm.runInContext('_historyFor(0).undo.length + _historyFor(2).redo.length', c2) === 0);
    ok('and refreshes the buttons', refreshed === 1);
  }
  for (const fn of ['_applyCloudState', '_applyStatePayload']) {
    ok(`${fn} (replaces the map) clears the Undo history`, (lift(app, fn) || '').includes('_clearAllHistory()'));
  }
}

// Minors from the final review (Jace, 22 Dec 2026: "fix the minor ones too").
// Snapshots are plain cellType strings, the FLOOR_WALLS format: about a tenth
// of the memory of { wall, cellType } objects, with a history per floor.
{
  const c3 = { NODES: [{ wall: true, cellType: 'wall' }, { wall: false, cellType: 'door' }, { wall: false }], STATE: { currentFloor: 0 }, MAX_HISTORY: 50 };
  vm.createContext(c3);
  for (const n of ['snapshotWalls', 'restoreWalls', '_historyFor', '_pushUndoForFloor']) { const b = lift(app, n); if (b) vm.runInContext(b, c3); }
  const snap = vm.runInContext('typeof snapshotWalls === "function" ? snapshotWalls() : null', c3);
  ok('a snapshot is a list of cellType strings', Array.isArray(snap) && snap.join() === 'wall,door,open', snap && JSON.stringify(snap));
  vm.runInContext(`_pushUndoForFloor(1, [true, 'stair']); var held = _historyFor(1).undo[0];`, c3);
  ok('Duplicate Floor\'s snapshot is strings too', vm.runInContext('held.join()', c3) === 'wall,stair,open');
  vm.runInContext(`restoreWalls(['open', 'wall', 'stair']);`, c3);
  ok('restoring a string snapshot sets cellType and wall',
    vm.runInContext('NODES.map(n => n.cellType + ":" + n.wall).join()', c3) === 'open:false,wall:true,stair:false');
  vm.runInContext(`restoreWalls([{ wall: true, cellType: 'wall' }, true, { cellType: 'door' }]);`, c3);
  ok('older object and boolean snapshots still restore',
    vm.runInContext('NODES.map(n => n.cellType).join()', c3) === 'wall,wall,door');
}
{
  const dupSrc = lift(app, 'duplicateCurrentFloor') || '';
  ok("Duplicate Floor's warning says to Undo on that floor", /Undo[^`]*on the \$\{_floorLabel\(target\)\}/.test(dupSrc));
  ok('its closing message points to Publish, not Deploy / Export Floors',
    /Publish/.test(dupSrc) && !/Deploy Floors \/ Export Floors/.test(dupSrc));
}
{
  const body = lift(app, '_typingInField');
  ok('_typingInField() exists', !!body);
  if (body) {
    const c4 = {}; vm.createContext(c4); vm.runInContext(body, c4);
    const t = (target) => c4._typingInField({ target });
    ok('typing in a text box counts', t({ tagName: 'INPUT', type: 'text' }) === true);
    ok('typing in a text area counts', t({ tagName: 'TEXTAREA' }) === true);
    ok('an editable element counts', t({ tagName: 'DIV', isContentEditable: true }) === true);
    ok('a checkbox does not', t({ tagName: 'INPUT', type: 'checkbox' }) === false);
    ok('the map canvas does not', t({ tagName: 'CANVAS' }) === false);
    ok('no target does not', c4._typingInField({}) === false);
  }
  ok('Ctrl+Z / Ctrl+Y leave text boxes alone',
    /if \(_typingInField\(e\)\) return;[^\n]*\n\s*if \(e\.key === 'z' && !e\.shiftKey\)/.test(app));
}

ok('the single shared stacks are gone', !/undoStack|redoStack/.test(app));
const sw = lift(app, 'switchFloor') || '';
ok('switching floors refreshes the Undo / Redo buttons', sw.includes('_updateUndoRedoBtns()'));
const dup = lift(app, 'duplicateCurrentFloor') || '';
ok('Duplicate Floor snapshots the floor it overwrites', dup.includes('_pushUndoForFloor(target'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
