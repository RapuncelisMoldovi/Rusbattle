// Шесть классов: статы, оружие, по четыре личных приёма и стартовые наставления.
// Все числа, которые крутят при балансе, собраны в TUNING.

import { has, hpFrac, isCasting, NEGATIVE } from './engine.ts';
import type { Fighter, Stats, Tech, TechTag, Trigger, Weapon } from './engine.ts';

// --- Числа для баланса ---
// Время в секундах; heal и hps — доля от запаса здоровья.

type Num = Record<string, number>;

interface ClassTuning {
  stats: Stats;
  weapon: Weapon;
  techs: Record<string, Num>;
  /** Дружинные приёмы: раскрываются в команде (15-й и 25-й уровни). */
  team?: Record<string, Num>;
  /** Общие множители урона и здоровья: их подбирает node sim/tune.ts. */
  budget: { dmg: number; hp: number };
}

export const TUNING: Record<string, ClassTuning> = {
  vitezya: {
    stats: { power: 60, witchery: 10, agility: 30, fortitude: 70, will: 30 },
    team: {
      zaslon: { dur: 6, windup: 0.5, cooldown: 20, rage: 20 },
      klich: { bonus: 0.2, dur: 6, cooldown: 25, rage: 25 },
    },
    budget: { dmg: 1.038, hp: 0.988 },
    weapon: { base: 24, interval: 2.2, type: 'phys', scale: 'power' },
    techs: {
      // Единственный приём класса, которым витязь срывает чужой замах (заодно оглушает).
      tresnut: { mult: 1.8, windup: 1.0, cooldown: 16, rage: 20, stun: 2.0 },
      // Защиты не мгновенные: щит поднимается 0,4 с, его можно опередить.
      stena: { reduction: 0.5, dur: 3.0, windup: 0.4, cooldown: 16, rage: 15 },
      dyhanie: { heal: 0.15, cooldown: 30, rage: 25 },
      natisk: { bonus: 0.25, dur: 8, cooldown: 25, rage: 20 },
    },
  },
  lovchiy: {
    stats: { power: 50, witchery: 10, agility: 70, fortitude: 35, will: 35 },
    team: {
      zalp: { cooldown: 30, rage: 25 },
      prikrytie: { dodge: 0.25, dur: 5, cooldown: 20, rage: 15 },
    },
    budget: { dmg: 0.912, hp: 0.991 },
    weapon: { base: 26, interval: 1.6, type: 'phys', scale: 'power' },
    techs: {
      metka: { bonus: 0.25, dur: 10, cooldown: 20, rage: 10 },
      kapkan: { slow: 0.6, dur: 5, cooldown: 18, rage: 15 },
      perevyazat: { heal: 0.15, windup: 1.0, cooldown: 25, rage: 15 },
      pritsel: { mult: 3.0, pierce: 0.5, windup: 2.0, cooldown: 16, rage: 30 },
    },
  },
  udalec: {
    stats: { power: 55, witchery: 10, agility: 80, fortitude: 30, will: 25 },
    team: {
      chasovoi: { mult: 2.5, stun: 1.0, stunX: 2, windup: 1.0, cooldown: 30, rage: 25 },
      sorvat: { windup: 0.6, cooldown: 25, rage: 20 },
    },
    budget: { dmg: 0.976, hp: 0.966 },
    weapon: { base: 20, interval: 1.3, type: 'phys', scale: 'power' },
    techs: {
      ispodtishka: { mult: 2.5, pierce: 0.3, window: 5 },
      zhila: { hit: 0.5, dps: 0.2, dur: 8, windup: 0.3, cooldown: 16, rage: 15 },
      podnozhka: { mult: 0.6, stun: 1.2, windup: 0.5, cooldown: 20, rage: 20 },
      skrytsya: { dur: 1.2, heal: 0.15, windup: 0.3, cooldown: 30, rage: 15 },
    },
  },
  volhv: {
    stats: { power: 10, witchery: 85, agility: 30, fortitude: 25, will: 50 },
    team: {
      mora: { weak: 0.2, dur: 6, windup: 1.5, cooldown: 30, rage: 30 },
      glaza: { dur: 4, windup: 1.0, cooldown: 30, rage: 25 },
    },
    budget: { dmg: 1.081, hp: 1.007 },
    weapon: { base: 16, interval: 2.4, type: 'phys', scale: 'power' },
    techs: {
      sglaz: { weak: 0.25, slow: 0.2, dur: 8, windup: 1.2, cooldown: 16, rage: 15 },
      morok: { dur: 3, windup: 1.0, cooldown: 25, rage: 30 },
      vytjanut: { dps: 18, drain: 0.5, dur: 7, windup: 1.2, cooldown: 18, rage: 15 },
      grom: { base: 72, stun: 1.5, windup: 1.5, cooldown: 15, rage: 25, pierce: 0.5 },
    },
  },
  znahar: {
    stats: { power: 10, witchery: 70, agility: 25, fortitude: 44, will: 51 },
    team: {
      voda: { hp: 0.3, windup: 1.5, cooldown: 999, rage: 30 },
      otvar: { heal: 0.1, windup: 1.2, cooldown: 36, rage: 30 },
    },
    budget: { dmg: 1.044, hp: 1.016 },
    weapon: { base: 14, interval: 2.4, type: 'phys', scale: 'power' },
    techs: {
      belena: { dps: 11, dur: 10, windup: 0.8, cooldown: 12, rage: 10 },
      obereg: { reduction: 0.45, dur: 3, windup: 0.4, cooldown: 16, rage: 15 },
      zagovorit: { heal: 0.11, windup: 1.2, cooldown: 24, rage: 25 },
      otvesti: { ward: 3, cooldown: 20, rage: 15 },
    },
  },
  guslyar: {
    stats: { power: 15, witchery: 20, agility: 50, fortitude: 50, will: 65 },
    team: {
      vdohnovit: { cooldown: 30, rage: 20 },
      plach: { dur: 8, windup: 0.8, cooldown: 30, rage: 25 },
    },
    budget: { dmg: 0.934, hp: 0.982 },
    weapon: { base: 22, interval: 2.0, type: 'word', scale: 'will' },
    techs: {
      draznilka: { mult: 1.8, weak: 0.25, dur: 6, windup: 0.5, cooldown: 16, rage: 15 },
      strashny: { slow: 0.6, dur: 6, windup: 0.8, cooldown: 16, rage: 15 },
      tihaya: { hps: 0.025, dur: 6, windup: 1.0, cooldown: 24, rage: 15 },
      skaz: { bonus: 0.3, dur: 8, cooldown: 22, rage: 20 },
    },
  },
};

const tech = (cls: string, id: string): Num => TUNING[cls].techs[id];
/** Числа дружинных приёмов: лежат в отдельной таблице team. */
const ttech = (cls: string, id: string): Num => (TUNING[cls].team ?? {})[id];

// --- Условия: то, из чего игрок собирает наставления ---

const always: Trigger = () => true;
const any =
  (...list: Trigger[]): Trigger =>
  (f, foe, t) =>
    list.some(tr => tr(f, foe, t));
const not =
  (tr: Trigger): Trigger =>
  (f, foe, t) =>
    !tr(f, foe, t);
const after = (sec: number): Trigger => (_f, _foe, t) => t >= sec;
const before = (sec: number): Trigger => (_f, _foe, t) => t < sec;
const hpBelow = (x: number): Trigger => f => hpFrac(f) < x;
const foeHpAbove = (x: number): Trigger => (_f, foe) => hpFrac(foe) > x;
const foeStunned: Trigger = (_f, foe) => has(foe, 'stun');
const foeCasting =
  (...tags: TechTag[]): Trigger =>
  (_f, foe) =>
    isCasting(foe, ...tags);
const foeBuffed: Trigger = (_f, foe) => foe.statuses.some(s => s.kind === 'dmgUp');
const foeHasFromMe =
  (id: string): Trigger =>
  (f, foe) =>
    foe.statuses.some(s => s.id === id && s.src === f);
const hasNegative: Trigger = f => f.statuses.some(s => NEGATIVE.has(s.kind));
/** Враг применил приём такого рода не раньше чем N секунд назад (например, поставил щит). */
const foeUsed = (within: number, ...tags: TechTag[]): Trigger => (_f, foe, t) =>
  foe.history.some(h => t - h.t <= within && h.tech.tags.some(tag => tags.includes(tag)));
/** Живой союзник ниже доли здоровья — условия командного боя. */
const allyHpBelow =
  (x: number): Trigger =>
  f =>
    f.allies.some(a => a.hp > 0 && hpFrac(a) < x);
/** Кто-то из союзников пал. */
const allyDown: Trigger = f => f.allies.some(a => a.hp <= 0);
/** Враг ещё не тратил сильный приём — мишень «Снять часового». */
const foeClean: Trigger = (_f, foe) => !foe.history.some(h => h.tech.strong);
/** У вражьей команды есть щиты или заслон — мишень «Сорвать заслон». */
const foeTeamShielded: Trigger = f =>
  f.enemies.some(e => e.hp > 0 && e.statuses.some(s => s.kind === 'shield' || s.kind === 'cover'));

/** Живые союзники бойца (сам он в списке не числится). */
const mates = (f: Fighter): Fighter[] => f.allies.filter(a => a.hp > 0);

/** Множитель силы ведовства: 85 Ведовства дают ×1.85. */
const witch = (f: Fighter) => 1 + f.stats.witchery / 100;
/** Множитель уровня бойца: масштабирует абсолютные силы приёмов, проценты не трогает. */
const lvl = (f: Fighter) => f.build.scale ?? 1;

// --- Витязь: терпит и добивает ---

const tresnut: Tech = {
  id: 'tresnut', name: 'Треснуть', tags: ['strike'], strong: true, interrupts: true,
  windup: tech('vitezya', 'tresnut').windup, cooldown: tech('vitezya', 'tresnut').cooldown, rage: tech('vitezya', 'tresnut').rage,
  effect: (e, self, foe) => {
    const n = tech('vitezya', 'tresnut');
    if (e.damage(self, foe, e.attackPower(self) * n.mult, 'phys', { isTech: true, interrupts: true }) > 0) {
      e.apply(self, foe, { id: 'stun', kind: 'stun', mag: 0, dur: n.stun });
    }
  },
};

const stena: Tech = {
  id: 'stena', name: 'Стеною встать', tags: ['defense'], strong: true,
  windup: tech('vitezya', 'stena').windup, cooldown: tech('vitezya', 'stena').cooldown, rage: tech('vitezya', 'stena').rage,
  effect: (e, self) => {
    const n = tech('vitezya', 'stena');
    e.apply(self, self, { id: 'shield', kind: 'shield', mag: n.reduction, dur: n.dur });
  },
};

const dyhanie: Tech = {
  id: 'dyhanie', name: 'Второе дыхание', tags: ['heal'],
  windup: 0, cooldown: tech('vitezya', 'dyhanie').cooldown, rage: tech('vitezya', 'dyhanie').rage,
  effect: (e, self) => {
    e.heal(self, self.maxHp * tech('vitezya', 'dyhanie').heal);
  },
};

const natisk: Tech = {
  id: 'natisk', name: 'Натиск', tags: ['buff'],
  windup: 0, cooldown: tech('vitezya', 'natisk').cooldown, rage: tech('vitezya', 'natisk').rage,
  effect: (e, self) => {
    const n = tech('vitezya', 'natisk');
    e.apply(self, self, { id: 'dmgUp', kind: 'dmgUp', mag: n.bonus, dur: n.dur });
  },
};

// --- Ловчий: держит врага и бьёт прицельно ---

const metka: Tech = {
  id: 'metka', name: 'Метка', tags: ['hex'],
  windup: 0, cooldown: tech('lovchiy', 'metka').cooldown, rage: tech('lovchiy', 'metka').rage,
  effect: (e, self, foe) => {
    const n = tech('lovchiy', 'metka');
    e.apply(self, foe, { id: 'mark', kind: 'mark', mag: n.bonus, dur: n.dur });
  },
};

const kapkan: Tech = {
  id: 'kapkan', name: 'Капкан', tags: ['control', 'hex'],
  windup: 0, cooldown: tech('lovchiy', 'kapkan').cooldown, rage: tech('lovchiy', 'kapkan').rage,
  effect: (e, self, foe) => {
    const n = tech('lovchiy', 'kapkan');
    e.apply(self, foe, { id: 'slow', kind: 'slow', mag: n.slow, dur: n.dur * (1 - e.willRes(foe)) });
  },
};

const perevyazat: Tech = {
  id: 'perevyazat', name: 'Перевязаться', tags: ['heal'], strong: true,
  windup: tech('lovchiy', 'perevyazat').windup, cooldown: tech('lovchiy', 'perevyazat').cooldown, rage: tech('lovchiy', 'perevyazat').rage,
  effect: (e, self) => {
    e.heal(self, self.maxHp * tech('lovchiy', 'perevyazat').heal);
  },
};

const pritsel: Tech = {
  id: 'pritsel', name: 'Прицел', tags: ['strike'], strong: true, interrupts: true,
  windup: tech('lovchiy', 'pritsel').windup, cooldown: tech('lovchiy', 'pritsel').cooldown, rage: tech('lovchiy', 'pritsel').rage,
  effect: (e, self, foe) => {
      // Прицельный выстрел наполовину проходит сквозь щит.
      e.damage(self, foe, e.attackPower(self) * tech('lovchiy', 'pritsel').mult, 'phys', {
        isTech: true,
        interrupts: true,
        ignoreDodge: true,
        shieldPierce: tech('lovchiy', 'pritsel').pierce,
      });
  },
};

// --- Удалец: взрывает в начале и не даёт лечиться ---

const ispodtishka: Tech = {
  id: 'ispodtishka', name: 'Исподтишка', tags: ['strike'], strong: true,
  windup: 0, cooldown: 999, rage: 0, onlyBefore: tech('udalec', 'ispodtishka').window,
  effect: (e, self, foe) => {
    const n = tech('udalec', 'ispodtishka');
    e.damage(self, foe, e.attackPower(self) * n.mult, 'phys', { isTech: true, armorPierce: n.pierce });
  },
};

const zhila: Tech = {
  id: 'zhila', name: 'Жила', tags: ['hex'],
  windup: tech('udalec', 'zhila').windup, cooldown: tech('udalec', 'zhila').cooldown, rage: tech('udalec', 'zhila').rage,
  effect: (e, self, foe) => {
    const n = tech('udalec', 'zhila');
    const hit = e.damage(self, foe, e.attackPower(self) * n.hit, 'phys', { isTech: true });
    if (hit > 0) {
      e.apply(self, foe, {
        id: 'bleed', kind: 'dot', mag: 0, dur: n.dur, antiHeal: true,
        dps: e.attackPower(self) * n.dps * (1 - e.armor(foe, 'phys')),
      });
    }
  },
};

const podnozhka: Tech = {
  id: 'podnozhka', name: 'Подножка', tags: ['control'],
  windup: tech('udalec', 'podnozhka').windup, cooldown: tech('udalec', 'podnozhka').cooldown, rage: tech('udalec', 'podnozhka').rage,
  effect: (e, self, foe) => {
    const n = tech('udalec', 'podnozhka');
    e.damage(self, foe, e.attackPower(self) * n.mult, 'phys', { isTech: true, interrupts: true });
    e.apply(self, foe, { id: 'stun', kind: 'stun', mag: 0, dur: n.stun });
  },
};

const skrytsya: Tech = {
  id: 'skrytsya', name: 'Скрыться', tags: ['defense'], strong: true,
  windup: tech('udalec', 'skrytsya').windup, cooldown: tech('udalec', 'skrytsya').cooldown, rage: tech('udalec', 'skrytsya').rage,
  effect: (e, self) => {
    const n = tech('udalec', 'skrytsya');
    e.apply(self, self, {
      id: 'vanish', kind: 'vanish', mag: 0, dur: n.dur,
      onEnd: f => e.heal(f, f.maxHp * n.heal),
    });
  },
};

// --- Волхв: ослабляет, морочит, вытягивает ---

const sglaz: Tech = {
  id: 'sglaz', name: 'Сглаз', tags: ['hex'], strong: true,
  windup: tech('volhv', 'sglaz').windup, cooldown: tech('volhv', 'sglaz').cooldown, rage: tech('volhv', 'sglaz').rage,
  effect: (e, self, foe) => {
    const n = tech('volhv', 'sglaz');
    const k = 1 - e.willRes(foe);
    e.apply(self, foe, { id: 'weak', kind: 'weak', mag: n.weak * k, dur: n.dur });
    e.apply(self, foe, { id: 'slow', kind: 'slow', mag: n.slow * k, dur: n.dur });
  },
};

const morok: Tech = {
  id: 'morok', name: 'Морок', tags: ['hex', 'control'], strong: true,
  windup: tech('volhv', 'morok').windup, cooldown: tech('volhv', 'morok').cooldown, rage: tech('volhv', 'morok').rage,
  effect: (e, self, foe) => {
    e.apply(self, foe, { id: 'morok', kind: 'morok', mag: 0, dur: tech('volhv', 'morok').dur * (1 - e.willRes(foe)) });
  },
};

const vytjanut: Tech = {
  id: 'vytjanut', name: 'Вытянуть силу', tags: ['hex', 'heal'],
  windup: tech('volhv', 'vytjanut').windup, cooldown: tech('volhv', 'vytjanut').cooldown, rage: tech('volhv', 'vytjanut').rage,
  effect: (e, self, foe) => {
    const n = tech('volhv', 'vytjanut');
    e.apply(self, foe, {
      id: 'drain', kind: 'dot', mag: n.drain, dur: n.dur, drainTo: self,
      dps: n.dps * lvl(self) * witch(self) * (1 - e.willRes(foe)),
    });
  },
};

const grom: Tech = {
  id: 'grom', name: 'Громовой удар', tags: ['strike', 'hex'], strong: true, interrupts: true,
  windup: tech('volhv', 'grom').windup, cooldown: tech('volhv', 'grom').cooldown, rage: tech('volhv', 'grom').rage,
  effect: (e, self, foe) => {
    const n = tech('volhv', 'grom');
    if (e.damage(self, foe, n.base * lvl(self) * witch(self), 'magic', { isTech: true, interrupts: true, shieldPierce: n.pierce }) > 0) {
      e.apply(self, foe, { id: 'stun', kind: 'stun', mag: 0, dur: n.stun });
    }
  },
};

// --- Знахарь: травит и лечится, война на истощение ---

const belena: Tech = {
  id: 'belena', name: 'Белена', tags: ['hex'],
  windup: tech('znahar', 'belena').windup, cooldown: tech('znahar', 'belena').cooldown, rage: tech('znahar', 'belena').rage,
  effect: (e, self, foe) => {
    const n = tech('znahar', 'belena');
    e.apply(self, foe, {
      id: 'poison', kind: 'dot', mag: 0, dur: n.dur, antiHeal: true,
      dps: n.dps * lvl(self) * witch(self) * (1 - e.willRes(foe)),
    });
  },
};

const obereg: Tech = {
  id: 'obereg', name: 'Оберег', tags: ['defense'], strong: true,
  windup: tech('znahar', 'obereg').windup, cooldown: tech('znahar', 'obereg').cooldown, rage: tech('znahar', 'obereg').rage,
  effect: (e, self) => {
    const n = tech('znahar', 'obereg');
    e.apply(self, self, { id: 'shield', kind: 'shield', mag: n.reduction, dur: n.dur });
  },
};

const zagovorit: Tech = {
  id: 'zagovorit', name: 'Заговорить кровь', tags: ['heal'], strong: true,
  windup: tech('znahar', 'zagovorit').windup, cooldown: tech('znahar', 'zagovorit').cooldown, rage: tech('znahar', 'zagovorit').rage,
  effect: (e, self) => {
    e.heal(self, self.maxHp * tech('znahar', 'zagovorit').heal);
  },
};

const otvesti: Tech = {
  id: 'otvesti', name: 'Отвести порчу', tags: ['defense', 'heal'],
  windup: 0, cooldown: tech('znahar', 'otvesti').cooldown, rage: tech('znahar', 'otvesti').rage, usableWhileStunned: true,
  effect: (e, self) => {
    self.statuses = self.statuses.filter(s => !NEGATIVE.has(s.kind));
    e.apply(self, self, { id: 'ward', kind: 'ward', mag: 0, dur: tech('znahar', 'otvesti').ward });
  },
};

// --- Гусляр: дразнит, пугает, поднимает себя песней ---

const draznilka: Tech = {
  id: 'draznilka', name: 'Дразнилка', tags: ['strike', 'hex'], interrupts: true,
  windup: tech('guslyar', 'draznilka').windup, cooldown: tech('guslyar', 'draznilka').cooldown, rage: tech('guslyar', 'draznilka').rage,
  effect: (e, self, foe) => {
    const n = tech('guslyar', 'draznilka');
    if (e.damage(self, foe, e.attackPower(self) * n.mult, 'word', { isTech: true, interrupts: true }) > 0) {
      e.apply(self, foe, { id: 'weak', kind: 'weak', mag: n.weak * (1 - e.willRes(foe)), dur: n.dur });
    }
  },
};

const strashny: Tech = {
  id: 'strashny', name: 'Страшный сказ', tags: ['hex', 'control'], strong: true,
  windup: tech('guslyar', 'strashny').windup, cooldown: tech('guslyar', 'strashny').cooldown, rage: tech('guslyar', 'strashny').rage,
  effect: (e, self, foe) => {
    const n = tech('guslyar', 'strashny');
    e.apply(self, foe, { id: 'fright', kind: 'fright', mag: n.slow * (1 - e.willRes(foe)), dur: n.dur });
  },
};

const tihaya: Tech = {
  id: 'tihaya', name: 'Тихая песня', tags: ['heal'], strong: true,
  windup: tech('guslyar', 'tihaya').windup, cooldown: tech('guslyar', 'tihaya').cooldown, rage: tech('guslyar', 'tihaya').rage,
  effect: (e, self) => {
    const n = tech('guslyar', 'tihaya');
    e.apply(self, self, { id: 'hot', kind: 'hot', mag: n.hps, dur: n.dur });
  },
};

const skaz: Tech = {
  id: 'skaz', name: 'Сказ о славе', tags: ['buff'],
  windup: 0, cooldown: tech('guslyar', 'skaz').cooldown, rage: tech('guslyar', 'skaz').rage,
  effect: (e, self) => {
    const n = tech('guslyar', 'skaz');
    e.apply(self, self, { id: 'dmgUp', kind: 'dmgUp', mag: n.bonus, dur: n.dur });
  },
};

// --- Дружинные приёмы: только в команде, числа проектные до прогона team.ts ---

const zaslon: Tech = {
  id: 'zaslon', name: 'Заслон', tags: ['defense'], strong: true,
  windup: ttech('vitezya', 'zaslon').windup, cooldown: ttech('vitezya', 'zaslon').cooldown, rage: ttech('vitezya', 'zaslon').rage,
  effect: (e, self) => {
    const n = ttech('vitezya', 'zaslon');
    // Прикрывает самого раненого союзника: удары и приёмы по нему идут в прикрывающего.
    const ward = mates(self).sort((a, b) => hpFrac(a) - hpFrac(b))[0];
    if (ward) e.apply(self, self, { id: 'zaslon', kind: 'cover', mag: 0, dur: n.dur, ally: ward });
  },
};

const klich: Tech = {
  id: 'klich', name: 'Боевой клич', tags: ['buff'],
  windup: 0, cooldown: ttech('vitezya', 'klich').cooldown, rage: ttech('vitezya', 'klich').rage,
  effect: (e, self) => {
    const n = ttech('vitezya', 'klich');
    for (const a of [self, ...mates(self)]) e.apply(self, a, { id: 'klich', kind: 'dmgUp', mag: n.bonus, dur: n.dur });
  },
};

const zalp: Tech = {
  id: 'zalp', name: 'Залп', tags: ['strike'],
  windup: 0, cooldown: ttech('lovchiy', 'zalp').cooldown, rage: ttech('lovchiy', 'zalp').rage,
  effect: (e, self) => {
    for (const a of [self, ...mates(self)]) e.basicStrike(a);
  },
};

const prikrytie: Tech = {
  id: 'prikrytie', name: 'Прикрытие', tags: ['defense'],
  windup: 0, cooldown: ttech('lovchiy', 'prikrytie').cooldown, rage: ttech('lovchiy', 'prikrytie').rage,
  effect: (e, self) => {
    const n = ttech('lovchiy', 'prikrytie');
    const ward = mates(self).sort((a, b) => hpFrac(a) - hpFrac(b))[0] ?? self;
    e.apply(self, ward, { id: 'prikrytie', kind: 'dodgeUp', mag: n.dodge, dur: n.dur });
  },
};

const chasovoi: Tech = {
  id: 'chasovoi', name: 'Снять часового', tags: ['strike'], strong: true,
  windup: ttech('udalec', 'chasovoi').windup, cooldown: ttech('udalec', 'chasovoi').cooldown, rage: ttech('udalec', 'chasovoi').rage,
  effect: (e, self, foe) => {
    const n = ttech('udalec', 'chasovoi');
    e.damage(self, foe, e.attackPower(self) * n.mult, 'phys', { isTech: true });
    // По оглушённому оглушение вдвойне длиннее.
    e.apply(self, foe, { id: 'chasovoi', kind: 'stun', mag: 0, dur: n.stun * (has(foe, 'stun') ? n.stunX : 1) });
  },
};

const sorvat: Tech = {
  id: 'sorvat', name: 'Сорвать заслон', tags: ['hex', 'control'], strong: true,
  windup: ttech('udalec', 'sorvat').windup, cooldown: ttech('udalec', 'sorvat').cooldown, rage: ttech('udalec', 'sorvat').rage,
  effect: (e, self) => {
    e.stripDefense(self);
  },
};

const mora: Tech = {
  id: 'mora', name: 'Мора', tags: ['hex'], strong: true,
  windup: ttech('volhv', 'mora').windup, cooldown: ttech('volhv', 'mora').cooldown, rage: ttech('volhv', 'mora').rage,
  effect: (e, self) => {
    const n = ttech('volhv', 'mora');
    for (const foe of self.enemies) {
      if (foe.hp <= 0) continue;
      const k = 1 - e.willRes(foe);
      e.apply(self, foe, { id: 'mora', kind: 'weak', mag: n.weak * k, dur: n.dur });
    }
  },
};

const glaza: Tech = {
  id: 'glaza', name: 'Отвести глаза', tags: ['hex', 'control'], strong: true,
  windup: ttech('volhv', 'glaza').windup, cooldown: ttech('volhv', 'glaza').cooldown, rage: ttech('volhv', 'glaza').rage,
  effect: (e, self, foe) => {
    const n = ttech('volhv', 'glaza');
    e.apply(self, foe, { id: 'glaza', kind: 'morok', mag: 0, dur: n.dur * (1 - e.willRes(foe)) });
  },
};

const voda: Tech = {
  id: 'voda', name: 'Живая вода', tags: ['heal'], strong: true, once: true,
  windup: ttech('znahar', 'voda').windup, cooldown: ttech('znahar', 'voda').cooldown, rage: ttech('znahar', 'voda').rage,
  effect: (e, self) => {
    const n = ttech('znahar', 'voda');
    const dead = self.allies.find(a => a.hp <= 0);
    if (dead) e.revive(dead, n.hp);
  },
};

const otvar: Tech = {
  id: 'otvar', name: 'Отвар для всех', tags: ['heal'], strong: true,
  windup: ttech('znahar', 'otvar').windup, cooldown: ttech('znahar', 'otvar').cooldown, rage: ttech('znahar', 'otvar').rage,
  effect: (e, self) => {
    const n = ttech('znahar', 'otvar');
    for (const a of [self, ...mates(self)]) e.heal(a, a.maxHp * n.heal);
  },
};

const vdohnovit: Tech = {
  id: 'vdohnovit', name: 'Вдохновить', tags: ['buff'],
  windup: 0, cooldown: ttech('guslyar', 'vdohnovit').cooldown, rage: ttech('guslyar', 'vdohnovit').rage,
  effect: (_e, self) => {
    // Сбрасывает самую долгую перезарядку среди живых союзников.
    let best: Fighter | null = null;
    let bestId = '';
    let bestCd = 0;
    for (const a of mates(self)) {
      for (const id in a.cd) {
        if (a.cd[id] > bestCd) {
          bestCd = a.cd[id];
          best = a;
          bestId = id;
        }
      }
    }
    if (best) best.cd[bestId] = 0;
  },
};

const plach: Tech = {
  id: 'plach', name: 'Плач', tags: ['hex', 'control'], strong: true,
  windup: ttech('guslyar', 'plach').windup, cooldown: ttech('guslyar', 'plach').cooldown, rage: ttech('guslyar', 'plach').rage,
  effect: (e, self) => {
    const n = ttech('guslyar', 'plach');
    for (const foe of self.enemies) {
      if (foe.hp <= 0) continue;
      const k = 1 - e.willRes(foe);
      e.apply(self, foe, { id: 'plach', kind: 'rageDown', mag: 0, dur: n.dur * k });
    }
  },
};

// --- Сборки: у всех одна сумма характеристик (200) ---

export const ORDER = ['vitezya', 'lovchiy', 'udalec', 'volhv', 'znahar', 'guslyar'];

export const NAMES: Record<string, string> = {
  vitezya: 'Витязь',
  lovchiy: 'Ловчий',
  udalec: 'Удалец',
  volhv: 'Волхв',
  znahar: 'Знахарь',
  guslyar: 'Гусляр',
};

/** Приёмы по классам: отсюда их берут наставления в plans.ts. */
export const TECHS: Record<string, Record<string, Tech>> = {
  vitezya: { tresnut, stena, dyhanie, natisk },
  lovchiy: { metka, kapkan, perevyazat, pritsel },
  udalec: { ispodtishka, podnozhka, zhila, skrytsya },
  volhv: { sglaz, morok, vytjanut, grom },
  znahar: { otvesti, belena, obereg, zagovorit },
  guslyar: { skaz, strashny, draznilka, tihaya },
};

/** Дружинные приёмы со стартовыми условиями: в команде занимают два свободных слота. */
export const TEAM: Record<string, PlanItem[]> = {
  vitezya: [
    { tech: zaslon, when: allyHpBelow(0.6) },
    { tech: klich, when: always },
  ],
  lovchiy: [
    { tech: zalp, when: after(6) },
    { tech: prikrytie, when: allyHpBelow(0.5) },
  ],
  udalec: [
    { tech: chasovoi, when: any(foeClean, foeCasting('heal')) },
    { tech: sorvat, when: foeTeamShielded },
  ],
  volhv: [
    { tech: mora, when: after(5) },
    { tech: glaza, when: foeCasting('strike', 'hex', 'heal') },
  ],
  znahar: [
    { tech: voda, when: allyDown },
    { tech: otvar, when: allyHpBelow(0.55) },
  ],
  guslyar: [
    { tech: vdohnovit, when: after(8) },
    { tech: plach, when: after(2) },
  ],
};

/** Условия наставлений. */
export const TR = {
  always, any, not, after, before, hpBelow, foeHpAbove, foeStunned,
  foeCasting, foeBuffed, foeHasFromMe, hasNegative, foeUsed,
  allyHpBelow, allyDown, foeClean, foeTeamShielded,
};
