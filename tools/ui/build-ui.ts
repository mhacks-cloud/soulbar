// Gera os recursos da interface (atualização de interfaces e HUDs):
//   public/assets/ui.png + ui.json  ícones de itens, silhuetas dos slots, materiais,
//                                   ícones das 39 habilidades, categorias, marcas e
//                                   marcadores do mapa, mais as posições do mapa;
//   public/assets/ui-map.png        mapa ilustrado do Mundo do Caos;
//   public/assets/ui-frame.png, ui-tip.png, ui-btn.png, ui-btn-on.png, ui-stone.png
//                                   molduras (border-image) e a textura de pedra.
// Uso: npm run ui
//
// Este gerador é separado dos geradores aprovados: só IMPORTA a paleta, o Canvas
// e o gravador de PNG de tools/sprites (sem alterá-los). Nenhum atlas existente
// é tocado.
import { writeFileSync } from 'node:fs';
import { P } from '../sprites/palette';
import { savePng } from '../sprites/png';
import { Canvas, mix, rng, type RGBA } from '../sprites/raster';
import itemsData from '../../src/game/data/items.json';
import skillsData from '../../src/game/data/skills.json';
import stagesData from '../../src/game/data/stages.json';

const OUT = 'public/assets';

const PAL: Record<string, RGBA | null> = {
  '.': null,
  w: P.white0, W: P.white2, s: P.silver0, S: P.silver2, k: P.silver3, K: P.silver4,
  r: P.crimson3, R: P.crimson1, p: P.crimson4, q: P.crimson0, x: P.crimson2,
  g: P.gold1, G: P.gold0, h: P.gold2,
  u: P.bark0, U: P.bark1, v: P.bark2,
  d: P.deadwood0, D: P.deadwood1,
  b: P.water1, B: P.water2, c: P.water0,
  o: P.glow2, y: P.glow1, n: P.grass1, N: P.grass3, l: P.grass0,
  e: P.ember1, E: P.ember2, f: P.ember0,
  a: P.gray0, A: P.gray1, z: P.gray2, i: P.ink2, I: P.ink3,
  t: P.stone1, T: P.stone3,
};

type Sprite = { name: string; c: Canvas };
const sprites: Sprite[] = [];

/** Desenha um template centralizado numa tela `size`, com contorno escuro. */
function art(rows: string[], size: number, inner: number, pal = PAL): Canvas {
  const c = new Canvas(size, size);
  const width = Math.max(...rows.map((r) => r.length));
  const ox = Math.floor((size - width) / 2);
  const oy = Math.floor((size - rows.length) / 2);
  c.grid(rows, ox, Math.max(0, oy), pal);
  c.outline(P.ink, false);
  void inner;
  return c;
}

function palWith(over: Record<string, RGBA>): Record<string, RGBA | null> {
  return { ...PAL, ...over };
}

// ------------------------------------------------------------------ itens (16x16)
const ITEM_ART: Record<string, string[]> = {
  rusted_blade: [
    '............ws', '...........wsS', '..........wsh.', '.........wsS..', '........whS...', '.......wsS....', '......wsh.....',
    '..h..wsS......', '..hhwsS.......', '...hhh........', '...uhh........', '..uu..h.......', '.uU...........', 'uU............',
  ],
  watch_spear: [
    '...........ws.', '..........wsSs', '.........wwsS.', '........RwsS..', '.......R.SS...', '......U.......', '.....U........',
    '....U.........', '...U..........', '..U...........', '.U............', 'U.............',
  ],
  gravestone_hammer: [
    '..tttttttttt..', '.tTTTTTTTTTTt.', '.tTttttwtttTt.', '.tTtttwwwttTt.', '.tTttttwtttTt.', '.tTTTTTTTTTTt.', '..ttttUUtttt..',
    '......UU......', '......Uu......', '......UU......', '......Uu......', '.....vUUv.....', '......UU......', '......vv......',
  ],
  ash_staff: [
    '......o.......', '.....oyo......', '....oyGyo.....', '....oyyyo.....', '.....oeo......', '.....dUd......', '......U.......',
    '......u.......', '......U.......', '......U.......', '......u.......', '......U.......', '.....vUv......', '......v.......',
  ],
  obsidian_rod: [
    '......w.......', '.....wpw......', '....wpRpw.....', '.....pRp......', '......R.......', '.....DdD......', '......D.......',
    '......d.......', '......D.......', '......D.......', '......d.......', '......D.......', '.....DdD......', '......D.......',
  ],
  bone_bow: [
    '....WW........', '...Ww.s.......', '..Ww...s......', '..W.....s.....', '.Ww.....s.....', '.W.......s....', '.W.......s....',
    '.W.......s....', '.W.......s....', '.Ww.....s.....', '..W.....s.....', '..Ww...s......', '...Ww.s.......', '....WW........',
  ],
  blackthorn_bow: [
    '....DD........', '..rDd.s.......', '..Dd...s......', '.rD.....s.....', '.Dd.....s.....', '.D.......s....', 'rD.......s....',
    '.D.......s....', '.Dr......s....', '.Dd.....s.....', '.rD.....s.....', '..Dd...s......', '...Ddrs.......', '....DD........',
  ],
  silver_staff: [
    '.....sss......', '....sgwgs.....', '....swwws.....', '....sgwgs.....', '.....sss......', '......S.......', '......s.......',
    '......S.......', '......s.......', '......S.......', '......s.......', '......S.......', '.....gSg......', '......S.......',
  ],
  cracked_buckler: [
    '....SSSSSS....', '..SSsssssSSS..', '.SsKKKKKKKsS..', '.SKKKKwKKKKS..', 'SsKKKKwKKKKsS.', 'SsKKKwKKKKKsS.', 'SsKKKKwRKKKsS.',
    'SsKKKKKwKKKsS.', 'SsKKKKKKwKKsS.', '.SKKKKKKKKKS..', '.SsKKKKKKKsS..', '..SSsssssSS...', '....SSSSSS....',
  ],
  ossuary_tome: [
    '..RRRRRRRRRR..', '.RqqqqqqqqqRw.', '.RqqwwwwwqqRw.', '.RqwwwwwwwqRw.', '.RqwkwwwkwqRw.', '.RqwwwkwwwqRw.', '.RqqwkwkwqqRw.',
    '.RqqqqqqqqqRw.', '.RqqqhhhqqqRw.', '.RqqqqqqqqqRw.', '.RRRRRRRRRRRw.', '..wwwwwwwwwww.',
  ],
  bone_quiver: [
    '....s..s..s...', '...ws.ws.ws...', '....U..U..U...', '...UUUUUUUU...', '...UuuuuuuU...', '...UuWuuuuU...', '...UuuuuuuU...',
    '...UuWuuuuU...', '...UuuuuuuU...', '...UuWuuuuU...', '...UuuuuuuU...', '...UUUUUUUU...',
  ],
  pilgrim_hood: [
    '.....AAAA.....', '....AaaaaA....', '...AaaaaaaA...', '..AaaAAAAaaA..', '..AaAiiiiAaA..', '.AaAiiiiiiAaA.', '.AaAiiiiiiAaA.',
    '.AaAiiiiiiAaA.', '.AaaAiiiiAaaA.', '.AaaaAAAAaaaA.', '..AAaaaaaaAA..', '....AAAAAA....',
  ],
  ashen_mail: [
    '..KK......KK..', '.KSSK....KSSK.', '.KSsSKKKKSsSK.', '.KSSSSSSSSSSK.', '..KSSsSSsSSK..', '..KSSSSSSSSK..', '..KSsSSSSsSK..',
    '..KSSSSSSSSK..', '..KSSsSSsSSK..', '..KSSSSSSSSK..', '..KKRRRRRRKK..', '...KKKKKKKK...',
  ],
  grave_gloves: [
    '..UU.UU.......', '..UuUUuU......', '..UuUuUuU.....', '..UuuuuuU.UU..', '..UuuuuuUUuU..', '..UuuuuuuuuU..', '..UuuuuuuuU...',
    '...UuuuuuU....', '...UUUUUUU....', '...KKKKKKK....', '...KSSSSSK....', '...KKKKKKK....',
  ],
  pilgrim_leggings: [
    '..UUUUUUUUU...', '..UuuuuuuuU...', '..UuuuRuuuU...', '..UuuuUuuuU...', '..UuuU.UuuU...', '..UuuU.UuuU...', '..UuuU.UuuU...',
    '..UuuU.UuuU...', '..UuuU.UuuU...', '..UuuU.UuuU...', '..UUUU.UUUU...', '..vvvv.vvvv...',
  ],
  wanderer_boots: [
    '...UUUU.......', '...UuuU.......', '...UuuU.......', '...UuuU.......', '...UuuU.......', '...UuuUU......', '...UuuuuUUU...',
    '..UuuuuuuuuU..', '..UuuuuuuuuU..', '..vvvvvvvvvv..',
  ],
  soul_ring: [
    '.....rRr......', '....rpwpr.....', '....rRRRr.....', '....SsssS.....', '...Ss...sS....', '..Ss.....sS...', '..S.......S...',
    '..S.......S...', '..Ss.....sS...', '...Ss...sS....', '....SsssS.....',
  ],
  silver_ring: [
    '.....bBb......', '....bcwcb.....', '....bBBBb.....', '....SsssS.....', '...Ss...sS....', '..Ss.....sS...', '..S.......S...',
    '..S.......S...', '..Ss.....sS...', '...Ss...sS....', '....SsssS.....',
  ],
  crimson_charm: [
    '..s.......s...', '...s.....s....', '....s...s.....', '.....s.s......', '......g.......', '.....gGg......', '....grRrg.....',
    '....rpwRr.....', '....rRRRr.....', '.....rRr......', '......r.......',
  ],
  ember_relic: [
    '.....hhh......', '....h...h.....', '...hgggggh....', '...g.eee.g....', '...geffeeg....', '...gefyfeg....', '...geffeeg....',
    '...g.eee.g....', '...hgggggh....', '....hhhhh.....', '.....hhh......',
  ],
};

for (const base of itemsData.bases) {
  const rows = ITEM_ART[base.id];
  if (!rows) throw new Error(`Falta o ícone do item ${base.id}`);
  sprites.push({ name: `item_${base.id}`, c: art(rows, 16, 14) });
}

// silhuetas dos slots vazios: o contorno do ícone típico em cinza-escuro
const SIL: Record<string, string> = {
  mainHand: 'rusted_blade', offHand: 'cracked_buckler', head: 'pilgrim_hood', chest: 'ashen_mail', hands: 'grave_gloves',
  legs: 'pilgrim_leggings', feet: 'wanderer_boots', neck: 'crimson_charm', ring: 'soul_ring', artifact: 'ember_relic',
};
for (const [slot, base] of Object.entries(SIL)) {
  const src = art(ITEM_ART[base], 16, 14);
  const c = new Canvas(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const px = src.get(x, y);
    if (!px[3]) continue;
    const edge = px[0] === P.ink[0] && px[1] === P.ink[1] && px[2] === P.ink[2];
    c.set(x, y, edge ? P.gray2 : P.ink3);
  }
  sprites.push({ name: `sil_${slot}`, c });
}

// materiais
const MAT_ART: Record<string, string[]> = {
  cinza_profana: ['......e.......', '.....aea......', '....aaAae.....', '...aAaaaAa....', '..aaAaeaAaa...', '.aAaaaaaaAaa..', '.AAAAAAAAAAA..'],
  osso_rachado: ['.WW.......WW..', 'WwwW.....WwwW.', 'WwwwWWWWWwwwW.', '.WwwwwAwwwwW..', 'WwwwWWAWWwwwW.', 'WwwW..A..WwwW.', '.WW.......WW..'],
  seiva_negra: ['......D.......', '......D.......', '.....DdD......', '.....DdD......', '....DddkD.....', '...DdwddkD....', '...DddddkD....', '...DdddkkD....', '....DkkkD.....', '.....DDD......'],
};
const materials = new Set<string>();
for (const st of Object.values(stagesData.stages)) for (const m of st.materials) materials.add(m);
for (const m of materials) {
  if (!MAT_ART[m]) throw new Error(`Falta o ícone do material ${m}`);
  sprites.push({ name: `mat_${m}`, c: art(MAT_ART[m], 16, 14) });
}

// ------------------------------------------------------------------ habilidades (18x18)
const GLYPHS: Record<string, string[]> = {
  sword: ['.........ws', '........wsS', '.......wsS.', '......wsS..', '.....wsS...', '.g..wsS....', '..gwsS.....', '...gS......', '..ugg......', '.uu..g.....', 'uu.........'],
  slash: ['.........ww', '.......wwr.', '.....wwrr..', '....wrr....', '...wrr.....', '..wrr......', '..wr.......', '.wr........', '.wr........', '.w.........', 'w..........'],
  dash: ['', '...s...ww..', '.......wsw.', '.ss..wwwwsw', '.......wsw.', '...s...ww..', '', '.ssss......'],
  hammer: ['..SSSSSSS..', '..SsssssS..', '..SsssssS..', '..SSSSSSS..', '.....u.....', '.....u.....', '.....u.....', '.....u.....', '.....u.....', '....uuu....'],
  impact: ['.....w.....', '..w..w..w..', '...w.w.w...', '....www....', '.wwwwrwwww.', '', 'SSSSSSSSSSS', 'S.SS.S.SS.S', '...S...S...'],
  snow: ['.....c.....', '...c.c.c...', '....ccc....', '.c..ccc..c.', '..cccwccc..', 'cccwwwwwccc', '..cccwccc..', '.c..ccc..c.', '....ccc....', '...c.c.c...', '.....c.....'],
  meteor: ['.........oo', '........oyo', '.......oyo.', '......oyo..', '..rrr.yo...', '.rpwprr....', 'rpwwprr....', 'rpwpprr....', 'rppprRr....', '.rrRRr.....', '..rrr......'],
  icelance: ['..........c', '.........cw', '........cwc', '.......cwc.', '......cwc..', '.....cwc...', '....bwc....', '...bcb.....', '..bb.......', '.b.........', 'b..........'],
  bolt: ['......yy...', '.....yy....', '....yy.....', '...yyyyy...', '.....yy....', '....yy.....', '...yy......', '..yyyyy....', '....yy.....', '...y.......'],
  triarrow: ['........ws.', '.....wwww..', '..uuu.ws...', '', 'ruuuuuuuuws', '', '..uuu.ws...', '.....wwww..', '........ws.'],
  rain: ['.s...s...s.', '.u...u...u.', '.u...u...u.', '.u.s.u.s.u.', '.w.u.w.u.w.', '.s.u.s.u.s.', '...u...u...', '...w...w...', '...s...s...', '', 'SSSSSSSSSSS'],
  target: ['...rrrrr...', '..r.....r..', '.r..rrr..r.', 'r..r...r..r', 'r..r.w.r..r', 'r..r...r..r', '.r..rrr..r.', '..r.....r..', '...rrrrr...'],
  pierce: ['..........w', '.........ws', '........wS.', '.......wS..', 'rr....wS...', '.rr..wS....', '..rrwS.....', '...wSr.....', '..wS..rr...', '.wS....rr..', 'wS.........'],
  orb: ['', '...rrrrr...', '..rpppppr..', '.rpwwpppRr.', '.rpwpppppR.', '.rppppppRR.', '.rpppppRRR.', '..rpppRRR..', '...RRRRR...'],
  flame: ['.....o.....', '....oo.....', '....oyo....', '...oyyo.o..', '..oyyyyoo..', '..oyGGyyo..', '.oyGwwGyo..', '.oyGwwGyo..', '..oyGGyo...', '...ooooo...'],
  burst: ['.....w.....', '..w..w..w..', '...w.w.w...', '....rrr....', 'wwwrRwRrwww', '....rrr....', '...w.w.w...', '..w..w..w..', '.....w.....'],
  shield: ['.sssssssss.', '.swwwrwwws.', '.swwwrwwws.', '.srrrrrrrs.', '.swwwrwwws.', '.swwwrwwws.', '..swwrwws..', '...swrws...', '....srs....', '.....s.....'],
  buckler: ['...sssss...', '..sSwwwSs..', '.sSwwrwwSs.', '.swwrrrwws.', '.swrrgrrws.', '.swwrrrwws.', '.sSwwrwwSs.', '..sSwwwSs..', '...sssss...'],
  aegis: ['.sssssssss.', '.sGGGGGGGs.', '.sGwwGwwGs.', '.sGwGGGwGs.', '.sGGGwGGGs.', '..sGwGwGs..', '...sGGGs...', '....sGs....', '.....s.....'],
  flag: ['.urrrrrr...', '.urrRrrrr..', '.urRRRrr...', '.urrRrrrr..', '.urrrrrr...', '.u.........', '.u.........', '.u.........', 'uuu........'],
  ore: ['', '', '....SSS....', '..SSsssS...', '.SsuSsssS..', '.SssssusS..', 'SsusssssSS.', 'SssssusssS.', '.SSSSSSSS..'],
  ward: ['...sssss...', '..s.....s..', '.s..w.w..s.', 's...www...s', 's..wwwww..s', 's...www...s', '.s..w.w..s.', '..s.....s..', '...sssss...'],
  wind: ['......sss..', '.....s...s.', '.........s.', 'ssssssss.s.', '........s..', '.sssssss...', '', 'ssssssssss.', '.........s.', '......s..s.', '.......ss..'],
  manaShield: ['.bbbbbbbbb.', '.bcccccccb.', '.bccwbbccb.', '.bcwbBbccb.', '.bccbBbccb.', '..bccbccb..', '...bcccb...', '....bcb....', '.....b.....'],
  feather: ['.........w.', '........ws.', '.......wws.', '......wwsS.', '.....wwsS..', '....wwsS...', '...wwsS....', '..wwsS.....', '..wsS......', '.uS........', 'u..........'],
  eye: ['', '...SSSSS...', '..S.....S..', '.S..rrr..S.', 'S..rRwRr..S', 'S..rRRRr..S', '.S..rrr..S.', '..S.....S..', '...SSSSS...'],
  thorns: ['', '', '.r...r...r.', '.Nr.rNr.rN.', 'NNNNNNNNNNN', '.Nr.rNr.rN.', '.r...r...r.', '', '..r..r..r..', '.NNNNNNNNN.', '..r..r..r..'],
  arrow: ['.........ws', '........wws', '.......wS..', '......uS...', '.....u.....', '....u......', '...u.......', 'r.u........', 'rru........', '.rr........'],
  cross: ['....www....', '....wGw....', '....wGw....', '.wwwwGwwww.', '.wGGGGGGGw.', '.wwwwGwwww.', '....wGw....', '....wGw....', '....wGw....', '....www....'],
  sun: ['.....g.....', '.g...g...g.', '..g.....g..', '....GGG....', 'ggg.GwG.ggg', '....GGG....', '..g.....g..', '.g...g...g.', '.....g.....'],
  scales: ['', '.....g.....', '.ggggggggg.', '.g...g...g.', 'g.g..g..g.g', 'ggg..g..ggg', '.....g.....', '.....g.....', '...ggggg...'],
  heart: ['', '.rr...rr...', 'rpwr.rrrr..', 'rpprrrrRr..', 'rppprrrRr..', '.rpprrRr...', '..rrrRr....', '...rrr.....', '....r......'],
  hearts: ['.rr.rr.....', 'rpwrrRr....', 'rpprrRr....', '.rprRr.rr.r', '..rRr.rpwrr', '...r..rpprR', '.......rprR', '........rR.', '.........r.'],
  drop: ['.....b.....', '.....b.....', '....bcb....', '....bcb....', '...bccBb...', '..bcwcBBb..', '..bcccBBb..', '..bccBBBb..', '...bBBBb...', '....bbb....'],
  star: ['.....g.....', '.....G.....', '....gGg....', 'gggGGwGGggg', '.gGGGwGGGg.', '..gGGGGGg..', '..gGg.gGg..', '.gGg...gGg.', '.gg.....gg.'],
};

type SkillIcon = { glyph: string; recolor?: Record<string, string> };
const SKILL_ICON: Record<string, SkillIcon> = {
  w_cleave: { glyph: 'slash' }, w_guard: { glyph: 'shield' }, w_warcry: { glyph: 'burst', recolor: { r: 'g', R: 'h' } },
  w_charge: { glyph: 'dash' }, w_heavy: { glyph: 'hammer' }, w_reprisal: { glyph: 'buckler' }, w_taunt: { glyph: 'flag' },
  w_stance: { glyph: 'aegis', recolor: { G: 'S', w: 'w' } }, w_spear: { glyph: 'pierce' }, w_crush: { glyph: 'impact' },
  m_fireball: { glyph: 'flame' }, m_frostnova: { glyph: 'snow' }, m_arcanebolt: { glyph: 'orb' }, m_meteor: { glyph: 'meteor' },
  m_ice: { glyph: 'icelance' }, m_earth: { glyph: 'ore' }, m_stoneguard: { glyph: 'ward', recolor: { s: 'u', w: 't' } },
  m_wind: { glyph: 'wind' }, m_storm: { glyph: 'bolt' }, m_manashield: { glyph: 'manaShield' },
  a_multishot: { glyph: 'triarrow' }, a_piercing: { glyph: 'pierce', recolor: { r: 'N' } }, a_evade: { glyph: 'feather' },
  a_rain: { glyph: 'rain' }, a_precision: { glyph: 'eye' }, a_trap: { glyph: 'thorns' }, a_mark: { glyph: 'target' },
  a_firearrow: { glyph: 'arrow', recolor: { w: 'y', s: 'o', S: 'e', r: 'e' } }, a_icearrow: { glyph: 'arrow', recolor: { w: 'c', s: 'b', S: 'B', r: 'B' } },
  h_heal: { glyph: 'cross' }, h_smite: { glyph: 'sun' }, h_barrier: { glyph: 'shield', recolor: { s: 'g', r: 'G', w: 'w' } },
  h_judgment: { glyph: 'scales' }, h_groupheal: { glyph: 'hearts' }, h_renew: { glyph: 'drop', recolor: { b: 'n', c: 'l', B: 'N' } },
  h_purify: { glyph: 'ward', recolor: { s: 'g', w: 'G' } }, h_bless: { glyph: 'star' }, h_bolt: { glyph: 'pierce', recolor: { w: 'G', s: 'g', S: 'h', r: 'y' } },
  h_aegis: { glyph: 'aegis' },
};
const CLASS_TINT: Record<string, RGBA> = {
  warrior: mix(P.ink, P.crimson0, 0.85),
  mage: mix(P.ink, P.water2, 0.32),
  archer: mix(P.ink, P.grass4, 0.55),
  healer: mix(P.ink, P.gold2, 0.32),
};
const KIND_RIM: Record<string, RGBA> = { damage: P.crimson2, defend: P.silver2, buff: P.gold1, heal: P.grass2 };

function glyph(name: string, recolor?: Record<string, string>): Canvas {
  const rows = GLYPHS[name];
  if (!rows) throw new Error(`glifo ${name}`);
  const pal = recolor ? palWith(Object.fromEntries(Object.entries(recolor).map(([from, to]) => [from, PAL[to]!]))) : PAL;
  const c = new Canvas(13, 13);
  const top = Math.max(0, Math.floor((11 - rows.length) / 2));
  c.grid(rows.map((r) => r.padEnd(11, '.')), 1, 1 + top, pal);
  c.outline(P.ink, false);
  return c;
}

for (const sk of Object.values(skillsData as unknown as Record<string, { id: string; classId: string; kind: string }>)) {
  const icon = SKILL_ICON[sk.id];
  if (!icon) throw new Error(`Falta o ícone da habilidade ${sk.id}`);
  const c = new Canvas(18, 18);
  c.rect(0, 0, 18, 18, P.ink);
  c.rect(1, 1, 16, 16, KIND_RIM[sk.kind] ?? P.silver2);
  c.rect(2, 2, 14, 14, CLASS_TINT[sk.classId]);
  // luz no canto superior esquerdo e sombra embaixo (relevo discreto)
  for (let i = 2; i < 16; i++) { c.set(i, 2, mix(CLASS_TINT[sk.classId], P.white0, 0.12)); c.set(2, i, mix(CLASS_TINT[sk.classId], P.white0, 0.12)); }
  for (let i = 2; i < 16; i++) { c.set(i, 15, mix(CLASS_TINT[sk.classId], P.ink, 0.6)); c.set(15, i, mix(CLASS_TINT[sk.classId], P.ink, 0.6)); }
  c.blit(glyph(icon.glyph, icon.recolor), 3, 3);
  sprites.push({ name: `skill_${sk.id}`, c });
}

// ------------------------------------------------------------------ categorias e marcas
const CAT: Record<string, string[]> = {
  all: ['...uuuuu...', '..u.....u..', '...uuuuu...', '..UuuuuuuU.', '.UuuuuuuuuU', '.UuugggguuU', '.UuuuuuuuuU', '.UuuuuuuuuU', '..UUUUUUUU.'],
  weapon: GLYPHS.sword,
  offhand: GLYPHS.buckler,
  armor: ['.KK...KK...', 'KSSKKKSSK..', 'KSSSSSSSK..', '.KSSsSSK...', '.KSSSSSK...', '.KSSsSSK...', '.KKRRRKK...'],
  accessory: ['...rRr...', '..rpwpr..', '...SsS...', '..S...S..', '.S.....S.', '.S.....S.', '..S...S..', '...SSS...'],
  material: GLYPHS.ore,
};
for (const [name, rows] of Object.entries(CAT)) {
  const c = new Canvas(13, 13);
  const w = Math.max(...rows.map((r) => r.length));
  c.grid(rows, 1 + Math.floor((11 - w) / 2), 1 + Math.max(0, Math.floor((11 - rows.length) / 2)), PAL);
  c.outline(P.ink, false);
  sprites.push({ name: `cat_${name}`, c });
}

const MARKS: Record<string, string[]> = {
  lock: ['..sss..', '.s...s.', '.s...s.', 'ggggggg', 'gGGkGGg', 'gGGkGGg', 'ggggggg'],
  equip: ['......w', '.....ww', 'w...ww.', 'ww.ww..', '.www...', '..w....'],
  boss: ['.wwwww.', 'wwwwwww', 'wkwwwkw', 'wkwwwkw', 'wwwkwww', '.wkwkw.', '.wwwww.'],
  elite: ['g..g..g', 'gg.g.gg', 'ggggggg', 'gGrGrGg', 'ggggggg'],
  check: ['......g', '.....gG', 'g...gG.', 'Gg.gG..', '.GgG...', '..G....'],
  up: ['...n...', '..nnn..', '.nnnnn.', '...n...', '...n...'],
  down: ['...r...', '...r...', '.rrrrr.', '..rrr..', '...r...'],
  diamond: ['..r..', '.rpr.', 'rpwpr', '.rpr.', '..r..'],
  gold: ['.ggg.', 'gGGGg', 'gGhGg', 'gGGGg', '.ggg.'],
  grip: ['s.s', '...', 's.s', '...', 's.s'],
};
for (const [name, rows] of Object.entries(MARKS)) {
  const w = Math.max(...rows.map((r) => r.length));
  const c = new Canvas(w + 2, rows.length + 2);
  c.grid(rows, 1, 1, PAL);
  c.outline(P.ink, false);
  sprites.push({ name: `mark_${name}`, c });
}

// marcadores dos estágios no mapa (15x15)
const NODE: Record<string, { rim: RGBA; fill: RGBA; inner: RGBA }> = {
  locked: { rim: P.gray2, fill: P.ink2, inner: P.ink3 },
  open: { rim: P.silver1, fill: P.crimson0, inner: P.crimson1 },
  cleared: { rim: P.gold1, fill: P.crimson1, inner: P.crimson2 },
  current: { rim: P.white0, fill: P.crimson2, inner: P.crimson3 },
  portal: { rim: P.ghost1, fill: mix(P.ink, P.water2, 0.4), inner: P.water2 },
};
for (const [name, s] of Object.entries(NODE)) {
  const c = new Canvas(15, 15);
  c.disc(7, 7, 6.6, P.ink);
  c.disc(7, 7, 5.8, s.rim);
  c.disc(7, 7, 4.6, s.inner);
  c.disc(7, 7, 3.6, s.fill);
  c.set(5, 5, mix(s.inner, P.white0, 0.5));
  c.set(6, 4, mix(s.inner, P.white0, 0.35));
  sprites.push({ name: `node_${name}`, c });
}

// ------------------------------------------------------------------ empacotamento
const W = 256;
let px = 0, py = 0, rowH = 0;
const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};
const placed: { c: Canvas; x: number; y: number }[] = [];
for (const s of sprites) {
  if (px + s.c.w > W) { px = 0; py += rowH + 1; rowH = 0; }
  placed.push({ c: s.c, x: px, y: py });
  frames[s.name] = { x: px, y: py, w: s.c.w, h: s.c.h };
  px += s.c.w + 1;
  rowH = Math.max(rowH, s.c.h);
}
const atlas = new Canvas(W, py + rowH);
for (const p of placed) atlas.blit(p.c, p.x, p.y);
savePng(atlas, `${OUT}/ui.png`);

// ------------------------------------------------------------------ molduras (border-image)
/** Moldura gótica 24x24 (fatia de 8 px): borda preta, filete carmesim, metal e cantos com rebite. */
function panelFrame(): Canvas {
  const c = new Canvas(24, 24);
  const ring = (i: number, col: RGBA) => {
    for (let k = i; k < 24 - i; k++) { c.set(k, i, col); c.set(k, 23 - i, col); c.set(i, k, col); c.set(23 - i, k, col); }
  };
  ring(0, P.ink);
  ring(1, P.crimson1);
  ring(2, P.silver4);
  ring(3, P.ink);
  // brilho do metal em cima e à esquerda
  for (let k = 3; k < 21; k++) { c.set(k, 2, P.silver3); c.set(2, k, P.silver3); }
  // cantos: placa de metal com gema carmesim e espinho diagonal
  for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [23, 0, -1, 1], [0, 23, 1, -1], [23, 23, -1, -1]] as const) {
    const at = (dx: number, dy: number, col: RGBA) => c.set(cx + dx * sx, cy + dy * sy, col);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      if (x + y > 9) continue;
      at(x, y, x === 0 || y === 0 || x + y === 9 ? P.ink : x + y < 4 ? P.silver1 : P.silver3);
    }
    at(3, 3, P.crimson3);
    at(2, 3, P.crimson1);
    at(3, 2, P.crimson4);
    at(1, 1, P.white0);
  }
  // rebite no meio de cada lado (o meio é repetido no border-image)
  for (const [x, y] of [[11, 1], [12, 1], [11, 22], [12, 22], [1, 11], [1, 12], [22, 11], [22, 12]] as const) c.set(x, y, P.crimson3);
  return c;
}
savePng(panelFrame(), `${OUT}/ui-frame.png`);

function tipFrame(): Canvas {
  const c = new Canvas(12, 12);
  for (let k = 0; k < 12; k++) {
    for (const [x, y] of [[k, 0], [k, 11], [0, k], [11, k]] as const) c.set(x, y, P.ink);
    for (const [x, y] of [[k, 1], [k, 10], [1, k], [10, k]] as const) if (k > 0 && k < 11) c.set(x, y, P.crimson2);
  }
  for (const [x, y] of [[1, 1], [10, 1], [1, 10], [10, 10]] as const) c.set(x, y, P.silver1);
  return c;
}
savePng(tipFrame(), `${OUT}/ui-tip.png`);

function buttonFrame(on: boolean): Canvas {
  const c = new Canvas(9, 9);
  const base = on ? P.crimson1 : P.ink2;
  c.rect(0, 0, 9, 9, P.ink);
  c.rect(1, 1, 7, 7, on ? P.crimson3 : P.silver4);
  c.rect(2, 2, 5, 5, base);
  for (let k = 2; k < 7; k++) c.set(k, 2, mix(base, P.white0, 0.18));
  for (let k = 2; k < 7; k++) c.set(k, 6, mix(base, P.ink, 0.5));
  for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]] as const) c.clear(x, y);
  return c;
}
savePng(buttonFrame(false), `${OUT}/ui-btn.png`);
savePng(buttonFrame(true), `${OUT}/ui-btn-on.png`);

/** Textura de pedra 32x32 que se repete sem emendas (variação mínima de tom). */
function stone(): Canvas {
  const c = new Canvas(32, 32);
  const r = rng(77);
  const tones = [P.ink, mix(P.ink, P.ink2, 0.35), P.ink, mix(P.ink, [12, 8, 10, 255], 0.5)];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const v = r();
    const col = v < 0.62 ? tones[0] : v < 0.82 ? tones[1] : tones[3];
    c.set(x, y, [col[0], col[1], col[2], 246]);
  }
  // juntas de pedra discretas
  for (let x = 0; x < 32; x++) { c.set(x, 15, [14, 10, 12, 246]); }
  for (let y = 0; y < 15; y++) c.set(9, y, [14, 10, 12, 246]);
  for (let y = 16; y < 32; y++) c.set(25, y, [14, 10, 12, 246]);
  return c;
}
savePng(stone(), `${OUT}/ui-stone.png`);

// ------------------------------------------------------------------ mapa do Mundo do Caos
const MW = 300, MH = 170;
const NODES: Record<string, [number, number]> = {
  '1.0': [24, 146], '1.1': [62, 118], '1.2': [106, 136], '1.3': [140, 104], '1.4': [100, 74], '1.5': [140, 44],
  '1.6': [188, 58], '1.7': [206, 108], '1.8': [244, 92], '1.9': [250, 38], '2.0': [284, 128],
};
for (const id of [...stagesData.worlds[0].stages, ...stagesData.worlds[1].stages]) if (!NODES[id]) throw new Error(`Falta o estágio ${id} no mapa`);

function drawMap(): Canvas {
  const m = new Canvas(MW, MH);
  const r = rng(1937);
  // terreno de cinzas com manchas
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = r();
    m.set(x, y, v < 0.7 ? P.chaosSoil2 : v < 0.93 ? mix(P.chaosSoil2, P.chaosSoil1, 0.6) : P.chaosSoil1);
  }
  for (let i = 0; i < 70; i++) m.ellipse(r() * MW, r() * MH, 4 + r() * 14, 2 + r() * 6, [61, 42, 46, 60]);
  // novo mundo à direita (outra direção artística): névoa pálida e cristais
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const mist = mix(P.ghost2, P.water2, 0.45);
  for (let y = 0; y < MH; y++) for (let x = 266; x < MW; x++) {
    const t = Math.min(1, (x - 266) / 22);
    const level = t * 16;
    const band = BAYER[(y % 4) * 4 + (x % 4)] < level ? 1 : 0;
    m.set(x, y, mix(P.chaosSoil2, mist, band ? 0.55 + t * 0.3 : t * 0.35));
  }
  for (let y = 2; y < MH; y += 4) m.set(270 + (y % 8 === 2 ? 1 : 0), y, P.ghost2);
  for (const [cx, cy] of [[288, 104], [292, 150], [278, 150], [294, 116]] as const) {
    m.poly([[cx, cy - 7], [cx + 3, cy], [cx, cy + 2], [cx - 3, cy]], P.water1);
    m.line(cx, cy - 6, cx, cy + 1, P.water0);
  }
  // montanhas no alto à esquerda e no topo
  const mountain = (x: number, y: number, s: number) => {
    m.poly([[x - s, y], [x, y - s * 1.2], [x + s, y]], P.deadwood1);
    m.poly([[x - s * 0.15, y - s * 1.05], [x, y - s * 1.2], [x + s * 0.35, y - s * 0.8], [x, y - s * 0.75]], P.silver3);
    m.line(x - s, y, x, y - s * 1.2, P.deadwood0);
  };
  for (const [x, y, s] of [[14, 40, 12], [34, 32, 10], [54, 44, 13], [78, 28, 9], [196, 22, 10], [218, 30, 12], [100, 20, 8], [8, 92, 9], [168, 150, 8]] as const) mountain(x, y, s);
  // rio de sangue
  let rx = 66, ryy = 0;
  for (let y = 0; y < MH; y++) {
    rx += Math.sin(y / 14) * 0.9 + 0.45;
    ryy = y;
    for (let k = -3; k <= 3; k++) m.set(rx + k, ryy, Math.abs(k) === 3 ? P.crimson0 : Math.abs(k) === 2 ? P.crimson1 : P.crimson0);
    if (r() < 0.12) m.set(rx + Math.round(r() * 2 - 1), ryy, P.crimson3);
  }
  // fendas de brasa e pedras espalhadas pelo terreno
  for (let i = 0; i < 26; i++) {
    const x = 20 + r() * 240, y = 20 + r() * 140, len = 3 + r() * 6, dir = r() < 0.5 ? 1 : -1;
    m.line(x, y, x + len, y + dir * len * 0.4, P.crimson0);
    if (r() < 0.5) m.set(x + len / 2, y + dir * len * 0.2, P.ember2);
  }
  for (let i = 0; i < 40; i++) {
    const x = 10 + r() * 255, y = 10 + r() * 150;
    m.set(x, y, P.stone4); m.set(x + 1, y, P.stone3);
  }
  // árvores mortas
  const tree = (x: number, y: number) => {
    m.line(x, y, x, y - 6, P.deadwood0);
    m.line(x, y - 4, x - 2, y - 6, P.deadwood0);
    m.line(x, y - 3, x + 2, y - 5, P.deadwood0);
  };
  // túmulos
  const grave = (x: number, y: number) => { m.line(x, y, x, y - 4, P.stone2); m.line(x - 1, y - 3, x + 1, y - 3, P.stone2); };
  // casas
  const house = (x: number, y: number) => {
    m.rect(x - 3, y - 4, 7, 4, P.stone3);
    m.poly([[x - 4, y - 4], [x + 0.5, y - 8], [x + 5, y - 4]], P.crimson1);
    m.set(x, y - 2, P.glow2);
  };
  const column = (x: number, y: number, h: number) => { m.rect(x, y - h, 2, h, P.crimson2); m.rect(x - 1, y - h - 1, 4, 1, P.stone2); };
  const wall = (x0: number, x1: number, y: number) => {
    m.rect(x0, y - 5, x1 - x0, 5, P.stone3);
    for (let x = x0; x < x1; x += 3) m.rect(x, y - 7, 2, 2, P.stone3);
    m.line(x0, y - 5, x1 - 1, y - 5, P.stone2);
  };
  const tower = (x: number, y: number, h: number) => {
    m.rect(x - 2, y - h, 5, h, P.deadwood1);
    m.poly([[x - 3, y - h], [x + 0.5, y - h - 6], [x + 4, y - h]], P.crimson1);
    m.set(x, y - h + 3, P.crimson3);
  };
  // 1.0 portão da entrada
  m.rect(10, 128, 3, 10, P.stone3); m.rect(20, 128, 3, 10, P.stone3); m.rect(10, 126, 13, 3, P.stone2); m.set(16, 125, P.crimson3);
  // 1.1 floresta corrompida
  for (const [x, y] of [[46, 108], [52, 104], [74, 104], [80, 110], [56, 130], [44, 124], [78, 128], [70, 98]] as const) tree(x, y);
  for (const [x, y] of [[30, 100], [24, 112], [162, 132], [176, 140], [228, 140], [240, 150], [200, 150], [36, 70], [60, 76], [170, 84]] as const) tree(x, y);
  // ossadas perto da cripta e do abismo
  for (const [x, y] of [[196, 70], [170, 66], [232, 104], [262, 100]] as const) { m.line(x - 1, y, x + 1, y, P.white2); m.set(x, y - 1, P.white1); }
  // cratera de cinzas
  m.ellipse(132, 154, 10, 4, P.ink); m.ellipse(132, 153, 8, 3, P.chaosSoil1); m.set(129, 152, P.ember1); m.set(135, 154, P.ember2);
  // 1.2 caminho dos perdidos: pedras
  for (const [x, y] of [[96, 146], [114, 148], [120, 126], [92, 128]] as const) m.disc(x, y, 1.2, P.stone3);
  // 1.3 cemitério
  for (const [x, y] of [[128, 96], [133, 92], [150, 94], [154, 100], [130, 116], [152, 116], [146, 90]] as const) grave(x, y);
  // 1.4 vilarejo
  for (const [x, y] of [[88, 66], [112, 64], [92, 86], [114, 84]] as const) house(x, y);
  // 1.5 ruínas carmesins
  for (const [x, y, h] of [[126, 40, 7], [131, 36, 4], [152, 38, 8], [156, 50, 5], [128, 54, 6]] as const) column(x, y, h);
  // 1.6 cripta
  m.rect(176, 44, 10, 8, P.stone3); m.poly([[175, 44], [181, 39], [187, 44]], P.stone2); m.rect(179, 47, 4, 5, P.ink); m.set(181, 41, P.crimson3);
  // 1.7 fortaleza
  wall(190, 222, 98); tower(192, 98, 10); tower(220, 98, 12);
  // 1.8 portal do abismo
  m.disc(258, 78, 6, P.crimson0); m.disc(258, 78, 4.4, P.ink); m.disc(258, 78, 2.6, P.crimson1); m.disc(258, 78, 1, P.crimson4);
  // 1.9 trono do caos
  tower(238, 30, 14); tower(262, 30, 12); m.rect(240, 22, 22, 8, P.deadwood1); tower(250, 22, 12);
  for (let x = 240; x < 262; x += 3) m.rect(x, 20, 2, 2, P.deadwood1);
  // 2.0 limiar: arco de cristal
  m.rect(276, 114, 2, 12, P.ghost1); m.rect(290, 114, 2, 12, P.ghost1); m.rect(276, 112, 16, 2, P.ghost0);
  // caminho pontilhado entre os estágios (curvas suaves)
  const order = [...stagesData.worlds[0].stages, ...stagesData.worlds[1].stages];
  for (let i = 0; i + 1 < order.length; i++) {
    const [x0, y0] = NODES[order[i]];
    const [x1, y1] = NODES[order[i + 1]];
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18, my = (y0 + y1) / 2 - (x1 - x0) * 0.18;
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
      if (s % 4 === 0) { m.set(x, y, P.white2); m.set(x + 1, y, P.gray1); }
    }
  }
  // rosa dos ventos
  const cx = 14, cy = 14;
  m.line(cx, cy - 7, cx, cy + 7, P.silver2); m.line(cx - 7, cy, cx + 7, cy, P.silver2);
  m.poly([[cx, cy - 7], [cx + 2, cy], [cx, cy + 1], [cx - 2, cy]], P.white1);
  m.set(cx, cy - 8, P.crimson3);
  // vinheta nas bordas
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const d = Math.min(x, y, MW - 1 - x, MH - 1 - y);
    if (d < 6) m.set(x, y, [10, 6, 8, Math.round((6 - d) * 30)]);
  }
  return m;
}
savePng(drawMap(), `${OUT}/ui-map.png`);

writeFileSync(`${OUT}/ui.json`, `${JSON.stringify({ meta: { image: 'ui.png', size: { w: atlas.w, h: atlas.h } }, frames, map: { image: 'ui-map.png', w: MW, h: MH, nodes: NODES } }, null, 1)}\n`);
console.log(`ui.png ${atlas.w}x${atlas.h}, ${sprites.length} sprites; mapa ${MW}x${MH}`);
