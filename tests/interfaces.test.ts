// Interfaces e HUDs: gerenciador de painéis, mochila, venda, presets,
// ficha de atributos, mapa do mundo, atlas da interface e renderização
// dos painéis (sem navegador, com react-dom/server).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/game/core/rng';
import { CLASSES, ITEM_BASES, SKILLS, SLOTS, STAGES, WORLDS } from '../src/game/data';
import { INVENTORY_CAPACITY } from '../src/game/equipment';
import { makeItem } from '../src/game/loot';
import { BONUS_KEYS } from '../src/game/progression/bonuses';
import { bonusBreakdown, statBreakdown } from '../src/game/progression/breakdown';
import { heroBuild } from '../src/game/progression/build';
import { GameSession } from '../src/game/session';
import { chooseClass, migrate, newGame, type GameState } from '../src/game/state/state';
import type { ClassId, ItemInstance, StatKey } from '../src/game/types';
import { arrangeRow, bringToFront, clampRect, overlaps, placePanel, placeTooltip, WINDOW_H, WINDOW_W } from '../src/app/ui/panels';
import { PANELS } from '../src/app/ui/panelDefs';
import { ITEM_TIERS, itemFrame } from '../src/app/ui/itemTier';
import { BAG_FILTERS, categoryOf, filterItems, itemIcon, matchesSearch, slotSilhouette, sortItems } from '../src/app/ui/items';
import { openPanel, type OpenPanel } from '../src/app/panels/PanelHost';
import { PanelContext } from '../src/app/panels/itemView';
import { InventoryPanel } from '../src/app/panels/InventoryPanel';
import { CharacterPanel, SHEETS } from '../src/app/panels/CharacterPanel';
import { SkillsPanel, matchesSkillFilter, SKILL_FILTERS } from '../src/app/panels/SkillsPanel';
import { WorldPanel, stageMonsters, stageState, unlockText } from '../src/app/panels/WorldPanel';
import { AutomationTab, moveItem } from '../src/app/panels/AutomationTab';

const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

function character(cls: ClassId, level = 30): GameState {
  const s = chooseClass(newGame(0), cls);
  s.character.level = level;
  for (const id of CLASSES[cls].skills) if (SKILLS[id].unlockLevel <= level) s.character.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
  return migrate(s);
}

/** Mochila cheia com todas as bases e raridades (save separado, em memória). */
function fullBag(session: GameSession, seed = 3) {
  const rng = new Rng(seed);
  const rarities = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'profane', 'ancestral'] as const;
  let n = 0;
  while (session.state.character.inventory.length < INVENTORY_CAPACITY) {
    const base = ITEM_BASES[n % ITEM_BASES.length];
    session.state.character.inventory.push(makeItem(base.id, rarities[n % rarities.length], 1 + (n % 25), rng));
    n++;
  }
}

describe('gerenciador de painéis', () => {
  it('mantém painéis dentro da janela', () => {
    expect(clampRect({ x: -40, y: 900, w: 300, h: 246 })).toEqual({ x: 0, y: WINDOW_H - 246, w: 300, h: 246 });
    expect(clampRect({ x: 500, y: -5, w: 300, h: 100 })).toMatchObject({ x: WINDOW_W - 300, y: 0 });
    // maior que a janela: encosta no canto, sem coordenada negativa
    expect(clampRect({ x: 50, y: 50, w: 900, h: 900 })).toMatchObject({ x: 0, y: 0 });
  });

  it('todos os painéis cabem na janela de 570 x 440 e abrem acima da faixa', () => {
    for (const def of PANELS) {
      expect(def.width).toBeLessThanOrEqual(WINDOW_W);
      expect(def.wideWidth ?? 0).toBeLessThanOrEqual(WINDOW_W);
      expect(def.height).toBeLessThanOrEqual(250);
      const pos = placePanel({ w: def.width, h: def.height }, []);
      expect(pos.y + def.height).toBeLessThanOrEqual(250);
    }
  });

  it('a barra segue a ordem pedida: Mundo, Personagem, Inventário, Habilidades, Talentos, Configurações', () => {
    expect(PANELS.slice(0, 6).map((p) => p.label)).toEqual(['Mundo', 'Personagem', 'Inventário', 'Habilidades', 'Talentos', 'Configurações']);
    expect(PANELS.map((p) => p.id)).toEqual(expect.arrayContaining(['builds', 'party']));
  });

  it('Inventário e Personagem abrem lado a lado, sem sobreposição', () => {
    let list: OpenPanel[] = [];
    list = openPanel(list, 'character');
    list = openPanel(list, 'inventory');
    expect(list).toHaveLength(2);
    expect(overlaps(list[0], list[1])).toBe(false);
    for (const p of list) expect(p.x + p.w).toBeLessThanOrEqual(WINDOW_W);
  });

  it('sem espaço, o painel novo ainda fica inteiro dentro da janela', () => {
    let list: OpenPanel[] = [];
    for (const id of ['character', 'inventory', 'skills', 'worlds'] as const) list = openPanel(list, id);
    for (const p of list) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(WINDOW_W);
      expect(p.y + p.h).toBeLessThanOrEqual(WINDOW_H);
    }
  });

  it('painel movido pelo jogador volta para onde estava', () => {
    const list = openPanel([], 'skills', { x: 12, y: 30 });
    expect(list[0]).toMatchObject({ x: 12, y: 30, moved: true });
  });

  it('arrangeRow só aceita fileiras que cabem', () => {
    expect(arrangeRow([{ w: 300, h: 100 }, { w: 300, h: 100 }])).toBeNull();
    const row = arrangeRow([{ w: 200, h: 100 }, { w: 200, h: 120 }])!;
    expect(row[0].x + 200).toBeLessThan(row[1].x);
  });

  it('o estilo dos painéis não tem animações infinitas (custam CPU a cada quadro)', () => {
    const css = readFileSync('src/app/ui/ui.css', 'utf8');
    expect(css).not.toMatch(/animation[^;]*infinite/);
    expect(css).not.toMatch(/border-radius:\s*[1-9]/);
  });

  it('selecionar traz o painel para a frente', () => {
    expect(bringToFront(['a', 'b', 'c'], 'a')).toEqual(['b', 'c', 'a']);
    const same = ['a', 'b'];
    expect(bringToFront(same, 'b')).toBe(same);
  });

  it('dicas ficam sempre dentro da janela', () => {
    const size = { w: 190, h: 160 };
    for (const anchor of [{ x: 0, y: 0, w: 20, h: 20 }, { x: 550, y: 420, w: 20, h: 20 }, { x: 280, y: 200, w: 20, h: 20 }, { x: 560, y: 0, w: 10, h: 10 }]) {
      const pos = placeTooltip(anchor, size);
      expect(pos.x).toBeGreaterThanOrEqual(0);
      expect(pos.y).toBeGreaterThanOrEqual(0);
      expect(pos.x + size.w).toBeLessThanOrEqual(WINDOW_W);
      expect(pos.y + size.h).toBeLessThanOrEqual(WINDOW_H);
    }
  });
});

describe('mochila', () => {
  const session = new GameSession(character('warrior', 30));
  fullBag(session);
  const items = session.state.character.inventory;

  it('filtros usam só as categorias que existem (sem consumíveis inventados)', () => {
    expect(BAG_FILTERS.map((f) => f.id)).toEqual(['all', 'weapon', 'offhand', 'armor', 'accessory', 'material']);
    const sum = (['weapon', 'offhand', 'armor', 'accessory'] as const).reduce((t, f) => t + filterItems(items, f, '').length, 0);
    expect(sum).toBe(items.length);
    for (const item of filterItems(items, 'armor', '')) expect(categoryOf(item)).toBe('armor');
  });

  it('busca ignora acentos e maiúsculas', () => {
    const item = items.find((i) => /[áéíóúãõç]/i.test(i.name)) ?? items[0];
    const plain = item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    expect(matchesSearch(item, plain.slice(0, 5))).toBe(true);
    expect(matchesSearch(item, 'zzzz-nao-existe')).toBe(false);
  });

  it('ordena por raridade, nível, categoria e valor sem perder itens', () => {
    const value = (i: ItemInstance) => session.sellValue(i);
    for (const sort of ['recent', 'rarity', 'level', 'category', 'value'] as const) {
      const sorted = sortItems(items, sort, value);
      expect(sorted).toHaveLength(items.length);
      expect(new Set(sorted.map((i) => i.uid)).size).toBe(items.length);
    }
    const byLevel = sortItems(items, 'level', value);
    expect(byLevel[0].level).toBeGreaterThanOrEqual(byLevel[byLevel.length - 1].level);
    const byValue = sortItems(items, 'value', value);
    expect(value(byValue[0])).toBeGreaterThanOrEqual(value(byValue[byValue.length - 1]));
  });

  it('todo item, slot e material tem ícone próprio no atlas da interface', () => {
    const ui = JSON.parse(readFileSync('public/assets/ui.json', 'utf8')) as { frames: Record<string, unknown>; map: { nodes: Record<string, [number, number]> } };
    for (const base of ITEM_BASES) for (const t of ITEM_TIERS) expect(ui.frames[itemFrame(base.id, t)], `${base.id}/${t}`).toBeTruthy();
    for (const item of items) expect(ui.frames[itemIcon(item)]).toBeTruthy();
    for (const slot of SLOTS) expect(ui.frames[slotSilhouette(slot.id)], slot.id).toBeTruthy();
    for (const id of new Set(Object.values(STAGES).flatMap((st) => st.materials))) expect(ui.frames[`mat_${id}`], id).toBeTruthy();
    for (const id of Object.keys(SKILLS)) expect(ui.frames[`skill_${id}`], id).toBeTruthy();
    for (const f of BAG_FILTERS) expect(ui.frames[f.icon]).toBeTruthy();
    for (const w of WORLDS) for (const id of w.stages) expect(ui.map.nodes[id], id).toBeTruthy();
  });
});

describe('venda e proteção', () => {
  it('venda em massa respeita proteção e builds, e soma o ouro certo', () => {
    const session = new GameSession(character('mage', 30));
    fullBag(session, 9);
    const c = session.state.character;
    c.inventory[0].favorite = true;
    c.builds.push({ id: 'b1', name: 'Teste', priorities: [], equipment: { mainHand: c.inventory[1].uid } } as never);
    const uids = c.inventory.slice(0, 10).map((i) => i.uid);
    const quote = session.sellQuote(uids);
    expect(quote.blocked).toBe(2);
    expect(quote.items).toHaveLength(8);
    const gold = c.gold;
    const result = session.sellItems(uids);
    expect(result).toEqual({ sold: 8, gold: quote.gold });
    expect(c.gold).toBe(gold + quote.gold);
    expect(c.inventory.some((i) => i.uid === uids[0])).toBe(true);
    expect(c.inventory.some((i) => i.uid === uids[1])).toBe(true);
    expect(c.inventory).toHaveLength(INVENTORY_CAPACITY - 8);
  });

  it('venda individual e item protegido', () => {
    const session = new GameSession(character('archer', 20));
    fullBag(session, 4);
    const c = session.state.character;
    const item = c.inventory[5];
    session.toggleFavorite(item.uid);
    expect(session.sellBlock(item)).toMatch(/protegido/);
    expect(session.sellItems([item.uid]).sold).toBe(0);
    session.toggleFavorite(item.uid);
    expect(session.sellItems([item.uid]).sold).toBe(1);
    expect(c.inventory.find((i) => i.uid === item.uid)).toBeUndefined();
  });

  it('itens equipados nunca entram na venda', () => {
    const session = new GameSession(character('warrior', 30));
    fullBag(session, 5);
    const c = session.state.character;
    const sword = c.inventory.find((i) => session.compareEquipment(i.uid) && !session.compareEquipment(i.uid)!.reason)!;
    expect(session.equip(sword.uid)).toBe(true);
    expect(session.sellQuote([sword.uid]).items).toHaveLength(0);
  });
});

describe('equipamento e presets', () => {
  it('trocar equipamento não duplica nem perde itens', () => {
    const session = new GameSession(character('warrior', 30));
    fullBag(session, 6);
    const c = session.state.character;
    const owned = () => [...c.inventory, ...Object.values(c.equipment).filter(Boolean)].map((i) => (i as ItemInstance).uid);
    const before = new Set(owned());
    session.equipBest();
    session.equipBest();
    const after = owned();
    expect(new Set(after).size).toBe(after.length);
    expect(new Set(after)).toEqual(before);
  });

  it('preset de equipamento aplica a build salva sem duplicar itens', () => {
    const session = new GameSession(character('healer', 30));
    fullBag(session, 8);
    const c = session.state.character;
    session.equipBest();
    const build = session.saveBuild('Preset A');
    const equipped = Object.fromEntries(Object.entries(c.equipment).filter(([, v]) => v).map(([k, v]) => [k, (v as ItemInstance).uid]));
    for (const slot of Object.keys(c.equipment)) session.unequip(slot as never);
    expect(Object.values(c.equipment).filter(Boolean)).toHaveLength(0);
    expect(session.applyEquipmentPreset(build.id)).toBe(true);
    const now = Object.fromEntries(Object.entries(c.equipment).filter(([, v]) => v).map(([k, v]) => [k, (v as ItemInstance).uid]));
    expect(now).toEqual(equipped);
    const all = [...c.inventory, ...Object.values(c.equipment).filter(Boolean)].map((i) => (i as ItemInstance).uid);
    expect(new Set(all).size).toBe(all.length);
  });

  it('preset de automação troca só prioridades, habilidades e política', () => {
    const session = new GameSession(character('mage', 30));
    const c = session.state.character;
    const skill = Object.keys(c.skills)[0];
    session.setPriorities([{ skill, enabled: true, condition: { type: 'always' } }]);
    const build = session.saveBuild('Auto');
    const level = c.level;
    session.setPriorities([]);
    expect(session.applyAutomationPreset(build.id)).toBe(true);
    expect(c.priorities).toHaveLength(1);
    expect(c.level).toBe(level);
  });

  it('reordenar regras só muda a ordem', () => {
    expect(moveItem([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
    expect(moveItem([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
    const same = [1, 2];
    expect(moveItem(same, 0, 5)).toBe(same);
  });
});

describe('ficha de atributos', () => {
  it('a origem de cada atributo fecha com o valor real do combate', () => {
    for (const cls of CLASS_IDS) {
      const session = new GameSession(character(cls, 40));
      fullBag(session, 11);
      session.equipBest();
      const s = session.state;
      s.character.talents = {};
      const stats = heroBuild(s).stats;
      for (const key of Object.keys(stats) as StatKey[]) {
        const b = statBreakdown(s, key);
        expect(b.final, `${cls} ${key}`).toBeCloseTo(stats[key], 6);
      }
    }
  });

  it('a origem dos bônus soma o total aplicado', () => {
    const s = character('archer', 40);
    const build = heroBuild(s);
    for (const key of BONUS_KEYS) {
      const b = bonusBreakdown(s, key);
      expect(b.total, key).toBeCloseTo(build.bonus[key], 6);
      expect(b.lines.reduce((t, l) => t + l.value, 0), key).toBeCloseTo(b.total, 6);
    }
  });

  it('a ficha tem as categorias pedidas', () => {
    expect(SHEETS.map((x) => x.label)).toEqual(['Geral', 'Combate', 'Defesa', 'Recursos', 'Progressão']);
  });
});

describe('mundo', () => {
  it('estado de cada estágio vem do save', () => {
    const session = new GameSession(character('warrior', 5));
    expect(stageState(session, '1.0')).toBe('open');
    expect(stageState(session, '1.1')).toBe('locked');
    session.state.world.cleared.push('1.0');
    expect(stageState(session, '1.0')).toBe('cleared');
    session.startHunt('1.0', false);
    expect(stageState(session, '1.0')).toBe('current');
    expect(unlockText(session, STAGES['1.1'])).toMatch(/próxima fase|chefe/);
  });

  it('lista os monstros reais das ondas', () => {
    const mons = stageMonsters(STAGES['1.0']);
    const fromWaves = new Set(STAGES['1.0'].waves.flatMap((w) => w.monsters.map(([id]) => id)));
    expect(new Set(mons.map((m) => m.id))).toEqual(fromWaves);
  });

  it('registra o melhor tempo ao vencer o chefe', () => {
    const session = new GameSession(character('warrior', 12));
    session.startHunt('1.0', false);
    const hunt = session.hunt!;
    let guard = 0;
    while (!session.state.world.bestTimes?.['1.0'] && guard++ < 20 * 60 * 20) session.step(0.05);
    void hunt;
    const best = session.state.world.bestTimes?.['1.0'];
    expect(best).toBeGreaterThan(0);
  });
});

describe('habilidades', () => {
  it('filtros cobrem disponíveis, bloqueadas e tipos sem inventar passivas', () => {
    expect(SKILL_FILTERS.map((f) => f.id)).toEqual(['all', 'learned', 'locked', 'offense', 'defense', 'support', 'equipped']);
    for (const def of Object.values(SKILLS)) {
      const kinds = ['offense', 'defense', 'support'].filter((f) => matchesSkillFilter(def, f as never, true, false));
      expect(kinds, def.id).toHaveLength(1);
    }
  });
});

describe('renderização dos painéis', () => {
  const api = { open: () => {}, close: () => {}, setWide: () => {} };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const render = (node: (props: any) => ReturnType<typeof InventoryPanel> | null, props: object) =>
    renderToStaticMarkup(createElement(PanelContext.Provider, { value: api }, createElement(node, props)));

  for (const cls of CLASS_IDS) {
    it(`${CLASSES[cls].name}: todos os painéis renderizam com a mochila cheia`, () => {
      const session = new GameSession(character(cls, 30));
      fullBag(session, 13);
      session.equipBest();
      const inv = render(InventoryPanel, { session });
      expect(inv).toContain(`${session.state.character.inventory.length}/${INVENTORY_CAPACITY}`);
      expect((inv.match(/sb-cell/g) ?? []).length).toBeGreaterThanOrEqual(INVENTORY_CAPACITY);
      const char = render(CharacterPanel, { session });
      for (const slot of SLOTS) expect(char).toContain(`slot:${slot.id}`);
      const skills = render(SkillsPanel, { session });
      expect(skills).toContain(SKILLS[CLASSES[cls].skills[0]].name);
      const world = render(WorldPanel, { session, onDone: () => {} });
      expect(world).toContain('Entrada do Caos');
      expect(world).toContain('Iniciar caçada');
      expect(world).toContain('Coleta repetida');
      expect(world).toContain('Avanço automático');
      expect(world).toContain('Retornar ao descanso');
      const auto = render(AutomationTab, { session });
      expect(auto).toContain('Prioridades');
    });
  }
});
