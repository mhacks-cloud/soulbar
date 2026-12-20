import { describe, expect, it } from 'vitest';
import { heroStats } from '../src/game/combat/factory';
import { Rng } from '../src/game/core/rng';
import { AFFIXES, CLASSES, ITEM_BASES, SKILLS, SLOTS } from '../src/game/data';
import { describeItem, equippedAttack, equippedItems, equippedSkillMods, equippedWeapon, INVENTORY_CAPACITY } from '../src/game/equipment';
import { makeItem, rollDrops } from '../src/game/loot';
import { GameSession } from '../src/game/session';
import { chooseClass, deserialize, newGame, serialize } from '../src/game/state/state';
import type { ClassId, ItemInstance, RarityId } from '../src/game/types';

function sessionFor(classId: ClassId, level = 6) {
  const state = chooseClass(newGame(1), classId);
  state.character.level = level;
  return new GameSession(state);
}

function ownedItems(session: GameSession) {
  const c = session.state.character;
  return [...c.inventory, ...equippedItems(c.equipment)].map((item) => item.uid).sort();
}

describe('geração de equipamentos', () => {
  it('mantém a mesma geração por seed, com afixos distintos e aplicados ao item', () => {
    const item = makeItem('rusted_blade', 'ancestral', 20, new Rng(24));
    expect(item).toEqual(makeItem('rusted_blade', 'ancestral', 20, new Rng(24)));
    expect(new Set(item.affixes).size).toBe(3);
    for (const id of item.affixes!) {
      const affix = AFFIXES.find((candidate) => candidate.id === id)!;
      expect(item.mods).toEqual(expect.arrayContaining(affix.mods.map((mod) => expect.objectContaining({ stat: mod.stat, op: mod.op }))));
      expect(describeItem(item)).toContain(affix.name);
    }
    expect(makeItem('rusted_blade', 'common', 1, new Rng(24)).affixes).toEqual([]);
  });

  it('limita entradas de nível inválidas e garante equipamento para o chefe', () => {
    for (const value of [Number.NaN, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, -5, 0]) {
      expect(makeItem('rusted_blade', 'common', value, new Rng(2)).level).toBe(1);
    }
    expect(makeItem('rusted_blade', 'common', 600, new Rng(2)).level).toBe(100);
    const bossDrops = rollDrops('1.0', new Rng(12), 99, 'boss');
    expect(bossDrops.length).toBeGreaterThanOrEqual(1);
    expect(bossDrops.every((item) => item.rarity !== 'common' && item.level === 7)).toBe(true);
    expect(rollDrops('indisponivel', new Rng(12), 99, 'boss')).toEqual([]);
  });

  it('oferece bases para todos os slots e referencia classes e habilidades existentes', () => {
    const filled = new Set(ITEM_BASES.map((base) => base.slot));
    expect([...filled].sort()).toEqual(SLOTS.map((slot) => slot.id).sort());
    for (const base of ITEM_BASES) {
      expect(base.description.length).toBeGreaterThan(10);
      for (const id of base.classes ?? []) {
        expect(CLASSES[id]).toBeDefined();
        if (base.weapon) expect(CLASSES[id].weapons).toContain(base.weapon.id);
      }
      for (const effect of base.skillMods ?? []) expect(base.classes).toContain(SKILLS[effect.skill]?.classId);
    }
  });
});

describe('mochila e equipamento', () => {
  const item = (base: string, rarity: RarityId = 'common', level = 1, seed = 1) => makeItem(base, rarity, level, new Rng(seed));

  it('compara, aplica e remove os bônus derivados', () => {
    const session = sessionFor('warrior');
    const relic = item('ember_relic', 'rare');
    const before = heroStats(session.state);
    session.addItem(relic);
    const comparison = session.compareEquipment(relic.uid);
    expect(comparison?.slot).toBe('artifact');
    expect(comparison?.changes.cdr).toBeGreaterThan(0);
    expect(session.equip(relic.uid)).toBe(true);
    expect(heroStats(session.state).cdr).toBeGreaterThan(before.cdr);
    expect(session.unequip('artifact')).toBe(true);
    expect(heroStats(session.state)).toEqual(before);
  });

  it('valida classe, nível e slot; aceita um anel diferente em cada mão', () => {
    const session = sessionFor('archer', 2);
    const sword = item('rusted_blade');
    const bow = item('blackthorn_bow', 'common', 1, 2);
    const ringA = item('soul_ring', 'common', 1, 3);
    const ringB = item('silver_ring', 'common', 1, 4);
    [sword, bow, ringA, ringB].forEach((gear) => session.addItem(gear));
    expect(session.compareEquipment(sword.uid)?.reason).toMatch(/classe/);
    expect(session.equip(bow.uid)).toBe(false);
    expect(session.compareEquipment(bow.uid)?.reason).toMatch(/nível 3/);
    expect(session.equip(ringA.uid, 'head')).toBe(false);
    expect(session.equip(ringA.uid)).toBe(true);
    expect(session.equip(ringB.uid)).toBe(true);
    expect(session.state.character.equipment).toMatchObject({ ring1: ringA, ring2: ringB });
    expect(ownedItems(session)).toHaveLength(4);
  });

  it('seleciona melhorias compatíveis sem descartar itens nem substituir favoritos', () => {
    const session = sessionFor('warrior');
    const favorite = item('ashen_mail');
    const replacement = item('ashen_mail', 'rare', 2, 2);
    const weakBoots = item('wanderer_boots', 'common', 1, 3);
    const strongBoots = item('wanderer_boots', 'legendary', 3, 4);
    [favorite, replacement, weakBoots, strongBoots].forEach((gear) => session.addItem(gear));
    const initialOwned = ownedItems(session);
    expect(session.equip(favorite.uid)).toBe(true);
    expect(session.toggleFavorite(favorite.uid)).toBe(true);
    expect(session.equip(replacement.uid)).toBe(false);
    expect(session.unequip('chest')).toBe(false);
    expect(session.equipBest()).toBe(true);
    expect(session.state.character.equipment).toMatchObject({ chest: favorite, feet: strongBoots });
    expect(ownedItems(session)).toEqual(initialOwned);
    expect(session.toggleFavorite(replacement.uid)).toBe(true);
    expect(session.discardItem(replacement.uid)).toBe(false);
  });

  it('recusa loot novo em mochila cheia e preserva o item mais antigo', () => {
    const session = sessionFor('warrior');
    const rng = new Rng(18);
    const existing: ItemInstance[] = [];
    for (let count = 0; count < INVENTORY_CAPACITY; count++) {
      const boot = makeItem('wanderer_boots', 'common', 1, rng);
      existing.push(boot);
      expect(session.addItem(boot)).toBe(true);
    }
    session.toggleFavorite(existing[0].uid);
    expect(session.addItem(makeItem('wanderer_boots', 'rare', 1, rng))).toBe(false);
    expect(session.state.character.inventory).toEqual(existing);
  });

  it('avisa uma vez quando a mochila enche e volta a avisar só depois de liberar espaço', () => {
    const session = sessionFor('warrior');
    const rng = new Rng(21);
    const boot = () => makeItem('wanderer_boots', 'common', 1, rng);
    const warnings: string[] = [];
    session.toasts.on((toast) => { if (toast.kind === 'warn') warnings.push(toast.text); });
    for (let count = 0; count < INVENTORY_CAPACITY; count++) session.addItem(boot());
    for (let count = 0; count < 50; count++) expect(session.addItem(boot())).toBe(false);
    expect(warnings).toHaveLength(1);
    session.discardItem(session.state.character.inventory[0].uid);
    expect(session.addItem(boot())).toBe(true);
    expect(session.addItem(boot())).toBe(false);
    expect(warnings).toHaveLength(2);
  });

  it('altera alcance e compatibilidade da arma e expõe bônus específicos de habilidade', () => {
    const spear = item('watch_spear');
    const hammer = item('gravestone_hammer', 'common', 3, 2);
    const shield = item('cracked_buckler', 'common', 1, 3);
    const sword = item('rusted_blade', 'common', 1, 4);
    expect(equippedWeapon('warrior', { mainHand: spear })).toBe('spear');
    expect(equippedAttack('warrior', { mainHand: spear }).range).toBeGreaterThan(equippedAttack('warrior', {}).range);
    expect(equippedWeapon('warrior', { mainHand: sword, offHand: shield })).toBe('sword_shield');
    expect(equippedSkillMods({ mainHand: hammer }, 'w_crush')).toEqual([{ field: 'power', op: 'mul', value: 0.12 }]);
    expect(equippedSkillMods({ mainHand: hammer }, 'w_guard')).toEqual([]);
  });
});

describe('presets de builds', () => {
  it('restaura a configuração e troca itens existentes com pontos e recursos intactos', () => {
    const session = sessionFor('warrior');
    const sword = makeItem('rusted_blade', 'common', 1, new Rng(1));
    const spear = makeItem('watch_spear', 'rare', 1, new Rng(2));
    session.addItem(sword);
    session.addItem(spear);
    session.equip(sword.uid);
    session.setCombatSettings({ manaReserve: 0.3, targeting: 'boss' });
    session.setActiveSkills(['w_guard']);
    session.setHuntMode('farm');
    const defense = session.saveBuild('Defesa', 'defense');
    session.equip(spear.uid);
    session.setCombatSettings({ manaReserve: 0, targeting: 'weakest' });
    session.setActiveSkills(['w_cleave']);
    session.setHuntMode('advance');
    const solo = session.saveBuild('Solo', 'solo');
    const reloaded = new GameSession(deserialize(serialize(session.state)));
    const c = reloaded.state.character;
    c.gold = 101;
    c.attrPoints = 3;
    reloaded.spendAttribute('vit');
    const initialOwned = ownedItems(reloaded);
    for (let i = 0; i < 4; i++) {
      expect(reloaded.loadBuild(defense.id)).toBe(true);
      expect(c).toMatchObject({ equipment: { mainHand: sword }, activeSkills: ['w_guard'], combatSettings: defense.combatSettings, huntMode: 'farm' });
      expect(reloaded.loadBuild(solo.id)).toBe(true);
      expect(c).toMatchObject({ equipment: { mainHand: spear }, activeSkills: ['w_cleave'], combatSettings: solo.combatSettings, huntMode: 'advance' });
      expect(ownedItems(reloaded)).toEqual(initialOwned);
    }
    expect(c).toMatchObject({ gold: 101, attrPoints: 2, attributes: { vit: 1 } });
  });

  it('recusa transações incompletas, itens duplicados e trocas protegidas', () => {
    const session = sessionFor('warrior');
    const ring = makeItem('soul_ring', 'common', 1, new Rng(4));
    session.addItem(ring);
    session.equip(ring.uid);
    const build = session.saveBuild('Original');
    build.equipment!.ring2 = ring.uid;
    expect(session.loadBuild(build.id)).toBe(false);
    build.equipment!.ring2 = null;
    session.toggleFavorite(ring.uid);
    build.equipment!.ring1 = null;
    expect(session.loadBuild(build.id)).toBe(false);
    session.toggleFavorite(ring.uid);
    session.unequip('ring1');
    session.discardItem(ring.uid);
    build.equipment!.ring1 = ring.uid;
    expect(session.loadBuild(build.id)).toBe(false);
    expect(session.state.character.equipment.ring1).toBeNull();
  });

  it('permite inverter dois anéis do jogador em uma só troca e carrega builds antigas', () => {
    const session = sessionFor('warrior');
    const first = makeItem('soul_ring', 'common', 1, new Rng(4));
    const second = makeItem('silver_ring', 'common', 1, new Rng(5));
    session.addItem(first);
    session.addItem(second);
    session.equip(first.uid, 'ring1');
    session.equip(second.uid, 'ring2');
    const legacy = session.saveBuild('V1');
    delete legacy.equipment;
    const switched = session.saveBuild('Anéis invertidos');
    switched.equipment!.ring1 = second.uid;
    switched.equipment!.ring2 = first.uid;
    expect(session.loadBuild(switched.id)).toBe(true);
    expect(session.state.character.equipment).toMatchObject({ ring1: second, ring2: first });
    expect(session.loadBuild(legacy.id)).toBe(true);
    expect(session.state.character.equipment).toMatchObject({ ring1: second, ring2: first });
    expect(session.state.character.inventory).toEqual([]);
  });

  it('trocar presets em combate não recupera vida ou mana nem reinicia recargas', () => {
    const session = sessionFor('mage');
    const base = session.saveBuild('Leve');
    session.addItem(makeItem('pilgrim_hood', 'rare', 1, new Rng(4)));
    session.addItem(makeItem('ossuary_tome', 'rare', 1, new Rng(5)));
    session.equipBest();
    const boost = session.saveBuild('Resistente');
    session.startHunt('1.0');
    const hero = session.hunt!.hero;
    hero.hp = 22;
    hero.mp = 11;
    hero.cds.m_fireball = 3;
    expect(session.loadBuild(base.id)).toBe(true);
    expect(session.loadBuild(boost.id)).toBe(true);
    expect(hero).toMatchObject({ hp: 22, mp: 11, cds: { m_fireball: 3 } });
  });
});
