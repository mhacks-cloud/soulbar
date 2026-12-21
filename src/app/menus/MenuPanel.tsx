import { useSession } from '../App';
import type { AppContext } from '../boot';
import { MENU_BUTTONS, type MenuId } from '../Hud';
import { Icon } from '../sprites';
import { CharacterMenu } from './CharacterMenu';
import { InventoryMenu } from './InventoryMenu';
import { TalentsMenu } from './TalentsMenu';
import { SkillsMenu } from './SkillsMenu';
import { BuildsMenu } from './BuildsMenu';
import { PartyMenu } from './PartyMenu';
import { WorldsMenu } from './WorldsMenu';
import { SettingsMenu } from './SettingsMenu';

export function MenuPanel({ id, ctx, onClose, onSwitch, expanded = false, onExpand }: {
  id: MenuId; ctx: AppContext; onClose: () => void; onSwitch: (id: MenuId) => void; expanded?: boolean; onExpand?: (on: boolean) => void;
}) {
  const session = useSession(ctx);
  const btn = MENU_BUTTONS.find((b) => b.id === id)!;
  return (
    <div className={`sb-panel sb-menu sb-menu-${id} ${expanded ? 'sb-menu-expanded' : ''}`} data-solid onPointerDown={(e) => e.stopPropagation()}>
      <div className="sb-panel-head">
        <Icon name={btn.icon} />
        <span className="sb-panel-title">{btn.label}</span>
        <span className="sb-spacer" />
        <button className="sb-x" onClick={onClose} aria-label="Fechar">
          <Icon name="icon_close" size={12} />
        </button>
      </div>
      <div className="sb-panel-body">
        {id === 'character' && <CharacterMenu session={session} />}
        {id === 'inventory' && <InventoryMenu session={session} />}
        {id === 'talents' && <TalentsMenu session={session} expanded={expanded} onExpand={(on) => onExpand?.(on)} />}
        {id === 'skills' && <SkillsMenu session={session} />}
        {id === 'builds' && <BuildsMenu session={session} />}
        {id === 'party' && <PartyMenu session={session} />}
        {id === 'worlds' && <WorldsMenu session={session} onDone={onClose} />}
        {id === 'settings' && <SettingsMenu ctx={ctx} session={session} onSwitch={onSwitch} />}
      </div>
    </div>
  );
}
