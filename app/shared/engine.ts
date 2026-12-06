// Движок схватки «один на один». Макет для проверки баланса классов:
// тот же замысел, что у игрового сервера (детерминированный бой, бойцом управляет план),
// но без сети и без хранилища.

export type DmgType = 'phys' | 'magic' | 'word';
export type TechTag = 'strike' | 'hex' | 'heal' | 'buff' | 'defense' | 'control';
export type StatusKind =
  | 'stun'
  | 'shield'
  | 'dodgeUp'
  | 'weak'
  | 'mark'
  | 'dmgUp'
  | 'dot'
  | 'hot'
  | 'slow'
  | 'fright'
  | 'morok'
  | 'vanish'
  | 'ward'
  | 'cover'
  | 'rageDown';

/** Статусы, которые снимает «Отвести порчу» и не пускает короткий оберег. */
export const NEGATIVE = new Set<StatusKind>(['stun', 'weak', 'mark', 'dot', 'slow', 'fright', 'morok']);

const ARMOR_SOFT = 160; // снижение урона = характеристика / (характеристика + 160)
const ARMOR_CAP = 0.6;
const DODGE_CAP = 0.3;
const FRIGHT_MISS = 0.15; // столько промахов добавляет испуг («Страшный сказ»)
const RAGE_CAP = 100;
const RAGE_FOR_HIT_DEALT = 7;
const RAGE_FOR_TECH_DEALT = 6;
const RAGE_FOR_HIT_TAKEN = 4;
const INTERRUPT_RETRY = 3; // после сбоя приём можно повторить через 3 секунды
const STUN_WINDOW = 12; // оглушения считаются подряд, если между ними меньше 12 секунд

export interface Stats {
  power: number; // Сила
  witchery: number; // Ведовство
  agility: number; // Ловкость
  fortitude: number; // Крепость
  will: number; // Воля
}

export interface Weapon {
  base: number;
  interval: number;
  type: DmgType;
  scale: 'power' | 'will';
}

export interface Status {
  id: string;
  kind: StatusKind;
  tEnd: number;
  mag: number;
  src?: Fighter;
  dps?: number;
  antiHeal?: boolean;
  drainTo?: Fighter;
  /** Кого прикрывает «Заслон» (статус висит на прикрывающем). */
  ally?: Fighter;
  onEnd?: (f: Fighter) => void;
}

export interface Fighter {
  name: string;
  build: Build;
  stats: Stats;
  maxHp: number;
  hp: number;
  rage: number;
  attackTimer: number;
  casting: { tech: Tech; t: number; dur: number } | null;
  /** Приём, условие которого сработало: стартует, когда боец «догнал» и отреагировал. */
  pending: { tech: Tech; at: number } | null;
  cd: Record<string, number>;
  statuses: Status[];
  stunCount: number;
  stunWindowEnd: number;
  /** Текущая цель: в одиночке единственный враг, в команде переносится на следующего живого. */
  foe: Fighter;
  side: number;
  /** Свои и чужие бойцы, включая себя в списки не входят; enemies — вся вражья сторона. */
  allies: Fighter[];
  enemies: Fighter[];
  kills: number;
  dealt: number;
  healed: number;
  /** Настрой бойца в этой схватке: множитель урона и лечения. */
  form: number;
  used: Record<string, number>;
  interrupted: number;
  interrupts: number;
  /** Недавно использованные приёмы: по ним работают условия «когда враг применил…». */
  history: Array<{ tech: Tech; t: number }>;
}

export interface Tech {
  id: string;
  name: string;
  tags: TechTag[];
  /** «Сильный приём» — на его замах реагируют защитные условия. */
  strong?: boolean;
  windup: number;
  cooldown: number;
  rage: number;
  /** Сбивает чужой замах, если попал. */
  interrupts?: boolean;
  usableWhileStunned?: boolean;
  /** Раз за бой: даже сбитый замах не повторяется («Живая вода»). */
  once?: boolean;
  /** Окно в секундах от начала боя. */
  onlyBefore?: number;
  effect: (e: Engine, self: Fighter, foe: Fighter) => void;
}

export type Trigger = (f: Fighter, foe: Fighter, t: number) => boolean;

export interface PlanItem {
  tech: Tech;
  when: Trigger;
}

export interface Build {
  id: string;
  name: string;
  stats: Stats;
  weapon: Weapon;
  plan: PlanItem[];
  /** Множители урона и здоровья: классовые бонусы или правки баланса. */
  dmgMul: number;
  hpMul: number;
  /** Множитель уровня: масштабирует здоровье, удары и абсолютные силы приёмов.
   *  Проценты (броня, уклонение, Воля) и время (замахи, оглушения) не трогает. */
  scale?: number;
  /** Стойка боя: fierce — Напор, guard — Глухая оборона, tricky — Хитрый бой. */
  stance?: 'fierce' | 'guard' | 'tricky';
}

// Множители стоек: Напор бьёт сильнее и подставляется, Глухая — наоборот,
// Хитрый чуть добирает уроном за счёт полезности. Круг: Напор > Хитрый > Глухая > Напор.
const stanceDealOf = (b: Build): number =>
  b.stance === 'fierce' ? 1.15 : b.stance === 'guard' ? 0.92 : b.stance === 'tricky' ? 1.01 : 1;
const stanceTakeOf = (b: Build): number => (b.stance === 'fierce' ? 1.1 : b.stance === 'guard' ? 0.88 : 1);
const TRICKY_REACTION: [number, number] = [0.05, 0.15]; // Хитрый реагирует вдвое быстрее
const TRICKY_WILL_BONUS = 0.05; // его прибавка к сопротивлению контролю

export interface Options {
  /** Обычный удар тоже срывает замах (проверяем, что будет, если разрешить). */
  autoInterrupt: boolean;
  /** Запаздывание реакции на условие: [минимум, максимум] в секундах. */
  reaction: [number, number];
  /** Вес обычных ударов и приёмов: что решает бой, гонка ударов или переломные моменты. */
  autoScale: number;
  techScale: number;
  /** Разброс урона одного удара: плюс-минус доля. */
  variance: number;
  /** «Доля»: случайный настрой бойца в этой схватке, плюс-минус доля урона и лечения. */
  form: number;
  /** Заданные доли бойцов [первый, второй]; null — обычный случайный бросок. Нужно для замера цены разрыва. */
  forms: [number, number] | null;
  /** Сосредоточенный огонь: третий и дальше бьющий одну цель бьёт слабее. Правило командной сцены. */
  focusFire: boolean;
  timeLimit: number;
  dt: number;
  log: string[] | null;
}

export interface FightResult {
  /** 0 или 1 — индекс победителя, -1 — ничья. */
  winner: number;
  time: number;
  hpFrac: [number, number];
  dmg: [number, number];
  healed: [number, number];
  byTime: boolean;
  used: [Record<string, number>, Record<string, number>];
  interrupted: [number, number];
  interrupts: [number, number];
}

export interface TeamResult {
  /** 0 или 1 — сторона-победитель, -1 — ничья. */
  winner: number;
  time: number;
  byTime: boolean;
  /** Живых бойцов на стороне к концу. */
  survivors: [number, number];
  hpSum: [number, number];
  fighters: Array<{
    name: string;
    side: number;
    cls: string;
    hp: number;
    maxHp: number;
    dealt: number;
    healed: number;
    used: Record<string, number>;
    interrupted: number;
    interrupts: number;
    kills: number;
  }>;
  log: string[] | null;
}

export const has = (f: Fighter, kind: StatusKind) => f.statuses.some(s => s.kind === kind);
export const hpFrac = (f: Fighter) => f.hp / f.maxHp;

export function isCasting(f: Fighter, ...tags: TechTag[]): boolean {
  if (!f.casting) return false;
  return tags.length === 0 || tags.some(tag => f.casting!.tech.tags.includes(tag));
}

export const castingStrong = (f: Fighter) => f.casting !== null && !!f.casting.tech.strong;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFighter(build: Build): Fighter {
  const maxHp = Math.round((400 + 6 * build.stats.fortitude) * build.hpMul * (build.scale ?? 1));
  return {
    name: build.name,
    build,
    stats: build.stats,
    maxHp,
    hp: maxHp,
    rage: 20,
    attackTimer: 0.4,
    casting: null,
    pending: null,
    cd: {},
    statuses: [],
    stunCount: 0,
    stunWindowEnd: 0,
    foe: null as unknown as Fighter,
    side: 0,
    allies: [],
    enemies: [],
    kills: 0,
    dealt: 0,
    healed: 0,
    form: 1,
    used: {},
    interrupted: 0,
    interrupts: 0,
    history: [],
  };
}

export class Engine {
  t = 0;
  readonly f: Fighter[];
  readonly sides: [Fighter[], Fighter[]];
  private readonly rng: () => number;
  private readonly opts: Options;

  constructor(sides: [Build[], Build[]], rng: () => number, opts: Options) {
    this.sides = [sides[0].map(makeFighter), sides[1].map(makeFighter)];
    this.f = [...this.sides[0], ...this.sides[1]];
    for (const x of this.f) {
      x.side = this.sides[0].includes(x) ? 0 : 1;
      x.allies = this.sides[x.side].filter(y => y !== x);
      x.enemies = this.sides[1 - x.side];
      x.foe = x.enemies[0];
    }
    this.rng = rng;
    this.opts = opts;
    if (opts.forms) {
      this.f[0].form = opts.forms[0];
      this.f[1].form = opts.forms[1];
    } else if (opts.form > 0) {
      for (const x of this.f) x.form = 1 + (rng() * 2 - 1) * opts.form;
    }
  }

  run(): TeamResult {
    const duel = this.f.length === 2;
    if (duel) {
      const [a, b] = this.f;
      while (this.t < this.opts.timeLimit) {
        // Порядок ходов в каждом тике случайный, чтобы никто не имел постоянного преимущества.
        if (this.rng() < 0.5) {
          this.step(a);
          this.step(b);
        } else {
          this.step(b);
          this.step(a);
        }
        if (a.hp <= 0 || b.hp <= 0) break;
        this.t += this.opts.dt;
      }
    } else {
      while (this.t < this.opts.timeLimit) {
        // Случайный порядок ходов среди живых: тасуем Фишером–Йетсом.
        const alive = this.f.filter(x => x.hp > 0);
        for (let i = alive.length - 1; i > 0; i--) {
          const j = Math.floor(this.rng() * (i + 1));
          const swap = alive[i];
          alive[i] = alive[j];
          alive[j] = swap;
        }
        for (const x of alive) this.step(x);
        if (this.sides.some(list => list.every(x => x.hp <= 0))) break;
        this.t += this.opts.dt;
      }
    }

    const aliveOf = (side: Fighter[]): number => side.filter(x => x.hp > 0).length;
    const a0 = aliveOf(this.sides[0]);
    const a1 = aliveOf(this.sides[1]);
    const byTime = a0 > 0 && a1 > 0;
    let winner = -1;
    if (a1 === 0 && a0 > 0) winner = 0;
    else if (a0 === 0 && a1 > 0) winner = 1;
    else if (byTime) {
      if (duel) {
        const [a, b] = this.f;
        const d = hpFrac(a) - hpFrac(b);
        if (d > 0.005) winner = 0;
        else if (d < -0.005) winner = 1;
      } else {
        // У команды побеждает большая сумма здоровья; почти равные суммы — ничья.
        const rel =
          (this.sides[0].reduce((s, x) => s + x.hp, 0) - this.sides[1].reduce((s, x) => s + x.hp, 0)) /
          Math.max(1, Math.max(...this.sides.map(list => list.reduce((s, x) => s + x.hp, 0))));
        if (rel > 0.005) winner = 0;
        else if (rel < -0.005) winner = 1;
      }
    }
    return {
      winner,
      time: this.t,
      byTime,
      survivors: [a0, a1],
      hpSum: this.sides.map(list => list.reduce((s, x) => s + x.hp, 0)) as [number, number],
      fighters: this.f.map(x => ({
        name: x.name,
        side: x.side,
        cls: x.build.id,
        hp: Math.max(0, x.hp),
        maxHp: x.maxHp,
        dealt: x.dealt,
        healed: x.healed,
        used: x.used,
        interrupted: x.interrupted,
        interrupts: x.interrupts,
        kills: x.kills,
      })),
      log: this.opts.log,
    };
  }

  /** Сила обычного удара: база оружия, растущая от Силы (или от Воли, если бьёт словом). */
  attackPower(f: Fighter): number {
    const s = f.stats;
    return f.build.weapon.base * (f.build.scale ?? 1) * (1 + (f.build.weapon.scale === 'power' ? s.power : s.will) / 100);
  }

  /** Доля урона, которую гасит броня (Крепость) или оберег (Воля). */
  armor(f: Fighter, type: DmgType): number {
    const stat = type === 'phys' ? f.stats.fortitude : f.stats.will;
    return Math.min(ARMOR_CAP, stat / (stat + ARMOR_SOFT));
  }

  /** Насколько Воля сокращает чужие оглушения и порчи; с той же вероятностью боец держит замах под ударом.
   *  Хитрый бой добавляет к сопротивлению десятину — он не поддаётся контролю. */
  willRes(f: Fighter): number {
    const base = f.stats.will / (f.stats.will + ARMOR_SOFT);
    return Math.min(0.9, f.build.stance === 'tricky' ? base + TRICKY_WILL_BONUS : base);
  }

  damage(
    src: Fighter,
    dst: Fighter,
    raw: number,
    type: DmgType,
    o: { isTech: boolean; ignoreDodge?: boolean; armorPierce?: number; shieldPierce?: number; interrupts?: boolean; focus?: number },
  ): number {
    if (dst.hp <= 0) return 0;
    // «Заслон»: живой союзник с заслоном принимает удар и приём на себя.
    if (this.f.length > 2) {
      const guard = dst.allies.find(a => a !== dst && a.hp > 0 && a.statuses.some(s => s.kind === 'cover' && s.ally === dst));
      if (guard) {
        this.note(`${guard.name}: заслон прикрывает ${dst.name}`);
        dst = guard;
      }
    }
    if (has(dst, 'vanish')) return 0;

    // Под мороком боец махает мимо: половина ударов не находит цель, остальные слабее.
    // Испуганный — дрожащими руками.
    const confused = has(src, 'morok');
    const dodge =
      Math.min(
        DODGE_CAP,
        Math.max(0.02, 0.03 + (dst.stats.agility - src.stats.agility) * 0.0012 + this.sumMag(dst, 'dodgeUp')),
      ) + (confused ? 0.5 : 0) + (has(src, 'fright') ? FRIGHT_MISS : 0);
    if (!o.ignoreDodge && this.rng() < dodge) {
      this.note(`${src.name}: бьёт, ${dst.name} уходит в сторону`);
      return 0;
    }

    const armor = this.armor(dst, type) * (1 - (o.armorPierce ?? 0));
    let m = 1 - armor;
    m *= 1 - Math.min(0.8, this.sumMag(dst, 'shield')) * (1 - (o.shieldPierce ?? 0));
    for (const s of dst.statuses) if (s.kind === 'mark' && s.src === src) m *= 1 + s.mag;
    m *= 1 - this.sumMag(src, 'weak');
    m *= 1 + this.sumMag(src, 'dmgUp');
    if (confused) m *= 0.75;
    m *= stanceDealOf(src.build) * stanceTakeOf(dst.build);
    m *= o.focus ?? 1;

    const weight = o.isTech ? this.opts.techScale : this.opts.autoScale;
    const v = this.opts.variance;
    const dmg = raw * src.build.dmgMul * src.form * weight * m * (1 - v + 2 * v * this.rng());
    dst.hp -= dmg;
    if (dst.hp <= 0) src.kills++;
    src.dealt += dmg;
    dst.rage = Math.min(RAGE_CAP, dst.rage + RAGE_FOR_HIT_TAKEN * (has(dst, 'rageDown') ? 0.5 : 1));
    src.rage = Math.min(
      RAGE_CAP,
      src.rage + (o.isTech ? RAGE_FOR_TECH_DEALT : RAGE_FOR_HIT_DEALT) * (has(src, 'rageDown') ? 0.5 : 1),
    );

    const breaks = o.isTech ? !!o.interrupts : this.opts.autoInterrupt;
    if (breaks) this.interrupt(dst, src);
    return dmg;
  }

  /** Лечение; кровотечение и яд режут его вдвое. */
  heal(f: Fighter, amount: number, scaled = false): number {
    if (f.hp <= 0) return 0;
    const poisoned = f.statuses.some(s => s.kind === 'dot' && s.antiHeal);
    const healed = Math.min(f.maxHp - f.hp, (scaled ? amount : amount * this.opts.techScale) * f.form * (poisoned ? 0.5 : 1));
    f.hp += healed;
    f.healed += healed;
    return healed;
  }

  apply(
    src: Fighter,
    dst: Fighter,
    s: {
      id: string;
      kind: StatusKind;
      mag: number;
      dur: number;
      dps?: number;
      antiHeal?: boolean;
      drainTo?: Fighter;
      ally?: Fighter;
      onEnd?: (f: Fighter) => void;
    },
  ): boolean {
    if (dst.hp <= 0) return false;
    if (NEGATIVE.has(s.kind)) {
      if (has(dst, 'vanish')) return false;
      if (has(dst, 'ward')) {
        this.note(`${dst.name}: оберег отводит ${s.id}`);
        return false;
      }
    }

    let dur = s.dur;
    if (s.kind === 'stun') {
      // Первое оглушение полное, второе вдвое короче, третье подряд не берёт.
      let factor = 1;
      if (this.t < dst.stunWindowEnd) {
        dst.stunCount++;
        factor = dst.stunCount === 2 ? 0.5 : 0;
      } else {
        dst.stunCount = 1;
      }
      if (factor <= 0) {
        this.note(`${dst.name}: оглушение не берёт`);
        return false;
      }
      dur *= factor * (1 - this.willRes(dst));
      dst.stunWindowEnd = this.t + dur + STUN_WINDOW;
      this.interrupt(dst, src);
    }
    // Оглушённому и морочённому не до задуманного приёма.
    if (s.kind === 'stun' || s.kind === 'morok') dst.pending = null;

    dst.statuses = dst.statuses.filter(x => x.id !== s.id);
    // Абсолютная сила статуса приходит уже с множителем уровня из классов; стойки здесь же.
    const dps = s.dps === undefined
      ? undefined
      : s.dps * src.build.dmgMul * src.form * this.opts.techScale * stanceDealOf(src.build) * stanceTakeOf(dst.build);
    dst.statuses.push({ ...s, dps, tEnd: this.t + dur, src });
    this.note(`${dst.name}: ${s.id} на ${dur.toFixed(1)} с`);
    return true;
  }

  sumMag(f: Fighter, kind: StatusKind): number {
    let sum = 0;
    for (const s of f.statuses) if (s.kind === kind) sum += s.mag;
    return sum;
  }

  private interval(f: Fighter): number {
    const speed = Math.max(0.6, 1 + (f.stats.agility - 50) * 0.005);
    return (f.build.weapon.interval / speed) * (1 + this.sumMag(f, 'slow'));
  }

  private note(msg: string): void {
    if (this.opts.log) this.opts.log.push(`[${this.t.toFixed(1).padStart(4)}] ${msg}`);
  }

  private step(f: Fighter): void {
    const dt = this.opts.dt;
    // Цель пала — переходим к следующему живому врагу (в одиночке следующего нет).
    if (f.foe.hp <= 0) {
      const next = f.enemies.find(x => x.hp > 0);
      if (next) f.foe = next;
    }
    this.tickStatuses(f);
    if (f.hp <= 0) return;
    for (const id in f.cd) if (f.cd[id] > 0) f.cd[id] = Math.max(0, f.cd[id] - dt);

    if (has(f, 'stun')) {
      this.tryUse(f, tech => !!tech.usableWhileStunned);
      return;
    }
    if (has(f, 'vanish')) return;

    if (f.casting) {
      // Замах тянется дольше под страхом или в капкане, даже если уже начался.
      f.casting.t += dt / (1 + this.sumMag(f, 'fright') + this.sumMag(f, 'slow'));
      if (f.casting.t >= f.casting.dur) {
        const tech = f.casting.tech;
        f.casting = null;
        this.note(`${f.name}: срабатывает ${tech.name}`);
        tech.effect(this, f, f.foe);
      }
      return;
    }

    if (f.attackTimer > 0) f.attackTimer -= dt;
    if (has(f, 'morok')) {
      this.morokAct(f);
      return;
    }
    if (this.tryUse(f, () => true)) return;
    if (f.attackTimer <= 0) {
      this.autoAttack(f);
      f.attackTimer = this.interval(f);
    }
  }

  private tickStatuses(f: Fighter): void {
    const dt = this.opts.dt;
    for (const s of f.statuses) {
      if (s.kind === 'dot') {
        const d = (s.dps ?? 0) * dt;
        f.hp -= d;
        if (s.src) {
          s.src.dealt += d;
          if (f.hp <= 0 && f.hp + d > 0) s.src.kills++;
        }
        if (s.drainTo) this.heal(s.drainTo, d * s.mag, true);
      } else if (s.kind === 'hot') {
        this.heal(f, s.mag * f.maxHp * dt);
      }
    }
    if (f.hp <= 0) {
      f.statuses = [];
      f.casting = null;
      return;
    }
    f.statuses = f.statuses.filter(s => {
      if (this.t < s.tEnd) return true;
      s.onEnd?.(f);
      return false;
    });
  }

  /** Морок: боец забывает наставления и берёт случайный готовый приём. */
  private morokAct(f: Fighter): void {
    if (f.attackTimer > 0) return;
    const ready = f.build.plan.map(p => p.tech).filter(tech => this.isReady(f, tech));
    if (ready.length > 0 && this.rng() < 0.5) {
      this.start(f, ready[Math.floor(this.rng() * ready.length)]);
    } else {
      this.autoAttack(f);
      f.attackTimer = this.interval(f);
    }
  }

  /**
   * Идёт по наставлениям сверху вниз и берёт первый готовый приём с верным условием.
   * Приём стартует не в тот же миг: боец реагирует с запаздыванием.
   */
  private tryUse(f: Fighter, filter: (tech: Tech) => boolean): boolean {
    if (f.pending) {
      const pending = f.pending;
      const item = f.build.plan.find(i => i.tech === pending.tech);
      const stillWanted = item !== undefined && filter(pending.tech) && this.isReady(f, pending.tech) && item.when(f, f.foe, this.t);
      if (!stillWanted) f.pending = null;
      else if (this.t >= pending.at) {
        f.pending = null;
        this.start(f, pending.tech);
        return true;
      } else return false;
    }

    for (const item of f.build.plan) {
      const tech = item.tech;
      if (!filter(tech) || !this.isReady(f, tech)) continue;
      if (!item.when(f, f.foe, this.t)) continue;
      const [min, max] = f.build.stance === 'tricky' ? TRICKY_REACTION : this.opts.reaction;
      const delay = min + (max - min) * this.rng();
      if (delay <= 0) {
        this.start(f, tech);
        return true;
      }
      f.pending = { tech, at: this.t + delay };
      return false;
    }
    return false;
  }

  private isReady(f: Fighter, tech: Tech): boolean {
    if ((f.cd[tech.id] ?? 0) > 0) return false;
    if (f.rage < tech.rage) return false;
    return tech.onlyBefore === undefined || this.t < tech.onlyBefore;
  }

  private start(f: Fighter, tech: Tech): void {
    f.rage -= tech.rage;
    f.cd[tech.id] = tech.cooldown;
    f.used[tech.id] = (f.used[tech.id] ?? 0) + 1;
    f.history.push({ tech, t: this.t });
    if (f.history.length > 20) f.history.shift();
    if (tech.windup <= 0) {
      this.note(`${f.name}: срабатывает ${tech.name}`);
      tech.effect(this, f, f.foe);
      return;
    }
    f.casting = { tech, t: 0, dur: tech.windup };
    this.note(`${f.name}: замах на ${tech.name} (${tech.windup.toFixed(1)} с)`);
  }

  private autoAttack(f: Fighter): void {
    const focus = this.f.length > 2 && this.opts.focusFire ? this.focusMul(f) : 1;
    this.damage(f, f.foe, this.attackPower(f), f.build.weapon.type, { isTech: false, focus });
  }

  /** Сосредоточенный огонь: если того же врага бьют ещё двое живых союзников, удар слабее на четверть. */
  private focusMul(f: Fighter): number {
    return f.allies.filter(a => a !== f && a.hp > 0 && a.foe === f.foe).length >= 2 ? 0.75 : 1;
  }

  /** Обычный удар вне очереди — для командных приёмов вроде «Залпа». */
  basicStrike(f: Fighter): void {
    if (f.hp <= 0) return;
    this.autoAttack(f);
    f.attackTimer = this.interval(f);
  }

  /** Снимает с живых врагов стороны щиты и заслоны («Сорвать заслон»). */
  stripDefense(src: Fighter): void {
    for (const foe of src.enemies) {
      if (foe.hp <= 0) continue;
      const before = foe.statuses.length;
      foe.statuses = foe.statuses.filter(s => s.kind !== 'shield' && s.kind !== 'cover');
      if (foe.statuses.length < before) this.note(`${foe.name}: сорваны щиты и заслон`);
    }
  }

  /** Выпускает подкрепление на сторону среди боя («Братва» стража, свита босса). Только в командном бою. */
  spawn(side: 0 | 1, build: Build): Fighter {
    if (this.f.length < 3) throw new Error('подкрепление — только в командном бою');
    const f = makeFighter(build);
    f.side = side;
    this.sides[side].push(f);
    this.f.push(f);
    for (const x of this.f) {
      x.allies = this.sides[x.side].filter(y => y !== x);
      x.enemies = this.sides[1 - x.side];
    }
    f.foe = f.enemies[0];
    this.note(`${f.name}: вступает в бой`);
    return f;
  }

  /** Поднимает павшего бойца («Живая вода»). */
  revive(f: Fighter, frac: number): void {    if (f.hp > 0) return;
    f.hp = Math.round(f.maxHp * frac);
    f.casting = null;
    f.pending = null;
    f.attackTimer = 0.4;
    f.stunCount = 0;
    f.stunWindowEnd = 0;
    this.note(`${f.name}: поднят с ${Math.round(frac * 100)}% здоровья`);
  }

  private interrupt(f: Fighter, src?: Fighter): void {
    if (!f.casting) return;
    // Воля даёт шанс удержать замах под ударом.
    if (this.rng() < this.willRes(f)) {
      this.note(`${f.name}: воля удержала замах на ${f.casting.tech.name}`);
      return;
    }
    const tech = f.casting.tech;
    f.casting = null;
    f.cd[tech.id] = tech.once ? tech.cooldown : Math.min(tech.cooldown, INTERRUPT_RETRY);
    f.rage = Math.min(RAGE_CAP, f.rage + tech.rage);
    f.interrupted++;
    (src ?? f.foe).interrupts++;
    this.note(`${f.name}: сбит замах на ${tech.name}`);
  }
}

// Живой боец реагирует на условие с запаздыванием 0,15–0,45 с — это правило игры.
const DEFAULTS: Options = {
  autoInterrupt: false,
  reaction: [0.15, 0.45],
  autoScale: 1,
  techScale: 1,
  variance: 0.1,
  form: 0,
  forms: null,
  timeLimit: 90,
  dt: 0.02,
  log: null,
  focusFire: true,
};

export function fight(a: Build, b: Build, seed: number, opts: Partial<Options> = {}): FightResult {
  const r = new Engine([[a], [b]], mulberry32(seed), { ...DEFAULTS, ...opts }).run();
  const [x, y] = r.fighters;
  return {
    winner: r.winner,
    time: r.time,
    hpFrac: [x.hp / x.maxHp, y.hp / y.maxHp],
    dmg: [x.dealt, y.dealt],
    healed: [x.healed, y.healed],
    byTime: r.byTime,
    used: [x.used, y.used],
    interrupted: [x.interrupted, y.interrupted],
    interrupts: [x.interrupts, y.interrupts],
  };
}

/** Бой сторон-массивов: улица 5 на 5, охота против нескольких врагов, стражи. */
export function teamFight(sides: [Build[], Build[]], seed: number, opts: Partial<Options> = {}): TeamResult {
  return new Engine(sides, mulberry32(seed), { ...DEFAULTS, ...opts }).run();
}
