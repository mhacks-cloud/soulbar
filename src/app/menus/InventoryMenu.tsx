import { useState } from 'react';
import { ITEM_BASES, RARITIES, SKILLS, SLOTS } from '@/game/data';
import { describeItem, equipRestriction, INVENTORY_CAPACITY, slotsFor } from '@/game/equipment';
import type { GameSession } from '@/game/session';
import type { ItemInstance, RarityId, SlotId, StatKey } from '@/game/types';
import { Icon } from '../sprites';
import { LootPanel } from './LootPanel';

const STAT: Record<StatKey, string> = {
  atk: 'Dano físico', matk: 'Dano mágico', def: 'Defesa física', res: 'Defesa mágica', maxHp: 'Vida máxima', maxMp: 'Mana máxima',
  crit: 'Crítico', critDmg: 'Dano crítico', haste: 'Velocidade de ataque', block: 'Bloqueio', moveSpeed: 'Movimento',
  hpRegen: 'Regen. de vida', mpRegen: 'Regen. de mana', dodge: 'Esquiva', accuracy: 'Precisão', cdr: 'Redução de recarga',
  penetration: 'Penetração', xpGain: 'Experiência', goldGain: 'Ouro', masteryGain: 'Maestria', offlineGain: 'Eficiência offline',
  potionEff: 'Eficácia de poções', sellValue: 'Valor de venda', resFire: 'Res. fogo', resFrost: 'Res. gelo', resEarth: 'Res. terra',
  resWind: 'Res. vento', resStorm: 'Res. tempestade', resArcane: 'Res. arcana', resHoly: 'Res. sagrada',
};
const FLAT = new Set<StatKey>(['atk', 'matk', 'def', 'res', 'maxHp', 'maxMp', 'moveSpeed', 'hpRegen', 'mpRegen']);
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const format = (stat: StatKey, value: number, multiply = false) => FLAT.has(stat) && !multiply ? number.format(value) : `${number.format(value * 100)}%`;
const rarity = (item: ItemInstance) => RARITIES.find((r) => r.id === item.rarity);
const rank = (item: ItemInstance) => RARITIES.findIndex((r) => r.id === item.rarity);
const slotName = (slot: SlotId) => SLOTS.find((entry) => entry.id === slot)?.name ?? slot;
const itemIcon = (item: ItemInstance) => item.slot === 'mainHand' || item.slot === 'offHand' ? 'icon_swords' : 'icon_inventory';
const SKILL_FIELD = { power: 'potência', cooldown: 'recarga', range: 'alcance', mpCost: 'custo de mana' };

type Selection = { uid: string; slot?: SlotId } | { slot: SlotId; uid?: never };
type Sort = 'recent' | 'slot' | 'rarity' | 'level';

export function InventoryMenu({ session }: { session: GameSession }) {
  const { character: c, classId } = session.state;
  const [selection, select] = useState<Selection>();
  const [type, setType] = useState<SlotId | 'any'>('any');
  const [grade, setGrade] = useState<RarityId | 'any'>('any');
  const [sort, setSort] = useState<Sort>('recent');
  const [compatible, setCompatible] = useState(false);
  const [favorites, setFavorites] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState<string>();
  const [showLoot, setShowLoot] = useState(false);
  const equipped = selection && !selection.uid ? selection.slot : undefined;
  const backpack = selection?.uid ? c.inventory.find((item) => item.uid === selection.uid) : undefined;
  const item = equipped ? c.equipment[equipped] : backpack;
  const comparison = backpack ? session.compareEquipment(backpack.uid, selection?.slot) : undefined;
  const target = comparison?.slot ?? backpack?.slot;
  const list = c.inventory.filter((candidate) => (type === 'any' || slotsFor(candidate).includes(type))
    && (grade === 'any' || candidate.rarity === grade) && (!favorites || candidate.favorite)
    && (!compatible || (classId !== null && !equipRestriction(classId, c.level, candidate)))).reverse();

  if (sort === 'level') list.sort((a, b) => b.level - a.level);
  if (sort === 'rarity') list.sort((a, b) => rank(b) - rank(a) || b.level - a.level);
  if (sort === 'slot') list.sort((a, b) => SLOTS.findIndex((s) => s.id === a.slot) - SLOTS.findIndex((s) => s.id === b.slot));

  const apply = () => {
    if (backpack && target && session.equip(backpack.uid, target)) select({ slot: target });
  };

  if (showLoot) return <LootPanel session={session} onBack={() => setShowLoot(false)} />;

  return (
    <div className="sb-col">
      <div className="sb-row sb-wrap" aria-label="Filtros da mochila">
        <select className="sb-input sb-field" aria-label="Tipo de equipamento" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
          <option value="any">Todos os tipos</option>
          {SLOTS.filter((s) => s.id !== 'ring2').map((s) => <option key={s.id} value={s.id}>{s.id === 'ring1' ? 'Anéis' : s.name}</option>)}
        </select>
        <select className="sb-input sb-field" aria-label="Raridade" value={grade} onChange={(e) => setGrade(e.target.value as typeof grade)}>
          <option value="any">Todas as raridades</option>
          {RARITIES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select className="sb-input sb-field" aria-label="Ordenar por" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="recent">Recentes</option><option value="slot">Tipo</option><option value="rarity">Raridade</option><option value="level">Nível</option>
        </select>
        <label className="sb-toggle"><input type="checkbox" checked={compatible} onChange={(e) => setCompatible(e.target.checked)} />Compatíveis</label>
        <label className="sb-toggle"><input type="checkbox" checked={favorites} onChange={(e) => setFavorites(e.target.checked)} />Favoritos</label>
      </div>
      <div className="sb-inventory-grid">
        <div className="sb-col">
          <div className="sb-row"><strong>Equipamento</strong><button className="sb-chip" title="Equipar os melhores itens compatíveis em todos os slots" onClick={() => session.equipBest()}>Melhores</button></div>
          <div className="sb-list sb-equip-list">
            {SLOTS.map((slot) => {
              const worn = c.equipment[slot.id];
              return <button key={slot.id} className={`sb-slot ${equipped === slot.id ? 'sel' : ''}`} onClick={() => select({ slot: slot.id })} title={worn ? describeItem(worn) : slot.name} aria-pressed={equipped === slot.id}>
                <span className="sb-slot-name">{slot.name}</span>
                <span style={{ color: worn ? rarity(worn)?.color : undefined }}>{worn?.name ?? 'Vazio'} {worn?.favorite && <Icon name="icon_lock" size={9} />}</span>
              </button>;
            })}
          </div>
        </div>
        <div className="sb-col">
          <div className="sb-row"><strong>Mochila {c.inventory.length}/{INVENTORY_CAPACITY}</strong><button className="sb-chip" title="Loot automático: o que fazer quando a mochila encher" onClick={() => setShowLoot(true)}>Loot</button></div>
          <div className="sb-list sb-equip-list">
            {!list.length && <div className="sb-muted">{c.inventory.length ? 'Nenhum item nos filtros atuais.' : 'Encontre equipamentos nas caçadas.'}</div>}
            {list.map((candidate) => (
              <button key={candidate.uid} className={`sb-slot ${backpack?.uid === candidate.uid ? 'sel' : ''}`} onClick={() => select({ uid: candidate.uid })} title={describeItem(candidate)} aria-pressed={backpack?.uid === candidate.uid}>
                <span className="sb-row" style={{ color: rarity(candidate)?.color }}>
                  <Icon name={itemIcon(candidate)} size={11} />{candidate.name}{candidate.favorite && <Icon name="icon_lock" size={9} />}
                </span>
                <span className="sb-muted sb-small">{rarity(candidate)?.name} · Nv {candidate.level}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="sb-col sb-item-details">
          {item ? (
            <>
              <strong style={{ color: rarity(item)?.color }}>{item.name}</strong>
              <p className="sb-copy">{describeItem(item)}</p>
              <p className="sb-muted sb-copy">Nv {item.level} · {rarity(item)?.name} · {slotName(target ?? equipped ?? item.slot)}</p>
              <ul className="sb-stat-changes">{item.mods.map((mod, i) => <li key={i}>{format(mod.stat, mod.value, mod.op === 'mul')} {STAT[mod.stat]}</li>)}</ul>
              {ITEM_BASES.find((base) => base.id === item.base)?.skillMods?.map(({ skill, mod }) => (
                <span key={`${skill}-${mod.field}`} className="sb-gold">{SKILLS[skill]?.name} · {number.format(mod.value * (mod.op === 'mul' ? 100 : 1))}{mod.op === 'mul' ? '%' : ''} {SKILL_FIELD[mod.field]}</span>
              ))}
              {backpack && slotsFor(backpack).length > 1 && <label className="sb-row">Slot
                <select className="sb-input sb-field" value={target} onChange={(e) => select({ uid: backpack.uid, slot: e.target.value as SlotId })}>
                  {slotsFor(backpack).map((slot) => <option key={slot} value={slot}>{slotName(slot)}</option>)}
                </select>
              </label>}
              {comparison?.reason ? <p className="sb-copy sb-warning">{comparison.reason}</p> : comparison && (
                <div>
                  <strong>{comparison.previous ? `Em relação a ${comparison.previous.name}` : 'Alterações ao equipar'}</strong>
                  <ul className="sb-stat-changes">
                    {Object.entries(comparison.changes).map(([key, value]) => <li key={key} className={value < 0 ? 'sb-warning' : 'sb-gold'}>{format(key as StatKey, value)} {STAT[key as StatKey]}</li>)}
                  </ul>
                  {!Object.keys(comparison.changes).length && <span className="sb-muted">Sem alteração nos atributos.</span>}
                </div>
              )}
              <div className="sb-row sb-wrap">
                {backpack ? <button className="sb-chip" disabled={!!comparison?.reason} onClick={apply}>Equipar</button>
                  : equipped && <button className="sb-chip" disabled={item.favorite} onClick={() => { if (session.unequip(equipped)) select({ uid: item.uid }); }}>Desequipar</button>}
                <button className={`sb-chip ${item.favorite ? 'on' : ''}`} aria-pressed={!!item.favorite} onClick={() => session.toggleFavorite(item.uid)}>{item.favorite ? 'Remover proteção' : 'Proteger item'}</button>
                {backpack && !item.favorite && (confirmDiscard === item.uid ? (
                  <>
                    <button className="sb-chip danger" onClick={() => { if (session.discardItem(item.uid)) select(undefined); setConfirmDiscard(undefined); }}>Confirmar descarte</button>
                    <button className="sb-chip" onClick={() => setConfirmDiscard(undefined)}>Cancelar</button>
                  </>
                ) : <button className="sb-chip danger" onClick={() => setConfirmDiscard(item.uid)}>Descartar…</button>)}
              </div>
            </>
          ) : equipped ? (
            <>
              <strong>{slotName(equipped)}</strong>
              <button className="sb-chip" onClick={() => session.equipBest(equipped)}>Equipar melhor compatível</button>
            </>
          ) : <span className="sb-muted">Selecione um item para ver os atributos e comparar.</span>}
        </div>
      </div>
      <details>
        <summary>Materiais ({Object.keys(c.materials).length} tipos)</summary>
        {Object.entries(c.materials).map(([name, count]) => <span key={name} className="sb-material">{name.replaceAll('_', ' ')} ×{count}</span>)}
      </details>
    </div>
  );
}
