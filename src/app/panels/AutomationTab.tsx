// Combate automático: barra de habilidades equipadas, regras de prioridade
// (arrastar para reordenar), condições, mana mínima e presets. As regras
// internas do combate não mudam: esta aba só edita o que já existia.
import { useRef, useState } from 'react';
import { CLASSES, SKILLS } from '@/game/data';
import type { GameSession } from '@/game/session';
import type { CombatSettings, PriorityCondition, PriorityRule } from '@/game/types';
import { UiIcon } from '../sprites';
import { tip } from '../ui/overlay';
import { configuredSkills, MAX_BAR_SKILLS } from '../Hud';

export const CONDITIONS = {
  always: { label: 'Sempre que disponível' },
  selfHpBelow: { label: 'Minha vida abaixo de', value: 0.4 },
  allyHpBelow: { label: 'Vida do aliado abaixo de', value: 0.4 },
  enemiesAtLeast: { label: 'Grupo de inimigos: ao menos', value: 3 },
  targetIsBoss: { label: 'Alvo é chefe' },
  targetIsNormal: { label: 'Alvo não é chefe' },
  bossCasting: { label: 'Chefe prepara golpe' },
  targetHpBelow: { label: 'Vida do alvo abaixo de', value: 0.4 },
} satisfies Record<PriorityCondition['type'], { label: string; value?: number }>;
export const CONTEXT = { all: 'Todo combate', boss: 'Contra chefes', normal: 'Combate comum' };

function defaultCondition(type: PriorityCondition['type']): PriorityCondition {
  switch (type) {
    case 'selfHpBelow': case 'allyHpBelow': case 'targetHpBelow': case 'enemiesAtLeast':
      return { type, value: CONDITIONS[type].value };
    default:
      return { type };
  }
}

/** Move um elemento da lista (usado ao arrastar regras e habilidades). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Reordenação por arraste vertical (ou horizontal) com o ponteiro, sem bibliotecas. */
function useReorder(axis: 'x' | 'y', count: number, commit: (from: number, to: number) => void) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const start = (e: React.PointerEvent, index: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    let to = index;
    setDrag({ from: index, to });
    const move = (ev: PointerEvent) => {
      const pos = axis === 'y' ? ev.clientY : ev.clientX;
      let target = index;
      refs.current.slice(0, count).forEach((node, i) => {
        if (!node) return;
        const r = node.getBoundingClientRect();
        const mid = axis === 'y' ? r.top + r.height / 2 : r.left + r.width / 2;
        if (i < index && pos < mid) target = Math.min(target, i);
        if (i > index && pos > mid) target = Math.max(target, i);
      });
      if (target !== to) {
        to = target;
        setDrag({ from: index, to });
      }
    };
    const end = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('lostpointercapture', end);
      setDrag(null);
      if (to !== index) commit(index, to);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('lostpointercapture', end);
  };
  return { refs, drag, start };
}

export function AutomationTab({ session }: { session: GameSession }) {
  const st = session.state;
  const c = st.character;
  const cls = CLASSES[st.classId!];
  const learned = cls.skills.filter((id) => c.skills[id]).map((id) => SKILLS[id]);
  const policy: CombatSettings = c.combatSettings ?? { manaReserve: 0, targeting: 'nearest' };
  const rules = c.priorities;
  const active = configuredSkills(session);
  const bar = active.slice(0, MAX_BAR_SKILLS);
  const update = (index: number, patch: Partial<PriorityRule>) => session.setPriorities(rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));
  const ruleDrag = useReorder('y', rules.length, (from, to) => session.setPriorities(moveItem(rules, from, to)));
  const barDrag = useReorder('x', bar.length, (from, to) => session.setActiveSkills([...moveItem(bar, from, to), ...active.slice(MAX_BAR_SKILLS)]));
  const presets = c.builds;
  const [preset, setPreset] = useState('');
  const chosen = presets.find((b) => b.id === preset) ?? presets[0];

  return (
    <div className="sb-auto">
      <div className="sb-auto-top">
        <div className="sb-auto-bar">
          <span className="sb-sec2">Barra equipada</span>
          <div className="sb-row">
            {Array.from({ length: MAX_BAR_SKILLS }, (_, i) => {
              const id = bar[i];
              const shown = barDrag.drag ? (i === barDrag.drag.to ? bar[barDrag.drag.from] : i === barDrag.drag.from ? bar[barDrag.drag.to] : id) : id;
              return (
                <span key={i} ref={(n) => { barDrag.refs.current[i] = n; }} className={`sb-barslot ${shown ? '' : 'empty'} ${barDrag.drag?.to === i ? 'drop' : ''}`}
                  onPointerDown={(e) => id && barDrag.start(e, i)}
                  {...tip(() => (id ? `${SKILLS[id].name} · posição ${i + 1}. Arraste para reordenar.` : 'Espaço livre: ative uma habilidade na aba Habilidades'))}>
                  {shown ? <UiIcon name={`skill_${shown}`} /> : <span className="sb-muted">{i + 1}</span>}
                </span>
              );
            })}
          </div>
        </div>
        <label className="sb-row" {...tip(() => 'Mana mínima: o combate automático guarda esta parte da mana e só usa habilidades acima dela')}>Mana mínima
          <input key={policy.manaReserve} className="sb-input sb-number" type="number" min={0} max={100} step={1} defaultValue={Math.round(policy.manaReserve * 100)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            onBlur={(e) => {
              const mana = Math.min(100, Math.max(0, Math.round(Number(e.currentTarget.value))));
              e.currentTarget.value = String(mana);
              if (mana !== Math.round(policy.manaReserve * 100)) session.setCombatSettings({ ...policy, manaReserve: mana / 100 });
            }} />%
        </label>
        <label className="sb-row">Alvo
          <select className="sb-input sb-field" value={policy.targeting} onChange={(e) => session.setCombatSettings({ ...policy, targeting: e.target.value as CombatSettings['targeting'] })}>
            <option value="nearest">Mais próximo</option>
            <option value="weakest">Menor vida relativa</option>
            <option value="boss">Chefe</option>
          </select>
        </label>
        <div className="sb-row">
          <select className="sb-input sb-field" aria-label="Preset de combate automático" value={chosen?.id ?? ''} disabled={!presets.length} onChange={(e) => setPreset(e.target.value)}>
            {!presets.length && <option value="">Sem presets</option>}
            {presets.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.priorities.length} regras)</option>)}
          </select>
          <button className="sb-btn2" disabled={!chosen} onClick={() => chosen && session.applyAutomationPreset(chosen.id)} {...tip(() => 'Aplica só as prioridades, as habilidades ativas e a política de combate da build')}>Aplicar</button>
        </div>
      </div>
      <div className="sb-row sb-auto-head">
        <span className="sb-sec2">Prioridades ({rules.length})</span>
        <span className="sb-muted sb-small">Vale a primeira regra disponível; sem nenhuma, ataque básico. Arraste pela alça.</span>
        <span className="sb-spacer" />
        <button className="sb-btn2" disabled={!learned.length || rules.length >= 100} onClick={() => session.setPriorities([...rules, { skill: learned[0].id, enabled: true, condition: { type: 'always' } }])}>+ Regra</button>
      </div>
      <div className="sb-rules">
        {!rules.length && <div className="sb-muted">Nenhuma regra: o personagem usa as habilidades pela prioridade padrão da classe.</div>}
        {rules.map((rule, index) => {
          const condition = rule.condition;
          const count = condition.type === 'enemiesAtLeast';
          const dragging = ruleDrag.drag;
          return (
            <div key={index} ref={(n) => { ruleDrag.refs.current[index] = n; }}
              className={`sb-rule ${rule.enabled ? '' : 'off'} ${dragging?.from === index ? 'moving' : ''} ${dragging && dragging.to === index && dragging.from !== index ? 'drop' : ''}`}>
              <span className="sb-grip" onPointerDown={(e) => ruleDrag.start(e, index)} aria-label={`Arrastar regra ${index + 1}`} {...tip(() => 'Arraste para mudar a prioridade')}><UiIcon name="mark_grip" /></span>
              <span className="sb-rule-n">{index + 1}</span>
              <input type="checkbox" checked={rule.enabled} aria-label={`Ativar regra ${index + 1}`} onChange={(e) => update(index, { enabled: e.target.checked })} />
              <UiIcon name={`skill_${rule.skill}`} />
              <select className="sb-input sb-field" value={rule.skill} aria-label={`Habilidade da regra ${index + 1}`} onChange={(e) => update(index, { skill: e.target.value })}>
                {!learned.some((skill) => skill.id === rule.skill) && <option value={rule.skill}>{SKILLS[rule.skill]?.name ?? rule.skill} (Nv {SKILLS[rule.skill]?.unlockLevel})</option>}
                {learned.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}{c.activeSkills && !c.activeSkills.includes(skill.id) ? ' (inativa)' : ''}</option>)}
              </select>
              <select className="sb-input sb-field" value={rule.context ?? 'all'} aria-label={`Encontro da regra ${index + 1}`} onChange={(e) => update(index, { context: e.target.value as PriorityRule['context'] })}>
                {(Object.keys(CONTEXT) as (keyof typeof CONTEXT)[]).map((k) => <option key={k} value={k}>{CONTEXT[k]}</option>)}
              </select>
              <select className="sb-input sb-field" value={condition.type} aria-label={`Condição da regra ${index + 1}`} onChange={(e) => update(index, { condition: defaultCondition(e.target.value as PriorityCondition['type']) })}>
                {(Object.keys(CONDITIONS) as PriorityCondition['type'][]).map((k) => <option key={k} value={k}>{CONDITIONS[k].label}</option>)}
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
                  {count ? '' : '%'}
                </label>
              )}
              <span className="sb-spacer" />
              <button className="sb-btn2" aria-label={`Subir regra ${index + 1}`} disabled={index === 0} onClick={() => session.setPriorities(moveItem(rules, index, index - 1))}>↑</button>
              <button className="sb-btn2" aria-label={`Descer regra ${index + 1}`} disabled={index === rules.length - 1} onClick={() => session.setPriorities(moveItem(rules, index, index + 1))}>↓</button>
              <button className="sb-btn2 danger" aria-label={`Remover regra ${index + 1}`} onClick={() => session.setPriorities(rules.filter((_, i) => i !== index))}>×</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
