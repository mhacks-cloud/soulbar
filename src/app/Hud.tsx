// HUD compacto dentro da faixa 570x190 (coordenadas do jogo).
import { useCallback, useSyncExternalStore } from 'react';
import type { GameSession, SessionMode } from '@/game/session';
import { CLASSES, SKILLS } from '@/game/data';
import { xpToNext } from '@/game/progression/leveling';
import type { HuntMode } from '@/game/hunt/hunt';
import { Icon } from './sprites';

export type MenuId = 'character' | 'inventory' | 'talents' | 'skills' | 'builds' | 'party' | 'worlds' | 'settings';

export const MENU_BUTTONS: { id: MenuId; icon: string; label: string }[] = [
  { id: 'character', icon: 'icon_character', label: 'Personagem' },
  { id: 'inventory', icon: 'icon_inventory', label: 'Inventário' },
  { id: 'talents', icon: 'icon_talents', label: 'Talentos' },
  { id: 'skills', icon: 'icon_skills', label: 'Habilidades' },
  { id: 'builds', icon: 'icon_builds', label: 'Builds' },
  { id: 'party', icon: 'icon_party', label: 'Party' },
  { id: 'worlds', icon: 'icon_worlds', label: 'Mundos' },
  { id: 'settings', icon: 'icon_settings', label: 'Configurações' },
];

export const HUNT_MODE_LABEL: Record<HuntMode, string> = { advance: 'Avançar', farm: 'Coletar', rest: 'Voltar ao vencer' };
export const MAX_BAR_SKILLS = 6;
const NEXT_HUNT_MODE: Record<HuntMode, HuntMode> = { advance: 'farm', farm: 'rest', rest: 'advance' };

export function configuredSkills(session: GameSession): string[] {
  const { activeSkills, skills } = session.state.character;
  const classId = session.state.classId;
  if (!classId) return [];
  return (activeSkills ?? CLASSES[classId].skills).filter((id) => skills[id] && SKILLS[id]?.classId === classId);
}

const barSkills = (session: GameSession) => configuredSkills(session).slice(0, MAX_BAR_SKILLS);

function Bar({ frac, color, w = 60, h = 3 }: { frac: number; color: string; w?: number; h?: number }) {
  return (
    <span className="sb-bar" style={{ width: w, height: h }}>
      <span style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: color }} />
    </span>
  );
}

export function Hud({ session, mode, menu, onMenu, visible }: { session: GameSession; mode: SessionMode; menu: string | null; onMenu: (id: MenuId) => void; visible: boolean }) {
  useSyncExternalStore(
    useCallback((update) => {
      if (!visible) return () => {};
      const unsubscribe = session.changed.on(update);
      // O HUD de combate só acompanha mudanças perceptíveis em vez de renderizar a cada passo.
      const timer = mode === 'hunt' ? window.setInterval(update, 200) : undefined;
      return () => {
        unsubscribe();
        clearInterval(timer);
      };
    }, [mode, session, visible]),
    useCallback(() => {
      const hunt = session.hunt;
      if (!hunt) return String(session.version);
      const boss = hunt.bossAlive ? hunt.sim.units.find((u) => u.isBoss && u.hp > 0) : undefined;
      const parts = [session.version, Math.floor(hunt.hero.mp), boss ? Math.round(boss.hp / boss.stats.maxHp * 120) : 0];
      for (const id of barSkills(session)) parts.push(Math.ceil(hunt.hero.cds[id] ?? 0), Number(hunt.sim.canUseSkill(hunt.hero, id)));
      return parts.join('|');
    }, [session]),
  );
  const st = session.state;
  const c = st.character;
  const hunt = session.hunt;
  const boss = hunt?.bossAlive ? hunt.sim.units.find((u) => u.isBoss && u.hp > 0) : undefined;
  const pts = c.attrPoints + c.talentPoints + c.skillPoints;

  return (
    <div className="sb-hud">
      <div className="sb-hud-left">
        <div className="sb-plate" data-solid>
          <Icon name={mode === 'hunt' ? 'icon_swords' : 'icon_onsen'} />
          <span className="sb-plate-title">{mode === 'hunt' && hunt ? `${hunt.stage.id} · ${hunt.stage.name}` : 'Área de Descanso'}</span>
        </div>
        {st.classId && (
          <div className="sb-mini" data-solid title={`${c.xp} / ${xpToNext(c.level)} XP`}>
            <span className="sb-mini-lv">Nv {c.level}</span>
            <span className="sb-mini-cls">{CLASSES[st.classId].name}</span>
            <Bar frac={c.xp / xpToNext(c.level)} color="#e0b04f" w={46} h={2} />
            {pts > 0 && <span className="sb-dot" title="Pontos para distribuir" />}
          </div>
        )}
        {mode === 'hunt' && hunt && (
          <div className="sb-mini sb-hunt-info" data-solid>
            <span>{hunt.bossAlive ? 'Chefe!' : `Abates ${Math.min(hunt.kills, hunt.stage.killsToBoss)}/${hunt.stage.killsToBoss}`}</span>
            <Bar frac={hunt.progress} color="#d93a4b" w={46} h={2} />
          </div>
        )}
      </div>

      {boss && (
        <div className="sb-bossbar" data-solid>
          <span>{boss.name}</span>
          <Bar frac={boss.hp / boss.stats.maxHp} color="#d93a4b" w={120} h={4} />
        </div>
      )}

      <div className="sb-hud-right">
        {mode === 'hunt' && (
          <>
            <button
              className={`sb-btn sb-btn-text ${hunt?.mode === 'advance' ? 'on' : ''}`}
              data-solid
              title={`Modo da caçada · clique para ${HUNT_MODE_LABEL[NEXT_HUNT_MODE[hunt?.mode ?? 'advance']].toLowerCase()}`}
              onClick={() => session.setHuntMode(NEXT_HUNT_MODE[hunt?.mode ?? 'advance'])}
            >
              {HUNT_MODE_LABEL[hunt?.mode ?? 'advance']}
            </button>
            <button className="sb-btn" data-solid title="Voltar à Área de Descanso" onClick={() => session.returnToRest()}>
              <Icon name="icon_home" />
            </button>
          </>
        )}
        {mode !== 'select' &&
          MENU_BUTTONS.map((b) => (
            <button key={b.id} className={`sb-btn ${menu === b.id ? 'active' : ''}`} data-solid title={b.label} aria-label={b.label} onClick={() => onMenu(b.id)}>
              <Icon name={b.icon} />
            </button>
          ))}
      </div>
      {mode === 'hunt' && hunt && (
        <div className="sb-actionbar" role="group" aria-label="Barra de habilidades">
          <span className="sb-action-mana" data-solid title="Mana atual">{Math.floor(hunt.hero.mp)}/{Math.round(hunt.hero.stats.maxMp)} MP</span>
          {barSkills(session).map((id) => {
            const skill = SKILLS[id];
            const cd = Math.ceil(hunt.hero.cds[id] ?? 0);
            const usable = hunt.sim.canUseSkill(hunt.hero, id);
            return (
              <button
                key={id}
                className="sb-action"
                data-solid
                aria-label={skill.name}
                aria-disabled={!usable}
                title={`${skill.name} · ${skill.description}${cd > 0 ? ` · Recarga ${cd}s` : ''}${!usable && cd <= 0 ? ' · Indisponível nesta posição ou estado' : ''}`}
                onClick={() => { if (usable) session.useSkill(id); }}
              >
                <span>{skill.name}</span>{cd > 0 && <b>{cd}s</b>}
              </button>
            );
          })}
          <button className="sb-action sb-action-manage" data-solid aria-label="Configurar habilidades" title="Configurar habilidades" onClick={() => onMenu('skills')}>
            <Icon name="icon_skills" size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
