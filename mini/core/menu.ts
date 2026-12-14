export const areas = [
  { name: '滨江', latitude: 30.207, longitude: 120.211 },
  { name: '西湖', latitude: 30.259, longitude: 120.151 },
  { name: '拱墅', latitude: 30.318, longitude: 120.151 },
  { name: '上城', latitude: 30.242, longitude: 120.202 },
];
export type Point = { latitude: number; longitude: number };
export type Store = Point & {
  name: string;
  verified: boolean;
  delivery?: { appId: string; path: string };
};
export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const x = (a.longitude - b.longitude) * Math.cos(((a.latitude + b.latitude) * rad) / 2);
  return Math.round(6371000 * rad * Math.hypot(x, a.latitude - b.latitude));
}
// 菜系、店名、参考价、千卡、蛋白质、脂肪、常见搭配、家庭烹饪提示、可选菜品
const groups: [string, string, number, number, number, number, string, string, string][] = [
  [
    '盖饭',
    '小满食堂',
    28,
    560,
    32,
    18,
    '牛肉 米饭',
    '肉类充分炖熟，加番茄收汁，搭配小半碗米饭。',
    '番茄牛腩饭 土豆牛肉饭 黑椒牛柳饭 金针菇肥牛饭 咖喱牛腩饭 洋葱牛肉饭 韩式肥牛拌饭 日式牛丼饭 菌菇牛肉饭 酸汤肥牛饭 青椒牛肉饭 滑蛋牛肉饭 芹菜牛肉饭',
  ],
  [
    '饺子',
    '禾记水饺',
    19,
    490,
    19,
    16,
    '面粉',
    '包好后沸水下锅，煮至馅料熟透，配蔬菜。',
    '白菜猪肉饺 玉米鲜肉饺 韭菜鸡蛋饺 芹菜牛肉饺 香菇青菜饺 虾仁蒸饺 三鲜水饺 鲅鱼水饺 荠菜猪肉饺 番茄鸡蛋饺 羊肉胡萝卜饺 锅贴煎饺',
  ],
  [
    '日料',
    '海苔与米',
    32,
    450,
    21,
    12,
    '海苔 米饭',
    '熟米饭放温，铺海苔和熟食馅料后卷紧切片。',
    '三文鱼寿司 鳗鱼饭团 玉子寿司 熟虾寿司 金枪鱼饭团 牛油果寿司 蟹柳紫菜包饭 鸡肉饭团 甜虾手卷 黄瓜细卷 三文鱼手卷 照烧鸡肉寿司',
  ],
  [
    '火锅',
    '一人一锅',
    46,
    710,
    36,
    34,
    '菌菇 蔬菜',
    '清汤煮沸后先下耐煮蔬菜，生熟分开，肉类彻底煮熟。',
    '鸳鸯牛肉锅 番茄肥牛锅 菌汤鸡肉锅 潮汕牛肉火锅 川味麻辣锅 羊肉涮锅 韩式部队锅 酸菜白肉锅 寿喜烧 藤椒鱼锅 椰子鸡火锅 清汤豆腐锅 冬阴功海鲜锅 番茄蔬菜锅',
  ],
  [
    '鸡肉饭',
    '小院烧味',
    25,
    590,
    36,
    20,
    '鸡肉 米饭',
    '鸡肉去皮煎至熟透，少量酱汁收干，配菜和米饭。',
    '照烧鸡腿饭 海南鸡饭 香菇滑鸡饭 黄焖鸡米饭 宫保鸡丁饭 咖喱鸡肉饭 盐焗鸡饭 烤鸡胸糙米饭 柠檬鸡腿饭 藤椒鸡饭 辣子鸡饭 葱油鸡饭 黑椒鸡排饭',
  ],
  [
    '汤面',
    '桥头面馆',
    23,
    510,
    24,
    14,
    '面粉',
    '先做汤底，把配料煮熟，面条另煮后合碗。',
    '鲜虾面 番茄鸡蛋面 雪菜肉丝面 片儿川 虾爆鳝面 清汤牛肉面 榨菜肉丝面 阳春面 菌菇鸡汤面 鱼丸汤面 酸菜牛肉面 红烧排骨面 海鲜乌冬面',
  ],
  [
    '轻食',
    '微风沙拉',
    29,
    380,
    31,
    14,
    '生菜 番茄',
    '蔬菜洗净，肉蛋全熟后切片，搭配粗粮，酱汁另放。',
    '鸡胸鸡蛋沙拉 虾仁藜麦沙拉 烤牛肉沙拉 鸡肉糙米碗 牛油果金枪鱼沙拉 煎蛋豆腐沙拉 三文鱼能量碗 香草鸡胸轻食 鹰嘴豆沙拉 南瓜鸡胸沙拉 烤虾玉米碗 烟熏鸭胸沙拉 鸡蛋紫薯沙拉',
  ],
  [
    '鱼鲜',
    '江畔小馆',
    34,
    490,
    35,
    16,
    '鱼 米饭',
    '鱼片加姜葱蒸至全熟，搭配时蔬和杂粮饭。',
    '香煎鱼排饭 清蒸鲈鱼饭 烤三文鱼饭 葱油鳕鱼饭 番茄鱼饭 柠檬龙利鱼饭 照烧青花鱼饭 酸菜鱼饭 金汤鱼片饭 豆豉鲮鱼饭 清蒸黄鱼饭 蒜香巴沙鱼饭',
  ],
  [
    '包点',
    '晨光包铺',
    12,
    370,
    14,
    11,
    '面粉',
    '馅料包入面皮后蒸熟，搭配无糖豆浆。',
    '鲜肉小笼包 香菇菜包 奶黄包 酱肉包 豆沙包 葱油花卷 糯米烧卖 梅干菜肉包 红糖馒头 三丁包 牛肉生煎包 虾仁小笼包',
  ],
  [
    '粥品',
    '山禾粥铺',
    10,
    240,
    9,
    5,
    '大米',
    '米洗净加水煮软，加入食材后继续煮至全熟。',
    '香葱白粥 皮蛋瘦肉粥 南瓜小米粥 红豆粥 山药鸡丝粥 鲜虾粥 香菇青菜粥 牛肉粥 黑米粥 杂粮粥 玉米粥 红枣燕麦粥 鱼片粥',
  ],
  [
    '三明治',
    '麦田早餐',
    17,
    380,
    19,
    15,
    '面包 小麦',
    '面包烤香，夹入熟食和新鲜蔬菜。',
    '鸡蛋三明治 火腿三明治 鸡胸全麦三明治 牛油果吐司 金枪鱼三明治 芝士鸡蛋吐司 番茄厚蛋三明治 牛肉贝果 培根生菜卷 花生酱吐司 鸡肉卷 虾仁蛋堡',
  ],
  [
    '酸奶',
    '果子铺',
    16,
    260,
    11,
    8,
    '牛奶 水果',
    '原味酸奶加新鲜水果和一勺燕麦，即做即食。',
    '莓果酸奶碗 香蕉燕麦酸奶 芒果酸奶杯 蓝莓酸奶 桃子酸奶碗 坚果谷物酸奶 草莓酸奶杯 苹果酸奶碗 牛油果酸奶 葡萄酸奶 奇异果酸奶 火龙果酸奶',
  ],
  [
    '杭帮菜',
    '弄堂里',
    27,
    660,
    25,
    29,
    '猪肉 米饭',
    '肉类焯水，小火炖至软烂，少量汤汁拌饭。',
    '东坡肉饭 卤肉饭 梅干菜扣肉饭 红烧排骨饭 糖醋里脊饭 笋干烧肉饭 农家小炒肉饭 狮子头饭 香菇肉饼饭 蒜泥白肉饭 叉烧饭 红烧大排饭 笋干排骨饭',
  ],
  [
    '素食',
    '青蔬小厨',
    20,
    390,
    17,
    12,
    '植物油 米饭',
    '蔬菜切块快炒，少盐，配一碗杂粮饭。',
    '西兰花烧豆腐 香菇青菜饭 家常豆腐饭 手撕包菜饭 茄汁豆腐饭 蚕豆笋丁饭 荷塘小炒饭 清炒时蔬饭 素三鲜饭 麻婆豆腐素饭 地三鲜饭 番茄菌菇饭 芦笋豆干饭',
  ],
  [
    '拌面',
    '巷口拌面',
    18,
    540,
    17,
    18,
    '面粉',
    '面条煮熟沥干，加入熟浇头、黄瓜丝和少量酱汁。',
    '炸酱面 葱油拌面 热干面 鸡丝凉面 肉末拌面 麻酱拌面 番茄牛肉意面 青酱意面 担担面 油泼面 葱油虾仁面 香菇肉酱面',
  ],
  [
    '小炒',
    '半碗湘',
    26,
    590,
    28,
    23,
    '辣椒 米饭',
    '食材切片，热锅少油炒熟，最后加青椒调味。',
    '双椒牛肉饭 辣椒炒肉饭 小炒黄牛肉饭 鱼香肉丝饭 剁椒鱼饭 香辣鸡丁饭 回锅肉饭 干锅花菜饭 酸辣土豆丝饭 蒜薹肉丝饭 泡椒牛蛙饭 孜然羊肉饭',
  ],
];
export const stores: Store[] = groups.map((g, i) => ({
  name: g[1],
  verified: false,
  latitude:
    areas[0].latitude +
    [
      0.00522, -0.003, 0.009, 0.007, -0.002, -0.006, 0.004, 0.008, 0.002, -0.001, 0.006, 0.002, 0.01,
      -0.01, 0.001, 0.003,
    ][i],
  longitude: areas[0].longitude + Math.sin(i * 3.9) * 0.008,
}));
export const menu = groups.flatMap(([kind, shop, cost, energy, p, fat, base, recipe, names], group) =>
  names.split(' ').map((name, i) => {
    const kcal = energy + (i % 5) * 15,
      protein = p + (i % 3),
      carb = Math.round((kcal - fat * 9 - protein * 4) / 4);
    const spicy = group === 15 || /辣|藤椒|泡椒|担担|油泼|剁椒/.test(name);
    const light = ([5, 6, 7, 9, 11, 13].includes(group) && !spicy) || /清汤|菌汤|清蒸|鸡胸/.test(name);
    const tags = [
      kind,
      light ? '低油 清淡 健康' : '',
      protein >= 25 ? '高蛋白' : '',
      spicy ? '辣' : '',
      group === 13 ? '素菜' : '',
      group === 6 ? '健康' : '',
      group === 8 || group === 9 || group === 10 || group === 11 ? '早餐' : '',
      /牛腩|牛柳|肥牛|牛丼/.test(name) ? '牛肉' : '',
      /鸡腿|鸡胸|鸡排|鸡丁/.test(name) ? '鸡肉' : '',
      /虾|鱼|蟹|鳝/.test(name) && !name.includes('鱼香') ? '海鲜' : '',
      /鲜肉|肉丝|肉末/.test(name) ? '猪肉' : '',
      /宫保/.test(name) ? '花生' : '',
    ].join(' ');
    return {
      id: group * 100 + i,
      kind,
      name,
      group,
      shop,
      recipe,
      price: cost + (i % 6),
      kcal,
      protein,
      carb,
      fat,
      tags,
      info: [name, base, tags, shop].join(' '),
      img: group === 0 && i === 0 ? '/assets/beef.jpg' : '/assets/' + group + '.jpg',
    };
  }),
);
export type Dish = (typeof menu)[number];
export type Item = Dish & { meters: number; score: number; reason: string };
export const dishes: Record<number, Dish> = {};
menu.forEach((d) => (dishes[d.id] = d));

export function localStores(point: Point) {
  const area = areas.reduce((a, b) => (distance(a, point) < distance(b, point) ? a : b));
  return stores.map((s) =>
    s.verified
      ? s
      : {
          ...s,
          latitude: s.latitude + area.latitude - areas[0].latitude,
          longitude: s.longitude + area.longitude - areas[0].longitude,
        },
  );
}
