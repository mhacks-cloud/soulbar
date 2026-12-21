// Progressões separadas: nível, talentos, habilidades/aprimoramentos, loot.
import { describe, expect, it } from 'vitest';
import { gainXp, masteryLevel, soulLevel, xpToNext } from '../src/game/progression/leveling';
import { canAllocate, neighbors, spentTalentPoints, talentMods } from '../src/game/progression/talents';
import { canUpgrade, effectiveSkill } from '../src/game/progression/skills';
import { SKILLS, TALENTS } from '../src/game/data';
import { makeItem, rollDrops, rollRarity } from '../src/game/loot';
import { Rng } from '../src/game/core/rng';
import { newGame } from '../src/game/state/state';
import { GameSession } from '../src/game/session';

describe('nível', () => {
  it('curva de XP cresce e o ganho concede pontos separados', () => {
    expect(xpToNext(2)).toBeGreaterThan(xpToNext(1));
    const s = { level: 1, xp: 0, attrPoints: 0, talentPoints: 0, skillPoints: 0 };
    const gained = gainXp(s, xpToNext(1) + xpToNext(2) + 5);
    expect(gained).toBe(2);
    expect(s).toMatchObject({ level: 3, xp: 5, attrPoints: 6, talentPoints: 2, skillPoints: 4 });
    expect(gainXp(s, -10)).toBe(0);
  });

  it('maestria e Núcleo de Alma progridem independentemente', () => {
    expect(masteryLevel(0).level).toBe(0);
    expect(masteryLevel(1000).level).toBeGreaterThan(masteryLevel(100).level);
    expect(soulLevel(0)).toBe(0);
    expect(soulLevel(50)).toBe(10);
  });
});

describe('talentos', () => {
  it('a árvore é conexa a partir do nó inicial', () => {
    const start = TALENTS.find((t) => t.start)!;
    const seen = new Set([start.id]);
    const queue = [start.id];
    while (queue.length) for (const nb of neighbors(queue.shift()!)) if (!seen.has(nb)) (seen.add(nb), queue.push(nb));
    expect(seen.size).toBe(TALENTS.length);
  });

  it('exige vizinho alocado, pontos e respeita o nível máximo', () => {
    expect(canAllocate({}, 'phy_e', 5).ok).toBe(false);
    expect(canAllocate({ root: 1 }, 'phy_e', 0).ok).toBe(false);
    expect(canAllocate({ root: 1 }, 'phy_e', 1).ok).toBe(true);
    expect(canAllocate({ root: 1, phy_e: 3 }, 'phy_e', 1).ok).toBe(false);
    expect(canAllocate({ root: 1 }, 'phy_0_0', 5).ok).toBe(false); // sem vizinho investido
    expect(canAllocate({ root: 1 }, 'nao_existe', 1).ok).toBe(false);
  });

  it('modificadores escalam com o rank', () => {
    const node = TALENTS.find((t) => t.id === 'phy_e')!;
    const mods = talentMods({ root: 1, phy_e: 2 });
    expect(mods[0].value).toBeCloseTo(node.mods[0].value * 2);
    expect(spentTalentPoints({ root: 1, phy_e: 2 })).toBe(2); // o Núcleo custa 0
  });

  it('a sessão desconta os pontos de talento', () => {
    const sess = new GameSession(newGame());
    sess.selectClass('warrior');
    expect(sess.state.character.talentPoints).toBe(1);
    expect(sess.allocateTalent('phy_e')).toBe(true);
    expect(sess.state.character.talentPoints).toBe(0);
    expect(sess.allocateTalent('phy_e')).toBe(false);
  });
});

describe('habilidades', () => {
  const fb = SKILLS.m_fireball;
  it('aprimoramentos alteram números e comportamento', () => {
    const base = effectiveSkill(fb, { rank: 1, upgrades: {}, masteryXp: 0 });
    const up = effectiveSkill(fb, { rank: 1, upgrades: { dmg: 2, area: 1, burn: 1, explode: 1 }, masteryXp: 0 });
    expect(up.power).toBeCloseTo(base.power * 1.2);
    expect(up.aoe).toBe((base.aoe ?? 0) + 6);
    expect(up.behaviors).toEqual(expect.arrayContaining(['burn', 'secondary']));
    expect(up.secondary).toBe(2);
  });

  it('respeita pré-requisitos e limites', () => {
    const p = { rank: 1, upgrades: {} as Record<string, number>, masteryXp: 0 };
    expect(canUpgrade(fb, p, 'cd', 1).ok).toBe(false); // requer "dmg"
    expect(canUpgrade(fb, p, 'dmg', 0).ok).toBe(false);
    expect(canUpgrade(fb, p, 'dmg', 1).ok).toBe(true);
    expect(canUpgrade(fb, { ...p, upgrades: { dmg: 3 } }, 'dmg', 1).ok).toBe(false);
  });

  it('recarga e custo nunca ficam negativos', () => {
    const s = effectiveSkill(fb, { rank: 1, upgrades: { mana: 50, cd: 50 }, masteryXp: 0 });
    expect(s.cooldown).toBeGreaterThanOrEqual(0.5);
    expect(s.mpCost).toBeGreaterThanOrEqual(0);
  });
});

describe('loot', () => {
  it('bônus de raridade (elite/chefe) melhora a distribuição', () => {
    const score = (bonus: number) => {
      const rng = new Rng(7);
      let common = 0;
      for (let i = 0; i < 4000; i++) if (rollRarity(rng, bonus) === 'common') common++;
      return common / 4000;
    };
    const normal = score(0);
    const boosted = score(0.3);
    expect(normal).toBeGreaterThan(0.5);
    expect(boosted).toBeLessThan(normal);
  });

  it('itens escalam com raridade e nível', () => {
    const rng = new Rng(1);
    const c = makeItem('rusted_blade', 'common', 1, rng);
    const l = makeItem('rusted_blade', 'legendary', 1, rng);
    expect(l.mods[0].value).toBeGreaterThan(c.mods[0].value);
    expect(() => makeItem('nada', 'common', 1, rng)).toThrow();
  });

  it('drops respeitam o limite por abate', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 300; i++) {
      expect(rollDrops('1.0', rng, 1).length).toBeLessThanOrEqual(1);
      expect(rollDrops('1.0', rng, 1, true).length).toBeLessThanOrEqual(2);
    }
  });
});
