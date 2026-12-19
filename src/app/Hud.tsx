// HUD compacto dentro da faixa 570x190 (coordenadas do jogo).
import type { GameSession, SessionMode } from '@/game/session';
import { CLASSES } from '@/game/data';
import { xpToNext } from '@/game/progression/leveling';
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

function Bar({ frac, color, w = 60, h = 3 }: { frac: number; color: string; w?: number; h?: number }) {
  return (
    <span className="sb-bar" style={{ width: w, height: h }}>
      <span style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: color }} />
    </span>
  );
}

export function Hud({ session, mode, menu, onMenu }: { session: GameSession; mode: SessionMode; menu: string | null; onMenu: (id: MenuId) => void }) {
  const st = session.state;
  const c = st.character;
  const hunt = session.hunt;
  const boss = hunt?.sim.alive('enemy').find((u) => u.isBoss);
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
              className={`sb-btn sb-btn-text ${st.settings.autoAdvance ? 'on' : ''}`}
              data-solid
              title="Avanço automático: ao derrotar o chefe, segue para o próximo estágio"
              onClick={() => session.setAutoAdvance(!st.settings.autoAdvance)}
            >
              {st.settings.autoAdvance ? 'AUTO ▸' : 'COLETA'}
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
    </div>
  );
}
