import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from '../src/game/session';
import { chooseClass, newGame } from '../src/game/state/state';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** Uma hora de caçada automática sem gastar pontos nem equipar itens: o pior caso. */
function idleHour(seed: number) {
  vi.setSystemTime(seed * 1000);
  const session = new GameSession(chooseClass(newGame(1), 'warrior'));
  // mede a caçada inicial: com o mundo aberto até o 1.9, o avanço levaria o herói adiante
  session.state.character.huntMode = 'farm';
  session.startHunt('1.0');
  const hero = session.hunt!.hero;
  let starved = 0;
  const steps = 3600 * 20;
  for (let i = 0; i < steps; i++) {
    session.step(0.05);
    if (hero.state !== 'dead' && hero.mp < 8) starved++;
  }
  return { deaths: session.state.stats.deaths, level: session.state.character.level, starved: starved / steps };
}

describe('equilíbrio do Guerreiro', () => {
  it('sustenta a caçada inicial sem cair mais que na v0.0.1 nem ficar sem mana o tempo todo', () => {
    const runs = [1, 2, 3, 4, 5, 6].map(idleHour);
    const average = (pick: (run: (typeof runs)[number]) => number) => runs.reduce((sum, run) => sum + pick(run), 0) / runs.length;
    // médias medidas em 1 h nas mesmas condições, v0.0.1 / v0.0.2 antes do ajuste:
    // quedas 10,2 / 13,0; tempo sem mana 56% / 82%
    expect(average((run) => run.deaths)).toBeLessThan(10);
    expect(average((run) => run.starved)).toBeLessThan(0.7);
    expect(average((run) => run.level)).toBeGreaterThanOrEqual(14);
  });
});
