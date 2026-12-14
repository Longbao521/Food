import { areas, dishes, distance, localStores, menu, Item, Point } from './menu';
export const meals = ['早餐', '午餐', '晚餐', '加餐', '夜宵'];
export const goals = [
  '均衡饮食',
  '减脂',
  '增肌',
  '维持体重',
  '低油低脂',
  '高蛋白',
  '省钱',
  '美食探索',
  '自定义',
];
export const split = (s: string) =>
  s
    .trim()
    .split(/[\s、,，;；]+/)
    .filter(Boolean);
export function dateKey(offset = 0, base?: string) {
  const d = base ? new Date(base + 'T12:00:00') : new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function currentMeal(h = new Date().getHours()) {
  return h < 10 ? 0 : h < 15 ? 1 : h < 21 ? 2 : 4;
}
export const blank = () => ({
  text: '',
  want: '',
  avoid: '',
  budget: 0,
  radius: 0,
  hardBudget: false,
  hardRadius: false,
  hardWant: false,
});
export type Filter = ReturnType<typeof blank>;
export function parse(text: string): Filter {
  const f = { ...blank(), text };
  const money = text.match(/(\d+)\s*(?:元|块|¥)/) || text.match(/(?:预算|人均|¥)\s*(\d+)/);
  const dist = text.match(/([\d.]+)\s*(公里|千米|km|米|m)/i);
  f.budget = money ? Number(money[1]) : 0;
  f.radius = dist
    ? Math.round(Number(dist[1]) * (/^(米|m)$/i.test(dist[2]) ? 1 : 1000))
    : /近|不远/.test(text)
      ? 1000
      : 0;
  const normalized = text
    .replace(/少油/g, '低油')
    .replace(/不辣|不要辣|不吃辣|免辣/g, '不吃辣')
    .replace(/不想吃/g, '不吃');
  const dict = [
    '火锅',
    '轻食',
    '高蛋白',
    '健康',
    '低油',
    '清淡',
    '素食',
    '辣',
    '牛肉',
    '猪肉',
    '羊肉',
    '鸡肉',
    '鱼',
    '虾',
    '海鲜',
    '日料',
    '饺子',
    '寿司',
    '米饭',
    '面',
    '粥',
    '鸡蛋',
    '豆腐',
    '花生',
    '香菜',
    '牛奶',
    '番茄',
    '沙拉',
    '小笼包',
    '青椒',
    '菌菇',
  ];
  const exact = menu.find((d) => normalized.includes(d.name));
  const remainder = exact ? normalized.replace(exact.name, '') : normalized;
  const words = [...(exact ? [exact.name] : []), ...dict.filter((w) => remainder.includes(w))];
  const no = words.filter(
    (w) =>
      ['不吃', '不要', '忌', '过敏', '不爱', '不喜欢', '不想要'].some((t) =>
        normalized.includes(t + w),
      ) || normalized.includes(w + '过敏'),
  );
  f.want = words.filter((w) => !no.includes(w)).join(' ');
  f.avoid = no.join(' ');
  if (!words.length && /^[\u4e00-\u9fa5]{1,6}$/.test(text) && !f.radius)
    f.want = text.replace(/^想吃/, '');
  return f;
}
export type Log = { date: string; slot: number; id: number; paid: number; area: string; skip: boolean };
export type Entry = { date: string; slot: number; id: number; free: boolean };
export const defaults = () => ({
  goal: 0,
  days: 7,
  start: dateKey(),
  rolling: false,
  week: [0, 1, 2],
  weekend: [0, 1, 2],
  budgets: [15, 35, 40, 16, 20],
  places: [0, 0, 0, 0, 0],
  free: 1,
  balance: 60,
  custom: '',
  mode: 0,
  kcal: 2000,
  protein: 100,
  carb: 250,
  fat: 65,
  height: 170,
  weight: 65,
  age: 28,
  target: 65,
  sex: 0,
  activity: 1,
});
export type Config = ReturnType<typeof defaults>;
export function initial() {
  return {
    intro: false,
    liked: '',
    avoid: '',
    budget: 35,
    repeat: 3,
    favs: [] as number[],
    hidden: [] as number[],
    logs: [] as Log[],
    weights: [] as { date: string; value: number }[],
    plan: [] as Entry[],
    cfg: defaults(),
    paused: false,
    area: 0,
    dark: false,
    sound: false,
    buzz: true,
    reduce: false,
  };
}
export type State = ReturnType<typeof initial>;
export function targets(c: Config) {
  if (c.mode === 2) return { kcal: c.kcal, protein: c.protein, carb: c.carb, fat: c.fat };
  if (!c.mode) return { kcal: 0, protein: 0, carb: 0, fat: 0 };
  const base =
    (10 * c.weight + 6.25 * c.height - 5 * c.age + (c.sex ? 5 : -161)) *
    [1.2, 1.375, 1.55, 1.725][c.activity];
  const kcal = Math.round(base + Math.sign(c.target - c.weight) * 200);
  return {
    kcal,
    protein: Math.round((kcal * 0.22) / 4),
    carb: Math.round((kcal * 0.5) / 4),
    fat: Math.round((kcal * 0.28) / 9),
  };
}
function excluded(info: string, word: string) {
  const term = word.replace(/^(?:不吃|忌口|忌|不要|不喜欢)/, '');
  const ingredients = term === '鱼' ? info.replace(/鱼香/g, '') : info;
  return !!term && ingredients.includes(term);
}
export function rank(
  s: State,
  f: Filter,
  slot: number,
  point: Point,
  c?: Config,
  recent: number[] = [],
  day = dateKey(),
): Item[] {
  const stores = localStores(point),
    meters = stores.map((a) => distance(a, point)),
    wants = split(f.want),
    avoid = split(s.avoid + ' ' + f.avoid),
    like = split(s.liked);
  const place = areas.find((a) => distance(a, point) < 3000)?.name;
  const history = s.logs.filter((l) => !l.skip && l.date <= day).slice(0, 60),
    cutoff = dateKey(-s.repeat, day);
  const budget = f.budget || c?.budgets[slot] || s.budget;
  const nutrition = c && targets(c),
    share = [0.23, 0.36, 0.31, 0.06, 0.04][slot];
  const out: Item[] = [];
  for (const d of menu) {
    if (s.hidden.includes(d.id) || avoid.some((w) => excluded(d.info, w))) continue;
    const miss = wants.filter((w) => !d.info.includes(w)),
      m = meters[d.group],
      over = budget > 0 && d.price > budget,
      far = f.radius > 0 && m > f.radius;
    if ((miss.length && f.hardWant) || (over && f.hardBudget) || (far && f.hardRadius)) continue;
    const breakfast = d.tags.includes('早餐');
    let score = 80 - Math.min(24, m / 130) - miss.length * 50 - (far ? 30 : 0) - (over ? 24 : 0);
    score +=
      slot === 0
        ? breakfast
          ? 45
          : -24
        : slot >= 3
          ? [1, 9, 10, 11].includes(d.group)
            ? 35
            : -20
          : breakfast
            ? -28
            : 0;
    score += d.id === 0 && slot === 1 ? 10 : 0;
    const preference =
      (s.favs.includes(d.id) ? 22 : 0) + like.filter((w) => d.info.includes(w)).length * 18;
    score += preference;
    for (const l of history) {
      if (l.date >= cutoff && s.repeat > 0)
        score -= l.id === d.id ? 55 : dishes[l.id].group === d.group ? 8 : 0;
      else if (l.id === d.id) score += 2 + (l.slot === slot ? 2 : 0) + (l.area === place ? 2 : 0);
    }
    if (c) {
      const health = [
        d.tags.includes('健康') ? 15 : 0,
        d.protein * 0.65 - d.kcal / 28,
        d.protein * 0.9 + d.kcal / 70,
        -Math.abs(d.kcal - 520) / 12,
        -d.fat * 1.6,
        d.protein * 1.3,
        -d.price * 1.4,
        history.some((l) => l.id === d.id) ? -48 : 0,
        split(c.custom).some((w) => d.info.includes(w)) ? 38 : 0,
      ][c.goal];
      score += (health * c.balance) / 50 + (preference * (50 - c.balance)) / 100;
      if (nutrition?.kcal)
        score -=
          Math.abs(nutrition.kcal * share - d.kcal) / 16 +
          Math.abs(nutrition.protein * share - d.protein) * 0.6 +
          Math.abs(nutrition.carb * share - d.carb) * 0.23 +
          Math.abs(nutrition.fat * share - d.fat) * 0.45;
    }
    if (recent.includes(d.id)) score -= 65;
    if (recent.slice(-5).some((id) => dishes[id]?.group === d.group)) score -= 20;
    const reasons = [
      over ? '超预算 ¥' + (d.price - budget) : '',
      far ? '超出距离' : '',
      miss.length ? '未匹配 ' + miss.join('、') : '',
    ].filter(Boolean);
    out.push({
      ...d,
      meters: m,
      score,
      reason:
        reasons.join(' · ') ||
        (wants.length
          ? '符合本次口味'
          : preference
            ? '符合常用偏好'
            : m < 1000
              ? '附近可选'
              : '按餐次推荐'),
    });
  }
  return out.sort((a, b) => b.score - a.score || a.id - b.id);
}
export function draw(scores: number[], smart: boolean, r = Math.random()) {
  if (!scores.length) throw Error('没有候选');
  const max = Math.max(...scores);
  const weights = scores.map((n) => (smart ? Math.exp(Math.max(-4, (n - max) / 20)) : 1));
  let v = weights.reduce((a, b) => a + b) * r;
  const i = weights.findIndex((w) => (v -= w) < 0);
  return i < 0 ? scores.length - 1 : i;
}
export function spinAngle(angle: number, count: number, i: number) {
  const target = 360 - ((i + 0.5) * 360) / count;
  return angle + 4 * 360 + ((target - (angle % 360) + 360) % 360);
}
export function buildPlan(s: State, c: Config, previous: Entry[] = []) {
  const rows: Entry[] = [],
    recent: number[] = [];
  for (let n = 0; n < c.days; n++) {
    const date = dateKey(n, c.start),
      weekday = new Date(date + 'T12:00:00').getDay();
    const slots = [0, 6].includes(weekday) ? c.weekend : c.week;
    for (const slot of slots.slice().sort()) {
      const prev = previous.find((e) => e.date === date && e.slot === slot);
      const free = n % 7 >= 7 - c.free && slot === slots.slice().sort().pop();
      const options = rank(
        s,
        { ...blank(), budget: c.budgets[slot] },
        slot,
        areas[c.places[slot]],
        free ? undefined : c,
        recent.slice(-Math.max(3, s.repeat * slots.length)),
        date,
      );
      const recorded = s.logs.some((l) => l.date === date && l.slot === slot);
      const keep =
        prev && (recorded || date < dateKey() || options.some((o) => o.id === prev.id))
          ? prev
          : undefined;
      if (keep) {
        rows.push(keep);
        recent.push(keep.id);
        continue;
      }
      if (!options.length) continue;
      const top = options.slice(0, free || c.goal === 7 ? 12 : 5);
      const id =
        top[
          draw(
            top.map((d) => d.score),
            true,
          )
        ].id;
      recent.push(id);
      rows.push({ date, slot, id, free });
    }
  }
  return rows;
}
export function report(s: State, date = dateKey()) {
  const week = s.logs.filter((l) => !l.skip && l.date >= dateKey(-6, date) && l.date <= date);
  const today = week.filter((l) => l.date === date);
  const sum = (ls: Log[], key: 'kcal' | 'protein' | 'fat' | 'carb') =>
    ls.reduce((n, l) => n + dishes[l.id][key], 0);
  return {
    days: new Set(week.map((l) => l.date)).size,
    count: week.length,
    kinds: new Set(week.map((l) => l.id)).size,
    cost: Math.round(week.reduce((x, l) => x + l.paid, 0) * 100) / 100,
    avg: week.length ? Math.round(sum(week, 'kcal') / week.length) : 0,
    kcal: sum(today, 'kcal'),
    protein: sum(today, 'protein'),
    fat: sum(today, 'fat'),
    carb: sum(today, 'carb'),
  };
}
