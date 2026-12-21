import { CLASSES } from '@/game/data';
import { heroStats, heroWeapon } from '@/game/combat/factory';
import { masteryLevel, xpToNext } from '@/game/progression/leveling';
import type { GameSession } from '@/game/session';
import type { AttributeKey } from '@/game/types';
import { useState } from 'react';
import { SpriteAnim } from '../sprites';
import { SoulTab, SpecTab } from './SoulTab';

const ATTRS: [AttributeKey, string, string][] = [
  ['str', 'FOR', 'Força'],
  ['dex', 'DES', 'Destreza'],
  ['int', 'INT', 'Inteligência'],
  ['vit', 'VIT', 'Vitalidade'],
  ['wis', 'SAB', 'Sabedoria'],
];

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export function CharacterMenu({ session }: { session: GameSession }) {
  const [tab, setTab] = useState<'attrs' | 'spec' | 'soul'>('attrs');
  if (!session.state.classId) return null;
  return (
    <div>
      <div className="sb-tabs">
        <button className={`sb-chip ${tab === 'attrs' ? 'on' : ''}`} onClick={() => setTab('attrs')}>Atributos</button>
        <button className={`sb-chip ${tab === 'spec' ? 'on' : ''}`} onClick={() => setTab('spec')}>Especialização</button>
        <button className={`sb-chip ${tab === 'soul' ? 'on' : ''}`} onClick={() => setTab('soul')}>Núcleo de Alma</button>
      </div>
      {tab === 'attrs' ? <Attributes session={session} /> : tab === 'spec' ? <SpecTab session={session} /> : <SoulTab session={session} />}
    </div>
  );
}

function Attributes({ session }: { session: GameSession }) {
  const st = session.state;
  if (!st.classId) return null;
  const c = st.character;
  const cls = CLASSES[st.classId];
  const s = heroStats(st);
  const prof = masteryLevel(c.classProficiency);
  const weapon = heroWeapon(st);
  const wm = masteryLevel(c.weaponMastery[weapon] ?? 0);
  return (
    <div className="sb-cols">
      <div className="sb-col sb-col-portrait">
        <SpriteAnim anim={`hero_${st.classId}_idle`} scale={1} box={64} />
        <div className="sb-strong">{cls.name}</div>
        <div className="sb-muted">Nível {c.level}</div>
        <div className="sb-muted">
          {c.xp}/{xpToNext(c.level)} XP
        </div>
        <div className="sb-gold">{c.gold} ouro</div>
      </div>
      <div className="sb-col">
        <div className="sb-section">Atributos {c.attrPoints > 0 && <em>({c.attrPoints} pontos)</em>}</div>
        {ATTRS.map(([k, short, name]) => (
          <div key={k} className="sb-row" title={name}>
            <span className="sb-k">{short}</span>
            <span className="sb-v">{c.attributes[k]}</span>
            <button className="sb-plus" aria-label={`Aumentar ${name}`} disabled={c.attrPoints <= 0} onClick={() => session.spendAttribute(k)}>
              +
            </button>
          </div>
        ))}
        <div className="sb-section">Progressões</div>
        <div className="sb-row"><span className="sb-k">Proficiência de classe</span><span className="sb-v">Nv {prof.level}</span></div>
        <div className="sb-row"><span className="sb-k">Maestria de arma</span><span className="sb-v">Nv {wm.level}</span></div>
        <div className="sb-row"><span className="sb-k">Núcleo de Alma</span><span className="sb-v">{st.soul.points} pts</span></div>
        <div className="sb-row"><span className="sb-k">Especialização</span><span className="sb-v">{session.heroBuild()?.spec?.spec.name ?? '—'}</span></div>
        <div className="sb-row"><span className="sb-k">Talentos / Habilidade</span><span className="sb-v">{c.talentPoints} / {c.skillPoints} pts</span></div>
      </div>
      <div className="sb-col">
        <div className="sb-section">Estatísticas</div>
        <div className="sb-grid2">
          <span>Vida</span><b>{Math.round(s.maxHp)}</b>
          <span>Mana</span><b>{Math.round(s.maxMp)}</b>
          <span>Dano físico</span><b>{s.atk.toFixed(1)}</b>
          <span>Dano mágico</span><b>{s.matk.toFixed(1)}</b>
          <span>Defesa física</span><b>{s.def.toFixed(1)}</b>
          <span>Defesa mágica</span><b>{s.res.toFixed(1)}</b>
          <span>Precisão</span><b>{pct(s.accuracy)}</b>
          <span>Crítico</span><b>{pct(s.crit)}</b>
          <span>Dano crítico</span><b>{pct(s.critDmg)}</b>
          <span>Esquiva</span><b>{pct(s.dodge)}</b>
          <span>Bloqueio</span><b>{pct(s.block)}</b>
          <span>Vel. de ataque</span><b>{pct(s.haste)}</b>
          <span>Redução de recarga</span><b>{pct(s.cdr)}</b>
          <span>Regen. vida</span><b>{s.hpRegen.toFixed(1)}/s</b>
          <span>Regen. mana</span><b>{s.mpRegen.toFixed(1)}/s</b>
        </div>
        <div className="sb-muted sb-small">Abates {st.stats.kills} · Chefes {st.stats.bossKills} · Quedas {st.stats.deaths}</div>
      </div>
      <div className="sb-col">
        <div className="sb-section">Resistências elementais</div>
        <div className="sb-grid2">
          <span>Fogo</span><b>{pct(s.resFire)}</b>
          <span>Gelo</span><b>{pct(s.resFrost)}</b>
          <span>Terra</span><b>{pct(s.resEarth)}</b>
          <span>Vento</span><b>{pct(s.resWind)}</b>
          <span>Tempestade</span><b>{pct(s.resStorm)}</b>
          <span>Arcano</span><b>{pct(s.resArcane)}</b>
          <span>Sagrado</span><b>{pct(s.resHoly)}</b>
        </div>
      </div>
    </div>
  );
}
