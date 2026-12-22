// Personagem: sprite animado no centro com os slots de equipamento ao redor,
// presets de equipamento e a ficha de atributos por categoria (com a origem
// de cada bônus). As abas de especialização e Núcleo de Alma continuam aqui.
import { useEffect, useState } from 'react';
import { CLASSES, SKILLS } from '@/game/data';
import { heroWeapon } from '@/game/combat/factory';
import { slotsFor } from '@/game/equipment';
import { BONUS_DEFS, describeBonus, type BonusKey } from '@/game/progression/bonuses';
import { heroBuild } from '@/game/progression/build';
import { bonusBreakdown, statBreakdown } from '@/game/progression/breakdown';
import { proficiencyLevel } from '@/game/progression/classTree';
import { xpToNext } from '@/game/progression/leveling';
import { skillMasteryLevel } from '@/game/progression/skills';
import { availableSoulPoints } from '@/game/progression/soul';
import type { GameSession } from '@/game/session';
import type { AttributeKey, SlotId, StatKey } from '@/game/types';
import { SpriteAnim, UiIcon } from '../sprites';
import { formatDelta, formatStat, itemIcon, rarityOf, slotName, slotSilhouette, STAT_LABEL } from '../ui/items';
import { beginDrag, registerDrop, tip, useDrag } from '../ui/overlay';
import { SoulTab, SpecTab } from '../menus/SoulTab';
import { ItemTooltip, PresetIcons, usePanel } from './itemView';

const LEFT: SlotId[] = ['head', 'neck', 'chest', 'hands', 'legs', 'feet'];
const RIGHT: SlotId[] = ['mainHand', 'offHand', 'ring1', 'ring2', 'artifact'];
const ATTRS: [AttributeKey, string, string][] = [
  ['str', 'FOR', 'Força'], ['dex', 'DES', 'Destreza'], ['int', 'INT', 'Inteligência'], ['vit', 'VIT', 'Vitalidade'], ['wis', 'SAB', 'Sabedoria'],
];
const integer = new Intl.NumberFormat('pt-BR');
const num1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

type Row = { stat: StatKey; label?: string } | { bonus: BonusKey; label: string };
type Sheet = 'general' | 'combat' | 'defense' | 'resources' | 'progress';
export const SHEETS: { id: Sheet; label: string; short: string; rows: Row[] }[] = [
  { id: 'general', label: 'Geral', short: 'Geral', rows: [] },
  {
    id: 'combat', label: 'Combate', short: 'Comb.', rows: [
      { stat: 'atk' }, { stat: 'matk' }, { stat: 'haste' }, { stat: 'crit' }, { stat: 'critDmg' }, { stat: 'accuracy' }, { stat: 'penetration' },
      { bonus: 'physDamage', label: 'Bônus de dano físico' }, { bonus: 'magicDamage', label: 'Bônus de dano mágico' }, { bonus: 'skillDamage', label: 'Dano de habilidades' },
      { bonus: 'aoeDamage', label: 'Dano em área' }, { bonus: 'bossDamage', label: 'Dano contra chefes' },
    ],
  },
  {
    id: 'defense', label: 'Defesa', short: 'Def.', rows: [
      { stat: 'maxHp' }, { stat: 'def', label: 'Defesa física' }, { stat: 'res' }, { stat: 'block' }, { stat: 'dodge' }, { stat: 'hpRegen', label: 'Regeneração' },
      { bonus: 'damageReduction', label: 'Redução de dano' },
      { stat: 'resFire' }, { stat: 'resFrost' }, { stat: 'resEarth' }, { stat: 'resWind' }, { stat: 'resStorm' }, { stat: 'resArcane' }, { stat: 'resHoly' },
    ],
  },
  {
    id: 'resources', label: 'Recursos', short: 'Rec.', rows: [
      { stat: 'maxMp' }, { stat: 'mpRegen' }, { bonus: 'manaCost', label: 'Redução de custos' }, { stat: 'cdr' },
      { bonus: 'manaOnKill', label: 'Mana ao abater' }, { bonus: 'hpOnKill', label: 'Vida ao abater' }, { bonus: 'lifeSteal', label: 'Roubo de vida' },
    ],
  },
  {
    id: 'progress', label: 'Progressão', short: 'Prog.', rows: [
      { stat: 'xpGain' }, { stat: 'goldGain' }, { bonus: 'materialFind', label: 'Bônus de coleta' }, { bonus: 'dropRarity', label: 'Raridade dos drops' },
      { stat: 'masteryGain' }, { stat: 'offlineGain' }, { stat: 'sellValue' },
    ],
  },
];
/** Bônus já mostrados nas abas; os demais aparecem em "Outros bônus". */
const SHOWN_BONUS = new Set(SHEETS.flatMap((s) => s.rows.flatMap((r) => ('bonus' in r ? [r.bonus] : []))));

function fmtBonus(key: BonusKey, value: number) {
  const def = BONUS_DEFS[key] as { flat?: string };
  return def.flat !== undefined ? `${num1.format(value)}${def.flat}` : `${num1.format(value * 100)}%`;
}

function StatTip({ session, stat }: { session: GameSession; stat: StatKey }) {
  const b = statBreakdown(session.state, stat);
  return (
    <div className="sb-tt-break">
      <b>{STAT_LABEL[stat]}</b>
      <table><tbody>
        <tr><td>Base (classe, nível e atributos)</td><td>{formatStat(stat, b.base)}</td></tr>
        {b.lines.map((l) => (
          <tr key={l.label}><td>{l.label}</td><td>{[l.add ? formatDelta(stat, l.add) : '', l.mul ? formatDelta(stat, l.mul, true) : ''].filter(Boolean).join(' ')}</td></tr>
        ))}
        {b.converts.map((cv) => <tr key={`c${cv.label}`}><td>{cv.label} (conversão)</td><td>{formatDelta(stat, cv.value)}</td></tr>)}
        <tr className="sb-tt-total"><td>Total</td><td>{formatStat(stat, b.final)}</td></tr>
      </tbody></table>
      {b.capped && <div className="sb-muted">Limitado ao teto do atributo.</div>}
      {!b.lines.length && !b.converts.length && <div className="sb-muted">Sem bônus de outras fontes.</div>}
    </div>
  );
}

function BonusTip({ session, bonus, label }: { session: GameSession; bonus: BonusKey; label: string }) {
  const b = bonusBreakdown(session.state, bonus);
  return (
    <div className="sb-tt-break">
      <b>{label}</b>
      <table><tbody>
        {b.lines.map((l) => <tr key={l.label}><td>{l.label}</td><td>{fmtBonus(bonus, l.value)}</td></tr>)}
        <tr className="sb-tt-total"><td>Total</td><td>{fmtBonus(bonus, b.total)}</td></tr>
      </tbody></table>
      <div className="sb-muted">Teto {fmtBonus(bonus, b.cap)}. {b.lines.length ? '' : 'Nenhuma fonte ativa.'}</div>
    </div>
  );
}

function EquipSlot({ session, slot }: { session: GameSession; slot: SlotId }) {
  const item = session.state.character.equipment[slot];
  const drag = useDrag();
  useEffect(() => registerDrop(`slot:${slot}`, (p) => {
    if (p.from === 'bag') session.equip(p.uid, slot);
    else if (p.from === 'slot' && p.slot !== slot) {
      // anéis trocam de dedo; outros slots não aceitam
      const moving = session.state.character.equipment[p.slot as SlotId];
      if (moving && slotsFor(moving).includes(slot)) {
        session.unequip(p.slot as SlotId);
        session.equip(moving.uid, slot);
      }
    }
  }), [session, slot]);
  const dragged = drag && (drag.payload.from === 'bag'
    ? session.state.character.inventory.find((i) => i.uid === drag.payload.uid)
    : session.state.character.equipment[drag.payload.slot as SlotId]);
  const accepts = !!dragged && slotsFor(dragged).includes(slot);
  const rarity = item && rarityOf(item);
  return (
    <button
      type="button"
      className={`sb-eslot ${item ? 'filled' : 'empty'} ${accepts ? 'accept' : ''}`}
      data-drop={`slot:${slot}`}
      style={rarity ? { ['--rar' as string]: rarity.color } as React.CSSProperties : undefined}
      aria-label={item ? `${slotName(slot)}: ${item.name}` : `${slotName(slot)} vazio`}
      onPointerDown={(e) => { if (item) beginDrag(e, { uid: item.uid, icon: itemIcon(item), from: 'slot', slot }); }}
      onDoubleClick={() => { if (item) session.unequip(slot); }}
      onContextMenu={(e) => { e.preventDefault(); if (item) session.unequip(slot); }}
      {...tip(() => item ? <ItemTooltip session={session} item={item} equipped /> : <div><b>{slotName(slot)}</b><div className="sb-muted">Vazio. Arraste um item da mochila ou dê duplo clique nele.</div></div>)}
    >
      <UiIcon name={item ? itemIcon(item) : slotSilhouette(slot)} />
      {item?.favorite && <UiIcon name="mark_lock" className="sb-cell-lock" />}
    </button>
  );
}

function Presets({ session }: { session: GameSession }) {
  const builds = session.state.character.builds.filter((b) => b.equipment);
  const [sel, setSel] = useState('');
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const chosen = builds.find((b) => b.id === sel) ?? builds[0];
  if (naming) {
    return (
      <div className="sb-row sb-presets">
        <input className="sb-input" autoFocus maxLength={24} placeholder="Nome do preset" aria-label="Nome do preset" value={name}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { session.saveBuild(name.trim() || 'Preset'); setNaming(false); setName(''); } }} />
        <button className="sb-btn2" onClick={() => { session.saveBuild(name.trim() || 'Preset'); setNaming(false); setName(''); }}>Salvar</button>
        <button className="sb-btn2" onClick={() => setNaming(false)}>×</button>
      </div>
    );
  }
  return (
    <div className="sb-row sb-presets">
      <select className="sb-input sb-field" aria-label="Preset de equipamento" value={chosen?.id ?? ''} onChange={(e) => setSel(e.target.value)} disabled={!builds.length}>
        {!builds.length && <option value="">Nenhum</option>}
        {builds.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <button className="sb-btn2" disabled={!chosen} onClick={() => chosen && session.applyEquipmentPreset(chosen.id)} {...tip(() => <div><div>Equipa só os itens do preset (sem trocar talentos ou habilidades)</div>{chosen && <PresetIcons session={session} preset={chosen.equipment} />}</div>)}>Aplicar</button>
      <button className="sb-btn2" onClick={() => setNaming(true)} {...tip(() => 'Salva o equipamento atual como build (também guarda habilidades e prioridades)')}>Salvar</button>
      <button className="sb-btn2" onClick={() => session.equipBest()} {...tip(() => 'Equipar os melhores itens compatíveis em todos os slots')}>Melhores</button>
    </div>
  );
}

function SheetView({ session }: { session: GameSession }) {
  const [sheet, setSheet] = useState<Sheet>('general');
  const st = session.state;
  const c = st.character;
  const build = heroBuild(st);
  const s = build.stats;
  const current = SHEETS.find((x) => x.id === sheet)!;
  const weapon = heroWeapon(st);
  const others = (Object.keys(build.bonus) as BonusKey[]).filter((k) => build.bonus[k] && !SHOWN_BONUS.has(k));
  const skillMasteries = Object.entries(c.skills).filter(([id]) => SKILLS[id]?.classId === st.classId).map(([, p]) => skillMasteryLevel(p));
  return (
    <div className="sb-sheet">
      <div className="sb-sheet-tabs" role="tablist">
        {SHEETS.map((x) => <button key={x.id} role="tab" aria-selected={sheet === x.id} className={`sb-tab2 ${sheet === x.id ? 'on' : ''}`} onClick={() => setSheet(x.id)} aria-label={x.label} {...tip(() => x.label)}>{x.short}</button>)}
      </div>
      <div className="sb-sheet-rows">
        <div className="sb-sec2" {...tip(() => "Passe o mouse num valor para ver de onde vem cada bônus")}>{current.label.toUpperCase()}</div>
        {sheet === 'general' ? (
          <>
            <div className="sb-srow"><span>Nome</span><b>{st.name}</b></div>
            <div className="sb-srow"><span>Classe</span><b>{CLASSES[st.classId!].name}</b></div>
            <div className="sb-srow"><span>Nível</span><b>{c.level}</b></div>
            <div className="sb-srow"><span>Experiência</span><b>{integer.format(c.xp)}/{integer.format(xpToNext(c.level))}</b></div>
            <div className="sb-srow" {...tip(() => 'Reconhecida pelo investimento na árvore da classe, maestrias e habilidades do estilo')}><span>Especialização</span><b>{build.spec?.spec.name ?? '—'}</b></div>
            <div className="sb-sec2">Atributos básicos {c.attrPoints > 0 && <em>{c.attrPoints} pts</em>}</div>
            {ATTRS.map(([k, short, label]) => (
              <div key={k} className="sb-srow" {...tip(() => `${label}: distribua pontos ao subir de nível`)}>
                <span>{short}</span><b>{c.attributes[k]}</b>
                <button className="sb-plus" aria-label={`Aumentar ${label}`} disabled={c.attrPoints <= 0} onClick={() => session.spendAttribute(k)}>+</button>
              </div>
            ))}
          </>
        ) : (
          <>
            {current.rows.map((r) => 'stat' in r ? (
              <div key={r.stat} className="sb-srow" {...tip(() => <StatTip session={session} stat={r.stat} />)}>
                <span>{r.label ?? STAT_LABEL[r.stat]}</span><b>{formatStat(r.stat, s[r.stat])}</b>
              </div>
            ) : (
              <div key={r.bonus} className={`sb-srow ${build.bonus[r.bonus] ? '' : 'zero'}`} {...tip(() => <BonusTip session={session} bonus={r.bonus} label={r.label} />)}>
                <span>{r.label}</span><b>{fmtBonus(r.bonus, build.bonus[r.bonus])}</b>
              </div>
            ))}
            {sheet === 'progress' && (
              <>
                <div className="sb-sec2">Maestrias</div>
                <div className="sb-srow"><span>Maestria da arma</span><b>Nv {build.weaponLevel}</b></div>
                <div className="sb-srow"><span>Proficiência de classe</span><b>Nv {proficiencyLevel(c.classProficiency)}</b></div>
                <div className="sb-srow" {...tip(() => `Maestria das habilidades aprendidas. Arma atual: ${weapon || '—'}.`)}><span>Maestria de habilidades</span><b>{skillMasteries.length ? `máx. Nv ${Math.max(...skillMasteries)}` : '—'}</b></div>
                <div className="sb-srow"><span>Núcleo de Alma</span><b>{st.soul.points} pts ({availableSoulPoints(st.soul)} livres)</b></div>
                <div className="sb-srow"><span>Abates · chefes · quedas</span><b>{integer.format(st.stats.kills)} · {st.stats.bossKills} · {st.stats.deaths}</b></div>
                {others.length > 0 && <div className="sb-sec2">Outros bônus</div>}
                {others.map((k) => <div key={k} className="sb-srow sb-srow-wrap" {...tip(() => <BonusTip session={session} bonus={k} label={BONUS_DEFS[k].label} />)}><span>{describeBonus({ key: k, value: build.bonus[k] })}</span></div>)}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function CharacterPanel({ session }: { session: GameSession }) {
  const panel = usePanel();
  const [tab, setTab] = useState<'equip' | 'spec' | 'soul'>('equip');
  useEffect(() => {
    panel.setWide(tab !== 'equip');
    return () => panel.setWide(false);
  }, [tab, panel]);
  const st = session.state;
  if (!st.classId) return null;
  const c = st.character;
  return (
    <div className="sb-char">
      <div className="sb-tabs2" role="tablist">
        <button role="tab" aria-selected={tab === 'equip'} className={`sb-tab2 ${tab === 'equip' ? 'on' : ''}`} onClick={() => setTab('equip')}>Equipamento</button>
        <button role="tab" aria-selected={tab === 'spec'} className={`sb-tab2 ${tab === 'spec' ? 'on' : ''}`} onClick={() => setTab('spec')}>Especialização</button>
        <button role="tab" aria-selected={tab === 'soul'} className={`sb-tab2 ${tab === 'soul' ? 'on' : ''}`} onClick={() => setTab('soul')}>Núcleo de Alma</button>
      </div>
      {tab === 'spec' ? <SpecTab session={session} /> : tab === 'soul' ? <SoulTab session={session} /> : (
        <div className="sb-char-body">
          <div className="sb-doll-col">
            <div className="sb-doll">
              <div className="sb-doll-slots">{LEFT.map((slot) => <EquipSlot key={slot} session={session} slot={slot} />)}</div>
              <div className="sb-doll-hero">
                <SpriteAnim anim={`hero_${st.classId}_idle`} scale={1} box={60} />
                <span className="sb-doll-floor" />
              </div>
              <div className="sb-doll-slots">{RIGHT.map((slot) => <EquipSlot key={slot} session={session} slot={slot} />)}</div>
            </div>
            <div className="sb-doll-info">
              <b>{CLASSES[st.classId].name}</b> · Nv {c.level}
              <span className="sb-xpbar" {...tip(() => `${integer.format(c.xp)} / ${integer.format(xpToNext(c.level))} XP`)}><i style={{ width: `${Math.min(100, (c.xp / xpToNext(c.level)) * 100)}%` }} /></span>
            </div>
            <Presets session={session} />
          </div>
          <SheetView session={session} />
        </div>
      )}
    </div>
  );
}
