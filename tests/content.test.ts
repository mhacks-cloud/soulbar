// Validação dos dados JSON e do atlas de sprites gerado.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLASSES, DROP_TABLES, ITEM_BASES, MONSTERS, RARITIES, SCENES, SKILLS, SLOTS, STAGES, WORLDS } from '../src/game/data';

const atlas = JSON.parse(readFileSync(new URL('../public/assets/atlas.json', import.meta.url), 'utf8')) as {
  meta: { width: number; height: number };
  frames: Record<string, { x: number; y: number; w: number; h: number }>;
  animations: Record<string, { frames: string[]; fps: number; loop: boolean }>;
};
/** Atlas do bestiário da Fase 4 (monstros e projéteis novos, fora do atlas protegido). */
const bestiary = JSON.parse(readFileSync(new URL('../public/assets/bestiary.json', import.meta.url), 'utf8')) as typeof atlas;
const hasGfx = (name: string) => name in atlas.frames || name in atlas.animations || name in bestiary.animations;

const HERO_ANIMS = ['idle', 'walk', 'run', 'attack', 'cast', 'defend', 'hurt', 'death', 'rest'];

describe('atlas', () => {
  it('as 4 classes têm as 9 animações obrigatórias', () => {
    expect(Object.keys(CLASSES).sort()).toEqual(['archer', 'healer', 'mage', 'warrior']);
    for (const cls of Object.keys(CLASSES))
      for (const a of HERO_ANIMS) {
        const anim = atlas.animations[`hero_${cls}_${a}`];
        expect(anim, `hero_${cls}_${a}`).toBeDefined();
        expect(anim.frames.length).toBeGreaterThanOrEqual(2);
      }
  });

  it('todos os quadros referenciados existem e cabem no atlas', () => {
    for (const a of Object.values(atlas.animations)) for (const f of a.frames) expect(atlas.frames[f], f).toBeDefined();
    for (const [n, f] of Object.entries(atlas.frames)) {
      expect(f.x + f.w, n).toBeLessThanOrEqual(atlas.meta.width);
      expect(f.y + f.h, n).toBeLessThanOrEqual(atlas.meta.height);
    }
  });

  it('monstros têm sprites e animações básicas', () => {
    for (const m of Object.values(MONSTERS))
      for (const a of ['idle', 'walk', 'attack', 'hurt', 'death']) expect(atlas.animations[`mon_${m.sprite}_${a}`] ?? bestiary.animations[`mon_${m.sprite}_${a}`], `${m.id} ${a}`).toBeDefined();
  });

  it('projéteis de habilidades e monstros têm gráfico', () => {
    for (const s of Object.values(SKILLS)) if (s.projectile) expect(hasGfx(s.projectile), s.id).toBe(true);
    for (const m of Object.values(MONSTERS)) if (m.attack.projectile) expect(hasGfx(m.attack.projectile), m.id).toBe(true);
  });
});

describe('cenas', () => {
  it('objetos referenciam gráficos existentes e ficam dentro da faixa 570x190', () => {
    for (const sc of Object.values(SCENES)) {
      expect(sc.width).toBe(570);
      expect(sc.height).toBe(190);
      expect(hasGfx(sc.ground.sprite), `${sc.id} chão`).toBe(true);
      for (const o of sc.objects) {
        expect(hasGfx((o.sprite ?? o.anim)!), `${sc.id}/${o.id}`).toBe(true);
        expect(o.x, `${sc.id}/${o.id}`).toBeGreaterThanOrEqual(-40);
        expect(o.x, `${sc.id}/${o.id}`).toBeLessThanOrEqual(610);
        expect(o.y, `${sc.id}/${o.id}`).toBeLessThanOrEqual(190);
      }
      for (const sp of sc.spawns) expect(sp.x).toBeGreaterThanOrEqual(sc.walkArea.minX);
    }
  });

  it('a área de descanso tem os elementos japoneses pedidos', () => {
    const ids = SCENES.rest_area.objects.map((o) => o.sprite ?? o.anim);
    expect(ids.filter((i) => i?.startsWith('tree_cherry')).length).toBeGreaterThanOrEqual(2);
    expect(ids).toContain('torii');
    expect(ids.filter((i) => i === 'lantern').length).toBeGreaterThanOrEqual(2);
    expect(SCENES.rest_area.emitters.some((e) => e.type === 'petals')).toBe(true);
  });
});

describe('dados de jogo', () => {
  it('Mundo do Caos: 1.0 a 1.9 encadeados e depois 2.0', () => {
    const chaos = WORLDS.find((w) => w.id === 'chaos')!;
    expect(chaos.stages).toEqual(['1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9']);
    for (let i = 0; i < chaos.stages.length; i++) {
      const next = STAGES[chaos.stages[i]].next;
      expect(next).toBe(i < 9 ? chaos.stages[i + 1] : '2.0');
    }
    expect(STAGES['1.0'].available).toBe(true);
  });

  it('estágios disponíveis referenciam monstros, chefe e cena existentes', () => {
    for (const st of Object.values(STAGES)) {
      if (!st.available) continue;
      expect(SCENES[st.scene], st.id).toBeDefined();
      expect(MONSTERS[st.boss], st.id).toBeDefined();
      for (const w of st.waves) for (const [m] of w.monsters) expect(MONSTERS[m], `${st.id} ${m}`).toBeDefined();
    }
  });

  it('habilidades pertencem a classes existentes e aprimoramentos são coerentes', () => {
    for (const c of Object.values(CLASSES)) for (const id of c.skills) expect(SKILLS[id]?.classId, id).toBe(c.id);
    for (const s of Object.values(SKILLS)) {
      const ids = new Set(s.upgrades.map((u) => u.id));
      for (const u of s.upgrades) for (const r of u.requires ?? []) expect(ids.has(r), `${s.id}.${u.id} requer ${r}`).toBe(true);
    }
  });

  it('equipamentos: 11 slots e 7 raridades; drops referenciam bases', () => {
    expect(SLOTS.length).toBe(11);
    expect(RARITIES.length).toBe(7);
    const bases = new Set(ITEM_BASES.map((b) => b.id));
    const slots = new Set(SLOTS.map((s) => s.id));
    for (const b of ITEM_BASES) expect(slots.has(b.slot), b.id).toBe(true);
    for (const t of Object.values(DROP_TABLES)) for (const d of t) expect(bases.has(d.base), d.base).toBe(true);
  });
});
