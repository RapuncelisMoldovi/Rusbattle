// Боевой сервер скелета: один запрос — один бой, ответ — запись событий.
// Тот же движок, что на стенде баланса; игрок наставляет — сервер считает.
import Fastify from 'fastify';
import { teamFight } from '../../shared/engine.ts';
import type { Build } from '../../shared/engine.ts';
import { NAMES, ORDER } from '../../shared/classes.ts';
import { buildAt } from '../../shared/plans.ts';
import { mobWolf } from '../../shared/mobs.ts';

const STANCES = ['fierce', 'guard', 'tricky'];

const app = Fastify({ logger: false });

// Любая ошибка — одного вида: { error: { code, message } }; статус-код сохраняется.
const fail = (code: string, message: string, status = 400) => Object.assign(new Error(message), { statusCode: status, code });
app.setErrorHandler((err, _req, reply) => {
  const e = err as Error & { statusCode?: number; code?: string };
  const status = e.statusCode ?? 500;
  reply.code(status).send({ error: { code: e.code ?? `ERR_${status}`, message: e.message } });
});
// «Не найдено» Fastify отправляет готовым телом мимо обработчика ошибок — ведём его туда же.
app.setNotFoundHandler((req, _reply) => {
  const { url, method } = req.raw;
  throw fail('FST_ERR_NOT_FOUND', `Route ${method}:${url} not found`, 404);
});

app.get('/api/classes', async () => ORDER.map(id => ({ id, name: NAMES[id] })));

// Схема тела: класс обязателен, стойка — одна из трёх; лишние поля отбрасываются.
app.post('/api/battle', {
  schema: {
    body: {
      type: 'object',
      required: ['classId'],
      properties: { classId: { type: 'string' }, stance: { type: 'string' } },
      additionalProperties: false,
    },
  },
}, async (req, _reply) => {
  const body = (req.body ?? {}) as { classId?: string; stance?: Build['stance'] };
  const classId = body.classId ?? 'vitezya';
  if (!ORDER.includes(classId)) throw fail('BAD_CLASS', 'нет такого класса');
  if (body.stance !== undefined && !STANCES.includes(body.stance)) throw fail('BAD_STANCE', 'нет такой стойки');
  const stance = body.stance;
  // Первый бой первого часа: план собран Ильёй (основной набор), волчья стая с Дороги на Карачарово.
  const hero: Build = { ...buildAt(classId, 0), stance };
  const wolves = Array.from({ length: 3 }, () => mobWolf(0.5));
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffff)) >>> 0;
  const log: string[] = [];
  const r = teamFight([[hero], wolves], seed, { form: 0.1, log, timeLimit: 90 });
  return {
    seed,
    winner: r.winner,
    time: Math.round(r.time * 100) / 100,
    wolvesAlive: r.survivors[1],
    hero: r.fighters.filter(f => f.side === 0).map(f => ({
      name: f.name,
      hp: Math.round(f.hp),
      maxHp: f.maxHp,
      dealt: Math.round(f.dealt),
      healed: Math.round(f.healed),
    })),
    log,
  };
});

app.listen({ port: 8787, host: '127.0.0.1' }).then(() => console.log('Боевой сервер: http://127.0.0.1:8787'));
