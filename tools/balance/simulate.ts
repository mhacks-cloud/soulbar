// Simulação de balanceamento da Fase 3 (v0.0.3).
//
//   npm run balance            → imprime a tabela e grava docs/balance/phase3-results.json
//   npm run balance -- --quick → 10 min por execução (para conferência rápida)
//
// Cada arquétipo é um personagem montado do zero até o nível alvo, com o mesmo
// equipamento comum de nível, as mesmas maestrias e a mesma proficiência; só
// mudam os talentos, a árvore da classe, os aprimoramentos e a arma do estilo.
// O combate é o mesmo da jogo (passo fixo de 50 ms, Rng com semente); nada aqui
// altera regras. As linhas "base" são a mesma classe sem nenhum investimento da
// Fase 3, para medir quanto as novas progressões somam.
import { mkdirSync, writeFileSync } from 'node:fs';
import { GameSession } from '../../src/game/session';
import { chooseClass, migrate, newGame, type GameState } from '../../src/game/state/state';
import { gainXp, masteryLevel, xpToNext } from '../../src/game/progression/leveling';
import { CLASS_TREE, CLASSES, SKILLS, STAGES, TALENTS } from '../../src/game/data';
import { canAllocate, pathTo } from '../../src/game/progression/talents';
import { canAllocateNode } from '../../src/game/progression/classTree';
import { canUpgrade } from '../../src/game/progression/skills';
import { makeItem } from '../../src/game/loot';
import { heroSkillView } from '../../src/game/combat/factory';
import { Rng } from '../../src/game/core/rng';
import type { AttributeKey, ClassId, SlotId } from '../../src/game/types';

const QUICK = process.argv.includes('--quick');
const MINUTES = QUICK ? 10 : 30;
const SEEDS = [11, 22, 33];
const LEVELS: { level: number; stage: string }[] = [
  { level: 15, stage: '1.4' },
  { level: 30, stage: '1.9' },
  // pressão: o mesmo nível 30 no estágio mais difícil (nível 31, dificuldade 7)
  { level: 30, stage: '2.0' },
  // sobrevivência: cópia do 2.0 com dificuldade 10, que nenhum personagem do nível 30 enfrentaria de propósito
  { level: 30, stage: 'sim.pressao' },
];

interface Archetype {
  id: string;
  name: string;
  classId: ClassId;
  /** Arma do estilo (base de item) e mão secundária, se houver. */
  weapon: string;
  offHand?: string;
  /** Proporção de atributos (repetida até gastar os pontos). */
  attrs: AttributeKey[];
  /** Talentos principais/intermediários na ordem de prioridade; o resto vai para menores das categorias. */
  talents: string[];
  categories: string[];
  /** Ramificações da árvore da classe, na ordem. */
  specs: string[];
  /** Habilidades e caminhos de aprimoramento (a, b ou c), na ordem. */
  upgrades: [skill: string, path: string][];
}

const ARCHETYPES: Archetype[] = [
  {
    id: 'warrior_def', name: 'Guerreiro defensivo', classId: 'warrior', weapon: 'rusted_blade', offHand: 'cracked_buckler',
    attrs: ['vit', 'vit', 'str'], talents: ['def_1_10', 'def_2_10', 'uti_2_8'], categories: ['defense', 'utility'],
    specs: ['knight', 'colossus'], upgrades: [['w_guard', 'a'], ['w_cleave', 'b'], ['w_taunt', 'a'], ['w_reprisal', 'a']],
  },
  {
    id: 'warrior_off', name: 'Guerreiro ofensivo', classId: 'warrior', weapon: 'gravestone_hammer',
    attrs: ['str', 'str', 'vit'], talents: ['phy_2_8', 'phy_1_9', 'phy_0_9'], categories: ['physical', 'defense'],
    specs: ['colossus', 'berserker'], upgrades: [['w_crush', 'a'], ['w_cleave', 'a'], ['w_heavy', 'a'], ['w_warcry', 'a']],
  },
  {
    id: 'mage_elem', name: 'Mago elemental', classId: 'mage', weapon: 'ash_staff', offHand: 'ossuary_tome',
    attrs: ['int', 'int', 'wis'], talents: ['mag_1_9', 'mag_2_8', 'uti_0_9'], categories: ['magical', 'utility'],
    specs: ['pyromancer', 'elementalist', 'cryomancer'], upgrades: [['m_fireball', 'a'], ['m_meteor', 'a'], ['m_frostnova', 'a'], ['m_storm', 'a']],
  },
  {
    id: 'mage_arc', name: 'Mago arcano', classId: 'mage', weapon: 'obsidian_rod', offHand: 'ossuary_tome',
    attrs: ['int', 'wis', 'int'], talents: ['mag_0_9', 'uti_0_9', 'def_0_11'], categories: ['magical', 'utility'],
    specs: ['arcanist'], upgrades: [['m_arcanebolt', 'a'], ['m_manashield', 'a'], ['m_fireball', 'b'], ['m_storm', 'b']],
  },
  {
    id: 'archer_crit', name: 'Arqueiro crítico', classId: 'archer', weapon: 'blackthorn_bow', offHand: 'bone_quiver',
    attrs: ['dex', 'dex', 'vit'], talents: ['phy_2_8', 'phy_1_9', 'uti_1_9'], categories: ['physical', 'utility'],
    specs: ['marksman', 'tracker'], upgrades: [['a_precision', 'a'], ['a_piercing', 'a'], ['a_mark', 'a'], ['a_multishot', 'b']],
  },
  {
    id: 'archer_aoe', name: 'Arqueiro de área', classId: 'archer', weapon: 'bone_bow', offHand: 'bone_quiver',
    attrs: ['dex', 'vit', 'dex'], talents: ['mag_2_8', 'uti_1_9', 'phy_1_9'], categories: ['physical', 'utility'],
    specs: ['ranger', 'hunter'], upgrades: [['a_multishot', 'a'], ['a_rain', 'a'], ['a_trap', 'a'], ['a_firearrow', 'a']],
  },
  {
    id: 'healer_off', name: 'Healer ofensivo', classId: 'healer', weapon: 'silver_staff', offHand: 'ossuary_tome',
    attrs: ['int', 'wis', 'vit'], talents: ['sup_2_7', 'mag_1_9', 'mag_0_9'], categories: ['magical', 'support'],
    specs: ['inquisitor', 'exorcist'], upgrades: [['h_smite', 'a'], ['h_judgment', 'a'], ['h_bolt', 'a'], ['h_heal', 'a']],
  },
  {
    id: 'healer_def', name: 'Healer defensivo', classId: 'healer', weapon: 'silver_staff', offHand: 'ossuary_tome',
    attrs: ['wis', 'vit', 'int'], talents: ['sup_0_7', 'sup_1_7', 'def_2_10'], categories: ['support', 'defense'],
    specs: ['priest', 'divine_guardian'], upgrades: [['h_heal', 'a'], ['h_barrier', 'a'], ['h_renew', 'a'], ['h_smite', 'a']],
  },
];

const ARMOR: [string, SlotId][] = [
  ['pilgrim_hood', 'head'], ['ashen_mail', 'chest'], ['grave_gloves', 'hands'], ['pilgrim_leggings', 'legs'],
  ['wanderer_boots', 'feet'], ['soul_ring', 'ring1'], ['silver_ring', 'ring2'], ['crimson_charm', 'neck'], ['ember_relic', 'artifact'],
];

function xpForMastery(level: number) {
  let lo = 0, hi = 1e8;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (masteryLevel(mid).level >= level) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** Personagem no nível alvo, com equipamento comum, maestrias e proficiência iguais para todos. */
function buildCharacter(a: Archetype, level: number, invest: boolean, parts = PARTS_ALL): GameSession {
  let s: GameState = chooseClass(newGame(1_000_000), a.classId);
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNext(l);
  gainXp(s.character, xp);
  s.world.unlocked = Object.keys(STAGES);
  s = migrate(JSON.parse(JSON.stringify(s)));
  const c = s.character;
  // progressões que vêm do uso: iguais para todos os arquétipos do mesmo nível
  c.classProficiency = xpForMastery(Math.round(level / 3));
  const weaponLevel = Math.round(level / 2);
  for (const w of CLASSES[a.classId].weapons) c.weaponMastery[w] = xpForMastery(weaponLevel);
  for (const p of Object.values(c.skills)) p.masteryXp = xpForMastery(Math.round(level / 3));
  // atributos
  for (let i = 0; c.attrPoints > 0; i++) {
    c.attributes[a.attrs[i % a.attrs.length]]++;
    c.attrPoints--;
  }
  const session = new GameSession(s);
  const rng = new Rng(level * 97);
  const gear: [string, SlotId][] = [[a.weapon, 'mainHand'], ...(a.offHand ? [[a.offHand, 'offHand'] as [string, SlotId]] : []), ...ARMOR];
  for (const [base, slot] of gear) {
    const item = makeItem(base, 'common', level, rng);
    session.addItem(item, false);
    session.equip(item.uid, slot);
  }
  if (invest) investAll(session, a, parts);
  return session;
}

type Parts = { talents: boolean; tree: boolean; upgrades: boolean };
const PARTS_ALL: Parts = { talents: true, tree: true, upgrades: true };

function investAll(session: GameSession, a: Archetype, parts: Parts) {
  const c = session.state.character;
  if (!parts.tree) c.classTree = {};
  // talentos: caminho até cada alvo, depois menores das categorias do arquétipo
  for (const target of parts.talents ? a.talents : []) {
    for (const step of pathTo(c.talents, target)) if (!(c.talents[step] ?? 0)) session.allocateTalent(step);
    while (session.allocateTalent(target)) { /* sobe até o máximo */ }
  }
  for (let guard = 0; parts.talents && c.talentPoints > 0 && guard < 400; guard++) {
    const next = TALENTS
      .filter((t) => a.categories.includes(t.category) && canAllocate(c.talents, t.id, c.talentPoints, c.level).ok)
      .sort((x, y) => x.cost - y.cost || (x.size === 'minor' ? 0 : 1) - (y.size === 'minor' ? 0 : 1))[0];
    if (!next || !session.allocateTalent(next.id)) break;
  }
  // pontos de habilidade: metade na árvore da classe, metade nos aprimoramentos
  const treeBudget = Math.ceil(c.skillPoints / 2);
  const startPoints = c.skillPoints;
  for (const spec of parts.tree ? a.specs : []) {
    for (const node of CLASS_TREE.filter((n) => n.classId === a.classId && n.spec === spec).sort((x, y) => x.tier - y.tier)) {
      while (startPoints - c.skillPoints < treeBudget && canAllocateNode(c.classTree, a.classId, node.id, c.skillPoints, c.classProficiency).ok) {
        session.allocateClassNode(node.id);
      }
    }
  }
  for (const [skill, path] of parts.upgrades ? a.upgrades : []) {
    const prog = c.skills[skill];
    if (!prog) continue;
    for (const u of SKILLS[skill].upgrades.filter((x) => x.path === path).sort((x, y) => (x.tier ?? 1) - (y.tier ?? 1))) {
      while (canUpgrade(SKILLS[skill], prog, u.id, c.skillPoints).ok) session.upgradeSkill(skill, u.id);
    }
  }
}

interface Result {
  archetype: string; name: string; level: number; stage: string; invest: boolean; seed: number;
  dps: number; bossDps: number; taken: number; healing: number; manaStarved: number; deaths: number; bossDeaths: number;
  bossKills: number; bossSeconds: number | null; xpPerHour: number; goldPerHour: number; killsPerHour: number;
  bySource: Record<string, number>;
  maxShieldFrac: number; minCooldown: number; minMpCost: number; crit: number; cdr: number; dodge: number; block: number;
}

function totalXp(s: GameState) {
  let xp = s.character.xp;
  for (let l = 1; l < s.character.level; l++) xp += xpToNext(l);
  return xp;
}

function run(a: Archetype, level: number, stage: string, invest: boolean, seed: number, parts = PARTS_ALL): Result {
  Date.now = () => seed * 1000;
  const session = buildCharacter(a, level, invest, parts);
  session.setHuntMode('farm');
  session.startHunt(stage, false);
  const hunt = session.hunt!;
  const st = session.state;
  const xp0 = totalXp(st), gold0 = st.character.gold, deaths0 = st.stats.deaths, kills0 = st.stats.kills;
  const bySource: Record<string, number> = {};
  const lastHp = new Map<number, number>();
  let bossDealt = 0, bossTime = 0;
  let dealt = 0, taken = 0, healing = 0, combat = 0, starved = 0, maxShield = 0;
  let bossStart: number | null = null, bossDeaths = 0;
  const bossTimes: number[] = [];
  let t = 0;
  let current = 'basic';
  hunt.simEvents.on((e) => {
    const hero = hunt.hero;
    if (e.type === 'action' && e.id === hero.id) current = e.skill ?? 'basic';
    if (e.type === 'damage') {
      if (e.src === hero.id && e.id !== hero.id) {
        // dano efetivo: o excesso sobre a vida restante do alvo não conta
        const target = hunt.sim.units.find((u) => u.id === e.id);
        const effective = target && target.hp <= 0 ? Math.min(e.amount, lastHp.get(e.id) ?? e.amount) : e.amount;
        if (target) lastHp.set(e.id, target.hp);
        dealt += effective;
        if (target?.isBoss) bossDealt += effective;
        const key = e.dot ? 'contínuo' : current;
        bySource[key] = (bySource[key] ?? 0) + effective;
      }
      else if (e.id === hero.id) taken += e.amount;
    } else if (e.type === 'heal' && e.id === hero.id) healing += e.amount;
  });
  hunt.events.on((e) => {
    if (e.type === 'bossSpawned') bossStart = t;
    if (e.type === 'kill' && e.boss && bossStart !== null) { bossTimes.push(t - bossStart); bossStart = null; }
    if (e.type === 'heroDied') { if (bossStart !== null) bossDeaths++; bossStart = null; }
  });
  const steps = MINUTES * 60 * 20;
  let minCd = Infinity, minMp = Infinity;
  for (let i = 0; i < steps; i++) {
    session.step(0.05);
    t += 0.05;
    const hero = hunt.hero;
    if (hero.state === 'dead') continue;
    const enemies = hunt.sim.units.some((u) => u.side !== 'hero' && u.state !== 'dead' && !u.removed);
    for (const u of hunt.sim.units) if (u.side !== 'hero') lastHp.set(u.id, u.hp);
    if (hunt.sim.units.some((u) => u.isBoss && u.state !== 'dead' && !u.removed)) bossTime += 0.05;
    if (enemies) {
      combat += 0.05;
      const usable = hero.skills.filter((s) => s.kind === 'damage' || s.kind === 'heal');
      const cheapest = Math.min(...usable.map((s) => s.mpCost));
      if (usable.length && hero.mp < cheapest) starved += 0.05;
    }
    const shield = hero.buffs.filter((b) => b.kind === 'shield').reduce((sum, b) => sum + (b.value ?? 0), 0);
    maxShield = Math.max(maxShield, shield / hero.stats.maxHp);
    if (i % 200 === 0) for (const s of hero.skills) { minCd = Math.min(minCd, s.cooldown); minMp = Math.min(minMp, s.mpCost); }
  }
  const hours = MINUTES / 60;
  const h = hunt.hero.stats;
  return {
    archetype: a.id, name: a.name, level, stage, invest, seed,
    dps: dealt / Math.max(1, combat), bossDps: bossDealt / Math.max(1, bossTime), taken: taken / Math.max(1, combat), healing: healing / Math.max(1, combat),
    manaStarved: starved / Math.max(1, combat), deaths: st.stats.deaths - deaths0, bossDeaths,
    bossKills: bossTimes.length, bossSeconds: bossTimes.length ? bossTimes.reduce((x, y) => x + y, 0) / bossTimes.length : null,
    xpPerHour: (totalXp(st) - xp0) / hours, goldPerHour: (st.character.gold - gold0) / hours, killsPerHour: (st.stats.kills - kills0) / hours,
    bySource: Object.fromEntries(Object.entries(bySource).map(([k, v]) => [k, Math.round(v / Math.max(1, combat))])),
    maxShieldFrac: maxShield, minCooldown: minCd, minMpCost: minMp, crit: h.crit, cdr: h.cdr, dodge: h.dodge, block: h.block,
  };
}

// Só os estágios 1.0 tem cenário pronto; a simulação usa os dados de combate
// dos demais (nível, dificuldade e ondas), sem desenhar nada.
STAGES['sim.pressao'] = { ...STAGES['2.0'], id: 'sim.pressao', name: 'Pressão (simulação)', level: 36, difficulty: 10 };
for (const { stage } of LEVELS) STAGES[stage].available = true;

if (process.argv.includes('--detail')) {
  const lv = Number(process.argv[process.argv.indexOf('--detail') + 1]) || 30;
  for (const a of ARCHETYPES) for (const invest of [false, true]) {
    const session = buildCharacter(a, lv, invest);
    const b = session.heroBuild()!;
    const s = b.stats;
    const bonus = Object.entries(b.bonus).filter(([, v]) => v).map(([k, v]) => `${k}=${+v.toFixed(3)}`).join(' ');
    console.log(`\n${a.name}${invest ? '' : ' (base)'} — ${b.spec?.spec.name ?? '-'} arma ${b.weapon}`);
    console.log(`  atk ${s.atk.toFixed(0)} matk ${s.matk.toFixed(0)} hp ${s.maxHp.toFixed(0)} mp ${s.maxMp.toFixed(0)} mpRegen ${s.mpRegen.toFixed(1)} crit ${s.crit.toFixed(2)} cd ${s.critDmg.toFixed(2)} haste ${s.haste.toFixed(2)} cdr ${s.cdr.toFixed(2)} def ${s.def.toFixed(0)}`);
    console.log(`  ${bonus}`);
    if (invest) {
      const c = session.state.character;
      console.log(`  talentos ${Object.entries(c.talents).map(([id, r]) => `${TALENTS.find((t) => t.id === id)?.name}:${r}`).join(", ")}`);
      console.log(`  árvore ${JSON.stringify(c.classTree)}`);
      for (const id of Object.keys(c.skills)) {
        const k = heroSkillView(session.state, id, undefined, b);
        const ups = Object.entries(c.skills[id].upgrades).map(([u, r]) => `${u}:${r}`).join(',');
        console.log(`  ${id.padEnd(13)} pow ${k.power.toFixed(2)} cd ${k.cooldown.toFixed(1)} mp ${k.mpCost.toFixed(1)} aoe ${k.aoe ?? 0} tgt ${k.maxTargets ?? 1} dot ${k.dot ?? 0} chain ${k.chain ?? 0} extra ${k.extraHit ?? 0} ${ups}`);
      }
    }
  }
  process.exit(0);
}

if (process.argv.includes('--mundo')) {
  // Mundo do Caos (Fase 4): cada estágio no nível recomendado e com +3 níveis,
  // base de cada classe e os oito arquétipos investidos
  const seeds = [11, 22];
  const chaos = ['1.0', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9'];
  const rows: string[] = ['| Estágio | Nível | Build | Quedas/h | no chefe | Chefes/h | Tempo do chefe (s) | Abates/h | XP/h |', '|---|---|---|---|---|---|---|---|---|'];
  for (const sid of chaos) {
    STAGES[sid].available = true;
    for (const plus of [0, 3]) {
      const level = STAGES[sid].level + plus;
      const builds: [Archetype, boolean, string][] = [];
      const seen = new Set<string>();
      for (const a of ARCHETYPES) { if (!seen.has(a.classId)) { seen.add(a.classId); builds.push([a, false, `${CLASSES[a.classId].name} (base)`]); } }
      for (const a of ARCHETYPES) builds.push([a, true, a.name]);
      for (const [a, invest, label] of builds) {
        const rs = seeds.map((seed) => run(a, level, sid, invest, seed));
        const avg = (f: (r: Result) => number) => rs.reduce((x, r) => x + f(r), 0) / rs.length;
        const boss = rs.filter((r) => r.bossSeconds !== null);
        const line = `| ${sid} | ${level} | ${label} | ${(avg((r) => r.deaths) * 60 / MINUTES).toFixed(1)} | ${(avg((r) => r.bossDeaths) * 60 / MINUTES).toFixed(1)} | ${(avg((r) => r.bossKills) * 60 / MINUTES).toFixed(1)} | ${boss.length ? (boss.reduce((x, r) => x + r.bossSeconds!, 0) / boss.length).toFixed(1) : '-'} | ${avg((r) => r.killsPerHour).toFixed(0)} | ${avg((r) => r.xpPerHour).toFixed(0)} |`;
        rows.push(line);
        console.log(line);
      }
    }
  }
  if (process.argv.includes('--escrever')) writeFileSync('docs/balance/world1-table.md', `# Mundo do Caos 1.0–1.9: simulação por estágio\n\nGerado por \`npx tsx tools/balance/simulate.ts --mundo --escrever\` (${MINUTES} min por rodada, sementes ${seeds.join(' e ')}). Personagens com equipamento comum do nível, como no restante do relatório.\n\n${rows.join('\n')}\n`);
  process.exit(0);
}

if (process.argv.includes('--rastro')) {
  // linha do tempo de uma caçada: posição, estado e alvo, para depurar o ritmo
  const id = process.argv[process.argv.indexOf('--rastro') + 1] ?? 'warrior_off';
  const stage = process.argv[process.argv.indexOf('--rastro') + 2] ?? '1.9';
  const secs = Number(process.argv[process.argv.indexOf('--rastro') + 3] ?? 40);
  const a = ARCHETYPES.find((x) => x.id === id)!;
  Date.now = () => 7_000_000;
  const session = buildCharacter(a, 30, true);
  session.setHuntMode('farm');
  session.startHunt(stage, false);
  const hunt = session.hunt!;
  const uses: Record<string, number> = {};
  hunt.simEvents.on((e) => { if (e.type === 'skillUse') uses[e.skill] = (uses[e.skill] ?? 0) + 1; });
  hunt.events.on((e) => { if (e.type !== 'kill') console.log(`${hunt.time.toFixed(2)} evento ${e.type}`); });
  for (let i = 0; i < secs * 20; i++) {
    session.step(0.05);
    if (i % 10 === 0) {
      const h = hunt.hero;
      const foes = hunt.sim.units.filter((u) => u.side === 'enemy' && u.state !== 'dead').map((u) => `${u.monsterId}@${u.x.toFixed(0)}:${u.state}`).join(' ');
      console.log(`${hunt.time.toFixed(1)} herói x=${h.x.toFixed(0)} ${h.state} mp=${h.mp.toFixed(0)} marcha=${hunt.marching} d=${hunt.distance.toFixed(0)} | ${foes}`);
    }
  }
  console.log('habilidades usadas', JSON.stringify(uses));
  process.exit(0);
}

if (process.argv.includes('--estabilidade')) {
  // 8 h simuladas por arquétipo investido: nada de NaN, vida e mana dentro dos limites,
  // número de unidades limitado e memória do processo estável
  const hours = Number(process.argv[process.argv.indexOf('--estabilidade') + 1]) || 8;
  for (const a of ARCHETYPES) {
    Date.now = () => 7_000_000;
    const session = buildCharacter(a, 30, true);
    session.setHuntMode('farm');
    session.startHunt('1.9', false);
    const hunt = session.hunt!;
    let bad = 0, maxUnits = 0;
    const heap0 = process.memoryUsage().heapUsed;
    const t0 = performance.now();
    for (let i = 0; i < hours * 3600 * 20; i++) {
      session.step(0.05);
      if (i % 100 === 0) {
        const h = hunt.hero;
        maxUnits = Math.max(maxUnits, hunt.sim.units.length);
        if (![h.hp, h.mp, h.stats.maxHp, h.stats.atk, h.stats.matk].every(Number.isFinite) || h.hp > h.stats.maxHp + 1e-6 || h.mp > h.stats.maxMp + 1e-6 || h.hp < 0 || h.mp < 0) bad++;
      }
    }
    const st = session.state;
    console.log(`${a.name.padEnd(20)} ${hours} h: abates ${st.stats.kills}, nível ${st.character.level}, quedas ${st.stats.deaths}, leituras inválidas ${bad}, unidades máx ${maxUnits}, heap ${((process.memoryUsage().heapUsed - heap0) / 1e6).toFixed(1)} MB, ${((performance.now() - t0) / 1000).toFixed(1)} s, ouro finito ${Number.isFinite(st.character.gold)}`);
  }
  process.exit(0);
}

if (process.argv.includes('--ablate')) {
  const a = ARCHETYPES.find((x) => x.id === process.argv[process.argv.indexOf('--ablate') + 1])!;
  const variants: [string, boolean, Parts][] = [
    ['base', false, PARTS_ALL], ['só talentos', true, { talents: true, tree: false, upgrades: false }],
    ['só árvore', true, { talents: false, tree: true, upgrades: false }], ['só aprimoramentos', true, { talents: false, tree: false, upgrades: true }],
    ['tudo', true, PARTS_ALL],
  ];
  for (const [label, invest, parts] of variants) {
    const rs = SEEDS.map((seed) => run(a, 30, '1.9', invest, seed, parts));
    console.log(label.padEnd(18), 'DPS', (rs.reduce((x, r) => x + r.dps, 0) / rs.length).toFixed(1), 'chefe', (rs.reduce((x, r) => x + r.bossDps, 0) / rs.length).toFixed(1), JSON.stringify(rs[0].bySource));
  }
  process.exit(0);
}

const results: Result[] = [];
const started = performance.now();
for (const { level, stage } of LEVELS) {
  const baseDone = new Set<string>();
  for (const a of ARCHETYPES) {
    if (!baseDone.has(a.classId)) {
      baseDone.add(a.classId);
      for (const seed of SEEDS) results.push({ ...run(a, level, stage, false, seed), archetype: `${a.classId}_base`, name: `${CLASSES[a.classId].name} (base)` });
    }
    for (const seed of SEEDS) results.push(run(a, level, stage, true, seed));
  }
}

const groups = new Map<string, Result[]>();
for (const r of results) {
  const k = `${r.level}|${r.stage}|${r.archetype}`;
  groups.set(k, [...(groups.get(k) ?? []), r]);
}
const avg = (rs: Result[], f: (r: Result) => number | null) => {
  const v = rs.map(f).filter((x): x is number => x !== null);
  return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null;
};
const fmt = (v: number | null, d = 1) => (v === null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
const lines: string[] = [];
for (const { level, stage } of LEVELS) {
  lines.push(`\n### Nível ${level} — estágio ${stage} (${MINUTES} min × ${SEEDS.length} sementes)\n`);
  lines.push('| Arquétipo | DPS efetivo | DPS no chefe | Dano recebido/s | Cura/s | Sem mana | Quedas/h | Chefe (s) | XP/h | Ouro/h | Abates/h |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [k, rs] of groups) {
    if (!k.startsWith(`${level}|${stage}|`)) continue;
    const per = 60 / MINUTES;
    lines.push(`| ${rs[0].name} | ${fmt(avg(rs, (r) => r.dps))} | ${fmt(avg(rs, (r) => r.bossDps))} | ${fmt(avg(rs, (r) => r.taken))} | ${fmt(avg(rs, (r) => r.healing))} | ${pct(avg(rs, (r) => r.manaStarved))} | ${fmt((avg(rs, (r) => r.deaths) ?? 0) * per)} | ${fmt(avg(rs, (r) => r.bossSeconds))} | ${fmt(avg(rs, (r) => r.xpPerHour), 0)} | ${fmt(avg(rs, (r) => r.goldPerHour), 0)} | ${fmt(avg(rs, (r) => r.killsPerHour), 0)} |`);
  }
}
lines.push('\n### Limites observados (todas as execuções)\n');
const invested = results.filter((r) => r.invest);
lines.push(`- Maior escudo acumulado: ${pct(Math.max(...invested.map((r) => r.maxShieldFrac)))} da vida máxima (teto 60%).`);
lines.push(`- Menor recarga de habilidade: ${fmt(Math.min(...invested.map((r) => r.minCooldown)), 2)} s; menor custo de mana: ${fmt(Math.min(...invested.map((r) => r.minMpCost)), 2)}.`);
lines.push(`- Maior crítico: ${pct(Math.max(...invested.map((r) => r.crit)))}; maior redução de recarga: ${pct(Math.max(...invested.map((r) => r.cdr)))}; maior esquiva: ${pct(Math.max(...invested.map((r) => r.dodge)))}; maior bloqueio: ${pct(Math.max(...invested.map((r) => r.block)))}.`);
const table = lines.join('\n');
console.log(table);
console.log(`\n${results.length} execuções em ${((performance.now() - started) / 1000).toFixed(1)} s`);
mkdirSync('docs/balance', { recursive: true });
writeFileSync('docs/balance/phase3-results.json', JSON.stringify({ minutes: MINUTES, seeds: SEEDS, levels: LEVELS, archetypes: ARCHETYPES, results }));
writeFileSync('docs/balance/phase3-table.md', `${table}\n`);
