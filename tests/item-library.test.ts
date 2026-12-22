// Biblioteca visual de itens: cobertura, referências, atlas, dimensões,
// transparência, IDs únicos, estágios com silhuetas próprias e o uso dos
// ícones nas interfaces (inventário, slots, dicas, comparação, presets,
// avisos de coleta, relatório de loot e recompensas).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import itemsData from '../src/game/data/items.json';
import { Rng } from '../src/game/core/rng';
import { CLASSES, ITEM_BASES, RARITIES, SKILLS, SLOTS, STAGES } from '../src/game/data';
import { makeItem } from '../src/game/loot';
import { GameSession, type Toast } from '../src/game/session';
import { chooseClass, migrate, newGame, type GameState } from '../src/game/state/state';
import type { ClassId, ItemInstance, LootReportEntry } from '../src/game/types';
import { ITEM_TIERS, itemFrame, itemTierFor, type ItemTier } from '../src/app/ui/itemTier';
import { baseByName, baseIcon, itemIcon, presetItems, slotSilhouette } from '../src/app/ui/items';
import { PresetIcons } from '../src/app/panels/itemView';
import { LootPanel } from '../src/app/menus/LootPanel';
import { ITEM_ART, ITEM_FAMILY, MATERIAL_ART } from '../tools/ui/item-art';

type Frame = { x: number; y: number; w: number; h: number };
const raw = readFileSync('public/assets/ui.json', 'utf8');
const ui = JSON.parse(raw) as {
  meta: { size: { w: number; h: number } };
  frames: Record<string, Frame>;
  items: { iconSize: number; bases: Record<string, { slot: string; family: string; frames: Record<ItemTier, string> }>; materials: Record<string, string> };
};
const png = PNG.sync.read(readFileSync('public/assets/ui.png'));
const MATERIALS = [...new Set(Object.values(STAGES).flatMap((st) => st.materials))];

function alpha(f: Frame): number[] {
  const out: number[] = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) out.push(png.data[((f.y + y) * png.width + f.x + x) * 4 + 3]);
  return out;
}

function character(cls: ClassId, level = 30): GameState {
  const s = chooseClass(newGame(0), cls);
  s.character.level = level;
  for (const id of CLASSES[cls].skills) if (SKILLS[id].unlockLevel <= level) s.character.skills[id] = { rank: 1, upgrades: {}, masteryXp: 0 };
  return migrate(s);
}

describe('cobertura da biblioteca', () => {
  it('toda base do banco tem os quatro estágios desenhados, e nada sobra', () => {
    expect(Object.keys(ITEM_ART).sort()).toEqual(ITEM_BASES.map((b) => b.id).sort());
    for (const base of ITEM_BASES) {
      for (const t of ITEM_TIERS) expect(ITEM_ART[base.id][t]?.length, `${base.id}/${t}`).toBeGreaterThan(0);
      expect(ITEM_FAMILY[base.id], base.id).toBeTruthy();
    }
  });

  it('todo material que cai nas caçadas tem ícone, e nada sobra', () => {
    expect(Object.keys(MATERIAL_ART).sort()).toEqual([...MATERIALS].sort());
  });

  it('o manifesto do atlas identifica cada base e material por ID', () => {
    expect(Object.keys(ui.items.bases).sort()).toEqual(ITEM_BASES.map((b) => b.id).sort());
    for (const base of ITEM_BASES) {
      const entry = ui.items.bases[base.id];
      expect(entry.slot).toBe(base.slot);
      for (const t of ITEM_TIERS) {
        expect(entry.frames[t]).toBe(itemFrame(base.id, t));
        expect(ui.frames[entry.frames[t]], `${base.id}/${t}`).toBeTruthy();
      }
    }
    for (const m of MATERIALS) expect(ui.frames[ui.items.materials[m]], m).toBeTruthy();
  });

  it('o catálogo e a folha visual existem e citam todos os itens', () => {
    const doc = readFileSync('docs/ITEM_CATALOG.md', 'utf8');
    for (const base of ITEM_BASES) expect(doc, base.id).toContain(`\`${base.id}\``);
    for (const m of MATERIALS) expect(doc, m).toContain(`\`${m}\``);
    expect(doc).toContain(`${ITEM_BASES.length}/${ITEM_BASES.length} bases`);
    const sheet = PNG.sync.read(readFileSync('docs/items/galeria-itens.png'));
    expect(sheet.width).toBeGreaterThan(400);
    expect(sheet.height).toBeGreaterThan(ITEM_BASES.length * 64);
  });
});

describe('qualidade do atlas', () => {
  const iconFrames = Object.entries(ui.frames).filter(([k]) => /^(item|mat|sil)_/.test(k));

  it('nenhum ID duplicado no manifesto', () => {
    const keys = [...raw.matchAll(/^\s*"((?:item|mat|sil|skill|cat|mark|node)_[A-Za-z0-9_]+)": \{/gm)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(150);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('todos os ícones de itens têm 16x16, cabem no atlas e não se sobrepõem', () => {
    expect(png.width).toBe(ui.meta.size.w);
    expect(png.height).toBe(ui.meta.size.h);
    for (const [name, f] of iconFrames) {
      expect([f.w, f.h], name).toEqual([ui.items.iconSize, ui.items.iconSize]);
      expect(f.x + f.w <= png.width && f.y + f.h <= png.height && f.x >= 0 && f.y >= 0, name).toBe(true);
    }
    const all = Object.entries(ui.frames);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [a, fa] = all[i], [b, fb] = all[j];
      const hit = fa.x < fb.x + fb.w && fb.x < fa.x + fa.w && fa.y < fb.y + fb.h && fb.y < fa.y + fa.h;
      expect(hit, `${a} x ${b}`).toBe(false);
    }
  });

  it('fundo transparente, sem semitransparência (pixel art nítida) e sem ícone vazio', () => {
    for (const [name, f] of iconFrames) {
      const a = alpha(f);
      expect(a.every((v) => v === 0 || v === 255), name).toBe(true);
      const opaque = a.filter((v) => v === 255).length;
      expect(opaque, name).toBeGreaterThan(20);
      expect(a.length - opaque, `${name}: fundo transparente`).toBeGreaterThan(a.length * 0.2);
      expect([a[0], a[15], a[240], a[255]].filter((v) => v === 0).length, `${name}: cantos`).toBeGreaterThanOrEqual(2);
    }
  });

  it('cada estágio tem silhueta própria (não é só recoloração)', () => {
    for (const base of ITEM_BASES) {
      const masks = ITEM_TIERS.map((t) => alpha(ui.frames[itemFrame(base.id, t)]).map((v) => (v ? 1 : 0)).join(''));
      for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) {
        expect(masks[i] === masks[j], `${base.id}: ${ITEM_TIERS[i]} e ${ITEM_TIERS[j]} têm a mesma silhueta`).toBe(false);
      }
    }
  });

  it('bases diferentes não repetem o mesmo desenho', () => {
    const seen = new Map<string, string>();
    for (const base of ITEM_BASES) for (const t of ITEM_TIERS) {
      const f = ui.frames[itemFrame(base.id, t)];
      const key = Buffer.from(Array.from({ length: 256 }, (_, i) => png.data.subarray(((f.y + (i >> 4)) * png.width + f.x + (i & 15)) * 4, ((f.y + (i >> 4)) * png.width + f.x + (i & 15)) * 4 + 4)).flatMap((b) => [...b])).toString('base64');
      expect(seen.get(key), `${base.id}/${t}`).toBeUndefined();
      seen.set(key, `${base.id}/${t}`);
    }
  });
});

describe('estágio visual e referências', () => {
  it('estágio por nível e raridade, com limites exatos', () => {
    expect(itemTierFor(1, 'common')).toBe('t1');
    expect(itemTierFor(9, 'epic')).toBe('t1');
    expect(itemTierFor(10, 'common')).toBe('t2');
    expect(itemTierFor(19, 'rare')).toBe('t2');
    expect(itemTierFor(20, 'uncommon')).toBe('t3');
    expect(itemTierFor(100, 'epic')).toBe('t3');
    for (const r of ['legendary', 'profane', 'ancestral']) expect(itemTierFor(1, r)).toBe('l');
    // bases da Fase 4: o estágio conta a partir do nível mínimo da base
    expect(itemTierFor(25, 'common', 25)).toBe('t1');
    expect(itemTierFor(34, 'rare', 25)).toBe('t2');
    expect(itemTierFor(44, 'epic', 25)).toBe('t3');
    expect(itemTierFor(25, 'legendary', 25)).toBe('l');
  });

  it('qualquer item possível (toda base, raridade e nível) aponta para um quadro que existe', () => {
    for (const base of ITEM_BASES) for (const r of RARITIES) for (const level of [1, 9, 10, 19, 20, 55, 100]) {
      const name = baseIcon(base.id, level, r.id);
      expect(ui.frames[name], `${base.id} ${r.id} ${level}`).toBeTruthy();
    }
    for (const slot of SLOTS) expect(ui.frames[slotSilhouette(slot.id)], slot.id).toBeTruthy();
    expect(baseIcon('nao_existe')).toBe('cat_all');
    expect(ui.frames.cat_all).toBeTruthy();
  });

  it('todo nome de ícone fixo usado no código existe no atlas', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f)) files.push(p);
      }
    };
    walk('src/app');
    const names = new Set<string>();
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/['"`]((?:item|mat|sil|mark|cat)_[a-z0-9_]+)['"`]/g)) names.add(m[1]);
    expect(names.size).toBeGreaterThan(5);
    for (const n of names) expect(ui.frames[n], n).toBeTruthy();
  });

  it('o nome do item leva à base (relatório de loot antigo, sem base salva)', () => {
    const names = new Set(ITEM_BASES.map((b) => b.name));
    expect(names.size).toBe(ITEM_BASES.length);
    for (const b of ITEM_BASES) expect(baseByName(b.name)).toBe(b.id);
    expect(itemsData.bases.length).toBe(ITEM_BASES.length);
  });
});

describe('ícones nas interfaces', () => {
  it('aviso de coleta leva a base, a raridade e o nível do item', () => {
    const session = new GameSession(character('warrior', 12));
    const toasts: Toast[] = [];
    session.toasts.on((t) => toasts.push(t));
    const item = makeItem('ashen_mail', 'rare', 12, new Rng(4));
    expect(session.addItem(item)).toBe(true);
    const loot = toasts.find((t) => t.kind === 'loot');
    expect(loot?.item).toEqual({ base: 'ashen_mail', rarity: 'rare', level: 12 });
    expect(itemIcon(loot!.item!)).toBe('item_ashen_mail_t2');
  });

  it('relatório de loot mostra o ícone, também em entradas antigas sem base', () => {
    const state = character('archer', 22);
    const entries: LootReportEntry[] = [
      { action: 'sold', name: 'Arco de Osso', rarity: 'common', level: 22, gold: 10, base: 'bone_bow' },
      { action: 'lost', name: 'Botas Errantes', rarity: 'legendary', level: 5 },
    ];
    state.character.lootReport.entries = entries;
    state.character.lootReport.sold = 1;
    state.character.lootReport.lost = 1;
    const html = renderToStaticMarkup(createElement(LootPanel, { session: new GameSession(state), onBack: () => {} } as never));
    expect(html.match(/sb-loot-icon/g)?.length).toBe(2);
  });

  it('preset lista os ícones dos itens que ainda existem', () => {
    const session = new GameSession(character('mage', 15));
    const rng = new Rng(9);
    const staff = makeItem('ash_staff', 'epic', 15, rng);
    const tome = makeItem('ossuary_tome', 'common', 3, rng);
    session.state.character.inventory.push(staff, tome);
    const preset = { mainHand: staff.uid, offHand: tome.uid, head: 'sumiu' };
    expect(presetItems(session.state.character, preset).map((i) => i.uid)).toEqual([staff.uid, tome.uid]);
    const html = renderToStaticMarkup(createElement(PresetIcons, { session, preset }));
    expect(html.match(/sb-tt-icon sm/g)?.length).toBe(2);
    expect(html).toContain('1 já não existe');
  });

  it('itens de toda raridade e nível na mochila resolvem o ícone certo', () => {
    const rng = new Rng(2);
    const items: ItemInstance[] = ITEM_BASES.flatMap((b) => RARITIES.map((r, i) => makeItem(b.id, r.id, 1 + i * 6, rng)));
    for (const item of items) expect(itemIcon(item)).toBe(itemFrame(item.base, itemTierFor(item.level, item.rarity, ITEM_BASES.find((b) => b.id === item.base)?.minLevel ?? 1)));
  });
});
