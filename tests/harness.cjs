const compiler = require('miniprogram-compiler');
const path = require('node:path');
const root = path.resolve(__dirname, '../mini');
global.window = {};
const wxml = new Function('global', compiler.wxmlToJs(root))({})('pages/home/index.wxml');
const wxss = compiler.wxssToJs(root);
let page;
const load = (saved = { intro: true }) => {
  const notices = [];
  global.wx = {
    getWindowInfo: () => ({ statusBarHeight: 44 }),
    getMenuButtonBoundingClientRect: () => ({ top: 50, height: 32 }),
    getStorageSync: () => structuredClone(saved),
    setStorageSync: (k, s) => {
      saved = structuredClone(s);
    },
    setNavigationBarColor() {},
    showToast: (opt) => notices.push(opt.title),
    vibrateShort() {},
    getLocation: ({ fail }) => fail(),
  };
  global.Page = (p) => {
    page = p;
  };
  const file = require.resolve('../.build/pages/home/index.js');
  delete require.cache[file];
  require(file);
  page.setData = function (patch, cb) {
    for (const [k, v] of Object.entries(patch)) {
      const bits = k.replace(/\[(\d+)\]/g, '.$1').split('.'),
        end = bits.pop();
      const obj = bits.reduce((o, x) => o[x], this.data);
      obj[end] = structuredClone(v);
    }
    if (cb) cb();
  };
  page.onLoad();
  page.onShow();
  return { page, notices, read: () => saved, render: () => wxml(page.data) };
};
const evt = (i = 0, v, k, value) => ({ currentTarget: { dataset: { i, v, k } }, detail: { value } });
module.exports = { load, evt, wxml, wxss };
