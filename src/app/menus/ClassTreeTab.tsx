// Árvore de habilidades da classe: seis ramificações (uma por especialização)
// com cinco degraus. São só 30 nós, então ficam em React sem custo relevante.
import { useState } from 'react';
import { CLASS_TREE, MASTERY, SKILLS, SPECS } from '@/game/data';
import { canAllocateNode, canRemoveNode, classTreeNode, proficiencyLevel } from '@/game/progression/classTree';
import { masteryLevel } from '@/game/progression/leveling';
import { specScores, SPEC_RECOGNIZED } from '@/game/progression/specs';
import type { GameSession } from '@/game/session';
import type { ClassTreeNode } from '@/game/types';
import { NodeIcon } from '../sprites';

export function ClassTreeTab({ session }: { session: GameSession }) {
  const { classId, character: c } = session.state;
  const [hover, setHover] = useState<ClassTreeNode | null>(null);
  if (!classId) return null;
  const specs = SPECS[classId];
  const scores = new Map(specScores({ classId, classTree: c.classTree, weaponMastery: c.weaponMastery, skills: c.skills }).map((s) => [s.spec.id, s]));
  const prof = proficiencyLevel(c.classProficiency);
  const weapon = session.heroBuild()?.weapon;
  return (
    <div className="sb-ctree">
      <div className="sb-ctree-grid">
        {specs.map((spec) => {
          const score = scores.get(spec.id);
          return (
            <div key={spec.id} className="sb-ctree-col">
              <div className="sb-ctree-head" title={spec.description}>
                <b>{spec.name}</b>
                <span className="sb-small sb-muted">{spec.focus}</span>
                <span className="sb-pbar" title={`Progresso da especialização: ${score?.score ?? 0} (reconhecida a partir de ${SPEC_RECOGNIZED})`}>
                  <i style={{ width: `${Math.round((score?.progress ?? 0) * 100)}%` }} />
                </span>
              </div>
              {CLASS_TREE.filter((n) => n.classId === classId && n.spec === spec.id).map((n) => {
                const rank = c.classTree[n.id] ?? 0;
                const check = canAllocateNode(c.classTree, classId, n.id, c.skillPoints, c.classProficiency);
                const size = n.tier === 5 ? 'keystone' : n.tier >= 3 ? 'notable' : 'minor';
                const state = rank >= n.maxRank ? (n.maxRank > 1 ? 'max' : 'on') : rank > 0 ? 'on' : check.ok ? 'open' : 'locked';
                const inactive = rank > 0 && n.weapons && weapon && !n.weapons.includes(weapon);
                return (
                  <button key={n.id} className={`sb-cnode ${inactive ? 'inactive' : ''}`}
                    onClick={() => session.allocateClassNode(n.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (canRemoveNode(c.classTree, n.id).ok) session.removeClassNode(n.id);
                    }}
                    onPointerEnter={() => setHover(n)} onPointerLeave={() => setHover(null)}>
                    <NodeIcon size={size} state={state} icon={n.icon} />
                    <span className="sb-cnode-text">
                      <span className="sb-cnode-name">{n.name}</span>
                      <span className="sb-small sb-muted">{rank}/{n.maxRank}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="sb-ctree-info">
        {hover ? (
          <>
            <b>{hover.name}</b> <span className="sb-muted">· degrau {hover.tier} · custo {hover.cost} por nível</span>
            <div className="sb-small">{hover.description}</div>
            <div className="sb-small sb-muted">
              {hover.requires.node ? `Requer ${classTreeNode(hover.requires.node)?.name}. ` : ''}
              {hover.requires.proficiency ? `Requer proficiência de classe ${hover.requires.proficiency} (atual ${prof}). ` : ''}
              {!canAllocateNode(c.classTree, classId, hover.id, c.skillPoints, c.classProficiency).ok && (c.classTree[hover.id] ?? 0) < hover.maxRank
                ? canAllocateNode(c.classTree, classId, hover.id, c.skillPoints, c.classProficiency).reason : ''}
            </div>
          </>
        ) : (
          <span className="sb-small sb-muted">Seis estilos, sem subclasse: invista onde quiser e combine ramificações. Clique investe; botão direito devolve (Área de Descanso). Proficiência de classe: Nv {prof}.</span>
        )}
      </div>
    </div>
  );
}

const WEAPON_ORDER = (classId: string) => MASTERY.weapons.filter((w) => w.classId === classId);

export function MasteryTab({ session }: { session: GameSession }) {
  const { classId, character: c } = session.state;
  if (!classId) return null;
  const equipped = session.heroBuild()?.weapon;
  const skills = Object.entries(c.skills).map(([id, p]) => ({ id, level: masteryLevel(p.masteryXp) }));
  return (
    <div className="sb-mastery">
      <div className="sb-col">
        <div className="sb-section">Maestria de armas <span className="sb-muted sb-small">(abates com a arma equipada; trocar de arma mantém o progresso)</span></div>
        {WEAPON_ORDER(classId).map((w) => {
          const m = masteryLevel(c.weaponMastery[w.id] ?? 0);
          const lv = Math.min(MASTERY.maxLevel, m.level);
          return (
            <div key={w.id} className={`sb-mrow ${w.id === equipped ? 'sel' : ''}`}>
              <span className="sb-mname">{w.name}{w.id === equipped ? ' ◆' : ''}</span>
              <span className="sb-mlv">Nv {lv}</span>
              <span className="sb-pbar"><i style={{ width: `${lv >= MASTERY.maxLevel ? 100 : (m.into / m.need) * 100}%` }} /></span>
              <span className="sb-mmiles">
                {w.milestones.map((mi) => (
                  <span key={mi.level} className={lv >= mi.level ? 'on' : ''} title={`Nível ${mi.level}: ${mi.description}`}>{mi.level}</span>
                ))}
              </span>
            </div>
          );
        })}
        <div className="sb-small sb-muted">Cada nível: +{(MASTERY.perLevel.damage * 100).toLocaleString('pt-BR')}% de dano e +{(MASTERY.perLevel.accuracy * 100).toLocaleString('pt-BR')}% de precisão com a arma. Marcos nos níveis 10, 25 e 50 (passe o mouse).</div>
      </div>
      <div className="sb-col">
        <div className="sb-section">Maestria de habilidades <span className="sb-muted sb-small">(usos válidos)</span></div>
        <div className="sb-mskills">
          {skills.map(({ id, level }) => (
            <div key={id} className="sb-mrow">
              <span className="sb-mname">{SKILLS[id].name}</span>
              <span className="sb-mlv">Nv {level.level}</span>
              <span className="sb-pbar"><i style={{ width: `${level.level >= 50 ? 100 : (level.into / level.need) * 100}%` }} /></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
