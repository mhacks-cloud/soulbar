// Especialização reconhecida e Núcleo de Alma (menu do personagem).
import { SOUL } from '@/game/data';
import { describeEffects } from '@/game/progression/describe';
import { availableSoulPoints, canRaiseFacet, facetRank, FACET_COST, spentSoulPoints } from '@/game/progression/soul';
import { hybridSpecs, predominantSpec, specScores, SPEC_RECOGNIZED } from '@/game/progression/specs';
import type { GameSession } from '@/game/session';
import { P3Icon } from '../sprites';

export function SpecTab({ session }: { session: GameSession }) {
  const { classId, character: c } = session.state;
  if (!classId) return null;
  const input = { classId, classTree: c.classTree, weaponMastery: c.weaponMastery, skills: c.skills };
  const scores = specScores(input);
  const main = predominantSpec(input);
  const hybrid = hybridSpecs(input);
  return (
    <div className="sb-spec">
      <div className="sb-spec-main">
        <P3Icon name="seal_spec" />
        <div>
          <div className="sb-strong">{main ? main.spec.name : 'Sem especialização predominante'}</div>
          <div className="sb-small sb-muted">
            {main ? `${main.spec.focus} · selo: ${main.spec.seal.text} (${describeEffects(main.spec.seal).join('; ')})` : `Uma especialização é reconhecida a partir de ${SPEC_RECOGNIZED} pontos de investimento.`}
          </div>
          {hybrid.length > 0 && <div className="sb-small" style={{ color: '#e0b04f' }}>Build híbrida: {hybrid.map((h) => h.spec.name).join(' + ')}</div>}
        </div>
      </div>
      <div className="sb-spec-list">
        {scores.map((s) => (
          <div key={s.spec.id} className={`sb-mrow ${main?.spec.id === s.spec.id ? 'sel' : ''}`} title={s.spec.description}>
            <span className="sb-mname">{s.spec.name}</span>
            <span className="sb-small sb-muted sb-spec-focus">{s.spec.focus}</span>
            <span className="sb-pbar"><i style={{ width: `${Math.round(s.progress * 100)}%` }} /></span>
            <span className="sb-mlv">{Math.round(s.progress * 100)}%</span>
          </div>
        ))}
      </div>
      <div className="sb-small sb-muted">
        O título é só o retrato do seu investimento (árvore da classe, maestria das armas e das habilidades do estilo). Ele muda sozinho, não bloqueia nada e nunca troca sua classe.
        {classId === 'archer' && ' Companheiros animais do Caçador ficam para uma fase futura.'}
      </div>
    </div>
  );
}

export function SoulTab({ session }: { session: GameSession }) {
  const soul = session.state.soul;
  const free = availableSoulPoints(soul);
  const earned = new Set(soul.milestones);
  const achievements = SOUL.achievements;
  const done = achievements.filter((a) => earned.has(a.id) || soul.milestones.some((m) => m.startsWith(`${a.id}:`))).length;
  return (
    <div className="sb-soul">
      <div className="sb-soul-head">
        <P3Icon name="seal_soul" />
        <div>
          <div className="sb-strong">Núcleo de Alma</div>
          <div className="sb-small">Pontos livres <b>{free}</b> · investidos {spentSoulPoints(soul)} · total {soul.points}</div>
          <div className="sb-small sb-muted">Permanente: não depende de nível, talentos, habilidades, maestrias ou equipamento. Nada é apagado para evoluir.</div>
        </div>
      </div>
      <div className="sb-facets">
        {SOUL.facets.map((f) => {
          const rank = facetRank(soul, f.id);
          const check = canRaiseFacet(soul, f.id);
          return (
            <div key={f.id} className="sb-facet">
              <div className="sb-facet-top">
                <b>{f.name}</b>
                <span className="sb-small sb-muted">{f.theme}</span>
              </div>
              <div className="sb-facet-ranks">
                {Array.from({ length: SOUL.maxRank }, (_, i) => <i key={i} className={i < rank ? 'on' : i === 4 || i === 9 ? 'seal' : ''} />)}
              </div>
              <div className="sb-small">Por nível: {f.perRank.description}</div>
              {f.seals.map((s) => (
                <div key={s.rank} className={`sb-small ${rank >= s.rank ? 'sb-seal-on' : 'sb-muted'}`}>Selo {s.rank}: {s.description}</div>
              ))}
              <button className="sb-chip" disabled={!check.ok} onClick={() => session.raiseFacet(f.id)} title={check.reason}>
                {rank >= SOUL.maxRank ? 'Completa' : `Evoluir (${FACET_COST[rank]} pt)`}
              </button>
            </div>
          );
        })}
      </div>
      <div className="sb-section">Marcos e conquistas <span className="sb-muted sb-small">({done}/{achievements.length} tipos; primeiros chefes +{SOUL.firstBossKill}, regiões novas +{SOUL.regionDiscovered})</span></div>
      <div className="sb-ach">
        {achievements.map((a) => {
          const got = earned.has(a.id) || soul.milestones.some((m) => m.startsWith(`${a.id}:`));
          return (
            <span key={a.id} className={`sb-ach-item ${got ? 'on' : ''}`} title={a.description}>{a.name} <b>+{a.points}</b></span>
          );
        })}
      </div>
    </div>
  );
}
