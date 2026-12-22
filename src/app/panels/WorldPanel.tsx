// Mundo: mapa ilustrado da campanha com os estágios ligados por caminhos,
// detalhes do estágio escolhido (dados reais) e os comandos da caçada.
import { useEffect, useRef, useState } from 'react';
import { DROP_TABLES, ITEM_BASES, JOURNEY, MONSTERS, STAGES, WORLDS } from '@/game/data';
import type { HuntMode } from '@/game/hunt/hunt';
import type { GameSession } from '@/game/session';
import type { StageDef } from '@/game/types';
import { getAtlas, getBestiary, getJourney, getUiMeta, UiIcon } from '../sprites';
import { baseIcon } from '../ui/items';
import { tip } from '../ui/overlay';
import { materialName } from './InventoryPanel';

export type StageState = 'locked' | 'open' | 'cleared' | 'current';
const STATE_LABEL: Record<StageState, string> = { locked: 'Bloqueado', open: 'Disponível', cleared: 'Concluído', current: 'Atual' };
const MODE_LABEL: Record<HuntMode, string> = { advance: 'Avanço automático', farm: 'Coleta repetida', rest: 'Voltar ao descanso' };

/** Estado de um estágio no mapa (puro: só lê o save e a caçada atual). */
export function stageState(session: GameSession, id: string): StageState {
  const w = session.state.world;
  if (session.mode === 'hunt' && session.hunt?.stage.id === id) return 'current';
  if (!STAGES[id]?.available || !w.unlocked.includes(id)) return 'locked';
  return w.cleared.includes(id) ? 'cleared' : 'open';
}

/** Monstros distintos das ondas, com a variante resistente quando existe. */
export function stageMonsters(st: StageDef): { id: string; tough: boolean }[] {
  const out = new Map<string, boolean>();
  for (const w of st.waves) for (const [id, , variant] of w.monsters) out.set(id, (out.get(id) ?? false) || variant === 'tough');
  return [...out].map(([id, tough]) => ({ id, tough }));
}

/** Por que o estágio está bloqueado (ou como foi desbloqueado). */
export function unlockText(session: GameSession, st: StageDef): string {
  const prev = Object.values(STAGES).find((s) => s.next === st.id);
  if (st.id === '1.0') return 'Disponível desde o início.';
  if (!st.available) return `Conteúdo previsto para a próxima fase do roadmap${prev ? `; depois, vencer o chefe do ${prev.id}` : ''}.`;
  if (session.state.world.unlocked.includes(st.id)) return prev ? `Desbloqueado ao vencer o chefe do ${prev.id}.` : 'Desbloqueado.';
  return prev ? `Vença o chefe do ${prev.id} (${prev.name}).` : 'Bloqueado.';
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60), s = Math.round(seconds % 60);
  return m ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
}

/** Prévia do estágio com o cenário e os monstros que já existem (canvas, desenhada uma vez). */
function StagePreview({ st, locked, hero }: { st: StageDef; locked: boolean; hero: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    const atlas = getAtlas();
    const journey = getJourney();
    if (!cv || !ctx || !atlas) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const ground = 60, ox = 150;
    const draw = (src: HTMLImageElement, f: { x: number; y: number; w: number; h: number; ax: number; ay: number } | undefined, x: number, y: number, flip = false) => {
      if (!f) return;
      ctx.save();
      if (flip) { ctx.translate(Math.round(x) * 2, 0); ctx.scale(-1, 1); }
      ctx.drawImage(src, f.x, f.y, f.w, f.h, Math.round(x - f.ax), Math.round(y - f.ay), f.w, f.h);
      ctx.restore();
    };
    const layers = JOURNEY.stages[st.id];
    if (journey && layers) {
      for (const [name, x, depth] of layers.far ?? []) {
        ctx.globalAlpha = depth === 'far' ? 0.45 : 0.7;
        draw(journey.img, journey.meta.frames[name], x - ox, ground - 4);
      }
      ctx.globalAlpha = 1;
    }
    const g = atlas.meta.frames.ground_chaos;
    if (g) ctx.drawImage(atlas.img, g.x + ox, g.y, cv.width, g.h, 0, ground - g.ay, cv.width, g.h);
    if (journey && layers) for (const [name, x] of layers.props ?? []) draw(journey.img, journey.meta.frames[name], x - ox, ground);
    const frame = (anim: string) => atlas.meta.frames[atlas.meta.animations[anim]?.frames[0] ?? ''];
    draw(atlas.img, frame(`hero_${hero}_idle`), 24, ground);
    // monstros da v0.0.1 no atlas protegido; os da Fase 4 no atlas do bestiário
    const bestiary = getBestiary();
    const monster = (id: string, x: number) => {
      const anim = `mon_${MONSTERS[id]?.sprite ?? id}_idle`;
      if (atlas.meta.animations[anim]) draw(atlas.img, frame(anim), x, ground, true);
      else if (bestiary) draw(bestiary.img, bestiary.meta.frames[bestiary.meta.animations[anim]?.frames[0] ?? ''], x, ground, true);
    };
    stageMonsters(st).slice(0, 3).forEach((m, i) => monster(m.id, 96 + i * 28));
    monster(st.boss, 198);
  }, [st, hero]);
  return (
    <div className={`sb-preview ${locked ? 'locked' : ''}`}>
      <canvas ref={ref} width={228} height={62} aria-label={`Prévia de ${st.name}`} role="img" />
      {locked && <span className="sb-preview-lock"><UiIcon name="mark_lock" /> {st.available ? 'Bloqueado' : 'Em breve'}</span>}
    </div>
  );
}

export function WorldPanel({ session, onDone }: { session: GameSession; onDone: () => void }) {
  const ui = getUiMeta();
  const w = session.state.world;
  const world = WORLDS[0];
  const next = WORLDS[1];
  const current = session.mode === 'hunt' ? session.hunt?.stage.id : undefined;
  const [sel, setSel] = useState<string>(current ?? w.stage ?? '1.0');
  const st = STAGES[sel] ?? STAGES['1.0'];
  const state = stageState(session, st.id);
  const mode: HuntMode = session.hunt?.mode ?? session.state.character.huntMode ?? (session.state.settings.autoAdvance ? 'advance' : 'farm');
  const playable = state !== 'locked';
  const best = w.bestTimes?.[st.id];
  const drops = (DROP_TABLES[st.id] ?? []).map((d) => ITEM_BASES.find((b) => b.id === d.base)).filter(Boolean);
  const hunt = session.hunt?.stage.id === st.id ? session.hunt : null;

  const start = (m?: HuntMode) => {
    if (m) session.setHuntMode(m);
    session.startHunt(st.id);
    onDone();
  };

  return (
    <div className="sb-world">
      <div className="sb-map-col">
        <div className="sb-map" style={{ width: ui?.map.w ?? 300, height: ui?.map.h ?? 170 }}>
          <img src="./assets/ui-map.png" alt={`Mapa do ${world.name}`} width={ui?.map.w ?? 300} height={ui?.map.h ?? 170} draggable={false} />
          {[...world.stages, ...next.stages].map((id) => {
            const pos = ui?.map.nodes[id];
            if (!pos) return null;
            const s = STAGES[id];
            const ns = s.world === 'chaos' ? stageState(session, id) : 'locked';
            const portal = s.world !== 'chaos';
            return (
              <button key={id} className={`sb-node ${ns} ${sel === id ? 'sel' : ''}`} style={{ left: pos[0] - 7, top: pos[1] - 7 }}
                aria-label={`${id} ${s.name}: ${portal ? 'próximo mundo' : STATE_LABEL[ns]}`} aria-pressed={sel === id}
                onClick={() => setSel(id)}
                {...tip(() => <div><b>{id} · {s.name}</b><div className="sb-muted">{portal ? 'Início do próximo mundo (não implementado nesta versão)' : `${STATE_LABEL[ns]} · nível ${s.level}`}</div></div>)}>
                <UiIcon name={`node_${portal ? 'portal' : ns}`} />
                <span className="sb-node-id">{id}</span>
                {ns !== 'locked' && !portal && <UiIcon name="mark_boss" className="sb-node-boss" />}
              </button>
            );
          })}
          <span className="sb-map-title">{world.name}</span>
        </div>
        <div className="sb-legend2">
          <span><UiIcon name="node_locked" /> Bloqueado</span>
          <span><UiIcon name="node_open" /> Disponível</span>
          <span><UiIcon name="node_cleared" /> Concluído</span>
          <span><UiIcon name="node_current" /> Atual</span>
          <span><UiIcon name="mark_boss" /> Chefe</span>
        </div>
        <label className="sb-row sb-small sb-world-mode">Ao vencer o chefe
          <select className="sb-input sb-field" value={mode} onChange={(e) => session.setHuntMode(e.target.value as HuntMode)} aria-label="Ao vencer o chefe">
            {(Object.keys(MODE_LABEL) as HuntMode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}
          </select>
        </label>
      </div>
      <div className="sb-stage-info">
        <div className="sb-stage-title">
          <span className="sb-stage-num">{st.id}</span>
          <span className="sb-strong">{st.name}</span>
          <span className={`sb-badge ${state}`}>{st.world === 'chaos' ? STATE_LABEL[state] : 'Próximo mundo'}</span>
        </div>
        <StagePreview st={st} locked={!playable} hero={session.state.classId ?? 'warrior'} />
        <div className="sb-stage-grid">
          <span>Nível recomendado</span><b>{st.level}</b>
          <span>Ondas</span><b {...tip(() => 'Tipos de onda que se alternam até o chefe; a cada 4 ondas, uma traz um elite')}>{st.waves.length} tipos · {st.killsToBoss} abates até o chefe</b>
          <span>Monstros</span>
          <b className="sb-mon-list">
            {stageMonsters(st).map((m) => <span key={m.id} className={m.tough ? 'sb-gold' : ''} {...tip(() => m.tough ? 'Aparece também na variante resistente' : MONSTERS[m.id]?.name)}>{MONSTERS[m.id]?.name ?? m.id}{m.tough ? '*' : ''}</span>)}
          </b>
          <span>Chefe</span><b><UiIcon name="mark_boss" /> {MONSTERS[st.boss]?.name ?? st.boss} · <UiIcon name="mark_elite" /> elites a cada 4 ondas</b>
          <span>Recompensas</span>
          <b className="sb-rewards">
            {drops.length ? drops.map((b) => <span key={b!.id} {...tip(() => <div><b>{b!.name}</b><div className="sb-muted">{b!.description}</div></div>)}><UiIcon name={baseIcon(b!.id, st.level)} /></span>) : <span className="sb-muted">Ainda não definidas</span>}
            {st.materials.map((m) => <span key={m} {...tip(() => `${materialName(m)} (material)`)}><UiIcon name={`mat_${m}`} /></span>)}
          </b>
          <span>Desbloqueio</span><b className="sb-wrap-text">{unlockText(session, st)}</b>
          <span>Melhor tempo</span><b>{best ? formatTime(best) : 'Ainda não registrado'}</b>
          <span>Progresso</span>
          <b>{hunt ? (hunt.bossAlive ? 'Chefe em combate' : `${Math.min(hunt.kills, st.killsToBoss)}/${st.killsToBoss} abates`) : state === 'cleared' ? 'Chefe derrotado' : playable ? 'Ainda não concluído' : '—'}</b>
        </div>
        <div className="sb-stage-actions">
          <button className="sb-btn2 primary" disabled={!playable || state === 'current'} onClick={() => start()} {...tip(() => `Começa a caçada no modo atual: ${MODE_LABEL[mode]}`)}>Iniciar caçada</button>
          <button className={`sb-btn2 ${mode === 'farm' ? 'on' : ''}`} disabled={!playable} onClick={() => (state === 'current' ? session.setHuntMode('farm') : start('farm'))} {...tip(() => 'Repete este estágio após vencer o chefe')}>Coleta repetida</button>
          <button className={`sb-btn2 ${mode === 'advance' ? 'on' : ''}`} disabled={!playable} onClick={() => (state === 'current' ? session.setHuntMode('advance') : start('advance'))} {...tip(() => 'Segue para o próximo estágio disponível após vencer o chefe')}>Avanço automático</button>
          <button className="sb-btn2" disabled={session.mode !== 'hunt'} onClick={() => { session.returnToRest(); onDone(); }}>Retornar ao descanso</button>
        </div>
      </div>
    </div>
  );
}
