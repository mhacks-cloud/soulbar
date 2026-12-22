import { RARITIES } from '@/game/data';
import { INVENTORY_CAPACITY } from '@/game/equipment';
import type { GameSession } from '@/game/session';
import type { LootAction, RarityId } from '@/game/types';
import { UiIcon } from '../sprites';
import { baseByName, baseIcon } from '../ui/items';

const ACTION: Record<LootAction, string> = { sold: 'Vendido', replaced: 'Descartado', lost: 'Perdido' };
const ACTION_HINT: Record<LootAction, string> = {
  sold: 'Trocado por ouro',
  replaced: 'Saiu da mochila para dar lugar a um item melhor',
  lost: 'Achado que não coube na mochila',
};
const SUMMARY: [LootAction, string][] = [['sold', 'vendidos'], ['replaced', 'descartados'], ['lost', 'perdidos']];
const integer = new Intl.NumberFormat('pt-BR');
const date = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function LootPanel({ session, onBack }: { session: GameSession; onBack: () => void }) {
  const { lootRules: rules, lootReport: report, inventory } = session.state.character;
  const toggle = (id: RarityId) => session.setLootRules({
    sellRarities: rules.sellRarities.includes(id) ? rules.sellRarities.filter((chosen) => chosen !== id) : [...rules.sellRarities, id],
  });
  const total = report.sold + report.replaced + report.lost;

  return (
    <div className="sb-col">
      <div className="sb-row">
        <button className="sb-chip" onClick={onBack}>Voltar à mochila</button>
        <span className="sb-muted">Só age com a mochila cheia ({inventory.length}/{INVENTORY_CAPACITY}).</span>
      </div>
      <div className="sb-loot">
        <div className="sb-col">
          <strong>Vender estas raridades</strong>
          <div className="sb-row sb-wrap">
            {RARITIES.map((rarity) => {
              const on = rules.sellRarities.includes(rarity.id);
              return <button key={rarity.id} className={`sb-chip ${on ? 'on' : ''}`} style={{ color: rarity.color }} aria-pressed={on} title={`${on ? 'Parar de vender' : 'Vender'} itens de raridade ${rarity.name}`} onClick={() => toggle(rarity.id)}>{rarity.name}</button>;
            })}
          </div>
          <label className="sb-toggle">
            <input type="checkbox" checked={rules.replaceInferior} onChange={(e) => session.setLootRules({ replaceInferior: e.target.checked })} />
            Substituir itens inferiores
          </label>
          <p className="sb-copy sb-muted">O item trocado é descartado, sem ouro. A raridade conta primeiro; depois, servir para a sua classe e o nível.</p>
          <p className="sb-copy sb-muted">Nunca saem itens equipados, protegidos ou usados em builds salvas.</p>
        </div>
        <div className="sb-col sb-item-details">
          <div className="sb-row">
            <strong>Relatório</strong>
            <span className="sb-muted">desde {date.format(report.since)}</span>
            <span className="sb-spacer" />
            <button className="sb-chip" disabled={!total} onClick={() => session.clearLootReport()}>Limpar</button>
          </div>
          {SUMMARY.map(([action, label]) => (
            <div key={action} className="sb-row sb-wrap sb-loot-summary" title={ACTION_HINT[action]}>
              <span className={action === 'lost' && report.lost ? 'sb-warning' : undefined}>{integer.format(report[action])} {label}</span>
              {action === 'sold' && report.gold > 0 && <span className="sb-gold">+{integer.format(report.gold)} ouro</span>}
              {RARITIES.filter(({ id }) => report.rarities[action][id]).map((rarity) => (
                <span key={rarity.id} className="sb-small" style={{ color: rarity.color }}>{rarity.name} {integer.format(report.rarities[action][rarity.id]!)}</span>
              ))}
            </div>
          ))}
          <div className="sb-list sb-loot-list">
            {!total && <span className="sb-muted">Nenhum item vendido ou descartado.</span>}
            {report.entries.map((entry, index) => {
              const rarity = RARITIES.find((candidate) => candidate.id === entry.rarity);
              return <div key={report.entries.length - index} className="sb-row" title={ACTION_HINT[entry.action]}>
                <span className={`sb-loot-action ${entry.action === 'lost' ? 'sb-warning' : 'sb-muted'}`}>{ACTION[entry.action]}</span>
                <UiIcon name={baseIcon(entry.base ?? baseByName(entry.name) ?? '', entry.level, entry.rarity)} className="sb-loot-icon" />
                <span style={{ color: rarity?.color }}>{entry.name}</span>
                <span className="sb-muted sb-small">{rarity?.name} · Nv {entry.level}</span>
                <span className="sb-spacer" />
                {entry.gold !== undefined && <span className="sb-gold">+{integer.format(entry.gold)}</span>}
              </div>;
            }).reverse()}
          </div>
        </div>
      </div>
    </div>
  );
}
