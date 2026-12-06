// Модели врагов охоты: свои наборы приёмов вместо клонов классов (вопрос 14 реестра).
// «Волк» бьёт часто и рвёт жилу, «разбойник» метит и ставит капкан, «кикимора» морочит,
// «упырь» тянет силу. Масштаб задаёт полосу: 1 = герой 1-го уровня.
//   const wolf = mobWolf(0.5);

import { TECHS, TR } from './classes.ts';
import type { Build } from './engine.ts';

export const mobWolf = (scale: number): Build => ({
  id: 'wolf',
  name: 'Волк',
  stats: { power: 45, witchery: 10, agility: 70, fortitude: 30, will: 15 },
  weapon: { base: 17, interval: 1.6, type: 'phys', scale: 'power' },
  plan: [
    { tech: TECHS.udalec.zhila, when: TR.always },
    { tech: TECHS.udalec.podnozhka, when: TR.foeCasting('heal') },
  ],
  dmgMul: 0.8,
  hpMul: 0.8,
  scale,
});

export const mobRazboynik = (scale: number): Build => ({
  id: 'razboynik',
  name: 'Разбойник',
  stats: { power: 50, witchery: 10, agility: 55, fortitude: 35, will: 20 },
  weapon: { base: 19, interval: 1.7, type: 'phys', scale: 'power' },
  plan: [
    { tech: TECHS.lovchiy.metka, when: TR.always },
    { tech: TECHS.lovchiy.kapkan, when: TR.foeCasting('heal', 'strike') },
    { tech: TECHS.lovchiy.perevyazat, when: TR.hpBelow(0.45) },
  ],
  dmgMul: 0.95,
  hpMul: 0.9,
  scale,
});

export const mobKikimora = (scale: number): Build => ({
  id: 'kikimora',
  name: 'Кикимора',
  stats: { power: 10, witchery: 60, agility: 30, fortitude: 30, will: 30 },
  weapon: { base: 13, interval: 2.2, type: 'phys', scale: 'power' },
  plan: [
    { tech: TECHS.volhv.sglaz, when: TR.always },
    { tech: TECHS.volhv.morok, when: TR.foeCasting('heal', 'strike') },
  ],
  dmgMul: 1,
  hpMul: 0.75,
  scale,
});

export const mobUpyr = (scale: number): Build => ({
  id: 'upyr',
  name: 'Упырь',
  stats: { power: 30, witchery: 40, agility: 25, fortitude: 50, will: 20 },
  weapon: { base: 15, interval: 2.0, type: 'phys', scale: 'power' },
  plan: [
    { tech: TECHS.volhv.vytjanut, when: TR.hpBelow(0.85) },
    { tech: TECHS.udalec.zhila, when: TR.always },
  ],
  dmgMul: 0.9,
  hpMul: 1.05,
  scale,
});
