// Inventário: mochila em grade, filtros, busca, ordenação, proteção, venda
// (individual e em massa, com confirmação) e acesso à coleta automática.
import { useEffect, useMemo, useState } from 'react';
import { RARITIES } from '@/game/data';
import { equippedItems, equipRestriction, INVENTORY_CAPACITY } from '@/game/equipment';
import type { GameSession } from '@/game/session';
import type { ItemInstance, RarityId } from '@/game/types';
import { UiIcon } from '../sprites';
import { BAG_FILTERS, filterItems, itemIcon, normalize, SORT_LABEL, sortItems, type BagFilter, type BagSort } from '../ui/items';
import { beginDrag, registerDrop, tip } from '../ui/overlay';
import { LootPanel } from '../menus/LootPanel';
import { ItemCell, ItemTooltip, usePanel } from './itemView';

const COLS = 12;
const integer = new Intl.NumberFormat('pt-BR');
const MATERIAL_NAME: Record<string, string> = { cinza_profana: 'Cinza Profana', osso_rachado: 'Osso Rachado', seiva_negra: 'Seiva Negra' };
export const materialName = (id: string) => MATERIAL_NAME[id] ?? id.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

export function InventoryPanel({ session }: { session: GameSession }) {
  const panel = usePanel();
  const { character: c, classId } = session.state;
  const [filter, setFilter] = useState<BagFilter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<BagSort>('recent');
  const [compatible, setCompatible] = useState(false);
  const [onlyProtected, setOnlyProtected] = useState(false);
  const [showEquipped, setShowEquipped] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'bag' | 'loot' | 'mass'>('bag');
  const [confirmSell, setConfirmSell] = useState(false);

  useEffect(() => {
    panel.setWide(view === 'loot');
    return () => panel.setWide(false);
  }, [view, panel]);
  // soltar um equipamento na mochila = desequipar
  useEffect(() => registerDrop('bag', (p) => { if (p.from === 'slot' && p.slot) session.unequip(p.slot as never); }), [session]);

  const equipped = useMemo(() => new Set(equippedItems(c.equipment).map((i) => i.uid)), [c.equipment]);
  const pool = showEquipped ? [...equippedItems(c.equipment), ...c.inventory] : c.inventory;
  const list = sortItems(
    filterItems(pool, filter, query, (item) => (!compatible || (classId !== null && !equipRestriction(classId, c.level, item))) && (!onlyProtected || !!item.favorite)),
    sort,
    (item) => session.sellValue(item),
  );
  // a seleção só guarda itens que ainda estão na mochila
  const chosen = c.inventory.filter((item) => selected.has(item.uid));
  const single = chosen.length === 1 ? chosen[0] : undefined;
  const quote = session.sellQuote(chosen.map((i) => i.uid));
  const materials = Object.entries(c.materials).filter(([id, n]) => n > 0 && (!query || normalize(materialName(id)).includes(normalize(query))));

  const click = (item: ItemInstance, e: React.MouseEvent) => {
    setConfirmSell(false);
    if (equipped.has(item.uid)) return;
    setSelected((prev) => {
      if (e.ctrlKey || e.shiftKey || e.metaKey) {
        const next = new Set(prev);
        if (next.has(item.uid)) next.delete(item.uid); else next.add(item.uid);
        return next;
      }
      return prev.size === 1 && prev.has(item.uid) ? new Set() : new Set([item.uid]);
    });
  };

  if (view === 'loot') return <LootPanel session={session} onBack={() => setView('bag')} />;
  if (view === 'mass') return <MassSell session={session} onBack={() => setView('bag')} />;

  const cells = filter === 'material'
    ? materials.map(([id, n]) => (
      <span key={id} className="sb-cell filled mat" {...tip(() => <div><b>{materialName(id)}</b><div className="sb-muted">Material · ×{n}</div><div className="sb-muted">Usado em sistemas futuros (ferreiro e crafting).</div></div>)}>
        <UiIcon name={`mat_${id}`} /><span className="sb-cell-count">{n}</span>
      </span>
    ))
    : list.map((item) => (
      <ItemCell
        key={item.uid}
        item={item}
        equipped={equipped.has(item.uid)}
        selected={selected.has(item.uid)}
        onClick={(e) => click(item, e)}
        onDoubleClick={() => { if (!equipped.has(item.uid)) session.equip(item.uid); }}
        onPointerDown={(e) => { if (!equipped.has(item.uid)) beginDrag(e, { uid: item.uid, icon: itemIcon(item), from: 'bag' }); }}
        onContextMenu={(e) => { e.preventDefault(); session.toggleFavorite(item.uid); }}
        {...tip(() => <ItemTooltip session={session} item={item} equipped={equipped.has(item.uid)} />)}
      />
    ));
  const filled = cells.length;
  const totalCells = Math.max(INVENTORY_CAPACITY, Math.ceil(filled / COLS) * COLS);

  return (
    <div className="sb-inv">
      <div className="sb-inv-bar">
        <div className="sb-cat-tabs" role="tablist" aria-label="Categorias">
          {BAG_FILTERS.map((f) => (
            <button key={f.id} role="tab" aria-selected={filter === f.id} className={`sb-cat-tab ${filter === f.id ? 'on' : ''}`} aria-label={f.label} onClick={() => setFilter(f.id)} {...tip(() => f.label)}>
              <UiIcon name={f.icon} />
            </button>
          ))}
        </div>
        <input className="sb-input sb-inv-search" placeholder="Pesquisar…" aria-label="Pesquisar por nome" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="sb-inv-bar">
        <label className="sb-row" {...tip(() => 'Ordenar a mochila')}><UiIcon name="mark_diamond" />
          <select className="sb-input sb-field" value={sort} onChange={(e) => setSort(e.target.value as BagSort)} aria-label="Ordenar por">
            {(Object.keys(SORT_LABEL) as BagSort[]).map((k) => <option key={k} value={k}>{SORT_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="sb-toggle" {...tip(() => 'Só itens que sua classe e nível podem usar')}><input type="checkbox" checked={compatible} onChange={(e) => setCompatible(e.target.checked)} />Usáveis</label>
        <label className="sb-toggle" {...tip(() => 'Só itens protegidos (não são vendidos nem descartados)')}><input type="checkbox" checked={onlyProtected} onChange={(e) => setOnlyProtected(e.target.checked)} /><UiIcon name="mark_lock" />Protegidos</label>
        <label className="sb-toggle" {...tip(() => 'Equipados: mostrar também os itens em uso (não ocupam a mochila)')}><input type="checkbox" checked={showEquipped} onChange={(e) => setShowEquipped(e.target.checked)} /><UiIcon name="mark_equip" /></label>
      </div>
      <div className="sb-grid" data-drop="bag" style={{ gridTemplateColumns: `repeat(${COLS}, 20px)` }} role="grid" aria-label="Mochila">
        {cells}
        {Array.from({ length: Math.max(0, totalCells - filled) }, (_, i) => <span key={`e${i}`} className="sb-cell empty" aria-hidden />)}
      </div>
      {filter !== 'material' && !list.length && <div className="sb-muted sb-small">{c.inventory.length ? 'Nenhum item com estes filtros.' : 'Encontre equipamentos nas caçadas.'}</div>}
      <div className="sb-inv-foot">
        <span className={`sb-cap ${c.inventory.length >= INVENTORY_CAPACITY ? 'full' : ''}`} {...tip(() => 'Ocupação da mochila. Cheia, o loot automático decide o que fazer com os achados.')}>
          <span className="sb-cap-bar"><i style={{ width: `${Math.min(100, (c.inventory.length / INVENTORY_CAPACITY) * 100)}%` }} /></span>
          {c.inventory.length}/{INVENTORY_CAPACITY}
        </span>
        <span className="sb-gold"><UiIcon name="mark_gold" /> {integer.format(c.gold)}</span>
        <span className="sb-spacer" />
        <button className="sb-btn2" onClick={() => setView('mass')} {...tip(() => 'Venda em massa: vários itens por raridade, com confirmação')}>Vender lote</button>
        <button className="sb-btn2" onClick={() => setView('loot')} {...tip(() => 'Coleta automática: o que fazer com os achados quando a mochila está cheia')}>Coleta auto.</button>
      </div>
      <div className="sb-inv-foot">
        {chosen.length === 0 ? (
          <span className="sb-muted sb-small">Clique seleciona · Ctrl soma · duplo clique equipa · botão direito protege</span>
        ) : (
          <>
            <span className="sb-small">{single ? single.name : `${chosen.length} selecionados`}</span>
            <span className="sb-spacer" />
            {single && <button className="sb-btn2" disabled={!!session.compareEquipment(single.uid)?.reason} onClick={() => { if (session.equip(single.uid)) setSelected(new Set()); }}>Equipar</button>}
            {single && <button className={`sb-btn2 ${single.favorite ? 'on' : ''}`} onClick={() => session.toggleFavorite(single.uid)}>{single.favorite ? 'Desproteger' : 'Proteger'}</button>}
            {confirmSell ? (
              <>
                <button className="sb-btn2 danger" onClick={() => { session.sellItems(quote.items.map((i) => i.uid)); setSelected(new Set()); setConfirmSell(false); }}>Confirmar +{integer.format(quote.gold)}</button>
                <button className="sb-btn2" onClick={() => setConfirmSell(false)}>Cancelar</button>
              </>
            ) : (
              <button className="sb-btn2 danger" disabled={!quote.items.length} onClick={() => setConfirmSell(true)}
                {...tip(() => quote.blocked ? `${quote.blocked} item(ns) protegido(s) ou de build ficam de fora.` : 'Vender a seleção')}>
                Vender{quote.items.length ? ` (${integer.format(quote.gold)})` : ''}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Venda em massa por raridade: mostra quantos itens e quanto ouro antes de confirmar. */
function MassSell({ session, onBack }: { session: GameSession; onBack: () => void }) {
  const c = session.state.character;
  const [rarities, setRarities] = useState<Set<RarityId>>(new Set(['common']));
  const [unusable, setUnusable] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const classId = session.state.classId;
  const candidates = c.inventory.filter((item) => rarities.has(item.rarity)
    && (!unusable || (classId !== null && !!equipRestriction(classId, 999, item))));
  const quote = session.sellQuote(candidates.map((i) => i.uid));
  return (
    <div className="sb-col sb-mass">
      <div className="sb-row"><button className="sb-btn2" onClick={onBack}>Voltar à mochila</button><b>Venda em massa</b></div>
      <div className="sb-small sb-muted">Raridades a vender:</div>
      <div className="sb-row sb-wrap">
        {RARITIES.map((r) => (
          <button key={r.id} className={`sb-btn2 ${rarities.has(r.id) ? 'on' : ''}`} style={{ color: r.color }} aria-pressed={rarities.has(r.id)}
            onClick={() => { setConfirm(false); setRarities((prev) => { const next = new Set(prev); if (next.has(r.id)) next.delete(r.id); else next.add(r.id); return next; }); }}>{r.name}</button>
        ))}
      </div>
      <label className="sb-toggle"><input type="checkbox" checked={unusable} onChange={(e) => { setConfirm(false); setUnusable(e.target.checked); }} />Só itens que minha classe não usa</label>
      <div className="sb-mass-sum">
        <span>{quote.items.length} itens · <b className="sb-gold">+{integer.format(quote.gold)} ouro</b></span>
        {quote.blocked > 0 && <span className="sb-muted">{quote.blocked} protegidos ou usados em builds ficam de fora</span>}
      </div>
      <div className="sb-row">
        {confirm ? (
          <>
            <button className="sb-btn2 danger" onClick={() => { session.sellItems(quote.items.map((i) => i.uid)); setConfirm(false); onBack(); }}>Confirmar venda de {quote.items.length}</button>
            <button className="sb-btn2" onClick={() => setConfirm(false)}>Cancelar</button>
          </>
        ) : (
          <button className="sb-btn2 danger" disabled={!quote.items.length} onClick={() => setConfirm(true)}>Vender {quote.items.length} itens…</button>
        )}
      </div>
      <p className="sb-small sb-muted sb-copy">Itens equipados, protegidos ou usados em builds salvas nunca são vendidos. O preço segue a mesma regra do loot automático.</p>
    </div>
  );
}
