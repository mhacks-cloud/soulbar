// Habilidades: lista com filtros e ícones, detalhes com números reais do
// combate, prévia animada, aprimoramentos (comparação atual × próximo),
// árvore da classe (especializações), maestrias e o combate automático.
import { useEffect, useState } from 'react';
import { CLASSES, SKILLS } from '@/game/data';
import { heroSkillView, heroStats, heroWeapon } from '@/game/combat/factory';
import { heroBuild } from '@/game/progression/build';
import { skillPointsTotal, spentTreePoints, spentUpgradePoints } from '@/game/progression/classTree';
import { masteryLevel } from '@/game/progression/leveling';
import { SKILL_MASTERY } from '@/game/progression/skills';
import { respecCost } from '@/game/progression/talents';
import type { GameSession } from '@/game/session';
import type { SkillDef, SkillEffect } from '@/game/types';
import { SpriteAnim, UiIcon } from '../sprites';
import { tip } from '../ui/overlay';
import { configuredSkills, MAX_BAR_SKILLS } from '../Hud';
import { ClassTreeTab, MasteryTab } from '../menus/ClassTreeTab';
import { SkillUpgrades } from '../menus/SkillUpgrades';
import { AutomationTab } from './AutomationTab';
import { usePanel } from './itemView';

export type SkillFilter = 'all' | 'learned' | 'locked' | 'offense' | 'defense' | 'support' | 'equipped';
export const SKILL_FILTERS: { id: SkillFilter; label: string }[] = [
  { id: 'all', label: 'Todas' }, { id: 'learned', label: 'Disponíveis' }, { id: 'locked', label: 'Bloqueadas' },
  { id: 'offense', label: 'Ofensivas' }, { id: 'defense', label: 'Defensivas' }, { id: 'support', label: 'Suporte' }, { id: 'equipped', label: 'Equipadas' },
];
/** Habilidades passivas não existem no jogo atual; a lista não inventa nenhuma. */
export function matchesSkillFilter(def: SkillDef, filter: SkillFilter, learned: boolean, equipped: boolean): boolean {
  switch (filter) {
    case 'learned': return learned;
    case 'locked': return !learned;
    case 'offense': return def.kind === 'damage';
    case 'defense': return def.kind === 'defend';
    case 'support': return def.kind === 'heal' || def.kind === 'buff';
    case 'equipped': return equipped;
    default: return true;
  }
}

const KIND = { heal: 'Suporte · cura', damage: 'Ofensiva', buff: 'Suporte · bônus', defend: 'Defensiva' };
const TARGET = { self: 'o próprio personagem', ally: 'um aliado', allies: 'os aliados', enemy: 'um inimigo', enemies: 'vários inimigos' };
const ELEMENT = { fire: 'fogo', frost: 'gelo', earth: 'terra', wind: 'vento', storm: 'tempestade', arcane: 'arcano', holy: 'sagrado' };
const SCALING = { atk: 'dano físico', matk: 'dano mágico', def: 'defesa física' };
const EFFECT: Record<SkillEffect['kind'], string> = {
  burn: 'Queimadura', bleed: 'Sangramento', regen: 'Regeneração', shield: 'Escudo', slow: 'Lentidão', freeze: 'Congelamento',
  stun: 'Atordoamento', mark: 'Marca', taunt: 'Provocação', attackUp: 'Bônus de ataque', evade: 'Esquiva', guard: 'Guarda',
  purify: 'Purificação', dash: 'Investida', retreat: 'Recuo', pierce: 'Perfuração', undeadBonus: 'Bônus contra mortos-vivos', trap: 'Armadilha', summon: 'Invocação',
};
export const WEAPON_NAME: Record<string, string> = {
  sword_shield: 'espada e escudo', dual_swords: 'espadas duplas', longsword: 'espada longa', spear: 'lança', halberd: 'alabarda',
  axe: 'machado', hammer: 'martelo', one_hand_sword: 'espada de uma mão', fire: 'foco de fogo', water_ice: 'foco de gelo',
  earth: 'foco de terra', air_storm: 'foco de tempestade', arcane: 'foco arcano', shortbow: 'arco curto', longbow: 'arco longo',
  crossbow: 'besta', mystic_bow: 'arco místico', holy_staff: 'cajado sagrado', censer: 'incensário', tome: 'tomo', nature_staff: 'cajado natural',
};
const n1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Total de pontos de aprimoramento de uma habilidade (3 caminhos x 3 degraus). */
export const upgradeCap = (def: SkillDef) => def.upgrades.reduce((t, u) => t + u.maxRank, 0);

function SkillDetail({ session, id, onUpgrades }: { session: GameSession; id: string; onUpgrades: () => void }) {
  const st = session.state;
  const c = st.character;
  const def = SKILLS[id];
  const prog = c.skills[id];
  const eff = heroSkillView(st, id, prog ?? { rank: 1, upgrades: {}, masteryXp: 0 });
  const stats = heroStats(st);
  const bonus = heroBuild(st).bonus;
  const m = masteryLevel(prog?.masteryXp ?? 0);
  const invested = prog ? Object.values(prog.upgrades).reduce((t, r) => t + r, 0) : 0;
  const active = configuredSkills(session);
  const barIndex = active.indexOf(id);
  const matchesWeapon = !def.weapons?.length || def.weapons.includes(heroWeapon(st));
  const amount = stats[eff.scaling] * eff.power;
  const effects = eff.effects ?? [];
  return (
    <div className="sb-skill-detail">
      <div className="sb-sd-head">
        <UiIcon name={`skill_${id}`} zoom={2} />
        <div className="sb-sd-title">
          <b>{def.name}</b>
          <span className="sb-muted">{KIND[def.kind]}{def.element ? ` · ${ELEMENT[def.element]}` : ''} · em {TARGET[def.target]}</span>
          <span>{prog ? <>Aprimoramentos <b>{invested}/{upgradeCap(def)}</b> · Maestria <b>{m.level}/{SKILL_MASTERY.max}</b></> : <span className="sb-down">Bloqueada até o nível {def.unlockLevel}</span>}</span>
        </div>
        <div className="sb-sd-anim" {...tip(() => 'Prévia com a animação do personagem')}>
          <SpriteAnim anim={`hero_${st.classId}_${def.anim}`} scale={1} box={44} />
        </div>
      </div>
      <p className="sb-copy">{def.description}</p>
      <div className="sb-sd-grid">
        {(def.kind === 'damage' || def.kind === 'heal') && (
          <><span>{def.kind === 'heal' ? 'Cura' : 'Dano'}</span><b {...tip(() => `Potência ${n1(eff.power)} × ${SCALING[eff.scaling]} (${n1(stats[eff.scaling])}), antes de defesa, críticos e bônus`)}>≈ {Math.round(amount)} <span className="sb-muted">({n1(eff.power)}× {SCALING[eff.scaling]})</span></b></>
        )}
        {def.kind !== 'damage' && def.kind !== 'heal' && <><span>Potência</span><b>{n1(eff.power)}× {SCALING[eff.scaling]}</b></>}
        <span>Alcance</span><b>{eff.range > 0 ? `${Math.round(eff.range)} px` : 'Pessoal'}{eff.aoe ? ` · área ${Math.round(eff.aoe)}` : ''}{eff.maxTargets ? ` · até ${eff.maxTargets} alvos` : ''}</b>
        <span>Custo de mana</span><b>{n1(eff.mpCost)} MP{bonus.manaCost ? <span className="sb-muted"> (−{Math.round(bonus.manaCost * 100)}%)</span> : null}</b>
        <span>Recarga</span><b>{n1(Math.max(0.25, eff.cooldown * (1 - stats.cdr)))} s{stats.cdr ? <span className="sb-muted"> (base {n1(eff.cooldown)} s)</span> : null}</b>
        <span>Efeitos</span>
        <b>{effects.length ? effects.map((e, i) => <span key={i}>{EFFECT[e.kind]}{'duration' in e && e.duration ? ` ${n1(e.duration * (1 + eff.effectDuration))} s` : ''}{i < effects.length - 1 ? ' · ' : ''}</span>) : '—'}</b>
        <span>Requisitos</span>
        <b className={matchesWeapon ? '' : 'sb-down'}>Nível {def.unlockLevel}{def.weapons?.length ? ` · ${def.weapons.map((w) => WEAPON_NAME[w] ?? w).join(', ')}` : ''}</b>
      </div>
      {prog && (
        <div className="sb-row sb-wrap sb-sd-actions">
          <label className="sb-toggle" {...tip(() => 'Habilidades ativas entram na barra e no combate automático')}>
            <input type="checkbox" checked={barIndex >= 0} onChange={(e) => session.setActiveSkills(e.target.checked ? [...active, id] : active.filter((x) => x !== id))} /> Equipada
          </label>
          {barIndex >= 0 && <span className="sb-muted">{barIndex < MAX_BAR_SKILLS ? `Barra ${barIndex + 1}/${MAX_BAR_SKILLS}` : 'Fora da barra (só automático)'}</span>}
          {barIndex >= MAX_BAR_SKILLS && <button className="sb-btn2" onClick={() => session.setActiveSkills([id, ...active.filter((x) => x !== id)])}>Pôr na barra</button>}
          <span className="sb-spacer" />
          <button className="sb-btn2 primary" onClick={onUpgrades}>Ramificações e melhorias</button>
        </div>
      )}
    </div>
  );
}

type Tab = 'skills' | 'upgrades' | 'auto' | 'tree' | 'mastery';

export function SkillsPanel({ session }: { session: GameSession }) {
  const panel = usePanel();
  const st = session.state;
  const c = st.character;
  const cls = CLASSES[st.classId!];
  const [sel, setSel] = useState(cls.skills.find((id) => c.skills[id]) ?? cls.skills[0]);
  const [tab, setTab] = useState<Tab>('skills');
  const [filter, setFilter] = useState<SkillFilter>('all');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    panel.setWide(tab !== 'skills');
    return () => panel.setWide(false);
  }, [tab, panel]);
  const spent = spentUpgradePoints(c.skills) + spentTreePoints(c.classTree);
  const cost = respecCost(spent, c.level);
  const active = configuredSkills(session);
  const list = cls.skills.filter((id) => matchesSkillFilter(SKILLS[id], filter, !!c.skills[id], active.includes(id)));

  const tabs: [Tab, string, string][] = [
    ['skills', 'Lista', 'Habilidades da classe: disponíveis, bloqueadas e equipadas'],
    ['upgrades', 'Melhorias', 'Ramificações e melhorias da habilidade escolhida'],
    ['auto', 'Automação', 'Combate automático: barra, prioridades, condições e presets'],
    ['tree', 'Classe', 'Árvore da classe e especializações (builds híbridas permitidas)'],
    ['mastery', 'Maestrias', 'Maestria de cada habilidade e proficiência da classe'],
  ];
  return (
    <div className="sb-skills2">
      <div className="sb-tabs2" role="tablist">
        {tabs.map(([id, label, hint]) => <button key={id} role="tab" aria-selected={tab === id} className={`sb-tab2 ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)} {...tip(() => hint)}>{label}</button>)}
        <span className="sb-spacer" />
        <span className="sb-muted sb-small" {...tip(() => `Pontos de habilidade: ${c.skillPoints} livres, ${spent} usados de ${skillPointsTotal(c.level)} (melhorias e árvore da classe)`)}>Pontos <b className="sb-gold">{c.skillPoints}</b></span>
        {confirm ? (
          <>
            <button className="sb-btn2 danger" onClick={() => { session.respecSkills(); setConfirm(false); }}>Devolver {spent} por {cost} ouro</button>
            <button className="sb-btn2" onClick={() => setConfirm(false)}>×</button>
          </>
        ) : (
          <button className="sb-btn2" disabled={session.mode !== 'rest' || spent === 0 || c.gold < cost} onClick={() => setConfirm(true)}
            {...tip(() => (session.mode === 'rest' ? `Redistribuir tudo por ${cost} de ouro` : 'Só na Área de Descanso'))}>Redistribuir</button>
        )}
      </div>
      {tab === 'auto' ? <AutomationTab session={session} /> : tab === 'tree' ? <ClassTreeTab session={session} /> : tab === 'mastery' ? <MasteryTab session={session} /> : (
        <div className="sb-skills-body">
          <div className="sb-skill-col">
            <select className="sb-input sb-field" aria-label="Filtrar habilidades" value={filter} onChange={(e) => setFilter(e.target.value as SkillFilter)}>
              {SKILL_FILTERS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
            <div className="sb-skill-list2" role="listbox" aria-label="Habilidades">
              {list.map((id) => {
                const def = SKILLS[id];
                const learned = !!c.skills[id];
                const inBar = active.indexOf(id);
                return (
                  <button key={id} role="option" aria-selected={sel === id} className={`sb-skill2 ${sel === id ? 'sel' : ''} ${learned ? '' : 'locked'}`} onClick={() => setSel(id)}
                    {...tip(() => <div><b>{def.name}</b><div className="sb-muted">{def.description}</div></div>)}>
                    <UiIcon name={`skill_${id}`} />
                    <span className="sb-skill2-name">{def.name}</span>
                    {learned ? (inBar >= 0 && inBar < MAX_BAR_SKILLS ? <span className="sb-skill2-bar">{inBar + 1}</span> : null) : <span className="sb-muted sb-small">Nv {def.unlockLevel}</span>}
                  </button>
                );
              })}
              {!list.length && <span className="sb-muted sb-small">Nenhuma habilidade neste filtro.</span>}
            </div>
          </div>
          {tab === 'upgrades' ? (
            <div className="sb-col sb-col-wide">
              <div className="sb-row"><UiIcon name={`skill_${sel}`} /><b>{SKILLS[sel].name}</b><span className="sb-muted sb-small">Passe o mouse numa melhoria para comparar o nível atual com o próximo.</span></div>
              <SkillUpgrades session={session} skillId={sel} />
            </div>
          ) : <SkillDetail session={session} id={sel} onUpgrades={() => setTab('upgrades')} />}
        </div>
      )}
    </div>
  );
}
