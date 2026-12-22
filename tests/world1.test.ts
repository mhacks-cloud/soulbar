// Fase 4: o Mundo do Caos completo (1.0 a 1.9), com bestiário, chefes, equipamentos e materiais.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CLASSES, ITEM_BASES, MATERIALS, MONSTERS, STAGES } from '../src/game/data';
import itemsData from '../src/game/data/items.json';
import { Hunt, type HuntEvent } from '../src/game/hunt/hunt';
import { GameSession } from '../src/game/session';
import { chooseClass, deserialize, migrate, newGame } from '../src/game/state/state';
import { CLASS_IDS, type StageDef } from '../src/game/types';
import before from './fixtures/world1-before-phase4.json';
import v1 from './fixtures/save-v0.0.1.json';

const CHAOS = ['1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9'];
const ORIGINAL = Object.keys(before.monsters);
const isBoss = (id: string) => (MONSTERS[id].tags ?? []).includes('boss');
const speciesOf = (st: StageDef) => new Set(st.waves!.flatMap((w) => w.monsters.map((m) => m[0])));
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as { frames: Record<string, unknown>; animations: Record<string, string[]> };
const atlas = json('public/assets/atlas.json');
const bestiary = json('public/assets/bestiary.json');
const hasAnim = (name: string) => !!(atlas.animations[name] ?? bestiary.animations[name]);
const hasFrame = (name: string) => !!(atlas.frames[name] ?? bestiary.frames[name] ?? atlas.animations[name] ?? bestiary.animations[name]);

describe('Mundo do Caos: estágios', () => {
  it('1.0 a 1.9 estão liberados, encadeados, e o Mundo 2 continua fechado', () => {
    CHAOS.forEach((id, i) => {
      expect(STAGES[id].available, id).toBe(true);
      expect(STAGES[id].next).toBe(i < CHAOS.length - 1 ? CHAOS[i + 1] : '2.0');
    });
    expect(STAGES['2.0'].available).toBe(false);
    for (const st of Object.values(STAGES)) if (st.world !== 'chaos') expect(st.available, st.id).toBe(false);
  });

  it('preserva nomes, cenários, níveis recomendados e dificuldade já definidos', () => {
    for (const [id, old] of Object.entries(before.stages)) {
      const st = STAGES[id];
      expect({ name: st.name, level: st.level, difficulty: st.difficulty, scene: st.scene, next: st.next ?? null }, id).toEqual(old);
    }
  });

  it('o 1.0 e os quatro monstros originais não mudaram', () => {
    expect(STAGES['1.0']).toEqual(before.stage);
    for (const id of ORIGINAL) expect(MONSTERS[id], id).toEqual(before.monsters[id as keyof typeof before.monsters]);
    expect((itemsData.drops as Record<string, unknown>)['1.0']).toEqual(before.drops10);
  });

  it('cada estágio tem chefe exclusivo, monstros característicos, elites e materiais próprios', () => {
    const bosses = CHAOS.map((id) => STAGES[id].boss);
    expect(new Set(bosses).size).toBe(10);
    for (const b of bosses) expect(isBoss(b), b).toBe(true);
    let prev = new Set<string>();
    for (const id of CHAOS.slice(1)) {
      const st = STAGES[id];
      const here = speciesOf(st);
      const fresh = [...here].filter((m) => !ORIGINAL.includes(m));
      // pode reaproveitar espécies, mas cada região tem as suas e não repete a anterior
      expect(fresh.length, id).toBeGreaterThanOrEqual(2);
      expect([...here].every((m) => prev.has(m)), id).toBe(false);
      expect(st.waves!.some((w) => w.monsters.some((m) => m[2] === 'tough')), id).toBe(true);
      expect(st.materials.length, id).toBe(2);
      expect(st.materials.some((m) => MATERIALS[m]?.stage === id), id).toBe(true);
      prev = here;
    }
  });
});

describe('Mundo do Caos: bestiário', () => {
  const species = Object.keys(MONSTERS).filter((id) => !isBoss(id));

  it('tem de 30 a 45 espécies e 10 chefes', () => {
    expect(species.length).toBeGreaterThanOrEqual(30);
    expect(species.length).toBeLessThanOrEqual(45);
    expect(Object.keys(MONSTERS).filter(isBoss).length).toBe(10);
  });

  it('toda espécie nova tem habilidade própria e duas variantes de elite', () => {
    for (const id of species.filter((s) => !ORIGINAL.includes(s))) {
      const m = MONSTERS[id];
      expect(m.skills?.length ?? 0, id).toBeGreaterThanOrEqual(1);
      expect(m.elites?.length ?? 0, id).toBeGreaterThanOrEqual(2);
      expect(m.lore, id).toBeTruthy();
    }
    for (const id of Object.keys(MONSTERS).filter(isBoss).filter((b) => !ORIGINAL.includes(b))) expect(MONSTERS[id].skills?.length ?? 0, id).toBeGreaterThanOrEqual(2);
  });

  it('todo monstro tem animações e projéteis desenhados (atlas original ou bestiário)', () => {
    for (const [id, m] of Object.entries(MONSTERS)) {
      for (const a of ['idle', 'walk', 'attack', 'hurt', 'death']) expect(hasAnim(`mon_${m.sprite}_${a}`), `${id} ${a}`).toBe(true);
      const fx = [m.attack.projectile, ...(m.skills ?? []).map((s) => s.projectile)].filter(Boolean) as string[];
      for (const f of fx) expect(hasFrame(f) || hasAnim(f), `${id} ${f}`).toBe(true);
    }
    // o bestiário não sobrescreve nenhum quadro do atlas protegido
    for (const name of Object.keys(bestiary.frames)) expect(atlas.frames[name], name).toBeUndefined();
  });
});

describe('Mundo do Caos: equipamentos e materiais', () => {
  const fresh = ITEM_BASES.filter((b) => (b.minLevel ?? 1) >= 4);

  it('as quatro classes ganham famílias novas em toda a faixa de níveis', () => {
    for (const c of CLASS_IDS) {
      const mine = fresh.filter((b) => !b.classes || b.classes.includes(c));
      expect(mine.length, CLASSES[c].name).toBeGreaterThanOrEqual(5);
      expect(mine.some((b) => b.slot === 'mainHand'), c).toBe(true);
      expect(Math.max(...mine.map((b) => b.minLevel ?? 1)), c).toBeGreaterThanOrEqual(19);
    }
  });

  it('cada estágio novo solta itens do seu nível e todos os materiais têm nome e origem', () => {
    const drops = itemsData.drops as Record<string, { base: string; chance: number }[]>;
    for (const id of CHAOS.slice(1)) {
      const table = drops[id] ?? [];
      const st = STAGES[id];
      expect(table.length, id).toBeGreaterThan(0);
      for (const d of table) expect(ITEM_BASES.some((b) => b.id === d.base), d.base).toBe(true);
      // ao menos uma base que só começa a cair perto deste estágio
      expect(table.some((d) => { const min = ITEM_BASES.find((b) => b.id === d.base)!.minLevel ?? 1; return min > 1 && min <= st.level + 6 && min >= st.level - 6; }), id).toBe(true);
      expect(table.reduce((s, d) => s + d.chance, 0), id).toBeLessThan(1);
    }
    const names = Object.values(MATERIALS).map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    for (const st of Object.values(STAGES)) for (const m of st.materials) expect(MATERIALS[m], `${st.id} ${m}`).toBeDefined();
  });
});

describe('Mundo do Caos: invocações', () => {
  it('o invocador respeita o limite, e os lacaios não dão recompensa nem contam abates', () => {
    const arena: StageDef = { ...STAGES['1.3'], id: 'arena', waves: [{ monsters: [['skeleton', 1]] }], killsToBoss: 1, boss: 'necromancer', next: null };
    const state = chooseClass(newGame(1), 'healer');
    state.character.level = 18;
    const hunt = new Hunt(() => state, 'arena', 'farm', { stages: { arena }, seed: 5 });
    const events: HuntEvent[] = [];
    hunt.events.on((e) => events.push(e));
    let maxSummons = 0;
    for (let i = 0; i < 20 * 240; i++) {
      hunt.step(0.05);
      const live = hunt.sim.units.filter((u) => u.isSummon && u.state !== 'dead' && !u.removed);
      maxSummons = Math.max(maxSummons, live.length);
      for (const u of live) { expect(u.xp).toBe(0); expect(u.gold).toBe(0); }
    }
    expect(maxSummons).toBeGreaterThan(0);
    expect(maxSummons).toBeLessThanOrEqual(hunt.sim.maxSummons);
    const kills = events.filter((e) => e.type === 'kill');
    expect(kills.some((e) => e.type === 'kill' && e.summon)).toBe(true);
  });

  it('a sessão ignora o abate de lacaios invocados', () => {
    const session = new GameSession(chooseClass(newGame(1), 'mage'));
    session.state.character.huntMode = 'farm';
    session.startHunt('1.0');
    const before = session.state.stats.kills;
    (session.hunt!.events as unknown as { emit(e: HuntEvent): void }).emit({ type: 'kill', monsterId: 'skeleton', xp: 0, gold: 0, elite: false, boss: false, x: 300, summon: true });
    expect(session.state.stats.kills).toBe(before);
  });
});

describe('Mundo do Caos: avanço automático', () => {
  it('recua depois de três quedas e volta a avançar sozinho ao ganhar níveis', () => {
    const easy: StageDef = { ...STAGES['1.0'], id: 'facil', level: 1, difficulty: 0.25, waves: [{ monsters: [['ghoul', 1]] }], killsToBoss: 2, next: 'dificil' };
    const hard: StageDef = { ...easy, id: 'dificil', difficulty: 60, next: null };
    const state = chooseClass(newGame(1), 'warrior');
    state.character.level = 5;
    const hunt = new Hunt(() => state, 'facil', 'advance', { stages: { facil: easy, dificil: hard }, seed: 4 });
    const events: HuntEvent[] = [];
    hunt.events.on((e) => events.push(e));
    let retreatAt = -1;
    for (let i = 0; i < 20 * 900 && retreatAt < 0; i++) {
      hunt.step(0.05);
      if (events.some((e) => e.type === 'retreat')) retreatAt = i;
    }
    expect(retreatAt).toBeGreaterThan(0);
    expect(hunt.stage.id).toBe('facil');
    expect(hunt.mode).toBe('farm');
    // sem subir de nível, continua coletando no estágio anterior
    for (let i = 0; i < 20 * 120; i++) hunt.step(0.05);
    expect(hunt.mode).toBe('farm');
    // dois níveis acima do recuo: no próximo chefe vencido, o avanço volta
    state.character.level = 7;
    for (let i = 0; i < 20 * 240 && hunt.mode === 'farm'; i++) hunt.step(0.05);
    expect(events.some((e) => e.type === 'modeChanged' && e.mode === 'advance')).toBe(true);
  });
});

describe('Mundo do Caos: saves existentes', () => {
  it('um save da v0.0.1 abre sem perder nada e enxerga o mundo liberado', () => {
    const s = deserialize(JSON.stringify(v1));
    const session = new GameSession(s);
    expect(session.state.character.level).toBe(8);
    expect(session.state.world.unlocked).toContain('1.0');
    // estágios novos aparecem conforme o jogador vence o anterior; nada é liberado de graça
    for (const id of CHAOS.slice(2)) expect(session.state.world.unlocked.includes(id) && !s.world.unlocked.includes(id)).toBe(false);
    expect(() => session.startHunt('1.0')).not.toThrow();
  });

  it('quem já tinha o 1.1 liberado pode caçar nele', () => {
    const s = migrate(JSON.parse(JSON.stringify(chooseClass(newGame(1), 'archer'))));
    s.world.unlocked = ['1.0', '1.1'];
    s.character.huntMode = 'farm';
    const session = new GameSession(s);
    session.startHunt('1.1');
    expect(session.hunt?.stage.id).toBe('1.1');
  });
});
