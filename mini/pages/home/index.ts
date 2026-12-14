import { areas, Point, Item, localStores, dishes } from '../../core/menu';
import {
  initial,
  State,
  blank,
  parse,
  rank,
  draw,
  spinAngle,
  goals,
  meals,
  report,
  buildPlan,
  dateKey,
  currentMeal,
  targets,
  Config,
  Entry,
} from '../../core/engine';

const key = 'fandian.v1';
type Event = WechatMiniprogram.CustomEvent;
type Choice = { label: string; id: number; score: number; group: number };
const idx = (e: Event) => Number(e.currentTarget.dataset.i);
const val = (e: Event) => e.currentTarget.dataset.v;
const toast = (title: string) => wx.showToast({ title, icon: 'none' });
const today = () => dateKey();
const nowSlot = () => currentMeal();
const history: number[] = [];
let gps: Point | undefined;
let timeSlot = nowSlot();
let gestureTimer: ReturnType<typeof setTimeout> | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let audio: WechatMiniprogram.InnerAudioContext | undefined;
const toChoice = (d: Item): Choice => ({ label: d.name, score: d.score, id: d.id, group: d.group });
function diversify(items: Item[], n: number) {
  const set = new Set<number>(),
    result: Item[] = [];
  for (const d of items)
    if (!set.has(d.group) && result.length < n) {
      result.push(d);
      set.add(d.group);
    }
  return result.concat(items.filter((d) => !result.includes(d))).slice(0, n);
}
const tabs = ['今天', '玩一玩', '计划', '我的'];
const empty = initial();
const bottomNames = ['soup', 'ship-wheel', 'calendar-days', 'user-round'];
const modes = ['菜品', '商家', '品类', '自定义'];
const settingNames = ['深色模式', '转盘音效', '振动反馈', '减少动效'];
const switches = ['dark', 'sound', 'buzz', 'reduce'] as const;
const numFields = ['height', 'weight', 'age', 'target', 'kcal', 'protein', 'carb', 'fat'] as const;
const formLabels = [
  '身高 cm',
  '体重 kg',
  '年龄',
  '目标体重 kg',
  '热量 kcal',
  '蛋白质 g',
  '碳水 g',
  '脂肪 g',
];
function wheelLayout(pool: Choice[]) {
  const step = 360 / pool.length;
  const colors = [
    '#ffedb6',
    '#e0ef9e',
    '#ffdeb5',
    '#fff0c2',
    '#f3f7ae',
    '#ffe1be',
    '#d9ecd1',
    '#fce2bb',
  ];
  const gradient = pool
    .map(
      (x, i) =>
        colors[i] +
        ' ' +
        i * step +
        'deg ' +
        ((i + 1) * step - 0.45) +
        'deg,#fff7dd ' +
        ((i + 1) * step - 0.45) +
        'deg ' +
        (i + 1) * step +
        'deg',
    )
    .join(',');
  return {
    gradient: pool.length ? 'conic-gradient(' + gradient + ')' : '#fff4db',
    pool,
    sectors: pool.map((x, i) => {
      const angle = ((i + 0.5) * step * Math.PI) / 180;
      return { ...x, x: 50 + Math.sin(angle) * 33, y: 50 - Math.cos(angle) * 33 };
    }),
  };
}
const initData = {
  status: 24,
  nav: 44,
  tab: 0,
  tabs,
  bottomNames,
  areas,
  meals,
  goals,
  s: empty,
  slot: 1,
  date: today(),
  point: areas[0] as Point,
  loc: '滨江',
  sheet: '',
  back: '',
  draft: blank(),
  filter: blank(),
  display: 0,
  rec: null as Item | null,
  items: [] as Item[],
  more: [] as Item[],
  markers: [] as object[],
  catalog: [] as Item[],
  fav: false,
  undoable: false,
  chosen: -1,
  progress: [] as number[],
  planIndex: -1,
  dayNum: 0,
  dots: [] as boolean[],
  dateList: [] as { date: string; name: string }[],
  daily: [] as (Entry & { name: string; img: string; done: string; place: string })[],
  focus: today(),
  editSlot: -1,
  editDate: '',
  swapFrom: '',
  query: '',
  options: [] as Item[],
  actual: false,
  detail: null as Item | null,
  paid: '',
  eating: '堂食',
  modes,
  mode: 0,
  preset: [] as Choice[],
  smart: true,
  multi: false,
  addText: '',
  ...wheelLayout([]),
  angle: 0,
  spinning: false,
  eliminating: false,
  kind: '',
  winner: null as Choice | null,
  bulbs: Array.from({ length: 16 }, (_, i) => i * 22.5),
  cfg: empty.cfg,
  periods: [3, 7, 14, 21, 30],
  styles: ['轻量', '进阶', '专业'],
  activities: ['久坐', '轻度', '中度', '高强度'],
  sexes: ['女', '男'],
  formLabels,
  numFields,
  daysOn: [] as boolean[],
  endsOn: [] as boolean[],
  stats: report(empty),
  target: targets(empty.cfg),
  settingNames,
  switches,
  prefs: empty,
  weight: '',
  logs: [] as object[],
  saved: [] as object[],
  blocked: [] as object[],
  matchStep: 0,
  matchFirst: -1,
  matchResult: '',
  touchX: 0,
  touchY: 0,
  prevTap: 0,
  notice: '菜品图片、价格和营养为示意或估算。用料以商家为准，过敏或有忌口请先向商家确认。',
};
Page({
  data: initData,
  onLoad() {
    const r = wx.getMenuButtonBoundingClientRect(),
      sys = wx.getWindowInfo(),
      status = sys.statusBarHeight || 20;
    timeSlot = nowSlot();
    const s: State = { ...initial(), ...wx.getStorageSync(key) };
    this.setData({
      s,
      status,
      nav: r?.height ? Math.max(40, 2 * (r.top - status) + r.height) : 44,
      slot: nowSlot(),
      prefs: { ...s },
      sheet: s.intro ? '' : 'intro',
    });
    this.theme();
    this.refresh();
  },
  onShow() {
    if (this.data.date !== today() || timeSlot !== nowSlot()) {
      timeSlot = nowSlot();
      this.setData({ focus: today(), slot: timeSlot, filter: blank() });
      if (this.data.sheet === 'intro') {
        this.refresh();
        return;
      }
      return this.rebuild();
    }
    this.refresh(this.data.rec?.id);
  },
  onUnload() {
    if (gestureTimer) clearTimeout(gestureTimer);
    if (timer) clearTimeout(timer);
    audio?.destroy();
    audio = undefined;
    gps = undefined;
    history.length = 0;
  },
  theme() {
    wx.setNavigationBarColor({
      frontColor: this.data.s.dark ? '#ffffff' : '#000000',
      backgroundColor: this.data.s.dark ? '#20211d' : '#fffefa',
    });
  },
  save(patch: Partial<State>) {
    const s = { ...this.data.s, ...patch };
    if (s.plan.length && (patch.avoid !== undefined || patch.hidden)) {
      s.plan = buildPlan(s, s.cfg, s.plan);
    }
    this.setData({ s });
    try {
      wx.setStorageSync(key, s);
    } catch {
      toast('设备空间不足，本次修改未保存');
    }
  },
  refresh(preferred?: number): void {
    const { s, slot, filter, focus } = this.data,
      date = today();
    if (!s.paused && s.cfg.rolling && s.plan.length && s.cfg.start < date) {
      const cfg = { ...s.cfg, start: date };
      this.save({ cfg, plan: buildPlan(s, cfg, s.plan) });
      return this.refresh(preferred);
    }
    const planIndex = s.paused ? -1 : s.plan.findIndex((x) => x.date === date && x.slot === slot);
    const row = s.plan[planIndex],
      cfg = s.cfg;
    const area = row ? cfg.places[slot] : s.area;
    const point = gps || areas[area],
      loc = gps ? '当前位置' : areas[area].name;
    const catalog = rank({ ...s, hidden: [], avoid: '' }, blank(), slot, point);
    const items = rank(
      s,
      { ...filter, budget: filter.budget || (row ? cfg.budgets[slot] : 0) },
      slot,
      point,
      row && !row.free ? cfg : undefined,
    );
    const pinned =
      preferred ?? (filter.want || filter.budget || filter.radius || filter.avoid ? -1 : row?.id);
    const rec = items.find((x) => x.id === pinned) || items[0] || null;
    const shown = items.filter((d, i) => items.findIndex((other) => other.group === d.group) === i),
      shops = localStores(point);
    const markers = shown.map((d) => ({
      id: d.group + 1,
      ...shops[d.group],
      width: 28,
      height: 28,
      iconPath: '/assets/map-pin-g.png',
      callout: { content: d.shop, display: 'ALWAYS', padding: 4, borderRadius: 6 },
    }));
    const dateList = s.plan.length
      ? Array.from({ length: cfg.days }, (_, i) => {
          const day = dateKey(i, cfg.start);
          return { date: day, name: day === date ? '今天' : day.slice(5) };
        })
      : [];
    const dayNum = dateList.findIndex((x) => x.date === date) + 1;
    const daily = s.plan
      .filter((e) => e.date === focus)
      .map((e) => {
        const log = s.logs.find((l) => l.date === e.date && l.slot === e.slot);
        return {
          ...e,
          ...{
            name: dishes[e.id].name,
            img: dishes[e.id].img,
            place: areas[cfg.places[e.slot]].name,
            done: log ? (log.skip ? '已跳过' : '已吃') : '',
          },
        };
      });
    const info = (id: number) => ({ id, name: dishes[id].name, img: dishes[id].img });
    this.setData({
      date,
      loc,
      point,
      planIndex,
      items,
      rec,
      catalog,
      dayNum,
      markers,
      more: diversify(
        items.filter((x) => x.id !== rec?.id),
        2,
      ),
      fav: !!rec && s.favs.includes(rec.id),
      undoable: history.length > 0,
      progress: dateList.map((_, i) => i),
      dots: meals.map((_, i) => s.logs.some((x) => x.slot === i && x.date === date && !x.skip)),
      dateList,
      daily,
      stats: report(s),
      target: targets(cfg),
      saved: s.favs.map(info),
      blocked: s.hidden.map(info),
      logs: s.logs.map((l) => ({ ...l, ...info(l.id) })),
    });
  },
  tapTab(e: Event) {
    this.navigate(idx(e));
  },
  navigate(tab: number) {
    if (this.data.spinning) return;
    if (this.data.tab === 1 && this.data.editDate) this.resetWheel();
    if (gestureTimer) clearTimeout(gestureTimer);
    this.setData({ tab, sheet: '', back: '', swapFrom: '', editDate: '', editSlot: -1, actual: false });
    if (tab === 1 && !this.data.pool.length) this.resetWheel();
    if (tab === 2 && !this.data.dateList.some((x) => x.date === this.data.focus)) {
      this.setData({ focus: this.data.dateList[0]?.date || today() });
    }
    this.refresh(this.data.rec?.id);
  },
  open(e: Event) {
    if (this.data.spinning) return;
    const sheet = val(e);
    this.setData({
      sheet,
      back: '',
      draft: { ...this.data.filter },
      prefs: { ...this.data.s },
      weight: '',
      addText: '',
    });
  },
  close() {
    if (this.data.tab === 1 && this.data.editDate) {
      this.setData({ sheet: '', back: '' });
      return;
    }
    const back = this.data.back;
    this.setData({
      sheet: back,
      back: '',
      ...(!back ? { editDate: '', editSlot: -1, actual: false } : {}),
    });
  },
  input(e: Event) {
    this.setData({ [e.currentTarget.dataset.k]: e.detail.value });
  },
  number(e: Event) {
    this.setData({ [e.currentTarget.dataset.k]: Number(e.detail.value) || 0 });
  },
  select(e: Event) {
    this.setData({ [e.currentTarget.dataset.k]: val(e) });
  },
  flip(e: Event) {
    this.setData({ [e.currentTarget.dataset.k]: !val(e) });
  },
  stop() {},
  meal(e: Event) {
    this.setData({ slot: idx(e), chosen: -1 });
    this.rebuild();
  },
  rebuild() {
    history.length = 0;
    this.setData({
      sheet: '',
      back: '',
      chosen: -1,
      editDate: '',
      editSlot: -1,
      swapFrom: '',
      actual: false,
    });
    this.refresh();
    this.resetWheel();
  },
  location(e: Event) {
    if (idx(e) < 0) {
      wx.getLocation({
        type: 'gcj02',
        success: (p) => {
          gps = { latitude: p.latitude, longitude: p.longitude };
          this.rebuild();
        },
        fail: () => toast('定位不可用，请手动选商圈'),
      });
    } else {
      gps = undefined;
      const cfg = { ...this.data.s.cfg, places: this.data.s.cfg.places.slice() };
      if (this.data.planIndex >= 0) cfg.places[this.data.slot] = idx(e);
      this.save({ area: idx(e), cfg });
      this.rebuild();
    }
  },
  parseInput() {
    this.setData({ draft: parse(this.data.draft.text) });
  },
  resetFilters() {
    this.setData({ draft: blank() });
  },
  apply() {
    this.setData({ filter: { ...this.data.draft }, display: 0 });
    this.rebuild();
  },
  changeDisplay(e: Event) {
    this.setData({ display: idx(e), sheet: '' });
  },
  pick(id: number) {
    const { rec, items } = this.data;
    if (rec && rec.id !== id) history.push(rec.id);
    this.setData({ chosen: -1, display: 0, sheet: '' });
    this.refresh(items.some((d) => d.id === id) ? id : undefined);
  },
  choose(e: Event) {
    this.pick(idx(e));
  },
  next() {
    const { items, rec } = this.data;
    if (items.length < 2) return toast('只有一道符合要求');
    const unseen = items.filter((d) => d.id !== rec?.id && !history.includes(d.id));
    const next =
      unseen.find((d) => d.group !== rec?.group) || unseen[0] || items.find((d) => d.id !== rec?.id)!;
    if (!unseen.length) history.length = 0;
    this.pick(next.id);
  },
  undo() {
    this.refresh(history.pop());
    this.setData({ chosen: -1 });
  },
  touch(e: WechatMiniprogram.TouchEvent) {
    const p = e.touches[0];
    this.setData({ touchX: p.clientX, touchY: p.clientY });
  },
  release(e: WechatMiniprogram.TouchEvent) {
    const p = e.changedTouches[0],
      x = p.clientX - this.data.touchX,
      y = p.clientY - this.data.touchY;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y))
      return x > 0 && history.length ? this.undo() : this.next();
    if (y < -50) return this.showDetail(this.data.rec!.id);
    if (Math.abs(y) + Math.abs(x) > 12) return;
    const now = Date.now();
    if (now - this.data.prevTap < 330) {
      if (gestureTimer) clearTimeout(gestureTimer);
      this.favorite();
      this.setData({ prevTap: 0 });
    } else {
      this.setData({ prevTap: now });
      gestureTimer = setTimeout(() => {
        if (this.data.rec && !this.data.sheet && this.data.tab === 0) this.showDetail(this.data.rec.id);
      }, 335);
    }
  },
  favorite() {
    const { s, rec } = this.data;
    if (!rec) return;
    const favs = s.favs.includes(rec.id) ? s.favs.filter((i) => i !== rec.id) : [rec.id, ...s.favs];
    this.save({ favs });
    this.refresh(rec.id);
    toast(favs.includes(rec.id) ? '已收藏' : '已取消收藏');
  },
  hideDish(e: Event) {
    const { s } = this.data,
      id = idx(e);
    this.save({ hidden: s.hidden.includes(id) ? s.hidden.filter((x) => x !== id) : [id, ...s.hidden] });
    this.rebuild();
  },
  details(e: Event) {
    this.showDetail(idx(e));
  },
  marker(e: Event) {
    const d = this.data.items.find((x) => x.group === e.detail.markerId - 1);
    if (d) this.showDetail(d.id);
  },
  showDetail(id: number, chosen = false) {
    const { s, editDate, editSlot } = this.data;
    const d = editDate
      ? rank({ ...s, hidden: [], avoid: '' }, blank(), editSlot, areas[s.cfg.places[editSlot]]).find(
          (x) => x.id === id,
        )
      : this.data.items.find((x) => x.id === id) || this.data.catalog.find((x) => x.id === id);
    if (!d) return;
    this.setData({
      detail: d,
      paid: String(d.price),
      sheet: 'detail',
      back: '',
      eating: '堂食',
      chosen: chosen ? id : this.data.chosen,
    });
  },
  take() {
    if (this.data.rec) this.showDetail(this.data.rec.id, true);
  },
  accept() {
    const { detail } = this.data;
    if (!detail) return;
    this.setData({ chosen: detail.id });
    toast('选好了，吃完后可打卡');
  },
  merchant() {
    const { detail, point, eating } = this.data;
    if (!detail) return;
    const shop = localStores(point)[detail.group];
    if (!shop.verified || (eating === '外卖' && !shop.delivery)) {
      wx.setClipboardData({ data: detail.name, success: () => toast('已复制菜名，请在平台搜索') });
    } else if (eating === '堂食') wx.openLocation(shop);
    else if (shop.delivery) wx.navigateToMiniProgram(shop.delivery);
  },
  logMeal(e: Event) {
    const { s, editDate, editSlot, detail, slot, paid, loc } = this.data,
      date = editDate || today(),
      m = editDate ? editSlot : slot,
      skip = val(e) === 'skip';
    if (date > today()) return toast('不能提前打卡');
    if (!skip && (!paid.trim() || !Number.isFinite(+paid) || +paid < 0)) return toast('请输入正确金额');
    const id = skip ? idx(e) : detail!.id;
    const logs = [
      {
        id,
        date,
        slot: m,
        paid: skip ? 0 : +paid,
        area: editDate ? areas[s.cfg.places[m]].name : loc,
        skip,
      },
      ...s.logs.filter((l) => l.date !== date || l.slot !== m),
    ];
    const plan = s.plan.map((p) => (!skip && date === p.date && m === p.slot ? { ...p, id } : p));
    this.save({ logs, plan });
    this.rebuild();
    toast(skip ? '本餐已跳过' : '已记录' + meals[m]);
  },
  removeLog(e: Event) {
    this.save({ logs: this.data.s.logs.filter((_, i) => i !== idx(e)) });
    this.refresh();
  },
  prefSave(e: Event) {
    const { liked, avoid, budget, repeat } = this.data.prefs;
    this.save(val(e) === 'skip' ? { intro: true } : { intro: true, liked, avoid, budget, repeat });
    this.rebuild();
  },
  toggle(e: Event) {
    this.save({ [switches[idx(e)]]: e.detail.value });
    this.theme();
  },
  weigh() {
    const { weight, s } = this.data;
    if (!(+weight > 0 && +weight < 600)) return toast('请填写体重');
    this.save({
      weights: [{ date: today(), value: +weight }, ...s.weights.filter((w) => w.date !== today())],
    });
    this.setData({ weight: '' });
  },
  clear() {
    wx.showModal({
      title: '清除所有本地记录？',
      content: '包括餐单、收藏、偏好和打卡，清除后无法恢复。',
      confirmText: '清除',
      success: (r) => {
        if (!r.confirm) return;
        gps = undefined;
        history.length = 0;
        wx.removeStorageSync(key);
        this.setData({
          ...initData,
          status: this.data.status,
          nav: this.data.nav,
          s: initial(),
          sheet: 'intro',
          slot: nowSlot(),
        });
        this.theme();
        this.refresh();
      },
    });
  },
  resetWheel(mode = 0) {
    const { items, rec } = this.data;
    const ordered = rec ? [rec, ...items.filter((d) => d.id !== rec.id)] : items;
    const preset =
      mode === 3
        ? []
        : diversify(ordered, 6).map((d) => ({ ...toChoice(d), label: [d.name, d.shop, d.kind][mode] }));
    const list =
      mode === 1 || mode === 2
        ? preset.filter((x, i) => preset.findIndex((y) => y.label === x.label) === i)
        : preset;
    this.setData({
      ...wheelLayout(list),
      angle: 0,
      preset: list,
      mode,
      eliminating: false,
      winner: null,
    });
  },
  switchMode(e: Event) {
    this.resetWheel(idx(e));
  },
  multiplayer(e: Event) {
    if (!this.data.spinning) this.setData({ multi: !!idx(e), sheet: idx(e) ? 'edit' : '' });
  },
  startMatch() {
    if (this.data.spinning) return;
    if (this.data.pool.length < 2) return toast('请先添加两个以上选项');
    this.setData({ matchStep: 1, matchFirst: -1, matchResult: '', sheet: 'match' });
  },
  matchPick(e: Event) {
    const { matchStep, matchFirst, pool } = this.data;
    if (matchStep === 1) return this.setData({ matchStep: 2, matchFirst: idx(e) });
    if (matchStep !== 3) return;
    const pair = [pool[matchFirst], pool[idx(e)]];
    const same = matchFirst === idx(e);
    this.setData({
      matchStep: 4,
      matchResult: same
        ? '心有灵犀！一起吃' + pair[0].label
        : pair[0].label + ' 和 ' + pair[1].label + '，转盘来决定！',
    });
    if (same) this.setData({ winner: pair[0] });
    else this.setData({ ...wheelLayout(pair), winner: null, angle: 0, eliminating: false });
  },
  addChoice() {
    const { pool, addText, items, catalog } = this.data;
    const label = addText.trim();
    if (!label || pool.some((x) => x.label === label)) return toast('请输入新选项');
    if (pool.length >= 8) return toast('最多八项，请先移除一项');
    const found = items.find((d) => d.name === label || d.shop === label || d.kind === label);
    if (!found && catalog.some((d) => d.name === label || d.shop === label || d.kind === label))
      return toast('与当前筛选冲突');
    const next = [
      ...pool,
      found ? { ...toChoice(found), label } : { label, id: -1, group: -1, score: items[0]?.score || 80 },
    ];
    this.setData({ ...wheelLayout(next), preset: next, angle: 0, addText: '' });
  },
  removeChoice(e: Event) {
    const next = this.data.pool.filter((_, i) => i !== idx(e));
    this.setData({ ...wheelLayout(next), preset: next, angle: 0 });
  },
  restore() {
    this.setData({ ...wheelLayout(this.data.preset), angle: 0, sheet: '', eliminating: false });
  },
  spin(e?: Event) {
    const { spinning, pool, angle, smart, s, eliminating } = this.data;
    if (spinning) return;
    if (!pool.length) return toast('先编辑候选项');
    const kind = e ? val(e) : '转盘',
      out = eliminating && kind !== '盲盒' && pool.length > 1;
    const i = draw(
      pool.map((x) => (out ? -x.score : x.score)),
      smart,
    );
    this.setData({
      kind,
      spinning: true,
      sheet: kind === '盲盒' ? 'box' : '',
      angle: kind === '盲盒' ? angle : spinAngle(angle, pool.length, i),
    });
    if (s.sound) {
      audio = audio || wx.createInnerAudioContext();
      audio.src = '/assets/bell.wav';
      audio.play();
    }
    timer = setTimeout(
      () => {
        if (s.buzz) wx.vibrateShort({ type: 'light' });
        const remain = pool.filter((_, j) => j !== i);
        if (out && remain.length > 1) {
          this.setData({ ...wheelLayout(remain), angle: 0, spinning: false });
          return toast('淘汰了' + pool[i].label);
        }
        this.setData({
          sheet: 'result',
          winner: out ? remain[0] : pool[i],
          spinning: false,
          ...(out ? { ...wheelLayout(remain), angle: 0 } : {}),
        });
      },
      s.reduce ? 40 : kind === '盲盒' ? 850 : 2740,
    );
  },
  redraw() {
    const next = this.data.pool.filter((x) => x.label !== this.data.winner?.label);
    if (!next.length) return this.restore();
    this.setData({ ...wheelLayout(next), sheet: '' }, () => this.spin());
  },
  useWinner() {
    const w = this.data.winner!;
    if (w.id < 0) {
      this.close();
      return toast('就选' + w.label);
    }
    if (this.data.editDate) {
      this.assign(w.id);
      this.navigate(2);
      return;
    }
    this.showDetail(w.id, true);
  },
  config() {
    const cfg = JSON.parse(JSON.stringify(this.data.s.cfg)) as Config;
    cfg.start = today();
    this.setData({
      sheet: 'config',
      cfg,
      daysOn: meals.map((_, i) => cfg.week.includes(i)),
      endsOn: meals.map((_, i) => cfg.weekend.includes(i)),
    });
  },
  generate() {
    const { cfg, daysOn, endsOn, s } = this.data;
    cfg.week = meals.map((_, i) => i).filter((i) => daysOn[i]);
    cfg.weekend = meals.map((_, i) => i).filter((i) => endsOn[i]);
    if (cfg.rolling) {
      cfg.days = 7;
      cfg.start = today();
    }
    if (!(cfg.days >= 1 && cfg.days <= 90 && Number.isInteger(cfg.days)))
      return toast('周期为 1 至 90 天');
    if (
      cfg.mode === 1 &&
      !(
        cfg.age >= 18 &&
        cfg.age <= 100 &&
        cfg.height >= 120 &&
        cfg.height < 240 &&
        cfg.weight >= 35 &&
        cfg.weight < 350 &&
        cfg.target >= 35 &&
        cfg.target < 350
      )
    )
      return toast('请检查成人身高、年龄和体重');
    if (cfg.mode === 2 && !(cfg.kcal && cfg.protein && cfg.fat && cfg.carb))
      return toast('请补全营养目标');
    if (cfg.goal === 8 && !cfg.custom.trim()) return toast('请填写目标关键词');
    const plan = buildPlan(s, cfg);
    if (!plan.length) return toast('未生成餐次，请检查选择和忌口');
    this.save({ plan, cfg, paused: false });
    this.setData({ focus: plan[0].date });
    this.rebuild();
  },
  pause() {
    this.save({ paused: !this.data.s.paused });
    this.rebuild();
  },
  day(e: Event) {
    this.setData({ focus: val(e) });
    this.refresh(this.data.rec?.id);
  },
  planAction(e: Event) {
    const { focus, s, swapFrom, daily } = this.data,
      slot = idx(e),
      row = daily.find((x) => x.slot === slot)!;
    const k = focus + '/' + slot;
    if (swapFrom) {
      const first = s.plan.find((x) => x.date + '/' + x.slot === swapFrom)!;
      if (
        !first ||
        s.logs.some(
          (l) =>
            (l.date === focus && l.slot === slot) || (l.date === first.date && l.slot === first.slot),
        )
      )
        return toast('该餐已有打卡记录');
      this.save({
        plan: s.plan.map((x) =>
          x === first ? { ...x, id: row.id } : x.date + '/' + x.slot === k ? { ...x, id: first.id } : x,
        ),
      });
      this.setData({ swapFrom: '' });
      this.rebuild();
      return toast('已调换');
    }
    this.setData({ editDate: focus, editSlot: slot });
    this.showDetail(row.id);
  },
  swap() {
    this.setData({ swapFrom: this.data.editDate + '/' + this.data.editSlot, editDate: '', sheet: '' });
  },
  replace(e: Event) {
    const { s, editSlot, detail } = this.data;
    const options = rank(s, blank(), editSlot, areas[s.cfg.places[editSlot]], s.cfg).filter(
      (d) => d.id !== detail?.id,
    );
    if (!options.length) return toast('没有其他符合的菜');
    const type = val(e);
    this.setData({ actual: type === 'actual', options, query: '', sheet: 'replace', back: 'detail' });
    if (type === 'random') {
      const preset = diversify(options, 6).map(toChoice);
      this.setData({
        sheet: '',
        back: '',
        angle: 0,
        mode: 0,
        tab: 1,
        multi: false,
        eliminating: false,
        preset,
        ...wheelLayout(preset),
      });
    }
  },
  search(e: Event) {
    const { s, editSlot, detail } = this.data;
    const query = e.detail.value;
    this.setData({
      query,
      options: rank(s, blank(), editSlot, areas[s.cfg.places[editSlot]], s.cfg).filter(
        (x) => x.id !== detail?.id && x.info.includes(query),
      ),
    });
  },
  assignTap(e: Event) {
    this.assign(idx(e));
  },
  assign(id: number) {
    const { editDate, editSlot, s, actual } = this.data;
    if (actual) return this.showDetail(id, true);
    this.save({
      plan: s.plan.map((e) => (e.date === editDate && e.slot === editSlot ? { ...e, id } : e)),
    });
    this.rebuild();
    toast('餐单已更新');
  },
});
