// Peças compartilhadas de itens: célula da grade e dica completa do item.
import { createContext, useContext } from 'react';
import { AFFIXES, CLASSES, SKILLS } from '@/game/data';
import { equipRestriction } from '@/game/equipment';
import type { GameSession } from '@/game/session';
import type { EquipmentPreset, ItemInstance, StatKey, StatMod } from '@/game/types';
import { UiIcon } from '../sprites';
import { baseOf, categoryOf, formatDelta, itemIcon, presetItems, rarityOf, requiredLevel, slotName, STAT_LABEL } from '../ui/items';
import type { MenuId } from '../ui/panelDefs';

/** Ações do gerenciador de painéis disponíveis para o conteúdo de um painel. */
export interface PanelApi {
  open: (id: MenuId) => void;
  close: () => void;
  setWide: (on: boolean) => void;
}
export const PanelContext = createContext<PanelApi>({ open: () => {}, close: () => {}, setWide: () => {} });
export const usePanel = () => useContext(PanelContext);

const CATEGORY_LABEL = { weapon: 'Arma', offhand: 'Secundária ou escudo', armor: 'Armadura', accessory: 'Acessório' };
const SKILL_FIELD = { power: 'potência', cooldown: 'recarga', range: 'alcance', mpCost: 'custo de mana' };
const integer = new Intl.NumberFormat('pt-BR');
const affixById = new Map(AFFIXES.map((a) => [a.id, a]));

function ModLine({ mod }: { mod: StatMod }) {
  return <li>{formatDelta(mod.stat, mod.value, mod.op === 'mul')} {STAT_LABEL[mod.stat]}</li>;
}

/** Separa os modificadores do item em básicos (da base) e por afixo, na ordem em que foram gerados. */
export function splitMods(item: ItemInstance) {
  const base = baseOf(item);
  const basicCount = (base?.mods.length ?? 0) + (base?.secondaryMods?.length ?? 0);
  const basic = item.mods.slice(0, basicCount);
  let at = basicCount;
  const affixes = (item.affixes ?? []).map((id) => {
    const def = affixById.get(id);
    const n = def?.mods.length ?? 0;
    const mods = item.mods.slice(at, at + n);
    at += n;
    return { id, name: def?.name ?? id, mods };
  });
  return { basic, affixes, rest: item.mods.slice(at) };
}

export function StatChanges({ changes }: { changes: Partial<Record<StatKey, number>> }) {
  const entries = Object.entries(changes) as [StatKey, number][];
  if (!entries.length) return <span className="sb-muted">Sem alteração nos atributos.</span>;
  return (
    <ul className="sb-tt-list">
      {entries.map(([key, value]) => (
        <li key={key} className={value > 0 ? 'sb-up' : 'sb-down'}>
          <UiIcon name={value > 0 ? 'mark_up' : 'mark_down'} /> {formatDelta(key, value)} {STAT_LABEL[key]}
        </li>
      ))}
    </ul>
  );
}

/** Dica completa: raridade, categoria, requisitos, atributos, afixos, venda e comparação. */
export function ItemTooltip({ session, item, equipped }: { session: GameSession; item: ItemInstance; equipped?: boolean }) {
  const st = session.state;
  const rarity = rarityOf(item);
  const base = baseOf(item);
  const need = requiredLevel(item);
  const restriction = st.classId ? equipRestriction(st.classId, st.character.level, item) : undefined;
  const classBlocked = !!(base?.classes && st.classId && !base.classes.includes(st.classId));
  const { basic, affixes, rest } = splitMods(item);
  const comparison = !equipped ? session.compareEquipment(item.uid) : undefined;
  const block = !equipped ? session.sellBlock(item) : undefined;
  return (
    <div className="sb-tt-item">
      <div className="sb-tt-head">
        <span className="sb-tt-icon" style={{ borderColor: rarity?.color }}><UiIcon name={itemIcon(item)} /></span>
        <div>
          <div className="sb-tt-name" style={{ color: rarity?.color }}>{item.name}</div>
          <div className="sb-muted">{rarity?.name} · {CATEGORY_LABEL[categoryOf(item)]} · {slotName(item.slot === 'ring2' ? 'ring1' : item.slot).replace(' I', '')}</div>
        </div>
      </div>
      {base?.description && <div className="sb-tt-desc">{base.description}</div>}
      <div className={need > st.character.level ? 'sb-down' : ''}>Nível necessário {need} · Nível do item {item.level}</div>
      <div className={classBlocked ? 'sb-down' : ''}>
        {base?.classes ? `Classes: ${base.classes.map((id) => CLASSES[id].name).join(', ')}` : 'Todas as classes'}
      </div>
      {basic.length > 0 && <><div className="sb-tt-sec">Atributos básicos</div><ul className="sb-tt-list">{basic.map((m, i) => <ModLine key={i} mod={m} />)}</ul></>}
      {affixes.length > 0 && (
        <>
          <div className="sb-tt-sec">Afixos</div>
          <ul className="sb-tt-list">
            {affixes.map((a) => <li key={a.id}><span className="sb-tt-affix">{a.name}</span>{a.mods.map((m, i) => <span key={i}> {formatDelta(m.stat, m.value, m.op === 'mul')} {STAT_LABEL[m.stat]}</span>)}</li>)}
            {rest.map((m, i) => <ModLine key={`r${i}`} mod={m} />)}
          </ul>
        </>
      )}
      {base?.skillMods?.length ? (
        <>
          <div className="sb-tt-sec">Habilidades</div>
          <ul className="sb-tt-list">
            {base.skillMods.map(({ skill, mod }) => (
              <li key={`${skill}-${mod.field}`} className="sb-gold">{SKILLS[skill]?.name}: {formatSkillMod(mod)} {SKILL_FIELD[mod.field]}</li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="sb-tt-row">
        <span><UiIcon name="mark_gold" /> Venda: <b className="sb-gold">{integer.format(session.sellValue(item))}</b> ouro</span>
        {item.favorite && <span className="sb-gold"><UiIcon name="mark_lock" /> Protegido</span>}
        {equipped && <span className="sb-up"><UiIcon name="mark_equip" /> Equipado</span>}
      </div>
      {block && !item.favorite && <div className="sb-muted">{block}</div>}
      {comparison && (
        <>
          <div className="sb-tt-sec sb-tt-cmp">
            {comparison.previous && !comparison.reason && <span className="sb-tt-icon sm" style={{ borderColor: rarityOf(comparison.previous)?.color }}><UiIcon name={itemIcon(comparison.previous)} /></span>}
            {comparison.reason ? 'Não pode ser equipado' : comparison.previous ? `Comparado a ${comparison.previous.name}` : `Ao equipar em ${slotName(comparison.slot)}`}
          </div>
          {comparison.reason ? <div className="sb-down">{comparison.reason}</div> : <StatChanges changes={comparison.changes} />}
        </>
      )}
      {!comparison && !equipped && restriction && <div className="sb-down">{restriction}</div>}
    </div>
  );
}

function formatSkillMod(mod: { op: 'add' | 'mul'; value: number }) {
  const n = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return mod.op === 'mul' ? `${n.format(mod.value * 100)}%` : n.format(mod.value);
}

/** Célula de item: ícone, moldura da raridade, nível, proteção e marca de equipado. */
export function ItemCell({ item, selected, equipped, count, dim, title, ...rest }: {
  item?: ItemInstance; selected?: boolean; equipped?: boolean; count?: number; dim?: boolean; title?: string;
} & React.HTMLAttributes<HTMLButtonElement>) {
  const rarity = item && rarityOf(item);
  return (
    <button
      type="button"
      data-uid={item?.uid}
      className={`sb-cell ${item ? 'filled' : 'empty'} ${selected ? 'sel' : ''} ${dim ? 'dim' : ''}`}
      style={rarity ? { ['--rar' as string]: rarity.color } as React.CSSProperties : undefined}
      aria-label={title ?? item?.name ?? 'Espaço vazio'}
      aria-pressed={selected}
      {...rest}
    >
      {item && <UiIcon name={itemIcon(item)} />}
      {item && <span className="sb-cell-lv">{item.level}</span>}
      {item?.favorite && <UiIcon name="mark_lock" className="sb-cell-lock" />}
      {equipped && <UiIcon name="mark_equip" className="sb-cell-eq" />}
      {count !== undefined && <span className="sb-cell-count">{count}</span>}
    </button>
  );
}

/** Ícones dos itens de um preset de equipamento (dicas de presets e builds). */
export function PresetIcons({ session, preset }: { session: GameSession; preset: EquipmentPreset | undefined }) {
  const items = presetItems(session.state.character, preset);
  const total = Object.values(preset ?? {}).filter(Boolean).length;
  if (!total) return <div className="sb-muted">Sem equipamento salvo.</div>;
  return (
    <div className="sb-preset-icons">
      {items.map((item) => <span key={item.uid} className="sb-tt-icon sm" style={{ borderColor: rarityOf(item)?.color }}><UiIcon name={itemIcon(item)} /></span>)}
      {items.length < total && <span className="sb-muted">{total - items.length} já não existe{total - items.length > 1 ? 'm' : ''}</span>}
    </div>
  );
}
