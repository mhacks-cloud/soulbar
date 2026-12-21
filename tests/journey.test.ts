// Combate vivo: marcha, ondas configuráveis, aviso de chefe e formação.
import { describe, expect, it, vi } from 'vitest';
import { JOURNEY, MONSTERS, STAGES } from '../src/game/data';
import { formationSlots, MAX_PARTY, ROW_HOME } from '../src/game/combat/formation';
import { CombatSim } from '../src/game/combat/engine';
import { addHero, addMonster } from '../src/game/combat/factory';
import { CATCH_UP, Hunt, SPAWN_X, TRAVEL_ACCEL, TRAVEL_DECEL, type HuntEvent } from '../src/game/hunt/hunt';
import { GameSession } from '../src/game/session';
import { chooseClass, newGame } from '../src/game/state/state';
import type { ClassId, StageDef } from '../src/game/types';

const DT = 1 / 20;
const LAYOUT_W = 570;

function hunt(cls: ClassId, stage: StageDef | string = '1.0', level = 12, seed = 5) {
  const state = chooseClass(newGame(1), cls);
  state.character.level = level;
  const stages = typeof stage === 'string' ? STAGES : { ...STAGES, [stage.id]: stage };
  const h = new Hunt(() => state, typeof stage === 'string' ? stage : stage.id, 'farm', { stages, seed });
  const events: HuntEvent[] = [];
  h.events.on((e) => events.push(e));
  return { h, events, state };
}

describe('marcha e encontros', () => {
  it('é determinística: mesma seed, mesma distância, mesmos abates', () => {
    const a = hunt('mage');
    const b = hunt('mage');
    for (let i = 0; i < 3000; i++) { a.h.step(DT); b.h.step(DT); }
    expect(a.h.distance).toBeGreaterThan(200);
    expect(a.h.distance).toBe(b.h.distance);
    expect(a.h.kills).toBe(b.h.kills);
  });

  it('caminha entre as ondas e para quando encontra os inimigos', () => {
    const { h, events } = hunt('warrior');
    let marchedWhileFighting = false;
    for (let i = 0; i < 2400; i++) {
      h.step(DT);
      const enemies = h.sim.units.filter((u) => u.side === 'enemy' && u.state !== 'dead');
      const hero = h.sim.units.find((u) => u.side === 'hero')!;
      // nunca rola o cenário com um inimigo colado no herói
      if (h.marching && enemies.some((e) => Math.abs(e.x - hero.x) < 40)) marchedWhileFighting = true;
    }
    expect(marchedWhileFighting).toBe(false);
    expect(events.some((e) => e.type === 'march')).toBe(true);
    expect(events.some((e) => e.type === 'encounter')).toBe(true);
    expect(h.distance).toBeGreaterThan(0);
  });

  it('a distância só cresce e prevDistance acompanha o passo anterior', () => {
    const { h } = hunt('archer');
    let last = 0;
    for (let i = 0; i < 1500; i++) {
      h.step(DT);
      expect(h.distance).toBeGreaterThanOrEqual(last);
      expect(h.prevDistance).toBe(last);
      last = h.distance;
    }
  });

  it('os inimigos nascem fora da faixa visível e nunca em cima do herói', () => {
    const { h } = hunt('healer');
    const seen = new Set<number>();
    for (let i = 0; i < 4000; i++) {
      h.step(DT);
      const hero = h.sim.units.find((u) => u.side === 'hero')!;
      for (const u of h.sim.units) {
        if (u.side !== 'enemy' || seen.has(u.id)) continue;
        seen.add(u.id);
        expect(u.x).toBeGreaterThanOrEqual(LAYOUT_W);
        expect(u.x - hero.x).toBeGreaterThan(200);
      }
    }
    expect(seen.size).toBeGreaterThan(6);
  });
});

describe('transição entre ondas', () => {
  for (const cls of ['warrior', 'mage', 'archer', 'healer'] as ClassId[]) {
    it(`${cls}: sem inimigos, não dá meia-volta e volta à vaga com suavidade`, () => {
      const { h } = hunt(cls, '1.0', 16, 11);
      let lastV = 0, prevX = NaN, cleared = 0, maxBack = 0, maxJump = 0, turned = 0, turnedFar = 0;
      for (let i = 0; i < 4000; i++) {
        const hadEnemies = h.sim.hasEnemies();
        h.step(DT);
        const hero = h.sim.units.find((u) => u.side === 'hero')!;
        const dv = Math.abs(h.scrollV - lastV);
        maxJump = Math.max(maxJump, dv);
        lastV = h.scrollV;
        const foes = h.sim.units.filter((u) => u.side === 'enemy' && u.state !== 'dead' && !u.removed);
        const nearest = Math.min(...foes.map((u) => Math.abs(u.x - hero.x)));
        if (foes.length && nearest > 140 && hero.state === 'move' && hero.facing < 0) turnedFar++;
        if (!h.sim.hasEnemies() && hero.state !== 'dead') {
          if (hadEnemies) cleared++;
          if (hero.facing < 0) turned++;
          if (!Number.isNaN(prevX)) maxBack = Math.max(maxBack, prevX - hero.x);
          prevX = hero.x;
        } else prevX = NaN;
      }
      expect(cleared).toBeGreaterThan(3);
      // nunca vira de costas para a jornada sem inimigo à vista
      expect(turned).toBe(0);
      // com inimigo ainda longe, também não anda de costas
      expect(turnedFar).toBe(0);
      // o recuo na tela é só o retorno suave (nunca a velocidade inteira do chão)
      expect(maxBack).toBeLessThanOrEqual(CATCH_UP.max * DT + 1e-6);
      // a velocidade da caminhada muda aos poucos
      expect(maxJump).toBeLessThanOrEqual(Math.max(TRAVEL_ACCEL, TRAVEL_DECEL) * DT + 1e-6);
    });
  }

  it('o herói à frente da vaga se aproxima dela de forma contínua, sem parar e sem saltar', () => {
    const { h } = hunt('warrior', '1.0', 16, 3);
    // espera a primeira vez que a onda acaba com o herói bem à frente
    let hero = h.sim.units.find((u) => u.side === 'hero')!;
    for (let i = 0; i < 4000 && !(!h.sim.hasEnemies() && hero.x - hero.homeX > 40); i++) {
      h.step(DT);
      hero = h.sim.units.find((u) => u.side === 'hero')!;
    }
    const gaps: number[] = [];
    for (let i = 0; i < 60 && !h.sim.hasEnemies(); i++) { h.step(DT); gaps.push(hero.x - hero.homeX); }
    expect(gaps.length).toBeGreaterThan(20);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeLessThanOrEqual(gaps[i - 1] + 1e-9);
    expect(gaps[gaps.length - 1]).toBeLessThan(gaps[0]);
  });
});

describe('ondas configuráveis', () => {
  const base = STAGES['1.0'];

  it('respeita quantidade, intervalo e variante resistente vindos dos dados', () => {
    const stage: StageDef = {
      ...base, id: 'ondas', killsToBoss: 99,
      waves: [{ monsters: [['ghoul', 2, 'tough'], ['wolf', 1]], stagger: 1, elite: false }],
    };
    const { h, events } = hunt('warrior', stage, 30);
    const times: number[] = [];
    h.simEvents.on((e) => { if (e.type === 'spawn') times.push(h.time); });
    for (let i = 0; i < 200 && times.length < 3; i++) h.step(DT);
    const enemies = h.sim.units.filter((u) => u.side === 'enemy');
    expect(enemies.length).toBe(3);
    expect(enemies.filter((u) => u.isTough).length).toBe(2);
    expect(enemies.every((u) => !u.isElite)).toBe(true);
    // um a cada segundo
    expect(times[1] - times[0]).toBeCloseTo(1, 1);
    expect(times[2] - times[1]).toBeCloseTo(1, 1);
    const wave = events.find((e) => e.type === 'wave');
    expect(wave && wave.type === 'wave' && wave.size).toBe(3);
  });

  it('o monstro resistente tem mais vida e recompensa, e nunca vale para chefes', () => {
    const sim = new CombatSim({ seed: 1 });
    const normal = addMonster(sim, 'ghoul', 600, 1);
    const tough = addMonster(sim, 'ghoul', 640, 1, { tough: true });
    expect(tough.stats.maxHp).toBeGreaterThan(normal.stats.maxHp * 1.5);
    expect(tough.xp).toBeGreaterThan(normal.xp);
    const bossId = base.boss!;
    const boss = addMonster(sim, bossId, 680, 1, { boss: true, tough: true });
    expect(boss.isTough).toBeFalsy();
  });

  it('o crescimento por dificuldade tem teto', () => {
    const stage: StageDef = {
      ...base, id: 'cresce', difficulty: 50, killsToBoss: 99,
      waves: [{ monsters: [['ghoul', 1]], growth: 5, elite: false }],
    };
    const { events, h } = hunt('warrior', stage, 30);
    for (let i = 0; i < 40; i++) h.step(DT);
    const wave = events.find((e) => e.type === 'wave');
    expect(wave && wave.type === 'wave' && wave.size).toBe(1 + 3);
  });

  it('todos os estágios têm ondas válidas', () => {
    for (const st of Object.values(STAGES)) {
      expect(st.waves.length, st.id).toBeGreaterThan(0);
      for (const w of st.waves) {
        expect(w.monsters.length, st.id).toBeGreaterThan(0);
        for (const [id, n, variant] of w.monsters) {
          expect(MONSTERS[id], `${st.id}: ${id}`).toBeTruthy();
          expect(n).toBeGreaterThan(0);
          if (variant) expect(['tough', 'elite']).toContain(variant);
        }
      }
    }
  });
});

describe('chefe', () => {
  it('avisa antes de aparecer, e o aviso termina quando ele surge', () => {
    const stage: StageDef = { ...STAGES['1.0'], id: 'chefe', killsToBoss: 1, waves: [{ monsters: [['ghoul', 1]], elite: false }] };
    const { h, events } = hunt('mage', stage, 40);
    let warnedAt = -1, spawnedAt = -1;
    for (let i = 0; i < 2400 && spawnedAt < 0; i++) {
      h.step(DT);
      if (warnedAt < 0 && events.some((e) => e.type === 'bossIncoming')) warnedAt = h.time;
      if (events.some((e) => e.type === 'bossSpawned')) spawnedAt = h.time;
    }
    expect(warnedAt).toBeGreaterThan(0);
    expect(spawnedAt - warnedAt).toBeGreaterThan(1);
    expect(h.bossWarning).toBe(0);
    const boss = h.sim.units.find((u) => u.isBoss)!;
    expect(boss.x).toBeGreaterThanOrEqual(SPAWN_X);
  });
});

describe('a simulação não depende da taxa de quadros', () => {
  function run(frame: number) {
    const state = chooseClass(newGame(1), 'archer');
    state.character.level = 10;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(31);
    const session = new GameSession(state);
    clock.mockRestore();
    session.startHunt('1.0');
    let t = 0;
    while (t < 90 - 1e-9) { session.update(frame); t += frame; }
    const h = session.hunt!;
    return { d: h.distance, kills: h.kills, gold: state.character.gold, xp: state.character.xp };
  }

  it('30, 60 e 144 quadros por segundo dão o mesmo resultado', () => {
    const a = run(1 / 30), b = run(1 / 60), c = run(1 / 144);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(a.kills).toBeGreaterThan(3);
  });
});

describe('formação para até 4 jogadores', () => {
  it('distribui as fileiras sem sobrepor e corta no limite', () => {
    const slots = formationSlots(['front', 'front', 'mid', 'back', 'back']);
    expect(slots.length).toBe(MAX_PARTY);
    expect(new Set(slots).size).toBe(slots.length);
    expect(slots[0]).toBe(ROW_HOME.front);
    expect(slots[2]).toBe(ROW_HOME.mid);
    expect(slots[3]).toBe(ROW_HOME.back);
  });

  it('heróis da mesma fileira ficam em posições diferentes', () => {
    const sim = new CombatSim({ seed: 2 });
    const state = chooseClass(newGame(1), 'warrior');
    const a = addHero(sim, state);
    const b = addHero(sim, state);
    expect(a.homeX).not.toBe(b.homeX);
  });
});

describe('dados da jornada', () => {
  it('cada estágio tem camadas e todos os estágios de STAGES estão cobertos', () => {
    for (const id of Object.keys(STAGES)) {
      const j = JOURNEY.stages[id];
      expect(j, id).toBeTruthy();
      expect(j.far.length + j.props.length, id).toBeGreaterThan(0);
    }
    expect(JOURNEY.parallax.far).toBeLessThan(JOURNEY.parallax.mid);
    expect(JOURNEY.parallax.mid).toBeLessThan(JOURNEY.parallax.ground);
  });
});
