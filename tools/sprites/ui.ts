// Ícones da interface (16x16) e dígitos de dano em pixel art.
import { Canvas, RGBA } from './raster';
import { P } from './palette';
import type { Sprite } from './scenery';

const PAL: Record<string, RGBA | null> = {
  '.': null,
  o: P.ink,
  w: P.white0,
  W: P.white1,
  g: P.white2,
  s: P.silver1,
  S: P.silver2,
  d: P.silver3,
  r: P.crimson3,
  R: P.crimson2,
  k: P.crimson1,
  y: P.gold1,
  Y: P.gold0,
  b: P.bark1,
  B: P.bark2,
  p: P.blossom2,
  c: P.water1,
};

const ICONS: Record<string, string[]> = {
  // Personagem — elmo
  character: [
    '................',
    '.....oooooo.....',
    '....osswwsso....',
    '...osswwwwsso...',
    '...oswwwwwwso...',
    '..oswwwwwwwwso..',
    '..osooooooooso..',
    '..osorrrrrroso..',
    '..osoooooooosso.',
    '..osswwwwwwsso..',
    '...osswwwwsso...',
    '....oosssso.....',
    '...orrooooRro...',
    '..orrrrrrrrrro..',
    '..oooooooooooo..',
    '................',
  ],
  // Inventário — bolsa
  inventory: [
    '................',
    '......oooo......',
    '.....oWwwWo.....',
    '....oooooooo....',
    '...owwwwwwwwo...',
    '..owwwwwwwwwwo..',
    '..owwwRRRRwwwo..',
    '..owwRrrrrRwwo..',
    '..owwRryyrRwwo..',
    '..owwRrrrrRwwo..',
    '..owwwRRRRwwwo..',
    '..oWwwwwwwwwWo..',
    '..oWWwwwwwwWWo..',
    '...oWWWWWWWWo...',
    '....oooooooo....',
    '................',
  ],
  // Talentos — estrela
  talents: [
    '................',
    '.......oo.......',
    '......owwo......',
    '......owwo......',
    '.....owwwwo.....',
    'ooooooowwoooooo.',
    'owwwwwwwwwwwwwo.',
    '.owwwwwrrwwwwo..',
    '..owwwrrrrwwo...',
    '...owwwrrwwo....',
    '...owwwwwwwo....',
    '..owwwoowwwwo...',
    '..owwo..owwwo...',
    '.owwo....owwo...',
    '.ooo......ooo...',
    '................',
  ],
  // Habilidades — chama em livro
  skills: [
    '................',
    '.......o........',
    '......oro.......',
    '.....orRro......',
    '.....orwRo......',
    '....orwwRro.....',
    '....orwwwRo.....',
    '.....oRRRo......',
    '.ooooooooooooo..',
    '.owwwwwowwwwwo..',
    '.owggggowggggo..',
    '.owwwwwowwwwwo..',
    '.owggggowggggo..',
    '.owwwwwowwwwwo..',
    '.ooooooooooooo..',
    '................',
  ],
  // Builds — pergaminhos empilhados
  builds: [
    '................',
    '...oooooooooo...',
    '..owwwwwwwwwwo..',
    '..oRoooooooRRo..',
    '..owwwwwwwwwwo..',
    '..owggggggggwo..',
    '..owwwwwwwwwwo..',
    '..oRoooooooRRo..',
    '..owwwwwwwwwwo..',
    '..owgggggwwwwo..',
    '..owwwwwwwwwwo..',
    '..oRoooooooRRo..',
    '..owwwwwwwwwwo..',
    '..owggggwwwwwo..',
    '...oooooooooo...',
    '................',
  ],
  // Party — três silhuetas
  party: [
    '................',
    '................',
    '......oooo......',
    '..oo.owwwwo.oo..',
    '.oWWoowwwwooWWo.',
    '.oWWoowwwwooWWo.',
    '.oWWo.owwo.oWWo.',
    '..oo.oooooo.oo..',
    '.oooowwwwwwoooo.',
    'oWWWowwwwwwoWWWo',
    'oWWWowwrrwwoWWWo',
    'oWWWowwrrwwoWWWo',
    'oWWWowwwwwwoWWWo',
    'oooooooooooooooo',
    '................',
    '................',
  ],
  // Mundos — portal/orbe
  worlds: [
    '................',
    '.....oooooo.....',
    '...ookRRRRkoo...',
    '..okRrrrrrrRko..',
    '..oRrrwwwwrrRo..',
    '.okrrwooooywrko.',
    '.oRrwoRRRRowrRo.',
    '.oRrwoRrrRowrRo.',
    '.oRrwoRrrRowrRo.',
    '.oRrwoRRRRowrRo.',
    '.okrrwooooywrko.',
    '..oRrrwwwwrrRo..',
    '..okRrrrrrrRko..',
    '...ookRRRRkoo...',
    '.....oooooo.....',
    '................',
  ],
  // Configurações — engrenagem
  settings: [
    '................',
    '.......oo.......',
    '...oo.owwo.oo...',
    '..owwoowwoowwo..',
    '..owwwwwwwwwwo..',
    '...owwwooowwo...',
    '.ooowwoRRowwooo.',
    '.owwwwoRrowwwwo.',
    '.owwwwoRroowwwo.',
    '.ooowwooooowooo.',
    '...owwwwwwwwo...',
    '..owwwwwwwwwwo..',
    '..owwoowwoowwo..',
    '...oo.owwo.oo...',
    '.......oo.......',
    '................',
  ],
  // Fonte termal (título da área)
  onsen: [
    '................',
    '...r...r...r....',
    '..r...r...r.....',
    '...r...r...r....',
    '....r...r...r...',
    '...r...r...r....',
    '..r...r...r.....',
    '................',
    '.oo.........oo..',
    '.oRo.......oRo..',
    '..oRooooooRo....',
    '...oRRRRRRo.....',
    '....oooooo......',
    '................',
    '................',
    '................',
  ],
  // Espadas cruzadas (combate)
  swords: [
    '................',
    '.oo..........oo.',
    '.oso........oso.',
    '..oso......oso..',
    '...oso....oso...',
    '....oso..oso....',
    '.....osoososo...',
    '......ossso.....',
    '......ossso.....',
    '.....osoooso....',
    '....oyoo..ooyo..',
    '...oyo......oyo.',
    '..oRo........oRo',
    '..oo..........oo',
    '................',
    '................',
  ],
  coin: [
    '................',
    '................',
    '.....oooooo.....',
    '....oYYYYYYo....',
    '...oYYyyyyYYo...',
    '...oYyYYYYyyo...',
    '...oYyYyyYyyo...',
    '...oYyYyyYyyo...',
    '...oYyYYYYyyo...',
    '...oYYyyyyyyo...',
    '....oyyyyyyo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
  ],
  soul: [
    '................',
    '.......o........',
    '......oro.......',
    '.....orRro......',
    '.....orRro..o...',
    '....orRwRro.ro..',
    '...orRwwwRrorRo.',
    '..orRwwwwwRrRro.',
    '..orRwwowowRRro.',
    '.orRwwwowowwRro.',
    '.orRwwwwwwwwRro.',
    '.orRRwwwwwwRRro.',
    '..orRRwwwwRRro..',
    '...orrRRRRrro...',
    '....oorrrroo....',
    '......oooo......',
  ],
  lock: [
    '................',
    '................',
    '.....oooooo.....',
    '....osssssso....',
    '....oso..oso....',
    '....oso..oso....',
    '...oooooooooo...',
    '...oyyyyyyyyo...',
    '...oyYYooYYyo...',
    '...oyYYooYYyo...',
    '...oyYYYoYYyo...',
    '...oyyyyyyyyo...',
    '...oooooooooo...',
    '................',
    '................',
    '................',
  ],
  home: [
    '................',
    '.......oo.......',
    '......oRRo......',
    '.....oRrrRo.....',
    '....oRrrrrRo....',
    '...oRrrrrrrRo...',
    '..ooooooooooo...',
    '...owwwwwwwo....',
    '...owwoowwwo....',
    '...owwobowwo....',
    '...owwobowwo....',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
  ],
  close: [
    '................',
    '................',
    '..oo........oo..',
    '..owo......owo..',
    '...owo....owo...',
    '....owo..owo....',
    '.....owoowo.....',
    '......owwo......',
    '......owwo......',
    '.....owoowo.....',
    '....owo..owo....',
    '...owo....owo...',
    '..owo......owo..',
    '..oo........oo..',
    '................',
    '................',
  ],
  heart: [
    '................',
    '................',
    '..ooo....ooo....',
    '.orrRo..orrRo...',
    'orwrrRoorrrrRo..',
    'orwrrrRRrrrrRo..',
    'orrrrrrrrrrrRo..',
    '.orrrrrrrrrRo...',
    '..orrrrrrrRo....',
    '...orrrrrRo.....',
    '....orrrRo......',
    '.....orRo.......',
    '......oo........',
    '................',
    '................',
    '................',
  ],
};

export function uiIcons(): Sprite[] {
  return Object.entries(ICONS).map(([name, rows]) => {
    const c = new Canvas(16, 16);
    c.grid(rows, 0, 0, PAL);
    return { name: `icon_${name}`, c, ax: 0, ay: 0 };
  });
}

// dígitos 4x6 com contorno, para números de dano
const DIGITS: Record<string, string[]> = {
  '0': ['.ww.', 'w..w', 'w..w', 'w..w', 'w..w', '.ww.'],
  '1': ['.w..', 'ww..', '.w..', '.w..', '.w..', 'www.'],
  '2': ['.ww.', 'w..w', '...w', '..w.', '.w..', 'wwww'],
  '3': ['www.', '...w', '.ww.', '...w', '...w', 'www.'],
  '4': ['w..w', 'w..w', 'wwww', '...w', '...w', '...w'],
  '5': ['wwww', 'w...', 'www.', '...w', '...w', 'www.'],
  '6': ['.ww.', 'w...', 'www.', 'w..w', 'w..w', '.ww.'],
  '7': ['wwww', '...w', '..w.', '..w.', '.w..', '.w..'],
  '8': ['.ww.', 'w..w', '.ww.', 'w..w', 'w..w', '.ww.'],
  '9': ['.ww.', 'w..w', 'w..w', '.www', '...w', '.ww.'],
  '+': ['....', '.w..', 'www.', '.w..', '....', '....'],
  '!': ['.w..', '.w..', '.w..', '.w..', '....', '.w..'],
};

export function digits(): Sprite[] {
  const out: Sprite[] = [];
  const variants: [string, RGBA][] = [['w', P.white0], ['r', P.crimson4], ['g', hexg()], ['y', P.gold0]];
  for (const [v, col] of variants)
    for (const [ch, rows] of Object.entries(DIGITS)) {
      const c = new Canvas(6, 8);
      c.grid(rows, 1, 1, { w: col, '.': null });
      c.outline(P.ink, true);
      const key = ch === '+' ? 'plus' : ch === '!' ? 'bang' : ch;
      out.push({ name: `digit_${v}_${key}`, c, ax: 0, ay: 0 });
    }
  return out;
}

function hexg(): RGBA {
  return [140, 232, 120, 255];
}

/** Projéteis e efeitos de combate. */
export function combatFx(): Sprite[] {
  const out: Sprite[] = [];
  // flecha
  const arrow = new Canvas(14, 5);
  arrow.line(1, 2, 10, 2, P.bark0);
  arrow.set(11, 2, P.silver0); arrow.set(12, 2, P.silver0); arrow.set(11, 1, P.silver1); arrow.set(11, 3, P.silver1);
  arrow.set(1, 1, P.crimson3); arrow.set(2, 1, P.crimson3); arrow.set(1, 3, P.crimson3); arrow.set(2, 3, P.crimson3);
  arrow.outline(P.ink);
  out.push({ name: 'fx_arrow', c: arrow, ax: 7, ay: 2 });
  // bola de fogo (3 quadros)
  for (let f = 0; f < 3; f++) {
    const c = new Canvas(16, 12);
    for (let i = 0; i < 5; i++) c.disc(5 - i * 1.2, 6 + Math.sin(f * 2 + i) * 1, 3 - i * 0.5, i < 2 ? P.ember1 : P.ember2);
    c.disc(10, 6, 4, P.ember1);
    c.disc(10.5, 5.5, 2.4, P.ember0);
    c.disc(11, 5, 1, P.glow0);
    out.push({ name: `fx_fireball_${f}`, c, ax: 10, ay: 6 });
  }
  // orbe sagrado (healer ofensivo)
  for (let f = 0; f < 3; f++) {
    const c = new Canvas(12, 12);
    c.disc(6, 6, 4, [255, 230, 150, 160]);
    c.disc(6, 6, 2.5, P.gold0);
    c.disc(6, 6, 1, P.white0);
    for (let k = 0; k < 4; k++) { const a = (k * 90 + f * 30) * Math.PI / 180; c.set(6 + Math.cos(a) * 5, 6 + Math.sin(a) * 5, P.white0); }
    out.push({ name: `fx_holy_${f}`, c, ax: 6, ay: 6 });
  }
  // impacto (4 quadros)
  for (let f = 0; f < 4; f++) {
    const c = new Canvas(16, 16);
    const r = 2 + f * 2;
    for (let a = 0; a < 360; a += 30) {
      const x = 8 + Math.cos(a * Math.PI / 180) * r, y = 8 + Math.sin(a * Math.PI / 180) * r;
      c.set(x, y, f < 2 ? P.white0 : P.crimson4);
      if (f < 2) c.set(8 + Math.cos(a * Math.PI / 180) * (r - 1), 8 + Math.sin(a * Math.PI / 180) * (r - 1), P.crimson3);
    }
    if (f === 0) c.disc(8, 8, 2, P.white0);
    out.push({ name: `fx_hit_${f}`, c, ax: 8, ay: 8 });
  }
  // brilho de cura (4 quadros)
  for (let f = 0; f < 4; f++) {
    const c = new Canvas(16, 20);
    for (let k = 0; k < 5; k++) {
      const x = 2 + ((k * 5 + f) % 12), y = 18 - ((k * 7 + f * 4) % 16);
      c.set(x, y, P.gold0); c.set(x, y - 1, P.white0); c.set(x - 1, y, [255, 240, 180, 150]); c.set(x + 1, y, [255, 240, 180, 150]);
    }
    out.push({ name: `fx_heal_${f}`, c, ax: 8, ay: 19 });
  }
  // sombra elíptica dos personagens
  const sh = new Canvas(24, 5);
  sh.ellipse(12, 2, 10, 1.6, [20, 12, 16, 90]);
  out.push({ name: 'fx_shadow', c: sh, ax: 12, ay: 2 });
  // "Z" de sono
  const z = new Canvas(6, 6);
  z.grid(['wwww', '..w.', '.w..', 'wwww'], 1, 1, { w: P.white0, '.': null });
  z.outline(P.ink3);
  out.push({ name: 'fx_z', c: z, ax: 3, ay: 3 });
  return out;
}
