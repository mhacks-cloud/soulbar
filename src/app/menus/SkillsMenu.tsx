import { useState } from 'react';
import { CLASSES, SKILLS } from '@/game/data';
import { heroWeapon } from '@/game/combat/factory';
import { heroSkillView } from '@/game/combat/factory';
import { skillPointsTotal, spentTreePoints, spentUpgradePoints } from '@/game/progression/classTree';
import { respecCost } from '@/game/progression/talents';
import { ClassTreeTab, MasteryTab } from './ClassTreeTab';
import { SkillUpgrades } from './SkillUpgrades';
import type { GameSession } from '@/game/session';
import type { CombatSettings, PriorityCondition, PriorityRule, SkillDef, SkillEffect } from '@/game/types';
import { configuredSkills, MAX_BAR_SKILLS } from '../Hud';

const CONDITIONS = {
  always: { label: 'Sempre disponível' },
  selfHpBelow: { label: 'Vida própria <', value: 0.4 },
  allyHpBelow: { label: 'Vida do aliado <', value: 0.4 },
  enemiesAtLeast: { label: 'Inimigos no alcance', value: 3 },
  targetIsBoss: { label: 'Alvo é chefe' },
  targetIsNormal: { label: 'Alvo não é chefe' },
  bossCasting: { label: 'Chefe prepara golpe' },
  targetHpBelow: { label: 'Vida do alvo <', value: 0.4 },
} satisfies Record<PriorityCondition['type'], { label: string; value?: number }>;
const CONTEXT = { all: 'Todo combate', boss: 'Contra chefes', normal: 'Combate comum' };
const KIND = { heal: 'Cura', damage: 'Dano', buff: 'Bônus', defend: 'Defesa' };
const TARGET = { self: 'Próprio personagem', ally: 'Aliado', allies: 'Aliados', enemy: 'Inimigo', enemies: 'Inimigos' };
const ELEMENT = { fire: 'fogo', frost: 'gelo', earth: 'terra', wind: 'vento', storm: 'tempestade', arcane: 'arcano', holy: 'sagrado' };
const EFFECT: Record<SkillEffect['kind'], string> = {
  burn: 'Queimadura', bleed: 'Sangramento', regen: 'Regeneração', shield: 'Escudo', slow: 'Lentidão', freeze: 'Congelamento',
  stun: 'Atordoamento', mark: 'Marca', taunt: 'Provocação', attackUp: 'Bônus de ataque', evade: 'Esquiva', guard: 'Guarda',
  purify: 'Purificação', dash: 'Investida', retreat: 'Recuo', pierce: 'Perfuração', undeadBonus: 'Bônus contra mortos-vivos', trap: 'Armadilha',
};

function defaultCondition(type: PriorityCondition['type']): PriorityCondition {
  switch (type) {
    case 'selfHpBelow': case 'allyHpBelow': case 'targetHpBelow': case 'enemiesAtLeast':
      return { type, value: CONDITIONS[type].value };
    default:
      return { type };
  }
}

function PriorityEditor({ session, learned }: { session: GameSession; learned: SkillDef[] }) {
  const c = session.state.character;
  const policy = c.combatSettings ?? { manaReserve: 0, targeting: 'nearest' };
  const rules = c.priorities;
  const update = (index: number, patch: Partial<PriorityRule>) => session.setPriorities(rules.map((rule, i) => i === index ? { ...rule, ...patch } : rule));

  const move = (index: number, offset: number) => {
    const next = [...rules];
    const target = index + offset;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    session.setPriorities(next);
  };

  return (
    <div className="sb-prio">
      <div className="sb-row sb-wrap">
        <label className="sb-row">Reserva de mana
          <input key={policy.manaReserve} className="sb-input sb-number" type="number" min={0} max={100} step={1} defaultValue={Math.round(policy.manaReserve * 100)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            onBlur={(e) => {
              const mana = Math.min(100, Math.max(0, Math.round(Number(e.currentTarget.value))));
              e.currentTarget.value = String(mana);
              if (mana !== Math.round(policy.manaReserve * 100)) session.setCombatSettings({ ...policy, manaReserve: mana / 100 });
            }} />%
        </label>
        <label className="sb-row">Priorizar alvo
          <select className="sb-input sb-field" value={policy.targeting} onChange={(e) => session.setCombatSettings({ ...policy, targeting: e.target.value as CombatSettings['targeting'] })}>
            <option value="nearest">Mais próximo</option>
            <option value="weakest">Menor vida relativa</option>
            <option value="boss">Chefe</option>
          </select>
        </label>
        <button className="sb-chip" disabled={!learned.length || rules.length >= 100} onClick={() => session.setPriorities([...rules, { skill: learned[0].id, enabled: true, condition: { type: 'always' } }])}>Adicionar regra</button>
      </div>
      <p className="sb-muted sb-small sb-copy">A primeira regra disponível é usada. Sem regra válida, o personagem usa o ataque básico.</p>
      {rules.map((rule, index) => {
        const condition = rule.condition;
        const count = condition.type === 'enemiesAtLeast';
        return (
          <div key={index} className={`sb-prio-row sb-prio-edit ${rule.enabled ? '' : 'off'}`}>
            <label className="sb-toggle" title="Permitir no combate automático">
              <input type="checkbox" checked={rule.enabled} aria-label={`Ativar regra ${index + 1}`} onChange={(e) => update(index, { enabled: e.target.checked })} />
            </label>
            <select className="sb-input sb-field" value={rule.skill} title={SKILLS[rule.skill]?.name} aria-label={`Habilidade da regra ${index + 1}`} onChange={(e) => update(index, { skill: e.target.value })}>
              {!learned.some((skill) => skill.id === rule.skill) && <option value={rule.skill}>{SKILLS[rule.skill]?.name ?? rule.skill} (Nv {SKILLS[rule.skill]?.unlockLevel})</option>}
              {learned.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}{c.activeSkills && !c.activeSkills.includes(skill.id) ? ' (inativa)' : ''}</option>)}
            </select>
            <select className="sb-input sb-field" value={rule.context ?? 'all'} title={CONTEXT[rule.context ?? 'all']} aria-label={`Encontro da regra ${index + 1}`} onChange={(e) => update(index, { context: e.target.value as PriorityRule['context'] })}>
              {(Object.keys(CONTEXT) as (keyof typeof CONTEXT)[]).map((context) => <option key={context} value={context}>{CONTEXT[context]}</option>)}
            </select>
            <select className="sb-input sb-field" value={condition.type} title={CONDITIONS[condition.type].label} aria-label={`Condição da regra ${index + 1}`} onChange={(e) => update(index, { condition: defaultCondition(e.target.value as PriorityCondition['type']) })}>
              {(Object.keys(CONDITIONS) as PriorityCondition['type'][]).map((key) => <option key={key} value={key}>{CONDITIONS[key].label}</option>)}
            </select>
            {'value' in condition && (
              <label className="sb-row">
                <input key={`${condition.type}-${condition.value}`} className="sb-input sb-number" type="number" min={count ? 1 : 5} max={count ? 12 : 100} step={1}
                  defaultValue={Math.round(condition.value * (count ? 1 : 100))} aria-label={`Limite da regra ${index + 1}`}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                  onBlur={(e) => {
                    const value = Math.min(count ? 12 : 100, Math.max(count ? 1 : 5, Math.round(Number(e.currentTarget.value))));
                    e.currentTarget.value = String(value);
                    const normalized = value / (count ? 1 : 100);
                    if (normalized !== condition.value) update(index, { condition: { ...condition, value: normalized } });
                  }} />
                {!count && '%'}
              </label>
            )}
            <button className="sb-chip" title="Subir prioridade" aria-label={`Subir regra ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
            <button className="sb-chip" title="Descer prioridade" aria-label={`Descer regra ${index + 1}`} disabled={index === rules.length - 1} onClick={() => move(index, 1)}>↓</button>
            <button className="sb-chip danger" title="Remover regra" aria-label={`Remover regra ${index + 1}`} onClick={() => session.setPriorities(rules.filter((_, i) => i !== index))}>×</button>
          </div>
        );
      })}
    </div>
  );
}

export function SkillsMenu({ session }: { session: GameSession }) {
  const st = session.state;
  const c = st.character;
  const cls = CLASSES[st.classId!];
  const [sel, setSel] = useState(cls.skills[0]);
  const [tab, setTab] = useState<'skills' | 'tree' | 'mastery' | 'prio'>('skills');
  const [confirm, setConfirm] = useState(false);
  const def = SKILLS[sel];
  const prog = c.skills[sel];
  const eff = heroSkillView(st, sel, prog ?? { rank: 1, upgrades: {}, masteryXp: 0 });
  const spent = spentUpgradePoints(c.skills) + spentTreePoints(c.classTree);
  const cost = respecCost(spent, c.level);
  const learned = cls.skills.filter((id) => c.skills[id]).map((id) => SKILLS[id]);
  const active = configuredSkills(session);
  const barIndex = active.indexOf(sel);
  const inBar = barIndex >= 0 && barIndex < MAX_BAR_SKILLS;
  const matchesWeapon = !def.weapons?.length || def.weapons.includes(heroWeapon(st));

  const moveOnBar = (distance: number) => {
    const target = barIndex + distance;
    if (barIndex < 0 || target < 0 || target >= active.length) return;
    [active[barIndex], active[target]] = [active[target], active[barIndex]];
    session.setActiveSkills(active);
  };

  return (
    <div className="sb-skills">
      <div className="sb-tabs">
        <button className={`sb-chip ${tab === 'skills' ? 'on' : ''}`} onClick={() => setTab('skills')}>Habilidades</button>
        <button className={`sb-chip ${tab === 'tree' ? 'on' : ''}`} onClick={() => setTab('tree')}>Classe</button>
        <button className={`sb-chip ${tab === 'mastery' ? 'on' : ''}`} onClick={() => setTab('mastery')}>Maestrias</button>
        <button className={`sb-chip ${tab === 'prio' ? 'on' : ''}`} onClick={() => setTab('prio')}>Combate automático</button>
        <span className="sb-spacer" />
        <span className="sb-muted" title={`Pontos de habilidade: ${c.skillPoints} livres, ${spent} usados de ${skillPointsTotal(c.level)} (aprimoramentos e árvore da classe)`}>Pontos <b>{c.skillPoints}</b></span>
        {confirm ? (
          <>
            <button className="sb-chip danger" onClick={() => { session.respecSkills(); setConfirm(false); }}>Devolver {spent} por {cost} ouro</button>
            <button className="sb-chip" onClick={() => setConfirm(false)}>Cancelar</button>
          </>
        ) : (
          <button className="sb-chip" disabled={session.mode !== 'rest' || spent === 0 || c.gold < cost} title={session.mode === 'rest' ? `Redistribuir tudo por ${cost} de ouro` : 'Só na Área de Descanso'} onClick={() => setConfirm(true)}>Redistribuir</button>
        )}
      </div>
      {tab === 'tree' ? <ClassTreeTab session={session} /> : tab === 'mastery' ? <MasteryTab session={session} /> : tab === 'prio' ? <PriorityEditor session={session} learned={learned} /> : (
        <div className="sb-cols">
          <div className="sb-col sb-skill-list">
            {cls.skills.map((id) => {
              const skill = SKILLS[id];
              return (
                <button key={id} className={`sb-skill ${sel === id ? 'sel' : ''} ${c.skills[id] ? '' : 'locked'}`} title={skill.description} onClick={() => setSel(id)}>
                  <span>{skill.name}</span>
                  <span className="sb-muted sb-small">{c.skills[id] ? KIND[skill.kind] : `Nv ${skill.unlockLevel}`}</span>
                </button>
              );
            })}
          </div>
          <div className="sb-col sb-col-wide">
            <strong>{def.name}</strong>
            <p className="sb-copy">{def.description}</p>
            <p className="sb-muted sb-copy">
              {KIND[def.kind]}{def.element ? ` · ${ELEMENT[def.element]}` : ''} · {TARGET[def.target]} · Potência {eff.power.toFixed(2)} · {eff.mpCost.toFixed(1)} MP · {eff.cooldown.toFixed(1)} s
              {eff.range > 0 ? ` · Alcance ${Math.round(eff.range)}` : ''}{eff.aoe ? ` · Área ${Math.round(eff.aoe)}` : ''}
            </p>
            {def.effects?.length ? <p className="sb-copy">{def.effects.map((effect) => EFFECT[effect.kind]).join(' · ')}</p> : null}
            <p className="sb-muted sb-copy">Nível {def.unlockLevel}{def.weapons?.length ? ` · Armas ${def.weapons.map((weapon) => WEAPON_NAME[weapon] ?? weapon).join(', ')}` : ''}{matchesWeapon ? '' : ' · Arma equipada incompatível'}</p>
            {prog && <div className="sb-row sb-wrap">
              <label className="sb-toggle" title="Permitir esta habilidade na barra e no combate automático">
                <input type="checkbox" checked={barIndex >= 0} onChange={(e) => session.setActiveSkills(e.target.checked ? [...active, sel] : active.filter((id) => id !== sel))} /> Ativa em combate
              </label>
              {barIndex >= MAX_BAR_SKILLS && <button className="sb-chip" onClick={() => session.setActiveSkills([sel, ...active.filter((id) => id !== sel)])}>Colocar na barra</button>}
              {inBar && <>
                <span className="sb-muted">Barra {barIndex + 1}/{MAX_BAR_SKILLS}</span>
                <button className="sb-chip" title="Mover habilidade para a esquerda" aria-label="Mover habilidade para a esquerda" disabled={barIndex <= 0} onClick={() => moveOnBar(-1)}>←</button>
                <button className="sb-chip" title="Mover habilidade para a direita" aria-label="Mover habilidade para a direita" disabled={barIndex === active.length - 1} onClick={() => moveOnBar(1)}>→</button>
              </>}
            </div>}
            <SkillUpgrades session={session} skillId={sel} />
          </div>
        </div>
      )}
    </div>
  );
}

const WEAPON_NAME: Record<string, string> = {
  sword_shield: 'espada e escudo', dual_swords: 'espadas duplas', longsword: 'espada longa', spear: 'lança', halberd: 'alabarda',
  axe: 'machado', hammer: 'martelo', one_hand_sword: 'espada de uma mão', fire: 'foco de fogo', water_ice: 'foco de gelo',
  earth: 'foco de terra', air_storm: 'foco de tempestade', arcane: 'foco arcano', shortbow: 'arco curto', longbow: 'arco longo',
  crossbow: 'besta', mystic_bow: 'arco místico', holy_staff: 'cajado sagrado', censer: 'incensário', tome: 'tomo', nature_staff: 'cajado natural',
};
