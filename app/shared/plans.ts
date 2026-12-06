// Наставления для каждого класса и сборки для прогона.
// Первый набор — основной, остальные — ответы на разных противников.

import { NAMES, ORDER, TECHS, TEAM, TR, TUNING } from './classes.ts';
import type { Build, PlanItem, Tech, Trigger } from './engine.ts';

export { ORDER };

const { always, any, after, before, hpBelow, foeHpAbove, foeStunned, foeCasting, foeBuffed, not, foeHasFromMe, hasNegative, foeUsed } =
  TR;

type Bag = Record<string, Tech>;

/** Набор = порядок приёмов и по одному условию на каждый приём. */
const mkPlan = (bag: Bag, order: string[], when: Record<string, Trigger>): PlanItem[] =>
  order.map(id => ({ tech: bag[id], when: when[id] }));

export const PLANS: Record<string, PlanItem[][]> = {
  vitezya: [
    mkPlan(TECHS.vitezya, ['tresnut', 'stena', 'dyhanie', 'natisk'], {
      tresnut: any(foeCasting(), after(6)),
      stena: any(hpBelow(0.6), foeCasting('strike')),
      dyhanie: hpBelow(0.45),
      natisk: always,
    }),
    // щит с первой секунды: против убийцы, который бьёт исподтишка
    mkPlan(TECHS.vitezya, ['stena', 'tresnut', 'dyhanie', 'natisk'], {
      stena: any(before(1.5), hpBelow(0.6), foeCasting('strike')),
      tresnut: any(foeCasting(), after(6)),
      dyhanie: hpBelow(0.45),
      natisk: always,
    }),
    // оглушить первым, пока враг не усилился
    mkPlan(TECHS.vitezya, ['tresnut', 'stena', 'dyhanie', 'natisk'], {
      tresnut: any(before(1.5), foeCasting('heal', 'strike'), after(8)),
      stena: any(hpBelow(0.6), foeCasting('strike')),
      dyhanie: hpBelow(0.45),
      natisk: after(4),
    }),
    // лечиться пораньше, щит беречь до половины здоровья
    mkPlan(TECHS.vitezya, ['stena', 'dyhanie', 'tresnut', 'natisk'], {
      stena: any(hpBelow(0.5), foeCasting('strike')),
      dyhanie: hpBelow(0.65),
      tresnut: any(foeCasting(), after(6)),
      natisk: always,
    }),
  ],

  lovchiy: [
    mkPlan(TECHS.lovchiy, ['metka', 'kapkan', 'pritsel', 'perevyazat'], {
      metka: always,
      kapkan: any(foeCasting(), before(1.5)),
      pritsel: any(foeStunned, after(8)),
      perevyazat: hpBelow(0.5),
    }),
    // прицел в чужой замах: враг занят и не успеет поставить щит
    mkPlan(TECHS.lovchiy, ['metka', 'pritsel', 'kapkan', 'perevyazat'], {
      metka: always,
      pritsel: any(foeCasting(), after(12)),
      kapkan: any(before(1.5), foeCasting('heal')),
      perevyazat: hpBelow(0.5),
    }),
    // прицел первым, пока враг не готов отвечать
    mkPlan(TECHS.lovchiy, ['pritsel', 'metka', 'kapkan', 'perevyazat'], {
      pritsel: any(before(3), foeStunned),
      metka: always,
      kapkan: any(foeCasting(), after(6)),
      perevyazat: hpBelow(0.5),
    }),
    // капкан на каждый замах; прицел после того, как враг уже поставил щит
    mkPlan(TECHS.lovchiy, ['metka', 'kapkan', 'pritsel', 'perevyazat'], {
      metka: always,
      kapkan: foeCasting(),
      pritsel: any(foeUsed(2, 'defense'), foeStunned, after(20)),
      perevyazat: hpBelow(0.55),
    }),
  ],

  udalec: [
    mkPlan(TECHS.udalec, ['ispodtishka', 'podnozhka', 'zhila', 'skrytsya'], {
      ispodtishka: before(1),
      podnozhka: foeCasting('strike', 'hex', 'heal'),
      zhila: any(foeCasting('heal'), foeHpAbove(0.6)),
      skrytsya: any(hpBelow(0.4), foeCasting('strike')),
    }),
    // подножка первым, затем исподтишка по упавшему
    mkPlan(TECHS.udalec, ['podnozhka', 'ispodtishka', 'zhila', 'skrytsya'], {
      podnozhka: any(before(1.5), foeCasting('strike', 'hex', 'heal')),
      ispodtishka: any(foeStunned, before(3)),
      zhila: any(foeCasting('heal'), foeHpAbove(0.6)),
      skrytsya: any(hpBelow(0.4), foeCasting('strike')),
    }),
    // жила сразу: враг с первой секунды лечится хуже
    mkPlan(TECHS.udalec, ['ispodtishka', 'zhila', 'podnozhka', 'skrytsya'], {
      ispodtishka: before(1),
      zhila: any(foeCasting('heal'), before(6)),
      podnozhka: any(foeCasting('heal', 'strike'), after(10)),
      skrytsya: any(hpBelow(0.4), foeCasting('strike')),
    }),
    // прятаться от каждого сильного замаха
    mkPlan(TECHS.udalec, ['ispodtishka', 'skrytsya', 'podnozhka', 'zhila'], {
      ispodtishka: before(1),
      skrytsya: any(foeCasting('strike'), hpBelow(0.5)),
      podnozhka: any(foeCasting('heal'), after(10)),
      zhila: any(foeCasting('heal'), foeHpAbove(0.6)),
    }),
  ],

  volhv: [
    mkPlan(TECHS.volhv, ['sglaz', 'morok', 'vytjanut', 'grom'], {
      sglaz: always,
      morok: any(foeBuffed, after(5)),
      vytjanut: hpBelow(0.8),
      grom: always,
    }),
    // гром первым, пока враг не усилился
    mkPlan(TECHS.volhv, ['grom', 'sglaz', 'morok', 'vytjanut'], {
      grom: any(before(1), after(16)),
      sglaz: always,
      morok: any(foeBuffed, after(5)),
      vytjanut: hpBelow(0.8),
    }),
    // морок на чужой замах
    mkPlan(TECHS.volhv, ['sglaz', 'morok', 'vytjanut', 'grom'], {
      sglaz: any(foeBuffed, before(1)),
      morok: any(foeCasting('strike', 'heal'), foeBuffed),
      vytjanut: hpBelow(0.8),
      grom: always,
    }),
    // вытягивать пораньше, гром беречь для оглушённого
    mkPlan(TECHS.volhv, ['morok', 'sglaz', 'vytjanut', 'grom'], {
      morok: any(foeCasting('strike'), after(6)),
      sglaz: always,
      vytjanut: hpBelow(0.9),
      grom: any(foeStunned, after(8)),
    }),
  ],

  znahar: [
    mkPlan(TECHS.znahar, ['otvesti', 'belena', 'obereg', 'zagovorit'], {
      otvesti: hasNegative,
      belena: not(foeHasFromMe('poison')),
      obereg: any(foeCasting('strike'), hpBelow(0.7)),
      zagovorit: hpBelow(0.6),
    }),
    // оберег с первой секунды: против убийцы
    mkPlan(TECHS.znahar, ['obereg', 'otvesti', 'belena', 'zagovorit'], {
      obereg: any(before(1.5), hpBelow(0.7)),
      otvesti: hasNegative,
      belena: not(foeHasFromMe('poison')),
      zagovorit: hpBelow(0.6),
    }),
    // яд всякий раз, когда враг начинает лечиться; лечиться пораньше
    mkPlan(TECHS.znahar, ['otvesti', 'belena', 'zagovorit', 'obereg'], {
      otvesti: hasNegative,
      belena: any(foeCasting('heal'), not(foeHasFromMe('poison'))),
      zagovorit: hpBelow(0.7),
      obereg: any(foeCasting('strike'), hpBelow(0.5)),
    }),
  ],

  guslyar: [
    mkPlan(TECHS.guslyar, ['skaz', 'strashny', 'draznilka', 'tihaya'], {
      skaz: always,
      strashny: always,
      draznilka: always,
      tihaya: hpBelow(0.6),
    }),
    // страшный сказ на чужой замах
    mkPlan(TECHS.guslyar, ['skaz', 'strashny', 'draznilka', 'tihaya'], {
      skaz: always,
      strashny: any(foeCasting(), after(6)),
      draznilka: always,
      tihaya: hpBelow(0.6),
    }),
    // дразнилка на замах, чтобы сбивать чужие приёмы
    mkPlan(TECHS.guslyar, ['skaz', 'draznilka', 'strashny', 'tihaya'], {
      skaz: always,
      draznilka: any(foeCasting(), after(4)),
      strashny: always,
      tihaya: hpBelow(0.6),
    }),
    // сказ о славе позже, песню петь пораньше
    mkPlan(TECHS.guslyar, ['strashny', 'draznilka', 'tihaya', 'skaz'], {
      strashny: always,
      draznilka: always,
      tihaya: hpBelow(0.7),
      skaz: after(8),
    }),
  ],
};

export const buildAt = (id: string, planIndex: number): Build => ({
  id,
  name: NAMES[id],
  stats: TUNING[id].stats,
  weapon: TUNING[id].weapon,
  plan: PLANS[id][planIndex] ?? PLANS[id][0],
  dmgMul: TUNING[id].budget.dmg,
  hpMul: TUNING[id].budget.hp,
});

/** Сборки с основным набором наставлений. */
export const CLASSES: Record<string, Build> = Object.fromEntries(ORDER.map(id => [id, buildAt(id, 0)]));

/** Командная сборка: личные приёмы плюс два дружинных в свободных слотах (раздел 14). */
export const buildTeam = (id: string, planIndex = 0): Build => {
  const base = buildAt(id, planIndex);
  return { ...base, plan: [...base.plan, ...TEAM[id]] };
};
