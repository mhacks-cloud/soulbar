import { describe, expect, it, vi } from 'vitest';
import { STAGES } from '../src/game/data';
import { Hunt, type HuntEvent, type HuntMode } from '../src/game/hunt/hunt';
import { xpToNext } from '../src/game/progression/leveling';
import { GameSession } from '../src/game/session';
import { chooseClass, newGame } from '../src/game/state/state';
import type { StageDef } from '../src/game/types';

const DT = 1 / 20;
const arena: StageDef = {
  ...STAGES['1.0'], id: 'teste', level: 1, difficulty: 0.25,
  waves: [{ monsters: [['ghoul', 1]] }], killsToBoss: 3, next: 'bloqueado',
};
const stages = { teste: arena, bloqueado: { ...arena, id: 'bloqueado', available: false } };

function testHunt(mode: HuntMode) {
  const state = chooseClass(newGame(1), 'warrior');
  state.character.level = 20;
  const hunt = new Hunt(() => state, arena.id, mode, { stages, seed: 9 });
  const events: HuntEvent[] = [];
  hunt.events.on((e) => events.push(e));
  for (let step = 0; step < 2400; step++) hunt.step(DT);
  return { hunt, events };
}

describe('caçadas da Fase 2', () => {
  it('encerra combate após o chefe e pede retorno ao descanso uma vez', () => {
    const { events } = testHunt('rest');
    const order = events.map((e) => e.type);
    expect(order).toContain('stageCleared');
    expect(order.filter((type) => type === 'restRequested')).toHaveLength(1);
    expect(order.at(-1)).toBe('restRequested');
    expect(events.filter((e) => e.type === 'kill' && e.boss)).toHaveLength(1);
  });

  it('troca para coleta em estágio terminal e recompensa elite e chefe', () => {
    const { hunt, events } = testHunt('advance');
    expect(hunt.mode).toBe('farm');
    expect(hunt.stage.id).toBe(arena.id);
    expect(events).toContainEqual({ type: 'modeChanged', mode: 'farm' });
    const kills = events.filter((e) => e.type === 'kill');
    const normal = kills.find((e) => !e.elite && !e.boss)!;
    const elite = kills.find((e) => e.elite)!;
    const boss = kills.find((e) => e.boss)!;
    expect(elite.xp).toBeGreaterThan(normal.xp);
    expect(elite.gold).toBeGreaterThan(normal.gold);
    expect(boss.xp).toBeGreaterThan(elite.xp);
    expect(boss.gold).toBeGreaterThan(elite.gold);
    expect(kills.length).toBeGreaterThan(4);
  });

  it('recompensa abates e conjurações em progressões distintas na sessão', () => {
    const state = chooseClass(newGame(1), 'healer');
    state.character.level = 6;
    state.character.xp = xpToNext(6) - 1;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(31);
    const session = new GameSession(state);
    clock.mockRestore();
    session.startHunt('1.0');
    for (let step = 0; step < 2400 && !state.stats.bossKills; step++) session.step(DT);
    expect(state.stats.bossKills).toBe(1);
    expect(state.character.gold).toBeGreaterThan(0);
    expect(state.character.level).toBeGreaterThan(6);
    expect(state.character.skills.h_smite.masteryXp).toBeGreaterThan(0);
    expect(state.character.classProficiency).toBeGreaterThan(state.stats.kills);
    expect(Object.values(state.character.weaponMastery)[0]).toBeGreaterThan(0);
    expect(state.soul.milestones.filter((id) => id === 'boss:1.0')).toHaveLength(1);
    expect(state.character.materials.cinza_profana).toBeGreaterThanOrEqual(2);
    expect(state.character.inventory.length).toBeGreaterThan(0);
  });
});
