import { RARITIES, SLOTS } from '@/game/data';
import type { GameSession } from '@/game/session';
import type { ItemInstance, StatMod } from '@/game/types';

const STAT_PT: Record<string, string> = { atk: 'Ataque', matk: 'Magia', def: 'Armadura', res: 'Resist.', maxHp: 'Vida', maxMp: 'Mana', crit: 'Crítico', haste: 'Velocidade', block: 'Bloqueio', moveSpeed: 'Movimento', mpRegen: 'Regen. mana', dodge: 'Esquiva' };
const fmt = (m: StatMod) => `${m.value >= 0 ? '+' : ''}${Math.abs(m.value) < 1 ? `${(m.value * 100).toFixed(1)}%` : m.value} ${STAT_PT[m.stat] ?? m.stat}`;
const color = (i: ItemInstance) => RARITIES.find((r) => r.id === i.rarity)?.color ?? '#fff';
const rname = (i: ItemInstance) => RARITIES.find((r) => r.id === i.rarity)?.name ?? '';

export function InventoryMenu({ session }: { session: GameSession }) {
  const c = session.state.character;
  return (
    <div className="sb-cols">
      <div className="sb-col">
        <div className="sb-section">Equipamento</div>
        <div className="sb-slots">
          {SLOTS.map((s) => {
            const it = c.equipment[s.id];
            return (
              <button key={s.id} className="sb-slot" disabled={!it} onClick={() => session.unequip(s.id)} title={it ? `${it.name} — clique para remover` : s.name}>
                <span className="sb-slot-name">{s.name}</span>
                <span style={{ color: it ? color(it) : undefined }}>{it ? it.name : '—'}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="sb-col sb-col-wide">
        <div className="sb-section">
          Mochila ({c.inventory.length}) · Materiais: {Object.entries(c.materials).map(([k, v]) => `${k.replace('_', ' ')} ×${v}`).join(', ') || 'nenhum'}
        </div>
        <div className="sb-list">
          {c.inventory.length === 0 && <div className="sb-muted">Derrote monstros para encontrar equipamentos.</div>}
          {[...c.inventory].reverse().map((it) => (
            <button key={it.uid} className="sb-item" onClick={() => session.equip(it.uid)} title="Clique para equipar">
              <span style={{ color: color(it) }}>{it.name}</span>
              <span className="sb-muted">{rname(it)} · Nv {it.level}</span>
              <span className="sb-small">{it.mods.map(fmt).join(' · ')}</span>
            </button>
          ))}
        </div>
        <div className="sb-muted sb-small">Ferreiro, crafting, desmontagem e comércio: arquitetura preparada (Fase 2+).</div>
      </div>
    </div>
  );
}
