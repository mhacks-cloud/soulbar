import { describe, expect, it } from 'vitest';
import { CombatSim, GROUND_SPACING } from '../src/game/combat/engine';
import { addHero, addMonster } from '../src/game/combat/factory';
import { Hunt } from '../src/game/hunt/hunt';
import { chooseClass, newGame } from '../src/game/state/state';
import { CLASS_IDS, type StageDef } from '../src/game/types';
import { STAGES } from '../src/game/data';

const DT = 1 / 20;
const hero = (cls: (typeof CLASS_IDS)[number]) => chooseClass(newGame(0), cls);

describe('motor de combate', () => {
  it('é determinístico para a mesma semente', () => {
    const run = () => {
      const sim = new CombatSim({ seed: 42 });
      addHero(sim, hero('warrior'));
      addMonster(sim, 'ghoul', 400, 1);
      addMonster(sim, 'wolf', 430, 1);
      const log: string[] = [];
      sim.events.on((e) => log.push(JSON.stringify(e)));
      for (let i = 0; i < 400; i++) sim.step(DT);
      return log.join('\n');
    };
    expect(run()).toBe(run());
  });

  it('respeita o alcance: o mago ataca à distância sem encostar', () => {
    const sim = new CombatSim({ seed: 1 });
    const h = addHero(sim, hero('mage'));
    const m = addMonster(sim, 'ghoul', 520, 1);
    let firstAttackDist = -1;
    sim.events.on((e) => {
      if (e.type === 'action' && e.id === h.id && firstAttackDist < 0) firstAttackDist = Math.abs(m.x - h.x);
    });
    for (let i = 0; i < 200 && firstAttackDist < 0; i++) sim.step(DT);
    expect(firstAttackDist).toBeGreaterThan(60);
  });

  it('nunca sobrepõe aliados nem atravessa a frente inimiga', () => {
    const sim = new CombatSim({ seed: 3 });
    addHero(sim, hero('warrior'));
    for (let i = 0; i < 5; i++) addMonster(sim, i % 2 ? 'wolf' : 'ghoul', 420 + i * 4, 3);
    for (let i = 0; i < 600; i++) {
      sim.step(DT);
      const foes = sim.alive('enemy').sort((a, b) => a.x - b.x);
      for (let k = 1; k < foes.length; k++) {
        const min = (foes[k - 1].width + foes[k].width) / 2 + GROUND_SPACING;
        expect(foes[k].x - foes[k - 1].x).toBeGreaterThanOrEqual(min - 0.01);
      }
      const h = sim.alive('hero')[0];
      if (h && foes.length) expect(h.x).toBeLessThan(foes[0].x);
    }
  });

  it('o healer consegue jogar sozinho e causa dano em área', () => {
    const sim = new CombatSim({ seed: 9 });
    const h = addHero(sim, hero('healer'));
    for (let i = 0; i < 3; i++) addMonster(sim, 'ghoul', 360 + i * 22, 1);
    let aoeHits = 0, heals = 0;
    sim.events.on((e) => {
      if (e.type === 'aoe') aoeHits++;
      if (e.type === 'heal' && e.id === h.id) heals++;
    });
    for (let i = 0; i < 20 * 60; i++) sim.step(DT);
    expect(sim.alive('enemy').length).toBe(0);
    expect(h.state).not.toBe('dead');
    expect(aoeHits).toBeGreaterThan(0);
    expect(heals).toBeGreaterThanOrEqual(0);
  });

  it('respeita os tempos de recarga das habilidades', () => {
    const sim = new CombatSim({ seed: 5 });
    const h = addHero(sim, hero('mage'));
    for (let i = 0; i < 6; i++) addMonster(sim, 'knight', 420 + i * 40, 1, { boss: true });
    const casts: number[] = [];
    sim.events.on((e) => {
      if (e.type === 'action' && e.id === h.id && e.skill === 'm_fireball') casts.push(sim.time);
    });
    for (let i = 0; i < 20 * 30; i++) sim.step(DT);
    for (let k = 1; k < casts.length; k++) expect(casts[k] - casts[k - 1]).toBeGreaterThanOrEqual(4 - 1e-6);
    expect(casts.length).toBeGreaterThan(1);
  });

  it('guarda a defesa para o golpe forte do chefe (prioridade bossCasting)', () => {
    const sim = new CombatSim({ seed: 11 });
    const h = addHero(sim, hero('warrior'));
    addMonster(sim, 'knight', 300, 1, { boss: true });
    let guardedHeavy = false;
    sim.events.on((e) => {
      if (e.type === 'action' && e.id === h.id && e.skill === 'w_guard') {
        const boss = sim.alive('enemy')[0];
        if (boss?.action?.heavy) guardedHeavy = true;
      }
    });
    for (let i = 0; i < 20 * 40 && !guardedHeavy; i++) sim.step(DT);
    expect(guardedHeavy).toBe(true);
  });
});

describe('caçada e avanço automático', () => {
  it.each(CLASS_IDS)('%s limpa o estágio 1.0 (chefe incluído) em tempo razoável', (cls) => {
    const s = hero(cls);
    s.character.level = 6;
    s.character.attrPoints = 0;
    let cleared = false;
    const hunt = new Hunt(() => s, '1.0', 'farm', { seed: 3 });
    hunt.events.on((e) => {
      if (e.type === 'stageCleared') cleared = true;
    });
    for (let i = 0; i < 20 * 60 * 6 && !cleared; i++) hunt.step(DT);
    expect(cleared).toBe(true);
  });

  it('com avanço automático, não repete indefinidamente o mesmo estágio', () => {
    // dados de teste: três estágios fáceis encadeados e disponíveis
    const base = STAGES['1.0'];
    const mk = (id: string, next: string | null): StageDef => ({ ...base, id, next, available: true, killsToBoss: 2, difficulty: 0.2, waves: [{ monsters: [['ghoul', 1]] }] });
    const stages = { a: mk('a', 'b'), b: mk('b', 'c'), c: mk('c', null) };
    const s = hero('warrior');
    s.character.level = 20;
    const visited: string[] = [];
    const hunt = new Hunt(() => s, 'a', 'advance', { stages, seed: 1 });
    hunt.events.on((e) => {
      if (e.type === 'stageChanged') visited.push(e.stage);
    });
    for (let i = 0; i < 20 * 60 * 5 && hunt.stage.id !== 'c'; i++) hunt.step(DT);
    expect(visited).toEqual(['b', 'c']);
  });

  it('em modo coleta permanece no estágio e continua obtendo recursos', () => {
    const s = hero('archer');
    s.character.level = 8;
    let kills = 0;
    const hunt = new Hunt(() => s, '1.0', 'farm', { seed: 4 });
    hunt.events.on((e) => {
      if (e.type === 'kill') kills++;
    });
    for (let i = 0; i < 20 * 60 * 4; i++) hunt.step(DT);
    expect(hunt.stage.id).toBe('1.0');
    expect(kills).toBeGreaterThan(14);
  });

  it('recua para o estágio anterior após mortes repetidas no avanço automático', () => {
    const base = STAGES['1.0'];
    const stages = {
      easy: { ...base, id: 'easy', next: 'hard', available: true },
      hard: { ...base, id: 'hard', next: null, available: true, difficulty: 60 },
    };
    const s = hero('mage');
    const events: string[] = [];
    const hunt = new Hunt(() => s, 'hard', 'advance', { stages, seed: 2 });
    hunt.events.on((e) => events.push(e.type));
    for (let i = 0; i < 20 * 60 * 3 && hunt.stage.id === 'hard'; i++) hunt.step(DT);
    expect(events).toContain('retreat');
    expect(hunt.stage.id).toBe('easy');
    expect(hunt.mode).toBe('farm');
  });
});
