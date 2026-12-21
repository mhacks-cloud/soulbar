// Fase 3: árvore geral de 240 talentos, árvores de classe, aprimoramentos das
// 39 habilidades, maestrias, especializações, Núcleo de Alma, presets e saves.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CombatSim, damagePool, DAMAGE_POOL_CAP, SITUATIONAL_CAP, type Combatant } from '../src/game/combat/engine';
import { addHero, addMonster } from '../src/game/combat/factory';
import { CLASS_TREE, CLASSES, MASTERY, SKILLS, SOUL, SPECS, TALENTS } from '../src/game/data';
import { BONUS_DEFS, BONUS_KEYS, sumBonuses, zeroBonuses, type BonusKey } from '../src/game/progression/bonuses';
import { heroBuild } from '../src/game/progression/build';
import { canAllocateNode, canRemoveNode, classTreeEffects, sanitizeTree, skillPointsTotal, spentTreePoints, spentUpgradePoints } from '../src/game/progression/classTree';
import { masteryLevel } from '../src/game/progression/leveling';
import { canDowngrade, canUpgrade, effectiveSkill, sanitizeUpgrades } from '../src/game/progression/skills';
import { availableSoulPoints, canRaiseFacet, FACET_COST, pendingAchievements } from '../src/game/progression/soul';
import { hybridSpecs, predominantSpec, specScores } from '../src/game/progression/specs';
import {
  canAllocate, canRemove, neighbors, pathTo, respecCost, ROOT_TALENT, sanitizeTalents, spentTalentPoints, talentEffects, talentPointsTotal, validateAllocation,
} from '../src/game/progression/talents';
import { GameSession } from '../src/game/session';
import { checksum, chooseClass, deserialize, migrate, newGame, SAVE_VERSION, serialize, type GameState } from '../src/game/state/state';
import type { ClassId } from '../src/game/types';

const DT = 0.05;
const advance = (sim: CombatSim, seconds: number) => {
  for (let i = 0; i < seconds / DT; i++) sim.step(DT);
};

function character(cls: ClassId, level = 30): GameState {
  const s = chooseClass(newGame(0), cls);
  s.character.level = level;
  for (const id of CLASSES[cls].skills) if (SKILLS[id].unlockLevel <= level) s.character.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
  return migrate(s);
}

const xpForLevel = (level: number) => {
  let xp = 0;
  for (let l = 0; l < level; l++) xp += Math.round(30 * Math.pow(l + 1, 1.45));
  return xp;
};

/** Caminho válido até um talento, investindo o mínimo exigido nas categorias. */
function reach(target: string, level = 100): Record<string, number> {
  const alloc: Record<string, number> = { root: 1 };
  for (let guard = 0; guard < 400; guard++) {
    if (alloc[target]) return alloc;
    const path = pathTo(alloc, target);
    const next = path.find((id) => !alloc[id]);
    if (!next) break;
    if (canAllocate(alloc, next, 999, level).ok) {
      alloc[next] = 1;
      continue;
    }
    // falta investimento na categoria: sobe minors já investidos ou abre outros
    const n = TALENTS.find((t) => t.id === next)!;
    const minor = Object.keys(alloc).find((id) => {
      const t = TALENTS.find((x) => x.id === id)!;
      return t.category === n.category && t.size === 'minor' && alloc[id] < t.maxRank;
    }) ?? TALENTS.find((t) => t.category === n.category && t.size === 'minor' && !alloc[t.id] && canAllocate(alloc, t.id, 999, level).ok)?.id;
    if (!minor) break;
    alloc[minor] = (alloc[minor] ?? 0) + 1;
  }
  return alloc;
}

describe('árvore geral: 240 talentos', () => {
  const talents = TALENTS.filter((t) => t.id !== ROOT_TALENT);
  it('tem 240 talentos com a distribuição pedida e ids e nomes únicos', () => {
    expect(talents).toHaveLength(240);
    const count = (key: 'size' | 'category', value: string) => talents.filter((t) => t[key] === value).length;
    expect([count('size', 'minor'), count('size', 'notable'), count('size', 'keystone')]).toEqual([168, 48, 24]);
    expect({
      physical: count('category', 'physical'), magical: count('category', 'magical'), defense: count('category', 'defense'),
      support: count('category', 'support'), experience: count('category', 'experience'), economy: count('category', 'economy'),
      utility: count('category', 'utility'), idle: count('category', 'idle'),
    }).toEqual({ physical: 30, magical: 30, defense: 35, support: 25, experience: 30, economy: 30, utility: 30, idle: 30 });
    expect(new Set(TALENTS.map((t) => t.id)).size).toBe(TALENTS.length);
    expect(new Set(TALENTS.map((t) => t.name)).size).toBe(TALENTS.length);
  });

  it('todos têm ícone, descrição, custo, posição, limite de nível e conexões válidas', () => {
    const ids = new Set(TALENTS.map((t) => t.id));
    for (const t of talents) {
      expect(t.icon, t.id).toBeTruthy();
      expect(t.description.length, t.id).toBeGreaterThan(8);
      expect(t.cost, t.id).toBeGreaterThan(0);
      expect(t.maxRank, t.id).toBeGreaterThanOrEqual(1);
      expect(Number.isFinite(t.x) && Number.isFinite(t.y), t.id).toBe(true);
      for (const l of t.links) expect(ids.has(l), `${t.id} → ${l}`).toBe(true);
      for (const e of t.exclusive ?? []) expect(ids.has(e), `${t.id} exclusivo ${e}`).toBe(true);
      for (const b of t.bonuses ?? []) expect(Object.hasOwn(BONUS_DEFS, b.key), `${t.id}: ${b.key}`).toBe(true);
    }
  });

  it('todo talento é alcançável a partir do Núcleo e nenhum nó fica sobreposto', () => {
    const seen = new Set([ROOT_TALENT]);
    const queue = [ROOT_TALENT];
    while (queue.length) for (const nb of neighbors(queue.shift()!)) if (!seen.has(nb)) (seen.add(nb), queue.push(nb));
    expect(seen.size).toBe(TALENTS.length);
    for (let i = 0; i < TALENTS.length; i++) for (let j = i + 1; j < TALENTS.length; j++) {
      const a = TALENTS[i], b = TALENTS[j];
      expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id}/${b.id}`).toBeGreaterThan(14);
    }
  });

  it('cada talento muda de verdade o herói (atributos ou bônus especiais)', () => {
    const base = character('warrior');
    const before = heroBuild(base);
    for (const t of talents) {
      const s = structuredClone(base);
      s.character.talents = { root: 1, [t.id]: 1 };
      const after = heroBuild(s);
      const changed = JSON.stringify(after.stats) !== JSON.stringify(before.stats) || JSON.stringify(after.bonus) !== JSON.stringify(before.bonus);
      expect(changed, `${t.id} (${t.name}) não muda nada`).toBe(true);
    }
  });

  it('cada bônus especial é lido pelo combate, pela caçada ou pela economia', () => {
    const code = ['src/game/combat/engine.ts', 'src/game/combat/factory.ts', 'src/game/hunt/hunt.ts', 'src/game/session.ts', 'src/game/progression/build.ts']
      .map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const key of BONUS_KEYS) expect(new RegExp(`\\.${key}\\b`).test(code), `bônus sem efeito: ${key}`).toBe(true);
  });

  it('a árvore inteira não cabe nos pontos do nível 100', () => {
    const total = talents.reduce((s, t) => s + t.cost * t.maxRank, 0);
    expect(talentPointsTotal(100)).toBe(110);
    expect(total).toBeGreaterThan(talentPointsTotal(100) * 6);
  });
});

describe('regras de distribuição', () => {
  it('bloqueia nó desconectado, sem pontos, duplicado e acima do máximo', () => {
    expect(canAllocate({ root: 1 }, 'mag_e', 1).ok).toBe(true);
    expect(canAllocate({ root: 1 }, 'mag_0_0', 99).ok).toBe(false);
    expect(canAllocate({ root: 1 }, 'mag_e', 0).ok).toBe(false);
    expect(canAllocate({ root: 1, mag_e: 3 }, 'mag_e', 9).ok).toBe(false);
    expect(canAllocate({ root: 1 }, 'root', 9).ok).toBe(false);
  });

  it('talentos intermediários e principais exigem investimento na ramificação', () => {
    const notable = TALENTS.find((t) => t.size === 'notable' && t.category === 'physical')!;
    const keystone = TALENTS.find((t) => t.size === 'keystone' && t.category === 'physical')!;
    expect(notable.requires?.categoryPoints).toBe(3);
    expect(keystone.requires?.categoryPoints).toBe(10);
    const alloc = reach(keystone.id);
    expect(alloc[keystone.id]).toBe(1);
    expect(validateAllocation(alloc, 100).ok).toBe(true);
  });

  it('impede remover um talento que sustenta outros e mantém a distribuição válida', () => {
    const keystone = TALENTS.find((t) => t.size === 'keystone' && t.category === 'defense')!;
    const alloc = reach(keystone.id);
    expect(canRemove(alloc, 'def_e', 100).ok).toBe(false);
    expect(canRemove(alloc, keystone.id, 100).ok).toBe(true);
    expect(canRemove(alloc, 'root', 100).ok).toBe(false);
  });

  it('talentos exclusivos não coexistem', () => {
    const a = TALENTS.find((t) => t.exclusive?.length)!;
    const b = a.exclusive![0];
    const alloc = { ...reach(a.id), ...reach(b) };
    expect(validateAllocation(alloc, 100, 999).ok).toBe(false);
    expect(canAllocate(reach(a.id), b, 999).ok).toBe(false);
    expect(Object.keys(sanitizeTalents(alloc)).filter((id) => id === a.id || id === b)).toHaveLength(1);
  });

  it('valida o total de pontos, ignora lixo e calcula a redistribuição', () => {
    const alloc = reach(TALENTS.find((t) => t.size === 'keystone' && t.id !== ROOT_TALENT)!.id);
    expect(validateAllocation(alloc, 1).ok).toBe(false);
    expect(sanitizeTalents({ root: 1, mag_e: -2, x: 4, mag_0_0: 1.7 } as never)).toEqual({ root: 1 });
    expect(respecCost(0, 50)).toBe(0);
    expect(respecCost(10, 1)).toBe(65);
    expect(respecCost(10, 100)).toBeGreaterThan(respecCost(10, 50));
  });

  it('a sessão exige a Área de Descanso para redistribuir e cobra ouro', () => {
    const s = character('mage', 20);
    s.character.gold = 1000;
    const session = new GameSession(s);
    expect(session.allocateTalent('mag_e')).toBe(true);
    const total = talentPointsTotal(20);
    expect(session.state.character.talentPoints + spentTalentPoints(session.state.character.talents)).toBe(total);
    session.startHunt('1.0');
    expect(session.removeTalent('mag_e')).toBe(false);
    session.returnToRest();
    const cost = session.refundCost(1);
    expect(session.removeTalent('mag_e')).toBe(true);
    expect(session.state.character.gold).toBe(1000 - cost);
    expect(session.state.character.talentPoints).toBe(total);
    expect(session.respecTalents()).toBe(false); // nada investido
  });
});

describe('árvores de classe e especializações', () => {
  it('cada classe tem 6 especializações com 5 degraus e as especializações do jogo', () => {
    for (const cls of Object.keys(CLASSES) as ClassId[]) {
      expect(SPECS[cls].map((s) => s.id)).toEqual(CLASSES[cls].specializations.map((s) => s.id));
      expect(SPECS[cls]).toHaveLength(6);
      for (const spec of SPECS[cls]) {
        expect(CLASS_TREE.filter((n) => n.spec === spec.id && n.classId === cls)).toHaveLength(5);
        for (const id of spec.skills) expect(SKILLS[id].classId, `${spec.id}: ${id}`).toBe(cls);
      }
    }
    expect(CLASS_TREE.every((n) => (n.skillMods ?? []).every((m) => SKILLS[m.skill]?.classId === n.classId))).toBe(true);
    expect(SPECS.archer.find((s) => s.id === 'hunter')?.companion?.reserved).toBe(true);
  });

  it('degraus exigem o anterior e a proficiência de classe', () => {
    const first = CLASS_TREE.find((n) => n.classId === 'warrior' && n.tier === 1)!;
    const third = CLASS_TREE.find((n) => n.spec === first.spec && n.tier === 3)!;
    const second = CLASS_TREE.find((n) => n.spec === first.spec && n.tier === 2)!;
    expect(canAllocateNode({}, 'warrior', first.id, 1, 0).ok).toBe(true);
    expect(canAllocateNode({}, 'mage', first.id, 1, 0).ok).toBe(false);
    expect(canAllocateNode({}, 'warrior', second.id, 5, 0).ok).toBe(false);
    expect(canAllocateNode({ [first.id]: 1, [second.id]: 1 }, 'warrior', third.id, 5, 0).ok).toBe(false);
    expect(canAllocateNode({ [first.id]: 1, [second.id]: 1 }, 'warrior', third.id, 5, xpForLevel(2)).ok).toBe(true);
    expect(canRemoveNode({ [first.id]: 1, [second.id]: 1 }, first.id).ok).toBe(false);
    expect(sanitizeTree({ [second.id]: 2, bogus: 1 }, 'warrior')).toEqual({});
  });

  it('nós com arma só valem com a arma equipada', () => {
    const node = CLASS_TREE.find((n) => n.weapons?.length)!;
    expect(classTreeEffects({ [node.id]: 1 }, 'nenhuma').mods).toHaveLength(0);
    const on = classTreeEffects({ [node.id]: 1 }, node.weapons![0]);
    expect(on.mods.length + on.bonuses.length).toBeGreaterThan(0);
  });

  it('reconhece a especialização predominante, o Elementalista e builds híbridas', () => {
    const s = character('warrior', 40);
    const knight = CLASS_TREE.filter((n) => n.spec === 'knight').slice(0, 2);
    s.character.classTree = Object.fromEntries(knight.map((n) => [n.id, n.maxRank]));
    const input = { classId: 'warrior' as ClassId, classTree: s.character.classTree, weaponMastery: {}, skills: s.character.skills };
    expect(predominantSpec(input)?.spec.id).toBe('knight');
    expect(hybridSpecs(input)).toEqual([]);
    const berserk = CLASS_TREE.filter((n) => n.spec === 'berserker').slice(0, 2);
    const both = { ...input, classTree: { ...input.classTree, ...Object.fromEntries(berserk.map((n) => [n.id, n.maxRank])) } };
    expect(hybridSpecs(both).map((x) => x.spec.id).sort()).toEqual(['berserker', 'knight']);

    const m = character('mage', 40);
    const tree: Record<string, number> = {};
    for (const spec of ['pyromancer', 'cryomancer', 'geomancer', 'aeromancer']) for (const n of CLASS_TREE.filter((x) => x.spec === spec && x.tier <= 2)) tree[n.id] = n.maxRank;
    tree.m_elementalist_1 = 3;
    const mage = { classId: 'mage' as ClassId, classTree: tree, weaponMastery: {}, skills: m.character.skills };
    expect(predominantSpec(mage)?.spec.id).toBe('elementalist');
    const fire = { ...mage, classTree: Object.fromEntries(Object.entries(tree).filter(([id]) => id.startsWith('m_pyromancer'))) };
    expect(predominantSpec(fire)?.spec.id).toBe('pyromancer');
    expect(specScores(fire).find((x) => x.spec.id === 'elementalist')!.score).toBe(0);
  });

  it('a especialização não bloqueia nada: qualquer nó continua disponível', () => {
    const session = new GameSession(character('healer', 40));
    for (const spec of SPECS.healer) expect(session.allocateClassNode(`h_${spec.id}_1`)).toBe(true);
    const c = session.state.character;
    expect(c.skillPoints + spentTreePoints(c.classTree) + spentUpgradePoints(c.skills)).toBe(skillPointsTotal(40));
  });
});

describe('aprimoramentos das 39 habilidades', () => {
  const ids = Object.keys(SKILLS);
  it('cada habilidade tem 3 caminhos de 3 degraus e ápices exclusivos', () => {
    expect(ids).toHaveLength(39);
    for (const id of ids) {
      const ups = SKILLS[id].upgrades;
      expect(ups, id).toHaveLength(9);
      for (const p of ['a', 'b', 'c']) expect(ups.filter((u) => u.path === p).map((u) => u.tier), `${id}/${p}`).toEqual([1, 2, 3]);
      const caps = ups.filter((u) => u.tier === 3);
      for (const cap of caps) expect(cap.exclusive?.sort()).toEqual(caps.filter((c) => c !== cap).map((c) => c.id).sort());
    }
  });

  it('mantém os identificadores da v0.0.2 para não perder aprimoramentos salvos', () => {
    const legacy: Record<string, string[]> = {
      w_cleave: ['dmg', 'wide', 'bleed'], w_guard: ['long', 'reflect'], m_fireball: ['dmg', 'area', 'mana', 'cd', 'burn', 'explode'],
      a_multishot: ['dmg', 'more'], h_heal: ['pow', 'hot'], h_smite: ['dmg', 'undead'],
    };
    for (const [skill, list] of Object.entries(legacy)) for (const id of list) expect(SKILLS[skill].upgrades.some((u) => u.id === id), `${skill}.${id}`).toBe(true);
  });

  it('todos os 351 aprimoramentos mudam a habilidade efetiva', () => {
    let count = 0;
    for (const id of ids) {
      const base = JSON.stringify(effectiveSkill(SKILLS[id], { rank: 1, upgrades: {}, masteryXp: 0 }));
      for (const up of SKILLS[id].upgrades) {
        const after = JSON.stringify(effectiveSkill(SKILLS[id], { rank: 1, upgrades: { [up.id]: 1 }, masteryXp: 0 }));
        expect(after, `${id}.${up.id}`).not.toBe(base);
        count++;
      }
    }
    expect(count).toBe(351);
  });

  it('degraus exigem maestria, o anterior, pontos e respeitam o ápice escolhido', () => {
    const fb = SKILLS.m_fireball;
    const p = { rank: 1, upgrades: { dmg: 1 } as Record<string, number>, masteryXp: 0 };
    expect(canUpgrade(fb, p, 'cd', 5).reason).toMatch(/maestria 2/);
    p.masteryXp = xpForLevel(5);
    expect(canUpgrade(fb, p, 'cd', 5).ok).toBe(true);
    p.upgrades = { dmg: 1, cd: 1, area: 1, mana: 1 };
    expect(canUpgrade(fb, p, 'a3', 5).ok).toBe(true);
    p.upgrades.a3 = 1;
    expect(canUpgrade(fb, p, 'explode', 5).ok).toBe(false);
    expect(canDowngrade(fb, p, 'dmg').ok).toBe(false); // o único nível de dmg sustenta cd
    expect(canDowngrade(fb, { ...p, upgrades: { dmg: 2, cd: 1 } }, 'dmg').ok).toBe(true);
    expect(sanitizeUpgrades(fb, { a3: 1, explode: 1, dmg: 9, cd: 1, area: 1, mana: 1 })).toEqual({ dmg: 3, cd: 1, a3: 1, area: 1, mana: 1 });
  });

  it('a maestria reduz recarga e custo e aumenta a potência sem passar dos limites', () => {
    const base = effectiveSkill(SKILLS.m_fireball, { rank: 1, upgrades: {}, masteryXp: 0 });
    const master = effectiveSkill(SKILLS.m_fireball, { rank: 1, upgrades: {}, masteryXp: 1e9 });
    expect(master.mastery).toBe(50);
    expect(master.cooldown).toBeCloseTo(Math.max(0.5, base.cooldown * 0.75));
    expect(master.mpCost).toBeCloseTo(base.mpCost * 0.75);
    expect(master.power).toBeCloseTo(base.power * 1.25);
  });
});

describe('maestrias e bônus no combate', () => {
  it('soma e limita bônus, sem valores negativos fora da faixa', () => {
    const b = sumBonuses([{ key: 'lifeSteal', value: 5 }, { key: 'manaCost', value: 9 }, { key: 'healPower', value: -9 }, { key: 'extraTargets', value: 1.9 }]);
    expect(b.lifeSteal).toBe(BONUS_DEFS.lifeSteal.cap);
    expect(b.manaCost).toBe(0.4);
    expect(b.healPower).toBe(-0.5);
    expect(b.extraTargets).toBe(1);
  });

  it('a maestria de arma vem de abates com a arma equipada e dá os marcos do estilo', () => {
    const s = character('warrior', 20);
    const before = heroBuild(s);
    const session = new GameSession(structuredClone(s));
    expect(session.state.character.weaponMastery).toEqual({});
    session.startHunt('1.0');
    for (let i = 0; i < 20 * 60 && session.state.stats.kills < 3; i++) session.step(DT);
    expect(session.state.character.weaponMastery.sword_shield).toBeGreaterThan(0);
    s.character.weaponMastery = { sword_shield: xpForLevel(10) };
    const after = heroBuild(s);
    expect(after.weaponLevel).toBe(10);
    expect(after.stats.block).toBeGreaterThan(before.stats.block);
    expect(after.bonus.physDamage).toBeCloseTo(MASTERY.perLevel.damage * 10);
  });

  it('a maestria de habilidade só conta usos válidos', () => {
    const sim = new CombatSim({ seed: 3 });
    const s = character('warrior', 10);
    const hero = addHero(sim, s);
    const uses: string[] = [];
    sim.events.on((e) => { if (e.type === 'skillUse') uses.push(e.skill); });
    // sem inimigos o grito de guerra é usado, mas não conta para a maestria
    expect(sim.useSkill(hero, 'w_warcry')).toBe(true);
    advance(sim, 1);
    expect(uses).toEqual([]);
    hero.x = 100;
    const ghoul = addMonster(sim, 'ghoul', 120, 1);
    ghoul.stats.moveSpeed = 0;
    expect(sim.useSkill(hero, 'w_cleave')).toBe(true);
    advance(sim, 1);
    expect(uses).toEqual(['w_cleave']);
  });

  function duel(bonus: Partial<Record<BonusKey, number>>, seed = 5) {
    const sim = new CombatSim({ seed });
    const hero = addHero(sim, character('warrior', 20));
    hero.bonus = { ...zeroBonuses(), ...bonus };
    hero.priorities = [];
    hero.x = 100;
    const foe = addMonster(sim, 'ghoul', 120, 4);
    foe.stats.moveSpeed = 0;
    return { sim, hero, foe };
  }

  it('dano, roubo de vida, mana por abate, espinhos e redução de dano funcionam no motor', () => {
    const plain = duel({});
    const strong = duel({ physDamage: 1 });
    plain.sim.damage(plain.hero, plain.foe, { power: 1, scaling: 'atk', aoe: 0 });
    strong.sim.damage(strong.hero, strong.foe, { power: 1, scaling: 'atk', aoe: 0 });
    const dealtPlain = plain.foe.stats.maxHp - plain.foe.hp;
    const dealtStrong = strong.foe.stats.maxHp - strong.foe.hp;
    expect(dealtStrong / dealtPlain).toBeCloseTo(2, 0);

    const leech = duel({ lifeSteal: 0.12 });
    leech.hero.hp = 10;
    leech.sim.damage(leech.hero, leech.foe, { power: 1, scaling: 'atk', aoe: 0 });
    expect(leech.hero.hp).toBeGreaterThan(10);

    const mana = duel({ manaOnKill: 0.15 });
    mana.hero.mp = 0;
    mana.foe.hp = 1;
    mana.sim.damage(mana.hero, mana.foe, { power: 1, scaling: 'atk', aoe: 0 });
    expect(mana.foe.state).toBe('dead');
    expect(mana.hero.mp).toBeCloseTo(mana.hero.stats.maxMp * 0.15);

    const tank = duel({ damageReduction: 0.3, thorns: 0.5 });
    const soft = duel({});
    tank.sim.damage(tank.foe, tank.hero, { power: 1, scaling: 'atk', aoe: 0, range: 20 });
    soft.sim.damage(soft.foe, soft.hero, { power: 1, scaling: 'atk', aoe: 0, range: 20 });
    expect(tank.hero.stats.maxHp - tank.hero.hp).toBeLessThan(soft.hero.stats.maxHp - soft.hero.hp);
    expect(tank.foe.hp).toBeLessThan(tank.foe.stats.maxHp);
  });

  it('escudos, Égide de Mana e redução total têm teto (sem invulnerabilidade permanente)', () => {
    const { sim, hero, foe } = duel({ waveShield: 0.5, manaShield: 0.5, damageReduction: 0.3, bossDamageTaken: 0.4, lowHpGuard: 0.5 });
    sim.waveStart(hero);
    sim.waveStart(hero);
    sim.waveStart(hero);
    const shield = hero.buffs.find((b) => b.kind === 'shield')!;
    expect(shield.value).toBeLessThanOrEqual(hero.stats.maxHp * 0.6 + 1e-6);
    hero.buffs = [];
    hero.mp = 0;
    hero.hp = hero.stats.maxHp * 0.2;
    foe.isBoss = true;
    const hp = hero.hp;
    sim.damage(foe, hero, { power: 3, scaling: 'atk', aoe: 0 });
    expect(hero.hp).toBeLessThan(hp); // 75% no máximo, nunca 100%
  });

  it('a Égide de Mana paga parte do dano com mana', () => {
    const a = duel({ manaShield: 0.5 }, 9);
    const b = duel({}, 9);
    a.sim.damage(a.foe, a.hero, { power: 1, scaling: 'atk', aoe: 0 });
    b.sim.damage(b.foe, b.hero, { power: 1, scaling: 'atk', aoe: 0 });
    expect(a.hero.mp).toBeLessThan(a.hero.stats.maxMp);
    expect(a.hero.stats.maxHp - a.hero.hp).toBeLessThan(b.hero.stats.maxHp - b.hero.hp);
  });

  it('as conversões usam o atributo de origem e respeitam os limites', () => {
    const keystone = TALENTS.find((t) => t.converts?.some((c) => c.from === 'def' && c.to === 'atk'))!;
    const s = character('warrior', 30);
    const before = heroBuild(s).stats;
    s.character.talents = { root: 1, [keystone.id]: 1 };
    const after = heroBuild(s).stats;
    expect(after.atk).toBeGreaterThan(before.atk);
    expect(talentEffects({ [keystone.id]: 1 }).converts.length).toBeGreaterThan(0);
  });
});

describe('Núcleo de Alma', () => {
  it('concede conquistas uma única vez, inclusive retroativas', () => {
    const s = character('warrior', 16);
    s.stats.kills = 692;
    const session = new GameSession(s);
    const keys = session.state.soul.milestones.filter((k) => k.startsWith('level:') || k.startsWith('kills:'));
    expect(keys.sort()).toEqual(['kills:100', 'level:10', 'level:15', 'level:5']);
    const points = session.state.soul.points;
    expect(session.checkAchievements()).toBe(0);
    expect(new GameSession(session.state).state.soul.points).toBe(points);
    expect(pendingAchievements({
      classId: 'warrior', level: 16, gold: 0, classProficiency: 0, weaponMastery: {}, skills: {}, talents: {}, items: [],
      stats: { kills: 692, bossKills: 0 }, autoSold: 0, keystones: 0, specRecognized: false, hybrid: false, flawlessBoss: false,
    }, session.state.soul.milestones)).toEqual([]);
  });

  it('facetas custam pontos crescentes, têm selos e efeitos permanentes', () => {
    const s = character('archer', 20);
    s.soul.points = 40;
    const session = new GameSession(s);
    const before = heroBuild(session.state);
    for (let i = 0; i < 5; i++) expect(session.raiseFacet('combat')).toBe(true);
    expect(availableSoulPoints(session.state.soul)).toBe(session.state.soul.points - FACET_COST.slice(0, 5).reduce((a, b) => a + b));
    const after = heroBuild(session.state);
    expect(after.stats.atk).toBeGreaterThan(before.stats.atk);
    expect(after.bonus.bossDamage).toBeGreaterThan(0); // selo do rank 5
    expect(canRaiseFacet({ points: 0, milestones: [], facets: {} }, 'combat').ok).toBe(false);
    expect(SOUL.facets).toHaveLength(5);
  });
});

describe('presets de build', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(5000); });
  afterEach(() => { vi.useRealTimers(); });

  it('salva e aplica talentos, árvore e aprimoramentos sem duplicar pontos', () => {
    const s = character('mage', 30);
    s.character.gold = 100000;
    const session = new GameSession(s);
    session.allocateTalent('mag_e');
    session.allocateClassNode('m_pyromancer_1');
    session.upgradeSkill('m_fireball', 'dmg');
    const fire = session.saveBuild('Fogo', 'area');
    expect(fire.classTree).toEqual({ m_pyromancer_1: 1 });
    expect(session.respecTalents()).toBe(true);
    expect(session.respecSkills()).toBe(true);
    session.allocateTalent('def_e');
    const gold = session.state.character.gold;
    const plan = session.buildPlan(fire.id);
    expect(plan).toMatchObject({ ok: true, refunded: 1 });
    expect(session.loadBuild(fire.id)).toBe(true);
    const c = session.state.character;
    expect(c.gold).toBe(gold - plan.cost);
    expect(c.talents).toEqual({ root: 1, mag_e: 1 });
    expect(c.classTree).toEqual({ m_pyromancer_1: 1 });
    expect(c.skills.m_fireball.upgrades).toEqual({ dmg: 1 });
    expect(c.talentPoints + spentTalentPoints(c.talents)).toBe(talentPointsTotal(30));
    expect(c.skillPoints + spentTreePoints(c.classTree) + spentUpgradePoints(c.skills)).toBe(skillPointsTotal(30));
  });

  it('em combate só troca prioridades e equipamento, nunca a distribuição de pontos', () => {
    const s = character('archer', 30);
    s.character.gold = 5000;
    const session = new GameSession(s);
    session.allocateTalent('phy_e');
    const b = session.saveBuild('Crítico');
    session.respecTalents();
    session.startHunt('1.0');
    expect(session.loadBuild(b.id)).toBe(true);
    expect(session.state.character.talents).toEqual({ root: 1 });
  });
});

describe('saves da v0.0.2 para a v0.0.3', () => {
  it('migra um personagem como o do jogador sem perder nada e devolve pontos', () => {
    const old = character('warrior', 16) as GameState & { soul: { facets?: unknown } };
    const v2 = structuredClone(old) as Record<string, unknown> & GameState;
    v2.version = 2;
    v2.character.talentPoints = 16;
    v2.character.skillPoints = 16;
    v2.character.gold = 6888;
    v2.character.weaponMastery = { sword_shield: 692 };
    v2.character.talents = { root: 1, c1: 2, d3: 1 };
    v2.character.skills.w_cleave.upgrades = { dmg: 2, wide: 1 };
    delete (v2.character as Partial<GameState['character']>).classTree;
    delete (v2.soul as { facets?: unknown }).facets;
    const body = JSON.stringify(v2);
    const state = deserialize(JSON.stringify({ v: 2, sum: checksum(body), body }));
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.character).toMatchObject({ level: 16, gold: 6888, weaponMastery: { sword_shield: 692 } });
    expect(state.character.talents).toEqual({ root: 1 });
    expect(state.character.talentPoints).toBe(17);
    expect(state.character.skills.w_cleave.upgrades).toEqual({ dmg: 2, wide: 1 });
    expect(state.character.skillPoints).toBe(skillPointsTotal(16) - 3);
    expect(state.character.classTree).toEqual({});
    expect(state.soul.facets).toEqual({});
    expect(deserialize(serialize(state))).toEqual(state);
    expect(migrate(structuredClone(state))).toEqual(state);
  });

  it('um save adulterado com pontos demais é corrigido, nunca premiado', () => {
    const s = character('healer', 5);
    s.character.talents = reach(TALENTS.find((t) => t.size === 'keystone' && t.id !== ROOT_TALENT)!.id);
    s.character.classTree = Object.fromEntries(CLASS_TREE.filter((n) => n.classId === 'healer').map((n) => [n.id, n.maxRank]));
    s.soul = { points: 2, milestones: [], facets: { combat: 10 } };
    s.character.talentPoints = 999;
    const fixed = migrate(structuredClone(s));
    expect(fixed.character.talents).toEqual({ root: 1 });
    expect(fixed.character.talentPoints).toBe(talentPointsTotal(5));
    expect(fixed.character.classTree).toEqual({});
    expect(fixed.character.skillPoints).toBe(skillPointsTotal(5));
    expect(fixed.soul.facets).toEqual({});
  });

  it('o nível concede 1 talento por nível (mais 1 a cada 10) e 2 pontos de habilidade', () => {
    const session = new GameSession(character('warrior', 1));
    const c = session.state.character;
    expect([c.talentPoints, c.skillPoints]).toEqual([1, 1]);
    c.level = 9;
    c.talentPoints = talentPointsTotal(9);
    c.skillPoints = skillPointsTotal(9);
    c.xp = 0;
    const need = Math.round(40 * Math.pow(9, 1.6) + 20);
    // ganhar o nível 10 dá 2 talentos e 2 pontos de habilidade
    session.state.character.xp = need - 1;
    expect(c.talentPoints).toBe(9);
    expect(talentPointsTotal(10)).toBe(11);
    expect(skillPointsTotal(10)).toBe(19);
    expect(masteryLevel(xpForLevel(10)).level).toBe(10);
  });
});

describe('combate de ponta a ponta com uma build investida', () => {
  it('um Healer ofensivo com talentos e árvore derrota inimigos sozinho', () => {
    const s = character('healer', 25);
    s.character.talents = reach(TALENTS.find((t) => t.size === 'keystone' && t.category === 'magical')!.id, 25);
    s.character.talents = validateAllocation(s.character.talents, 25).ok ? s.character.talents : { root: 1 };
    s.character.classTree = { h_inquisitor_1: 3, h_inquisitor_2: 3 };
    const session = new GameSession(migrate(s));
    session.startHunt('1.0');
    for (let i = 0; i < 20 * 120; i++) session.step(DT);
    expect(session.state.stats.kills).toBeGreaterThan(10);
    const hero = session.hunt!.hero as Combatant;
    expect(hero.bonus).toBeDefined();
  });
});

describe('retorno decrescente do dano (balanceamento da Fase 3)', () => {
  it('até +80% conta inteiro, depois metade, com teto de +200%', () => {
    expect(damagePool(0.5)).toBe(0.5);
    expect(damagePool(0.8)).toBe(0.8);
    expect(damagePool(1.2)).toBeCloseTo(1.0);
    expect(damagePool(50)).toBe(DAMAGE_POOL_CAP);
    for (let a = 0; a < 6; a += 0.1) expect(damagePool(a + 0.1)).toBeGreaterThanOrEqual(damagePool(a));
  });

  it('bônus situacionais somados não passam do teto próprio', () => {
    const sim = new CombatSim({ seed: 3 });
    const s = character('warrior', 30);
    const hero = addHero(sim, s);
    const boss = addMonster(sim, 'knight', 140, 1, { boss: true });
    hero.bonus = { ...zeroBonuses(), bossDamage: 1, executeDamage: 1, eliteDamage: 1 };
    boss.hp = boss.stats.maxHp * 0.2;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mult = (sim as any).bonusMultiplier(hero, boss, { scaling: 'atk', aoe: 0 });
    expect(mult).toBeCloseTo(1 + damagePool(SITUATIONAL_CAP), 5);
  });
});
