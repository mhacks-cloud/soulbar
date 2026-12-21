// Aprimoramentos de uma habilidade: três caminhos de três degraus, com a
// habilidade original, a atual e a prévia do próximo nível lado a lado.
import { useState } from 'react';
import { SKILL_PATHS, SKILLS } from '@/game/data';
import { heroSkillView } from '@/game/combat/factory';
import { masteryLevel } from '@/game/progression/leveling';
import { canDowngrade, canUpgrade, SKILL_MASTERY, type SkillProgress } from '@/game/progression/skills';
import type { GameSession } from '@/game/session';
import type { EffectiveSkill, SkillUpgradeDef } from '@/game/types';

type Row = [label: string, get: (s: EffectiveSkill) => number | undefined, fmt: (n: number) => string, better: 1 | -1];
const n1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const n2 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const pc = (n: number) => `${Math.round(n * 100)}%`;
const ROWS: Row[] = [
  ['Potência', (s) => s.power, n2, 1],
  ['Mana', (s) => s.mpCost, n1, -1],
  ['Recarga', (s) => s.cooldown, (n) => `${n1(n)} s`, -1],
  ['Alcance', (s) => s.range, (n) => n1(n), 1],
  ['Área', (s) => s.aoe, (n) => n1(n), 1],
  ['Alvos', (s) => s.maxTargets, (n) => String(n), 1],
  ['Duração', (s) => s.duration, (n) => `${n1(n)} s`, 1],
  ['Contínuo', (s) => s.dot, pc, 1],
  ['Execução', (s) => s.execute, pc, 1],
  ['Roubo de vida', (s) => s.lifesteal, pc, 1],
  ['Saltos', (s) => s.chain, String, 1],
  ['Golpe extra', (s) => s.extraHit, pc, 1],
  ['Escudo próprio', (s) => s.shieldSelf, n2, 1],
  ['Cura própria', (s) => s.healSelf, pc, 1],
  ['Cura em escudo', (s) => s.healShield, pc, 1],
  ['Contra chefes', (s) => s.bossBonus, pc, 1],
  ['Crítico extra', (s) => s.critBonus, pc, 1],
  ['Recarga ao abater', (s) => s.cdOnKill, (n) => `${n1(n)} s`, 1],
  ['Mana devolvida', (s) => s.manaRefund, pc, 1],
  ['Duração dos efeitos', (s) => s.effectDuration, (n) => `+${pc(n)}`, 1],
  ['Força dos efeitos', (s) => s.effectPower, (n) => `+${pc(n)}`, 1],
  ['Explosões', (s) => s.secondary, String, 1],
  ['Reflexo', (s) => s.reflect, pc, 1],
  ['Contra mortos-vivos', (s) => s.vsUndead, pc, 1],
];

export function SkillUpgrades({ session, skillId }: { session: GameSession; skillId: string }) {
  const st = session.state;
  const c = st.character;
  const def = SKILLS[skillId];
  const prog = c.skills[skillId];
  const [hover, setHover] = useState<SkillUpgradeDef | null>(null);
  const build = session.heroBuild();
  if (!build) return null;
  const empty: SkillProgress = { rank: prog?.rank ?? 1, upgrades: {}, masteryXp: 0 };
  const original = heroSkillView(st, skillId, empty, build);
  const current = heroSkillView(st, skillId, prog ?? empty, build);
  const preview = hover && prog && (prog.upgrades[hover.id] ?? 0) < hover.maxRank
    ? heroSkillView(st, skillId, { ...prog, upgrades: { ...prog.upgrades, [hover.id]: (prog.upgrades[hover.id] ?? 0) + 1 } }, build)
    : null;
  const m = masteryLevel(prog?.masteryXp ?? 0);
  const paths = SKILL_PATHS[skillId] ?? [];
  const rows = ROWS.filter(([, get]) => [original, current, preview].some((s) => s && (get(s) ?? 0) !== 0));
  const inRest = session.mode === 'rest';

  return (
    <div className="sb-upgrades">
      <div className="sb-up-mastery">
        <span>Maestria <b>Nv {m.level}</b>/{SKILL_MASTERY.max}</span>
        <span className="sb-pbar"><i style={{ width: `${m.level >= SKILL_MASTERY.max ? 100 : (m.into / m.need) * 100}%` }} /></span>
        <span className="sb-small sb-muted" title="Cada nível de maestria: −0,5% de recarga e de mana, +0,5% de potência">{m.level >= SKILL_MASTERY.max ? 'máxima' : `${Math.floor(m.into)}/${m.need} usos`}</span>
      </div>
      <div className="sb-up-body">
        <div className="sb-up-paths">
          {paths.map((p) => (
            <div key={p.id} className="sb-up-path">
              <div className="sb-up-path-name">{p.name}</div>
              {def.upgrades.filter((u) => u.path === p.id).map((u) => {
                const rank = prog?.upgrades[u.id] ?? 0;
                const check = prog ? canUpgrade(def, prog, u.id, c.skillPoints) : { ok: false, reason: 'Habilidade ainda não aprendida' };
                const blocked = !check.ok && rank === 0;
                return (
                  <button key={u.id}
                    className={`sb-upnode t${u.tier} ${rank > 0 ? 'on' : ''} ${rank >= u.maxRank ? 'max' : ''} ${check.ok ? 'can' : ''} ${blocked ? 'blocked' : ''}`}
                    onClick={() => session.upgradeSkill(skillId, u.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (prog && canDowngrade(def, prog, u.id).ok) session.downgradeSkill(skillId, u.id);
                    }}
                    onPointerEnter={() => setHover(u)} onPointerLeave={() => setHover(null)}>
                    <span className="sb-up-name">{u.tier === 3 ? '★ ' : ''}{u.name}</span>
                    <span className="sb-up-rank">{rank}/{u.maxRank}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="sb-up-side">
          <table className="sb-up-table">
            <thead><tr><th /><th>Original</th><th>Atual</th>{preview && <th>Após</th>}</tr></thead>
            <tbody>
              {rows.map(([label, get, fmt, better]) => {
                const a = get(original) ?? 0, b = get(current) ?? 0, p = preview ? get(preview) ?? 0 : b;
                const cls = (x: number, y: number) => (x === y ? '' : (x - y) * better > 0 ? 'up' : 'down');
                return (
                  <tr key={label}>
                    <td>{label}</td><td>{fmt(a)}</td><td className={cls(b, a)}>{fmt(b)}</td>{preview && <td className={cls(p, b)}>{fmt(p)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {hover ? (
            <div className="sb-up-info">
              <b>{hover.name}</b> <span className="sb-muted">({hover.tier === 3 ? 'ápice' : `degrau ${hover.tier}`})</span>
              <div className="sb-small">{hover.description}</div>
              {hover.mastery ? <div className="sb-small" style={{ color: m.level >= hover.mastery ? '#86cc48' : '#d93a4b' }}>Requer maestria {hover.mastery}</div> : null}
              {prog && !canUpgrade(def, prog, hover.id, c.skillPoints).ok && (prog.upgrades[hover.id] ?? 0) < hover.maxRank && (
                <div className="sb-small" style={{ color: '#d93a4b' }}>{canUpgrade(def, prog, hover.id, c.skillPoints).reason}</div>
              )}
            </div>
          ) : (
            <div className="sb-small sb-muted">Passe o mouse num aprimoramento para ver o efeito. Clique investe 1 ponto; botão direito devolve{inRest ? '' : ' (só na Área de Descanso)'}.</div>
          )}
        </div>
      </div>
    </div>
  );
}
