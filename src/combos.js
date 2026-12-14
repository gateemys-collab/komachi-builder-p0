import { ITEM_DEFS } from './constants.js';

const DISCOVERY_STORAGE_KEY = 'komachi_builder_discoveries_v1';

// Helper: Manhattan distance between centers of two placed items
function itemDist(a, b) {
  const da = ITEM_DEFS[a.type];
  const db = ITEM_DEFS[b.type];
  const ax = a.gx + da.w * 0.5;
  const az = a.gz + da.d * 0.5;
  const bx = b.gx + db.w * 0.5;
  const bz = b.gz + db.d * 0.5;
  return Math.hypot(ax - bx, az - bz);
}

function hasNearPair(items, typesA, typesB, maxDist = 4.2) {
  const listA = items.filter((it) => typesA.includes(it.type));
  const listB = items.filter((it) => typesB.includes(it.type));
  for (const a of listA) {
    for (const b of listB) {
      if (a.id !== b.id && itemDist(a, b) <= maxDist) return true;
    }
  }
  return false;
}

// 8 authentic Japanese neighborhood street combos (inspired by Kairosoft 小巷图鉴 — soft discovery, never forced)
export const STREET_COMBOS = [
  {
    id: 'morning_bakery_lane',
    name: '清晨面包巷',
    hint: '面包铺与住宅相伴，且已接通道路',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      const bakeries = items.filter((i) => i.type === 'bakery' && grid.isConnectedToRoad(i));
      const homes = items.filter((i) => ITEM_DEFS[i.type].role === 'home' && grid.isConnectedToRoad(i));
      return bakeries.some((b) => homes.some((h) => itemDist(b, h) <= 4.6));
    },
  },
  {
    id: 'book_arcade',
    name: '雨檐书香廊',
    hint: '古书店或文具店旁接上长檐连廊',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['bookstore', 'stationery'], ['engawa'], 3.2);
    },
  },
  {
    id: 'maple_teahouse',
    name: '红叶茶歇处',
    hint: '甘味茶屋旁种上红叶枫树或翠竹丛',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['teahouse'], ['maple', 'bamboo'], 3.5);
    },
  },
  {
    id: 'bamboo_courtyard',
    name: '竹影清泉院',
    hint: '庭院町家旁配翠竹丛或庭院水井',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['courtyard_house'], ['bamboo', 'well', 'stepping_stone'], 3.4);
    },
  },
  {
    id: 'town_square',
    name: '街心小广场',
    hint: '4格以上广场铺面，配木长椅与树木',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      const plazas = items.filter((i) => i.type === 'plaza');
      if (plazas.length < 4) return false;
      return hasNearPair(items, ['plaza'], ['bench'], 2.4) && hasNearPair(items, ['plaza'], ['tree', 'maple'], 3.2);
    },
  },
  {
    id: 'postman_alley',
    name: '邮差小径',
    hint: '小邮局或复古邮筒，服务 2 户以上接通道路的住宅',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      const hasPost = items.some((i) => i.type === 'post_office' || i.type === 'postbox');
      const homes = items.filter((i) => ITEM_DEFS[i.type].role === 'home' && grid.isConnectedToRoad(i));
      return hasPost && homes.length >= 2;
    },
  },
  {
    id: 'lantern_dusk_walk',
    name: '灯影石板巷',
    hint: '在石板路或飞石小径旁摆放 2 盏以上石灯笼',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      const lanterns = items.filter((i) => i.type === 'lantern');
      return lanterns.length >= 2 && hasNearPair(items, ['lantern'], ['road', 'stepping_stone', 'plaza'], 2.2);
    },
  },
  {
    id: 'torii_corner',
    name: '小町鸟居角',
    hint: '小鸟居配石灯笼与红叶枫或绿树',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['shrine_gate'], ['lantern'], 3.0) && hasNearPair(items, ['shrine_gate'], ['maple', 'tree'], 3.5);
    },
  },
  {
    id: 'sento_evening_lane',
    name: '钱汤晚风巷',
    hint: '街坊钱汤旁开一间暖帘小馆，泡完汤吃碗热面',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['sento'], ['izakaya'], 4.2);
    },
  },
  {
    id: 'shrine_approach',
    name: '红叶神社参道',
    hint: '町内神社前配小鸟居、飞石小径或红叶枫树',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['shrine'], ['shrine_gate', 'stepping_stone'], 3.8) && hasNearPair(items, ['shrine'], ['maple', 'lantern'], 4.0);
    },
  },
];

// Gentle, optional Resident Wishes (inspired by Town to City's living suggestion box)
export const RESIDENT_WISHES = [
  {
    id: 'wish_bakery',
    author: '花子（临街木屋）',
    text: '早起想闻到刚出炉的面包香，希望附近有间通着石板路的面包铺。',
    check: (grid) => Array.from(grid.items.values()).some((i) => i.type === 'bakery' && grid.isConnectedToRoad(i)),
  },
  {
    id: 'wish_plaza',
    author: '健太（街坊住户）',
    text: '两条街之间要是有块小广场和木长椅，傍晚就能坐着吹吹风啦。',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return items.filter((i) => i.type === 'plaza').length >= 3 && items.some((i) => i.type === 'bench');
    },
  },
  {
    id: 'wish_tea_maple',
    author: '美咲（和服旅人）',
    text: '要是甘味茶屋边上能种一株红叶枫树，喝抹茶的时候一定很美。',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['teahouse'], ['maple'], 4.0);
    },
  },
  {
    id: 'wish_books_engawa',
    author: '诚一（爱书人）',
    text: '想要一间古书店或文具店，门口最好能接上一段长檐连廊。',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      return hasNearPair(items, ['bookstore', 'stationery'], ['engawa'], 3.6);
    },
  },
  {
    id: 'wish_lantern_post',
    author: '老邮差',
    text: '街角添个小邮局或复古邮筒，再点两盏石灯笼，黄昏送信就更有味道了。',
    check: (grid) => {
      const items = Array.from(grid.items.values());
      const hasPost = items.some((i) => i.type === 'post_office' || i.type === 'postbox');
      const lanterns = items.filter((i) => i.type === 'lantern').length;
      return hasPost && lanterns >= 2;
    },
  },
];

export class TownJournal {
  constructor() {
    this.discoveredCombos = new Set();
    this.completedWishes = new Set();
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(DISCOVERY_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      (data.combos || []).forEach((id) => this.discoveredCombos.add(id));
      (data.wishes || []).forEach((id) => this.completedWishes.add(id));
    } catch {
      // ignore storage errors
    }
  }

  save() {
    try {
      localStorage.setItem(
        DISCOVERY_STORAGE_KEY,
        JSON.stringify({
          combos: Array.from(this.discoveredCombos),
          wishes: Array.from(this.completedWishes),
        })
      );
    } catch {
      // ignore
    }
  }

  reset() {
    this.discoveredCombos.clear();
    this.completedWishes.clear();
    this.save();
  }

  // Evaluate grid; returns newly discovered combos & newly completed wishes
  evaluate(grid) {
    const newCombos = [];
    const newWishes = [];

    for (const combo of STREET_COMBOS) {
      if (!this.discoveredCombos.has(combo.id) && combo.check(grid)) {
        this.discoveredCombos.add(combo.id);
        newCombos.push(combo);
      }
    }

    for (const wish of RESIDENT_WISHES) {
      if (!this.completedWishes.has(wish.id) && wish.check(grid)) {
        this.completedWishes.add(wish.id);
        newWishes.push(wish);
      }
    }

    if (newCombos.length || newWishes.length) {
      this.save();
    }
    return { newCombos, newWishes };
  }
}
