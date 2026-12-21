// Gera public/assets/icons-p3.png e icons-p3.json: ícones dos talentos, da
// árvore da classe e das molduras dos nós (Fase 3). Uso: npm run icons
//
// Este gerador é separado do gerador de sprites aprovado: só IMPORTA a paleta,
// o Canvas e o gravador de PNG de tools/sprites (sem alterá-los) e grava um
// atlas novo. O atlas original (public/assets/atlas.png) não é tocado.
import { writeFileSync } from 'node:fs';
import { P } from '../sprites/palette';
import { savePng } from '../sprites/png';
import { Canvas, type RGBA } from '../sprites/raster';

const PAL: Record<string, RGBA | null> = {
  '.': null,
  w: P.white0, W: P.white2, s: P.silver0, S: P.silver2, k: P.silver4,
  r: P.crimson3, R: P.crimson1, p: P.crimson4,
  g: P.gold1, G: P.gold0, o: P.glow2, y: P.glow1,
  b: P.water1, B: P.water2, c: P.water0, n: P.grass1, N: P.grass3, u: P.bark0,
};

// Glifos de 11x11 desenhados à mão (linhas mais curtas são completadas).
const GLYPHS: Record<string, string[]> = {
  sword: ['.........ws', '........wsS', '.......wsS.', '......wsS..', '.....wsS...', '.g..wsS....', '..gwsS.....', '...gS......', '..ugg......', '.uu..g.....', 'uu.........'],
  eye: ['', '...SSSSS...', '..S.....S..', '.S..rrr..S.', 'S..rRwRr..S', 'S..rRRRr..S', '.S..rrr..S.', '..S.....S..', '...SSSSS...'],
  star: ['.....g.....', '.....G.....', '....gGg....', 'gggGGwGGggg', '.gGGGwGGGg.', '..gGGGGGg..', '..gGg.gGg..', '.gGg...gGg.', '.gg.....gg.'],
  wind: ['......sss..', '.....s...s.', '.........s.', 'ssssssss.s.', '........s..', '.sssssss...', '', 'ssssssssss.', '.........s.', '......s..s.', '.......ss..'],
  pierce: ['..........w', '.........ws', '........wS.', '.......wS..', 'rr....wS...', '.rr..wS....', '..rrwS.....', '...wSr.....', '..wS..rr...', '.wS....rr..', 'wS.........'],
  skull: ['', '...wwwww...', '..wwwwwww..', '.wwwwwwwww.', '.wkkwwwkkw.', '.wkkwwwkkw.', '.wwwwkwwww.', '..wwwwwww..', '...wkwkw...', '...wwwww...'],
  crown: ['', '.g...g...g.', '.gg.ggg.gg.', '.gGggGggGg.', '.gGGGGGGGg.', '.grGGrGGrg.', '.gGGGGGGGg.', '.ggggggggg.'],
  orb: ['', '...rrrrr...', '..rpppppr..', '.rpwwpppRr.', '.rpwpppppR.', '.rppppppRR.', '.rpppppRRR.', '..rpppRRR..', '...RRRRR...'],
  flame: ['.....o.....', '....oo.....', '....oyo....', '...oyyo.o..', '..oyyyyoo..', '..oyGGyyo..', '.oyGwwGyo..', '.oyGwwGyo..', '..oyGGyo...', '...ooooo...'],
  elements: ['.....o.....', '....ooo....', '...ooyoo...', '..oooyooo..', '.nnnn.bbbb.', 'nNNNn.bcccb', '.nnnn.bbbb.', '..sssssss..', '...sssss...', '....sss....', '.....s.....'],
  drop: ['.....b.....', '.....b.....', '....bcb....', '....bcb....', '...bccBb...', '..bcwcBBb..', '..bcccBBb..', '..bccBBBb..', '...bBBBb...', '....bbb....'],
  hourglass: ['.uuuuuuuuu.', '..sssssss..', '..sGGGGGs..', '...sGGGs...', '....sGs....', '....sgs....', '...s.g.s...', '..s.ggg.s..', '..sgggggs..', '.uuuuuuuuu.'],
  burst: ['.....w.....', '..w..w..w..', '...w.w.w...', '....rrr....', 'wwwrRwRrwww', '....rrr....', '...w.w.w...', '..w..w..w..', '.....w.....'],
  shield: ['.sssssssss.', '.swwwrwwws.', '.swwwrwwws.', '.srrrrrrrs.', '.swwwrwwws.', '.swwwrwwws.', '..swwrwws..', '...swrws...', '....srs....', '.....s.....'],
  buckler: ['...sssss...', '..sSwwwSs..', '.sSwwrwwSs.', '.swwrrrwws.', '.swrrgrrws.', '.swwrrrwws.', '.sSwwrwwSs.', '..sSwwwSs..', '...sssss...'],
  thorns: ['', '', '.r...r...r.', '.Nr.rNr.rN.', 'NNNNNNNNNNN', '.Nr.rNr.rN.', '.r...r...r.', '', '..r..r..r..', '.NNNNNNNNN.', '..r..r..r..'],
  heart: ['', '.rr...rr...', 'rpwr.rrrr..', 'rpprrrrRr..', 'rppprrrRr..', '.rpprrRr...', '..rrrRr....', '...rrr.....', '....r......'],
  heartCrack: ['', '.rr...rr...', 'rpwr.rwrr..', 'rpprrwrRr..', 'rpppwrrRr..', '.rpprwRr...', '..rrwRr....', '...rwr.....', '....r......'],
  ward: ['...sssss...', '..s.....s..', '.s..w.w..s.', 's...www...s', 's..wwwww..s', 's...www...s', '.s..w.w..s.', '..s.....s..', '...sssss...'],
  feather: ['.........w.', '........ws.', '.......wws.', '......wwsS.', '.....wwsS..', '....wwsS...', '...wwsS....', '..wwsS.....', '..wsS......', '.uS........', 'u..........'],
  manaShield: ['.bbbbbbbbb.', '.bcccccccb.', '.bccwbbccb.', '.bcwbBbccb.', '.bccbBbccb.', '..bccbccb..', '...bcccb...', '....bcb....', '.....b.....'],
  cross: ['....www....', '....wGw....', '....wGw....', '.wwwwGwwww.', '.wGGGGGGGw.', '.wwwwGwwww.', '....wGw....', '....wGw....', '....wGw....', '....www....'],
  aegis: ['.sssssssss.', '.sGGGGGGGs.', '.sGwwGwwGs.', '.sGwGGGwGs.', '.sGGGwGGGs.', '..sGwGwGs..', '...sGGGs...', '....sGs....', '.....s.....'],
  sun: ['.....g.....', '.g...g...g.', '..g.....g..', '....GGG....', 'ggg.GwG.ggg', '....GGG....', '..g.....g..', '.g...g...g.', '.....g.....'],
  book: ['', '.RRRRRRRRR.', '.RwwwRwwwR.', '.RwSwRwSwR.', '.RwwwRwwwR.', '.RwSwRwSwR.', '.RwwwRwwwR.', '.RRRRRRRRR.', '..R.....R..'],
  anvil: ['', '', '.SSSSSSSS..', 'SssssssssS.', '.SSsssssS..', '...SsssS...', '...SsssS...', '..SSSSSSS..', '.SSSSSSSSS.'],
  trophy: ['.ggggggggg.', 'g.gGGGGGg.g', 'g.gGwGGGg.g', '.ggGGGGGgg.', '...gGGGg...', '....gGg....', '.....g.....', '....ggg....', '...gGGGg...', '...ggggg...'],
  coin: ['', '...ggggg...', '..gGGGGGg..', '.gGGwgGGGg.', '.gGwGgGGGg.', '.gGGGgGGGg.', '.gGGGgGGgg.', '..gGGgGgg..', '...ggggg...'],
  scales: ['', '.....g.....', '.ggggggggg.', '.g...g...g.', 'g.g..g..g.g', 'ggg..g..ggg', '.....g.....', '.....g.....', '...ggggg...'],
  gem: ['...rrrrr...', '..rpwprrr..', '.rpwpprrRr.', 'rrrrrrrrrRR', '.rpprrrRRr.', '..rprrRRr..', '...rrRRr...', '....rRr....', '.....r.....'],
  ore: ['', '', '....SSS....', '..SSsssS...', '.SsGssssS..', '.SssssGsS..', 'SsGsssssSS.', 'SssssGsssS.', '.SSSSSSSS..'],
  boot: ['', '...uuuu....', '...uuuu....', '...uuuu....', '...uuuu....', '...uuuuu...', '..uuuuuuuu.', '.uuuuuuuuuu', '.SSSSSSSSSS'],
  arrow: ['.........ws', '........wws', '.......wS..', '......uS...', '.....u.....', '....u......', '...u.......', 'r.u........', 'rru........', '.rr........'],
  wave: ['', '', '..bbb...bbb', '.b...b.b...', 'b.....b....', '', '..ccc...ccc', '.c...c.c...', 'c.....c....'],
  moon: ['', '...wwww....', '..wwws.....', '.wwws......', '.wwss......', '.wwss......', '.wwws......', '..wwws.....', '...wwww....'],
  ankh: ['', '...www.....', '..w...w....', '..w...w....', '...w.w.....', '.wwwwwww...', '....w......', '....w......', '....w......', '....w......'],
  flag: ['.urrrrrr...', '.urrRrrrr..', '.urRRRrr...', '.urrRrrrr..', '.urrrrrr...', '.u.........', '.u.........', '.u.........', 'uuu........'],
  fang: ['', '', '.RRRRRRRRR.', '.RwRRRRRwR.', '..wRRRRRw..', '..ww...ww..', '..ww...ww..', '...w...w...', '...w...w...'],
  core: ['....rrr....', '...rpppr...', '..rpwwppr..', '.rpwwwpppr.', '.rppwppppr.', '.rppppppRr.', '..rppppRr..', '...rpppr...', '....rrr....'],
};

type Sprite = { name: string; c: Canvas };
const sprites: Sprite[] = [];

for (const [name, rows] of Object.entries(GLYPHS)) {
  const c = new Canvas(13, 13);
  const top = Math.floor((11 - rows.length) / 2);
  c.grid(rows.map((r) => r.padEnd(11, '.')), 1, 1 + Math.max(0, top), PAL);
  c.outline(P.ink, false);
  sprites.push({ name: `g_${name}`, c });
}

// Molduras: menor (círculo 15), intermediário (losango 19) e principal
// (estrela de oito pontas 25). Estados: bloqueado, disponível, investido e
// destaque do caminho escolhido.
type State = 'locked' | 'open' | 'on' | 'path' | 'max';
const STYLE: Record<State, { rim: RGBA; fill: RGBA; inner: RGBA }> = {
  locked: { rim: P.gray2, fill: P.ink2, inner: P.ink3 },
  open: { rim: P.silver1, fill: P.ink, inner: P.crimson0 },
  on: { rim: P.white0, fill: P.crimson1, inner: P.crimson2 },
  max: { rim: P.gold0, fill: P.crimson1, inner: P.crimson2 },
  path: { rim: P.white0, fill: P.ink, inner: P.silver4 },
};

function frame(size: 'minor' | 'notable' | 'keystone', st: State): Canvas {
  const s = STYLE[st];
  if (size === 'minor') {
    const c = new Canvas(17, 17);
    c.disc(8, 8, 7.2, P.ink);
    c.disc(8, 8, 6.4, s.rim);
    c.disc(8, 8, 5.4, s.inner);
    c.disc(8, 8, 4.6, s.fill);
    return c;
  }
  if (size === 'notable') {
    const c = new Canvas(21, 21);
    const dia = (r: number, col: RGBA) => c.poly([[10, 10 - r], [10 + r, 10], [10, 10 + r], [10 - r, 10]], col);
    dia(10.4, P.ink);
    dia(9.4, s.rim);
    dia(8, s.inner);
    dia(7, s.fill);
    return c;
  }
  const c = new Canvas(27, 27);
  const star = (r: number, inner: number, col: RGBA) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 - Math.PI / 2;
      const rr = i % 2 ? inner : r;
      pts.push([13 + Math.cos(a) * rr, 13 + Math.sin(a) * rr]);
    }
    c.poly(pts, col);
  };
  star(13.2, 10.6, P.ink);
  star(12.2, 9.6, s.rim);
  c.disc(13, 13, 8.6, s.inner);
  c.disc(13, 13, 7.6, s.fill);
  return c;
}

for (const size of ['minor', 'notable', 'keystone'] as const) {
  for (const st of Object.keys(STYLE) as State[]) sprites.push({ name: `f_${size}_${st}`, c: frame(size, st) });
}

// marcadores de nível (pontinhos sob o nó)
for (const [name, col] of [['pip_on', P.white0], ['pip_off', P.gray2]] as const) {
  const c = new Canvas(3, 3);
  c.rect(0, 0, 3, 3, P.ink);
  c.set(1, 1, col);
  sprites.push({ name, c });
}

// Selo das especializações e do Núcleo de Alma (32x32): medalha dentada
// com um símbolo desenhado no centro, em escala 2.
const SEAL_SPEC = [
  '.S.......S.',
  'SwS.....SwS',
  '.SwS...SwS.',
  '..SwS.SwS..',
  '...SwSwS...',
  '....SwS....',
  '...SwSwS...',
  '..gSS.SSg..',
  '.ggS...Sgg.',
  'ugg.....ggu',
  'uu.......uu',
];
const SEAL_SOUL = [
  '.....w.....',
  '....rwr....',
  '...rpwpr...',
  '..rpwwwpr..',
  '.rpwwGwwpr.',
  'wwwwGGGwwww',
  '.rpwwGwwpr.',
  '..rpwwwpr..',
  '...rpwpr...',
  '....rwr....',
  '.....w.....',
];
function seal(primary: RGBA, secondary: RGBA, symbol: string[]): Canvas {
  const c = new Canvas(32, 32);
  // dentes da borda (16 pontas)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    for (let r = 13; r <= 15; r++) c.set(Math.round(15.5 + Math.cos(a) * r), Math.round(15.5 + Math.sin(a) * r), r === 15 ? P.ink : secondary);
  }
  c.disc(16, 16, 14, P.ink);
  c.disc(16, 16, 13, secondary);
  c.disc(16, 16, 12, P.ink);
  c.disc(16, 16, 11, primary);
  c.disc(16, 16, 9, P.crimson0);
  // brilho no canto superior esquerdo do anel
  for (let i = 0; i < 5; i++) c.set(9 + i, 6 - Math.floor(i / 2) + 1, P.white0);
  const sym = new Canvas(13, 13);
  sym.grid(symbol, 1, 1, PAL);
  sym.outline(P.ink, false);
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const px = sym.get(x, y);
    if (px[3] > 0) c.set(16 - 6 + x, 16 - 6 + y, px);
  }
  return c;
}
sprites.push({ name: 'seal_spec', c: seal(P.crimson1, P.silver1, SEAL_SPEC) });
sprites.push({ name: 'seal_soul', c: seal(P.crimson2, P.white1, SEAL_SOUL) });

// empacota em linhas de até 256 px
const W = 256;
let x = 0, y = 0, rowH = 0;
const placed: { name: string; c: Canvas; x: number; y: number }[] = [];
for (const s of sprites) {
  if (x + s.c.w > W) {
    x = 0;
    y += rowH + 1;
    rowH = 0;
  }
  placed.push({ ...s, x, y });
  x += s.c.w + 1;
  rowH = Math.max(rowH, s.c.h);
}
const H = y + rowH;
const atlas = new Canvas(W, H);
for (const p of placed) atlas.blit(p.c, p.x, p.y);
savePng(atlas, 'public/assets/icons-p3.png');
const frames = Object.fromEntries(placed.map((p) => [p.name, {
  frame: { x: p.x, y: p.y, w: p.c.w, h: p.c.h }, sourceSize: { w: p.c.w, h: p.c.h }, spriteSourceSize: { x: 0, y: 0, w: p.c.w, h: p.c.h },
}]));
writeFileSync('public/assets/icons-p3.json', `${JSON.stringify({ frames, meta: { image: 'icons-p3.png', size: { w: W, h: H }, scale: '1' } }, null, 1)}\n`);
console.log(`icons-p3: ${placed.length} sprites, ${W}x${H}`);
