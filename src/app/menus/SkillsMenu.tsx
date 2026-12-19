// Árvore de habilidades da classe + árvore individual de aprimoramentos + prioridades.
import { useState } from 'react';
import { CLASSES, SKILLS } from '@/game/data';
import { canUpgrade, effectiveSkill } from '@/game/progression/skills';
import type { GameSession } from '@/game/session';
import type { PriorityCondition, PriorityRule } from '@/game/types';

function condText(c: PriorityCondition) {
  switch (c.type) {
    case 'always': return 'sempre que disponível';
    case 'selfHpBelow': return `vida própria < ${Math.round(c.value * 100)}%`;
    case 'allyHpBelow': return `aliado com vida < ${Math.round(c.value * 100)}%`;
    case 'enemiesAtLeast': return `${c.value}+ inimigos próximos`;
    case 'targetIsBoss': return 'alvo é chefe';
    case 'bossCasting': return 'chefe preparando golpe forte';
    case 'targetHpBelow': return `alvo com vida < ${Math.round(c.value * 100)}%`;
  }
}

export function SkillsMenu({ session }: { session: GameSession }) {
  const st = session.state;
  const c = st.character;
  const cls = CLASSES[st.classId!];
  const [sel, setSel] = useState(cls.skills[0]);
  const [tab, setTab] = useState<'tree' | 'prio'>('tree');
  const def = SKILLS[sel];
  const prog = c.skills[sel];
  const eff = effectiveSkill(def, prog);

  const move = (i: number, d: number) => {
    const r = [...c.priorities];
    const j = i + d;
    if (j < 0 || j >= r.length) return;
    [r[i], r[j]] = [r[j], r[i]];
    session.setPriorities(r);
  };
  const toggle = (i: number) => session.setPriorities(c.priorities.map((p, k) => (k === i ? { ...p, enabled: !p.enabled } : p)));
  const tweak = (i: number, delta: number) =>
    session.setPriorities(
      c.priorities.map((p, k): PriorityRule => {
        if (k !== i || !('value' in p.condition)) return p;
        const cond = p.condition;
        const step = cond.type === 'enemiesAtLeast' ? delta : delta * 0.05;
        const v = Math.max(cond.type === 'enemiesAtLeast' ? 1 : 0.05, Math.min(cond.type === 'enemiesAtLeast' ? 6 : 0.95, +(cond.value + step).toFixed(2)));
        return { ...p, condition: { ...cond, value: v } as PriorityCondition };
      }),
    );

  return (
    <div className="sb-skills">
      <div className="sb-tabs">
        <button className={`sb-chip ${tab === 'tree' ? 'on' : ''}`} onClick={() => setTab('tree')}>Árvore</button>
        <button className={`sb-chip ${tab === 'prio' ? 'on' : ''}`} onClick={() => setTab('prio')}>Prioridades</button>
        <span className="sb-spacer" />
        <span className="sb-muted">Pontos de habilidade: {c.skillPoints}</span>
      </div>
      {tab === 'tree' ? (
        <div className="sb-cols">
          <div className="sb-col sb-skill-list">
            {cls.skills.map((id) => {
              const s = SKILLS[id];
              const learned = !!c.skills[id];
              return (
                <button key={id} className={`sb-skill ${sel === id ? 'sel' : ''} ${learned ? '' : 'locked'}`} onClick={() => setSel(id)}>
                  <span>{s.name}</span>
                  <span className="sb-muted sb-small">{learned ? `${s.kind === 'heal' ? 'Cura' : s.kind === 'damage' ? 'Dano' : s.kind === 'buff' ? 'Bônus' : 'Defesa'}` : `Nível ${s.unlockLevel}`}</span>
                </button>
              );
            })}
          </div>
          <div className="sb-col sb-col-wide">
            <div className="sb-strong">{def.name}</div>
            <div className="sb-small">{def.description}</div>
            <div className="sb-muted sb-small">
              Potência {eff.power.toFixed(2)} · Recarga {eff.cooldown.toFixed(1)}s · Mana {Math.round(eff.mpCost)} {eff.aoe ? `· Área ${Math.round(eff.aoe)}` : ''} {eff.behaviors.length ? `· Efeitos: ${eff.behaviors.join(', ')}` : ''}
            </div>
            <div className="sb-uptree">
              {def.upgrades.length === 0 && <div className="sb-muted sb-small">Árvore de aprimoramentos desta habilidade chega na Fase 3.</div>}
              {def.upgrades.map((u) => {
                const r = prog?.upgrades[u.id] ?? 0;
                const ok = prog ? canUpgrade(def, prog, u.id, c.skillPoints).ok : false;
                return (
                  <button key={u.id} className={`sb-upnode ${r > 0 ? 'on' : ''} ${ok ? 'can' : ''}`} disabled={!ok} onClick={() => session.upgradeSkill(sel, u.id)} title={u.description}>
                    <span>{u.name} {u.behavior ? '◆' : ''}</span>
                    <span className="sb-small">{u.description}</span>
                    <span className="sb-small sb-muted">{r}/{u.maxRank}{u.requires?.length ? ` · requer ${u.requires.map((q) => def.upgrades.find((x) => x.id === q)?.name).join(' + ')}` : ''}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="sb-prio">
          <div className="sb-muted sb-small">O combate é automático: a primeira regra válida (de cima para baixo) é usada. Ataque básico quando nenhuma se aplica.</div>
          {c.priorities.map((p, i) => (
            <div key={i} className={`sb-prio-row ${p.enabled ? '' : 'off'}`}>
              <button className="sb-chip" onClick={() => toggle(i)}>{p.enabled ? '●' : '○'}</button>
              <span className="sb-strong">{SKILLS[p.skill]?.name ?? p.skill}</span>
              <span className="sb-small">quando {condText(p.condition)}</span>
              <span className="sb-spacer" />
              {'value' in p.condition && (
                <>
                  <button className="sb-chip" onClick={() => tweak(i, -1)}>−</button>
                  <button className="sb-chip" onClick={() => tweak(i, 1)}>+</button>
                </>
              )}
              <button className="sb-chip" onClick={() => move(i, -1)}>▲</button>
              <button className="sb-chip" onClick={() => move(i, 1)}>▼</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
