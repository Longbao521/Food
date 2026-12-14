const { test } = require('node:test');
const assert = require('node:assert/strict');
const { menu, areas, dishes, localStores, distance } = require('../.build/core/menu');
const {
  initial,
  parse,
  blank,
  rank,
  draw,
  spinAngle,
  buildPlan,
  defaults,
  targets,
  dateKey,
  report,
} = require('../.build/core/engine');
test('201 dishes use stable unique keys, real image paths and demo stores', () => {
  assert.equal(menu.length, 201);
  assert.equal(new Set(menu.map((d) => d.name)).size, 201);
  for (const d of menu) {
    assert.equal(dishes[d.id], d);
    assert.ok(require('node:fs').existsSync('mini' + d.img));
  }
  for (const a of areas) {
    const stores = localStores(a);
    assert.ok(stores.every((s) => !s.verified));
    assert.equal(distance(a, stores[0]), 580);
  }
});
test('Chinese requirements, strict constraints, soft misses and exclusions', () => {
  const s = initial(),
    f = parse('预算 50 元，1 公里内少油火锅，不吃牛肉');
  assert.equal(f.avoid, '牛肉');
  assert.equal(f.radius, 1000);
  assert.equal(f.budget, 50);
  const options = rank(s, { ...f, hardBudget: true, hardRadius: true, hardWant: true }, 1, areas[0]);
  assert.ok(options.length);
  assert.ok(
    options.every(
      (d) =>
        d.kind === '火锅' &&
        d.tags.includes('低油') &&
        d.price <= 50 &&
        d.meters <= 1000 &&
        !d.info.includes('牛肉'),
    ),
  );
  assert.equal(rank(s, { ...f, budget: 1, hardBudget: true }, 1, areas[0]).length, 0);
  assert.match(rank(s, { ...f, budget: 1 }, 1, areas[0])[0].reason, /超预算/);
  assert.equal(parse('500米内，不吃辣').radius, 500);
});
test('recognizes non-literal ingredients and distinguishes 鱼香 from fish', () => {
  const s = { ...initial(), avoid: '不吃鱼 忌牛肉' };
  const choices = rank(s, blank(), 1, areas[0]);
  assert.ok(!choices.some((x) => x.name === '番茄牛腩饭' || x.name === '清蒸鲈鱼饭'));
  assert.ok(choices.some((x) => x.name === '鱼香肉丝饭'));
});
test('weighted random, uniform boundaries, and wheel pointer alignment', () => {
  assert.equal(draw([1, 2, 3], false, 0), 0);
  assert.equal(draw([1, 2, 3], false, 0.999), 2);
  assert.equal(draw([100, 1], true, 0.7), 0);
  let angle = 0;
  for (let n = 1; n <= 8; n++)
    for (let i = 0; i < n; i++) {
      const next = spinAngle(angle, n, i);
      assert.ok(next - angle >= 1439.999);
      assert.ok(
        Math.abs(
          (next + ((i + 0.5) * 360) / n) / 360 - Math.round((next + ((i + 0.5) * 360) / n) / 360),
        ) < 1e-8,
      );
      angle = next;
    }
});
test('two-week local calendar crosses year and preserves overlapping rows', () => {
  const s = { ...initial(), avoid: '花生' },
    cfg = { ...defaults(), start: '2026-12-28', days: 14, week: [1, 2], weekend: [1], goal: 1 };
  const plan = buildPlan(s, cfg);
  assert.equal(plan.length, 24);
  assert.equal(plan.at(-1).date, '2027-01-10');
  assert.ok(plan.every((e) => !dishes[e.id].info.includes('花生')));
  assert.equal(plan.filter((e) => e.free).length, 2);
  const next = buildPlan(s, { ...cfg, start: dateKey(1, cfg.start) }, plan);
  assert.deepEqual(next.slice(0, -2), plan.slice(2));
});
test('weekly stats count consumed food only and respect calendar boundaries', () => {
  const s = initial();
  s.logs = [
    { date: '2026-12-14', id: 0, paid: 28 },
    { date: '2026-12-12', id: 1, paid: 22 },
    { date: '2026-12-13', id: 2, paid: 30, skip: true },
    { date: '2026-12-07', id: 3, paid: 50 },
  ];
  const r = report(s, '2026-12-14');
  assert.equal(r.days, 2);
  assert.equal(r.kcal, 560);
  assert.equal(r.cost, 50);
  assert.equal(targets({ ...defaults(), mode: 2, kcal: 2300 }).kcal, 2300);
});
