// Клиент скелета: выбор класса и стойки, запрос боя, проигрывание записи с ускорением.
type ClassInfo = { id: string; name: string };
type Battle = {
  seed: number;
  winner: number;
  time: number;
  wolvesAlive: number;
  hero: Array<{ name: string; hp: number; maxHp: number; dealt: number; healed: number }>;
  log: string[];
};

let classId = 'vitezya';
let stance = 'fierce';
let speed = 1;
let timers: ReturnType<typeof setTimeout>[] = [];

const $ = (id: string): HTMLElement => document.getElementById(id)!;

const clearTimers = (): void => {
  for (const t of timers) clearTimeout(t);
  timers = [];
};

async function init(): Promise<void> {
  const list: ClassInfo[] = await (await fetch('/api/classes')).json();
  const box = $('classes');
  for (const c of list) {
    const b = document.createElement('button');
    b.textContent = c.name;
    if (c.id === classId) b.classList.add('on');
    b.onclick = () => {
      classId = c.id;
      for (const x of Array.from(box.children)) x.classList.remove('on');
      b.classList.add('on');
    };
    box.appendChild(b);
  }
  for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-stance]'))) {
    b.onclick = () => {
      stance = b.dataset.stance ?? 'fierce';
      for (const x of document.querySelectorAll('[data-stance]')) x.classList.remove('on');
      b.classList.add('on');
    };
  }
  for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-speed]'))) {
    b.onclick = () => {
      speed = Number(b.dataset.speed ?? 1);
      for (const x of document.querySelectorAll('[data-speed]')) x.classList.remove('on');
      b.classList.add('on');
    };
  }
  $('fight').onclick = fight;
  $('skip').onclick = skip;
}

let last: Battle | null = null;

async function fight(): Promise<void> {
  clearTimers();
  $('log').textContent = '';
  $('result').textContent = '';
  ($('fight') as HTMLButtonElement).disabled = true;
  $('skip').disabled = false;
  $('status').textContent = 'Илья собирает наставления…';
  const res = await fetch('/api/battle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ classId, stance }),
  });
  last = (await res.json()) as Battle;
  $('status').textContent = `Бой посчитан за один запрос, сид ${last.seed}. Запись:`;
  replay(last);
}

function skip(): void {
  if (last) showResult(last, true);
}

function replay(b: Battle): void {
  const box = $('log');
  let prev = 0;
  let acc = 0;
  for (const line of b.log) {
    const m = line.match(/^\[\s*(\d+\.\d)/);
    const t = m ? Number(m[1]) : prev;
    acc += (t - prev) / speed;
    prev = t;
    timers.push(
      setTimeout(() => {
        box.textContent += line + '\n';
        box.scrollTop = box.scrollHeight;
      }, acc * 1000),
    );
  }
  timers.push(setTimeout(() => showResult(b, false), (acc + 0.4) * 1000));
}

function showResult(b: Battle, full: boolean): void {
  clearTimers();
  const box = $('log');
  if (full) box.textContent = b.log.join('\n') + '\n';
  const h = b.hero[0];
  const win = b.winner === 0 ? 'Победа!' : b.winner === -1 ? 'Ничья' : 'Стая одолела…';
  $('result').textContent =
    `${win} Бой ${b.time.toFixed(1)} с, волков осталось ${b.wolvesAlive}. ` +
    `${h.name}: здоровье ${h.hp}/${h.maxHp}, урона нанёс ${h.dealt}, вылечил ${h.healed}. Доля схватки видна в разборе: сид ${b.seed}.`;
  ($('fight') as HTMLButtonElement).disabled = false;
  $('skip').disabled = true;
  $('status').textContent = '';
}

init();
