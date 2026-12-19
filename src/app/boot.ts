// Inicialização: ponte desktop, carregamento do save e sessão de jogo.
import { createBridge, type DesktopBridge } from '@/desktop/bridge';
import { SaveManager, type LoadResult } from '@/persistence/saveManager';
import { GameSession } from '@/game/session';
import { App } from './App';

export interface AppContext {
  bridge: DesktopBridge;
  saver: SaveManager;
  session: GameSession;
  load: LoadResult;
  offline: ReturnType<GameSession['applyOffline']>;
}

export async function boot() {
  const bridge = createBridge();
  if (!bridge.native) document.body.classList.add('browser-preview');
  const saver = new SaveManager(bridge.saveStore());
  const load = await saver.load();
  const session = new GameSession(load.state, saver);
  const offline = session.applyOffline();
  const ctx: AppContext = { bridge, saver, session, load, offline };
  (window as unknown as { soulbar: AppContext }).soulbar = ctx; // depuração
  return { App, ctx };
}
