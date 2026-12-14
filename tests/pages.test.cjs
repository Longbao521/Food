const { test } = require('node:test'),
  assert = require('node:assert/strict');
const { load, evt, wxss } = require('./harness.cjs');
const { dateKey } = require('../.build/core/engine');
const { dishes } = require('../.build/core/menu');
const e = evt;
test('native template and style compiler, asset and handler coverage', () => {
  assert.match(wxss, /wheelbox/);
  const { page: p, render } = load();
  function walk(n) {
    if (!n.tag) return;
    for (const [key, v] of Object.entries(n.attr || {})) {
      if (key.startsWith('bind') || key.startsWith('catch'))
        assert.equal(typeof p[v], 'function', key + ' -> ' + v);
      if (key === 'src') assert.ok(require('node:fs').existsSync('mini' + v), v);
    }
    n.children.forEach(walk);
  }
  for (let i = 0; i < 4; i++) {
    p.navigate(i);
    walk(render());
  }
  p.config();
  walk(render());
  p.generate();
  p.navigate(2);
  walk(render());
  p.take();
  walk(render());
  for (const k of [
    'intro',
    'prefs',
    'place',
    'filter',
    'settings',
    'weight',
    'saved',
    'blocked',
    'logs',
    'edit',
    'random',
    'box',
  ]) {
    p.open(e(0, k));
    walk(render());
  }
});
test('onboarding, filters, alternate, undo, save, eat, persist, skip', () => {
  const { page: p, read, notices } = load({});
  assert.equal(p.data.sheet, 'intro');
  p.prefSave(e(0, 'skip'));
  p.meal(e(1));
  p.location(e(-1));
  assert.match(notices.at(-1), /手动/);
  p.open(e(0, 'filter'));
  p.input(e(0, 0, 'draft.text', '1公里内 55元 火锅'));
  p.parseInput();
  p.flip(e(0, false, 'draft.hardWant'));
  p.apply();
  assert.ok(p.data.items.length > 1 && p.data.pool.every((x) => x.group === 3));
  const x = p.data.rec.id;
  p.next();
  assert.notEqual(p.data.rec.id, x);
  p.undo();
  assert.equal(p.data.rec.id, x);
  p.favorite();
  assert.deepEqual(read().favs, [x]);
  p.take();
  assert.equal(read().logs.length, 0);
  p.logMeal(e());
  assert.equal(read().logs[0].id, x);
  const reload = load(read()).page;
  assert.equal(reload.data.stats.count, 1);
  reload.setData({ slot: 1 });
  reload.logMeal(e(x, 'skip'));
  assert.equal(reload.data.stats.count, 0);
});
test('plan changes, swaps, re-filter when a user adds exclusions', () => {
  const { page: p } = load();
  p.config();
  p.data.cfg.days = 14;
  p.generate();
  assert.equal(p.data.s.plan.length, 42);
  const ids = p.data.s.plan.map((x) => x.id);
  p.planAction(e(1));
  p.swap();
  p.day(e(0, dateKey(1)));
  p.planAction(e(2));
  assert.equal(p.data.s.plan[5].id, ids[1]);
  assert.equal(p.data.s.plan[1].id, ids[5]);
  p.planAction(e(2));
  p.replace(e(0, 'random'));
  assert.equal(p.data.tab, 1);
  p.setData({ winner: p.data.pool[0] });
  p.useWinner();
  assert.equal(p.data.tab, 2);
  assert.notEqual(p.data.s.plan[5].id, ids[1]);
  const name = dishes[p.data.s.plan[0].id].name;
  p.open(e(0, 'prefs'));
  p.data.prefs.avoid = name;
  p.prefSave(e());
  assert.ok(!p.data.s.plan.some((row) => dishes[row.id].name === name));
  p.pause();
  assert.equal(p.data.planIndex, -1);
  p.pause();
  assert.equal(p.data.s.paused, false);
});
test('single-device wheel, exclusions, restoration, elimination, blind box', async () => {
  const { page: p } = load({ intro: true, reduce: true });
  p.navigate(1);
  p.multiplayer(e(1));
  p.switchMode(e(3));
  for (const name of ['甲', '乙', '丙']) {
    p.setData({ addText: name });
    p.addChoice();
  }
  p.close();
  const wait = () => new Promise((r) => setTimeout(r, 70));
  p.spin(e(0, '转盘'));
  await wait();
  const first = p.data.winner.label;
  p.redraw();
  await wait();
  assert.notEqual(p.data.winner.label, first);
  p.restore();
  p.setData({ eliminating: true });
  p.spin();
  await wait();
  assert.equal(p.data.pool.length, 2);
  p.spin();
  await wait();
  assert.equal(p.data.pool.length, 1);
  p.restore();
  p.spin(e(0, '盲盒'));
  assert.equal(p.data.sheet, 'box');
  await wait();
  assert.equal(p.data.sheet, 'result');
  p.onUnload();
});

test('two people share one device, answer is hidden until second selection', () => {
  const { page: p, render } = load();
  p.navigate(1);
  p.multiplayer(e(1));
  p.close();
  p.startMatch();
  p.matchPick(e(1));
  assert.equal(p.data.matchStep, 2);
  assert.match(JSON.stringify(render()), /轮到我了/);
  p.select(e(0, 3, 'matchStep'));
  p.matchPick(e(2));
  assert.equal(p.data.pool.length, 2);
  p.close();
  p.restore();
  p.startMatch();
  p.matchPick(e(0));
  p.select(e(0, 3, 'matchStep'));
  p.matchPick(e(0));
  assert.equal(p.data.winner.label, p.data.pool[0].label);
});
test('strict filters never create duplicate map markers or empty wheel winners', () => {
  const { page: p, notices } = load();
  p.setData({ draft: { ...p.data.draft, want: '火锅', hardWant: true } });
  p.apply();
  assert.equal(p.data.markers.length, 1);
  p.setData({ draft: { ...p.data.draft, radius: 1, hardRadius: true } });
  p.apply();
  assert.equal(p.data.rec, null);
  p.navigate(1);
  p.spin();
  assert.equal(p.data.pool.length, 0);
  assert.equal(p.data.winner, null);
  assert.match(notices.at(-1), /编辑/);
});
test('rolling week remains valid on restart and does not erase completed meals', () => {
  const { page: p } = load();
  p.config();
  p.data.cfg.rolling = true;
  p.generate();
  const start = dateKey(-1);
  p.save({ cfg: { ...p.data.s.cfg, start } });
  p.refresh();
  assert.equal(p.data.s.cfg.start, dateKey());
  assert.equal(p.data.s.plan.length, 21);
  p.planAction(e(1));
  p.logMeal(e());
  const old = p.data.s.plan.find((d) => d.date === dateKey() && d.slot === 1);
  p.save({ avoid: dishes[old.id].name });
  assert.ok(p.data.s.plan.some((d) => d.id === old.id && d.date === old.date && d.slot === old.slot));
});
