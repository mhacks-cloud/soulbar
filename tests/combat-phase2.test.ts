import { describe, expect, it, vi } from 'vitest';
import { CombatSim, type Combatant } from '../src/game/combat/engine';
import { addHero, addMonster, refreshHeroLoadout } from '../src/game/combat/factory';
import { healAmount, rollDamage } from '../src/game/combat/formulas';
import { Rng } from '../src/game/core/rng';
import { CLASSES, SKILLS } from '../src/game/data';
import { makeItem } from '../src/game/loot';
import { applyMods, baseStatsFor, makeStats } from '../src/game/progression/stats';
import { chooseClass, newGame } from '../src/game/state/state';
import type { ClassId } from '../src/game/types';

const DT = 0.05;
const advance = (sim: CombatSim, seconds: number) => {
  for (let i = 0; i < seconds / DT; i++) sim.step(DT);
};
const mods = { power: 1, scaling: 'atk', evade: 0, attackUp: 0, damageTaken: 0, pierce: 0, guard: 0 } as const;

function character(cls: ClassId, level = 10) {
  const s = chooseClass(newGame(0), cls);
  s.character.level = level;
  s.character.priorities = [];
  for (const id of CLASSES[cls].skills) {
    if (SKILLS[id].unlockLevel <= level) s.character.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
  }
  return s;
}

function hold(u: Combatant) {
  u.stats.moveSpeed = 0;
  u.basicCd = 100;
  return u;
}

describe('fórmulas de combate', () => {
  it('usa defesa física, defesa mágica, penetração e resistências nos canais corretos', () => {
    const rng = new Rng(1);
    vi.spyOn(rng, 'next').mockReturnValue(0.5);
    const src = makeStats({ atk: 100, matk: 160, accuracy: 1 });
    const target = makeStats({ def: 60, res: 180, resFire: 0.5 });
    expect(rollDamage(rng, src, target, mods).amount).toBe(50);
    expect(rollDamage(rng, src, target, { ...mods, scaling: 'matk' }).amount).toBe(40);
    expect(rollDamage(rng, src, target, { ...mods, scaling: 'matk', element: 'fire' }).amount).toBe(20);
    expect(rollDamage(rng, src, target, { ...mods, pierce: 0.5 }).amount).toBe(67);
  });

  it('sorteia precisão, esquiva, crítico e bloqueio e aplica guarda antes do escudo', () => {
    const rng = new Rng(1);
    vi.spyOn(rng, 'next').mockReturnValue(0.1);
    const src = makeStats({ atk: 100, accuracy: 0.8, crit: 0.7, critDmg: 2 });
    const target = makeStats({ dodge: 0.6, block: 0.5 });
    expect(rollDamage(rng, src, target, { ...mods, evade: 0.25 })).toMatchObject({ amount: 0, dodged: true });
    expect(rollDamage(rng, src, target, { ...mods, guard: 0.5 })).toMatchObject({ amount: 46, crit: true, blocked: true, dodged: false });

    const sim = new CombatSim();
    const attacker = hold(addMonster(sim, 'ghoul', 120, 1));
    const defender = hold(addHero(sim, character('healer')));
    defender.buffs.push({ kind: 'shield', t: 4, value: 1000 });
    vi.spyOn(sim.rng, 'next').mockReturnValue(0.5);
    const hp = defender.hp;
    sim.damage(attacker, defender, { power: 1, scaling: 'atk', aoe: 0 });
    expect(defender.hp).toBe(hp);
    expect(defender.buffs[0].value).toBeLessThan(1000);
  });

  it('limita cura, atributos, nível e modificadores inválidos', () => {
    const caps = makeStats({ maxHp: Infinity, maxMp: -5, crit: 9, resFire: 5, cdr: NaN, moveSpeed: -7 });
    expect(caps).toMatchObject({ maxHp: 1, maxMp: 0, crit: 0.75, resFire: 0.75, cdr: 0, moveSpeed: 0 });

    const cls = CLASSES.warrior;
    const normal = baseStatsFor(cls, 1, { str: 0, dex: 0, int: 0, vit: 0, wis: 0 });
    expect(baseStatsFor(cls, Infinity, { str: -1, dex: Infinity, int: NaN, vit: -50, wis: 0 })).toEqual(normal);
    expect(baseStatsFor(cls, 1e9, { str: 1e9, dex: 0, int: 0, vit: 0, wis: 0 }))
      .toEqual(baseStatsFor(cls, 100, { str: 300, dex: 0, int: 0, vit: 0, wis: 0 }));
    expect(applyMods(normal, [{ stat: 'atk', op: 'add', value: Infinity }, { stat: 'atk', op: 'mul', value: -5 }]).atk).toBe(0);
    expect(healAmount(normal, normal.maxHp - 2, 100)).toBe(2);
    expect(healAmount(normal, 3, -5)).toBe(0);
    expect(healAmount(normal, 3, Infinity)).toBe(0);
  });
});

describe('ações, seleção de alvos e formação', () => {
  it('permite conjuração manual sem reserva, desconta mana e revalida alcance no lançamento', () => {
    const s = character('mage');
    s.character.combatSettings = { manaReserve: 1, targeting: 'nearest' };
    const sim = new CombatSim();
    const h = hold(addHero(sim, s));
    const foe = hold(addMonster(sim, 'ghoul', h.x + 60, 1));
    const skill = SKILLS.m_fireball;
    h.mp = 0;
    expect(sim.useSkill(h, skill.id)).toBe(false);
    h.mp = 40;
    expect(sim.canUseSkill(h, skill.id)).toBe(true);
    expect(sim.useSkill(h, skill.id)).toBe(true);
    expect(h.mp).toBe(40 - skill.mpCost);
    expect(h.cds[skill.id]).toBe(skill.cooldown);
    expect(sim.useSkill(h, skill.id)).toBe(false);

    const initialHp = foe.hp;
    foe.x = 540;
    advance(sim, 0.8);
    expect(foe.hp).toBe(initialHp);
    expect(sim.projectiles).toHaveLength(0);
    expect(sim.canUseSkill(h, skill.id)).toBe(false);
  });

  it('aplica a ordem das regras, o contexto e a reserva automática', () => {
    const s = character('archer');
    s.character.combatSettings = { manaReserve: 0.4, targeting: 'weakest' };
    s.character.priorities = [
      { skill: 'a_rain', condition: { type: 'enemiesAtLeast', value: 3 }, enabled: true },
      { skill: 'a_mark', condition: { type: 'always' }, enabled: false },
      { skill: 'a_piercing', condition: { type: 'always' }, enabled: true, context: 'normal' },
      { skill: 'a_precision', condition: { type: 'always' }, enabled: true, context: 'boss' },
    ];
    const sim = new CombatSim();
    const h = hold(addHero(sim, s));
    const first = hold(addMonster(sim, 'ghoul', h.x + 60, 1));
    const weak = hold(addMonster(sim, 'wolf', h.x + 88, 1));
    const boss = hold(addMonster(sim, 'knight', h.x + 129, 1));
    boss.x = 510;
    weak.hp *= 0.15;
    h.mp = h.stats.maxMp * 0.4;
    sim.step(DT);
    expect(h.action).toBeNull();
    h.mp = h.stats.maxMp;
    sim.step(DT);
    expect(h.action?.skill?.id).toBe('a_piercing');
    expect(h.action?.targets).toEqual([weak.id]);
    expect(h.action?.targets).not.toContain(first.id);
  });

  it('mira a área de efeito real, mantém alvos distintos e vira a animação na ação', () => {
    const s = character('archer');
    const sim = new CombatSim();
    vi.spyOn(sim.rng, 'next').mockReturnValue(0.5);
    const h = hold(addHero(sim, s));
    const enemies = [210, 248, 286].map((x) => hold(addMonster(sim, 'ghoul', x, 1)));
    h.x = 180;
    expect(sim.useSkill(h, 'a_multishot')).toBe(true);
    expect(h.facing).toBe(1);
    const hits: number[] = [];
    sim.events.on((e) => { if (e.type === 'damage' && e.src === h.id) hits.push(e.id); });
    advance(sim, 1);
    expect(hits).toEqual(enemies.map((e) => e.id));

    const ally = hold(addHero(sim, character('warrior')));
    const healer = hold(addHero(sim, character('healer')));
    ally.x = 90;
    healer.x = 145;
    ally.hp *= 0.3;
    expect(sim.useSkill(healer, 'h_heal')).toBe(true);
    expect(healer.facing).toBe(-1);
    expect(healer.action?.targets).toEqual([ally.id]);
  });

  it('mantém frente, meio e retaguarda separados junto à borda', () => {
    const sim = new CombatSim({ minX: 16 });
    const rear = hold(addHero(sim, character('healer')));
    const middle = hold(addHero(sim, character('archer')));
    const front = hold(addHero(sim, character('warrior')));
    rear.x = middle.x = front.x = 16;
    sim.step(DT);
    expect(rear.x).toBe(16);
    expect(middle.x - rear.x).toBeGreaterThanOrEqual(19);
    expect(front.x - middle.x).toBeGreaterThanOrEqual(19);
  });
});

describe('habilidades, variantes e equipamento durante a batalha', () => {
  it('controla grupos, aplica queimadura com resistência e purifica estados negativos', () => {
    const sim = new CombatSim();
    vi.spyOn(sim.rng, 'next').mockReturnValue(0.5);
    const mage = hold(addHero(sim, character('mage')));
    const healer = hold(addHero(sim, character('healer')));
    mage.x = 100;
    healer.x = 75;
    const foe = hold(addMonster(sim, 'ghoul', 134, 4));
    foe.stats.resFire = 0.5;
    expect(sim.useSkill(mage, 'm_frostnova')).toBe(true);
    advance(sim, 0.5);
    expect(foe.buffs.map((b) => b.kind)).toEqual(expect.arrayContaining(['slow', 'freeze']));
    advance(sim, 0.4);
    expect(sim.useSkill(mage, 'm_fireball')).toBe(true);
    advance(sim, 0.8);
    expect(foe.buffs.find((b) => b.kind === 'burn')?.value).toBeCloseTo(mage.stats.matk * 0.1 * 0.5);

    mage.buffs.push({ kind: 'bleed', t: 5, value: 2 }, { kind: 'shield', t: 5, value: 10 });
    expect(sim.useSkill(healer, 'h_purify')).toBe(true);
    advance(sim, 0.5);
    expect(mage.buffs.some((b) => b.kind === 'bleed')).toBe(false);
    expect(mage.buffs.some((b) => b.kind === 'shield')).toBe(true);
  });

  it('dispara uma armadilha quando o inimigo se aproxima', () => {
    const sim = new CombatSim();
    vi.spyOn(sim.rng, 'next').mockReturnValue(0.5);
    const archer = hold(addHero(sim, character('archer')));
    const foe = hold(addMonster(sim, 'ghoul', archer.x + 90, 2));
    expect(sim.useSkill(archer, 'a_trap')).toBe(true);
    const hp = foe.hp;
    advance(sim, 0.3);
    expect(foe.hp).toBe(hp);
    foe.x -= 25;
    sim.step(DT);
    expect(foe.hp).toBeLessThan(hp);
    expect(foe.buffs.some((b) => b.kind === 'stun')).toBe(true);
  });

  it('varia elites sem trocar sprites e usa golpes de chefe com recarga própria', () => {
    const sim = new CombatSim({ seed: 17 });
    const h = hold(addHero(sim, character('warrior')));
    h.stats.maxHp = h.hp = 2000;
    const plain = addMonster(sim, 'wolf', 480, 1);
    const elite = addMonster(sim, 'wolf', 520, 1, { elite: true });
    expect(elite.sprite).toBe(plain.sprite);
    expect(elite.eliteName).toMatch(/Veloz|Rasgador/);
    expect(elite.stats.maxHp).toBeGreaterThan(plain.stats.maxHp);
    expect(elite.xp).toBeGreaterThan(plain.xp);
    plain.removed = elite.removed = true;
    const boss = addMonster(sim, 'knight', h.x + 45, 1, { boss: true });
    const casts: number[] = [];
    sim.events.on((e) => { if (e.type === 'action' && e.id === boss.id && e.heavy) casts.push(sim.time); });
    advance(sim, 21);
    expect(casts.length).toBeGreaterThan(1);
    for (let i = 1; i < casts.length; i++) expect(casts[i] - casts[i - 1]).toBeGreaterThanOrEqual(9 - 1e-6);
  });

  it('troca alcance e habilidades com a arma, preservando recursos e recarga', () => {
    const s = character('warrior');
    const sim = new CombatSim();
    const h = addHero(sim, s);
    const rng = new Rng(1);
    h.hp = 20;
    h.mp = 12;
    h.cds.w_spear = 5;
    expect(h.skills.some((sk) => sk.id === 'w_spear')).toBe(false);
    s.character.equipment.mainHand = makeItem('watch_spear', 'common', 4, rng);
    refreshHeroLoadout(h, s);
    expect(h.basic.range).toBe(36);
    expect(h.skills.some((sk) => sk.id === 'w_spear')).toBe(true);
    expect([h.hp, h.mp, h.cds.w_spear]).toEqual([20, 12, 5]);
    s.character.equipment.mainHand = makeItem('gravestone_hammer', 'common', 4, rng);
    refreshHeroLoadout(h, s);
    expect(h.skills.find((sk) => sk.id === 'w_crush')?.power).toBeCloseTo(SKILLS.w_crush.power * 1.12);
    s.character.activeSkills = [];
    refreshHeroLoadout(h, s);
    expect(h.skills).toHaveLength(0);
  });

  it('conclui o ataque básico com a arma usada no início da ação', () => {
    const s = character('warrior');
    s.character.equipment.mainHand = makeItem('watch_spear', 'common', 4, new Rng(2));
    const sim = new CombatSim();
    vi.spyOn(sim.rng, 'next').mockReturnValue(0.5);
    const h = hold(addHero(sim, s));
    const foe = hold(addMonster(sim, 'ghoul', h.x + 47, 1));
    h.basicCd = 0;
    sim.step(DT);
    expect(h.action?.basic?.range).toBe(36);
    s.character.equipment.mainHand = null;
    refreshHeroLoadout(h, s);
    expect(h.basic.range).toBe(22);
    const before = foe.hp;
    advance(sim, 0.3);
    expect(foe.hp).toBeLessThan(before);
  });
});
