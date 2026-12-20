import { describe, expect, it } from 'vitest';
import { LOOT_REPORT_LIMIT, normalizeLootRules, resolveFullBag, sellPrice } from '../src/game/autoLoot';
import { Rng } from '../src/game/core/rng';
import { RARITIES } from '../src/game/data';
import { INVENTORY_CAPACITY } from '../src/game/equipment';
import { makeItem } from '../src/game/loot';
import { GameSession } from '../src/game/session';
import { chooseClass, deserialize, migrate, newGame, serialize } from '../src/game/state/state';
import type { RarityId } from '../src/game/types';

const rng = new Rng(77);
const item = (rarity: RarityId, level = 1, base = 'wanderer_boots') => makeItem(base, rarity, level, rng);

function fullBag(rarities: RarityId[] = ['common'], level = 1) {
  const state = chooseClass(newGame(1), 'warrior');
  state.character.level = 20;
  const session = new GameSession(state);
  for (let i = 0; i < INVENTORY_CAPACITY; i++) session.addItem(item(rarities[i % rarities.length], level));
  return { session, c: session.state.character };
}

describe('loot automático com a mochila cheia', () => {
  it('vem desligado: nada é vendido nem trocado sem escolha do jogador', () => {
    const { session, c } = fullBag();
    const before = [...c.inventory];
    expect(session.addItem(item('legendary', 5))).toBe(false);
    expect(c.inventory).toEqual(before);
    expect(c.gold).toBe(0);
    expect(c.lootReport).toMatchObject({ sold: 0, replaced: 0, lost: 1 });
  });

  it('não vende nada enquanto houver espaço', () => {
    const { session, c } = fullBag();
    session.setLootRules({ sellRarities: ['common'], replaceInferior: true });
    session.discardItem(c.inventory[0].uid);
    expect(session.addItem(item('common'))).toBe(true);
    expect(c.lootReport.sold + c.lootReport.replaced + c.lootReport.lost).toBe(0);
  });

  it('vende só as raridades escolhidas, um item por achado e o mais fraco primeiro', () => {
    const { session, c } = fullBag(['common', 'uncommon', 'rare'], 4);
    const weakest = c.inventory.find((owned) => owned.rarity === 'common')!;
    weakest.level = 2;
    session.setLootRules({ sellRarities: ['common', 'uncommon'] });
    const found = item('epic', 4);
    expect(session.addItem(found)).toBe(true);
    expect(c.inventory).toHaveLength(INVENTORY_CAPACITY);
    expect(c.inventory).toContain(found);
    expect(c.inventory).not.toContain(weakest);
    expect(c.gold).toBe(sellPrice(weakest));
    for (let i = 0; i < 200; i++) session.addItem(item('epic', 4));
    expect(c.inventory.filter((owned) => owned.rarity === 'rare')).toHaveLength(20);
    expect(c.lootReport.sold).toBe(40);
    expect(c.lootReport.lost).toBe(161);
    expect(c.lootReport.rarities).toEqual({ sold: { common: 20, uncommon: 20 }, replaced: {}, lost: { epic: 161 } });
  });

  it('vende o próprio achado quando ele é o de menor valor', () => {
    const { session, c } = fullBag(['uncommon'], 5);
    const before = [...c.inventory];
    session.setLootRules({ sellRarities: ['common', 'uncommon'] });
    const found = item('common', 5);
    expect(session.addItem(found)).toBe(false);
    expect(c.inventory).toEqual(before);
    expect(c.gold).toBe(sellPrice(found));
    expect(c.lootReport).toMatchObject({ sold: 1, lost: 0 });
  });

  it('nunca toca em favoritos, equipados ou itens de builds salvas', () => {
    const { session, c } = fullBag();
    const worn = c.inventory[0];
    session.equip(worn.uid);
    const inBuild = c.inventory[0];
    session.equip(inBuild.uid);
    session.saveBuild('Botas');
    session.equip(worn.uid);
    const favorite = c.inventory.find((owned) => owned !== inBuild)!;
    session.toggleFavorite(favorite.uid);
    session.setLootRules({ sellRarities: RARITIES.map((rarity) => rarity.id), replaceInferior: true });
    for (let i = 0; i < 300; i++) session.addItem(item('ancestral', 9));
    expect(c.equipment.feet).toBe(worn);
    expect(c.inventory).toEqual(expect.arrayContaining([favorite, inBuild]));
    expect(c.inventory).toHaveLength(INVENTORY_CAPACITY);
    expect(session.loadBuild(c.builds[0].id)).toBe(true);
  });

  it('com tudo protegido, perde o achado e não os itens guardados', () => {
    const { session, c } = fullBag();
    for (const owned of c.inventory) owned.favorite = true;
    const before = [...c.inventory];
    session.setLootRules({ sellRarities: ['common'], replaceInferior: true });
    expect(session.addItem(item('ancestral'))).toBe(false);
    expect(c.inventory).toEqual(before);
    expect(c.lootReport.lost).toBe(1);
  });

  it('substitui só com a opção ligada e só por um item superior', () => {
    const { session, c } = fullBag(['rare'], 3);
    expect(session.addItem(item('epic', 3))).toBe(false);
    session.setLootRules({ replaceInferior: true });
    const epic = item('epic', 3);
    expect(session.addItem(epic)).toBe(true);
    expect(c.inventory).toContain(epic);
    expect(session.addItem(item('uncommon', 9))).toBe(false);
    expect(session.addItem(item('rare', 3))).toBe(false);
    expect(session.addItem(item('rare', 4))).toBe(true);
    expect(c.lootReport).toMatchObject({ sold: 0, gold: 0, replaced: 2, lost: 3 });
    expect(c.gold).toBe(0);
  });

  it('a raridade pesa mais que nível e classe, e a classe desempata', () => {
    const rules = normalizeLootRules({ replaceInferior: true });
    const highCommon = item('common', 50);
    const staff = item('rare', 9, 'ash_staff');
    expect(resolveFullBag('warrior', [staff, highCommon], item('rare', 1), rules).removed).toBe(highCommon);
    expect(resolveFullBag('warrior', [staff], item('common', 60), rules).action).toBe('lost');
    expect(resolveFullBag('warrior', [staff], item('rare', 1), rules)).toEqual({ action: 'replaced', removed: staff });
    expect(resolveFullBag('mage', [staff], item('rare', 1), rules).action).toBe('lost');
  });

  it('não vende um item melhor para guardar um pior', () => {
    const { session, c } = fullBag(['rare'], 3);
    const before = [...c.inventory];
    session.setLootRules({ sellRarities: ['rare'], replaceInferior: true });
    expect(session.addItem(item('common', 9))).toBe(false);
    expect(c.inventory).toEqual(before);
  });

  it('paga mais por raridade, nível e bônus de venda', () => {
    const prices = RARITIES.map((rarity) => sellPrice({ rarity: rarity.id, level: 5 }));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(new Set(prices).size).toBe(prices.length);
    expect(sellPrice({ rarity: 'rare', level: 9 })).toBeGreaterThan(sellPrice({ rarity: 'rare', level: 1 }));
    expect(sellPrice({ rarity: 'rare', level: 1 }, 0.1)).toBe(22);
  });

  it('avisa uma vez por mochila cheia e limita o relatório sem perder os totais', () => {
    const { session, c } = fullBag();
    session.setLootRules({ sellRarities: ['common'] });
    const notices: string[] = [];
    session.toasts.on((toast) => { if (toast.kind === 'info' || toast.kind === 'warn') notices.push(toast.text); });
    for (let i = 0; i < 100; i++) session.addItem(item('common'));
    expect(notices).toHaveLength(1);
    expect(c.lootReport.sold).toBe(100);
    expect(c.lootReport.entries).toHaveLength(LOOT_REPORT_LIMIT);
    session.clearLootReport();
    expect(c.lootReport).toMatchObject({ sold: 0, gold: 0, entries: [] });
  });

  it('salva regras e relatório, e saves sem esses campos abrem com tudo desligado', () => {
    const { session } = fullBag();
    session.setLootRules({ sellRarities: ['uncommon', 'common'], replaceInferior: true });
    session.addItem(item('rare'));
    const loaded = deserialize(serialize(session.state)).character;
    expect(loaded.lootRules).toEqual({ sellRarities: ['common', 'uncommon'], replaceInferior: true });
    expect(loaded.lootReport).toEqual(session.state.character.lootReport);
    const raw = JSON.parse(JSON.stringify(session.state));
    delete raw.character.lootRules;
    delete raw.character.lootReport;
    const old = migrate(raw).character;
    expect(old.lootRules).toEqual({ sellRarities: [], replaceInferior: false });
    expect(old.lootReport).toMatchObject({ sold: 0, lost: 0, entries: [] });
    expect(old.inventory).toHaveLength(INVENTORY_CAPACITY);
    raw.character.lootRules = { sellRarities: ['inexistente', 'rare'], replaceInferior: 'sim' };
    expect(migrate(raw).character.lootRules).toEqual({ sellRarities: ['rare'], replaceInferior: false });
  });
});
