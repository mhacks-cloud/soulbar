import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './app/styles.css';
import './app/ui/ui.css';
import { boot } from './app/boot';
import { createBridge } from './desktop/bridge';
import { computeLayout } from './desktop/layout';

const params = new URLSearchParams(location.search);
const root = createRoot(document.getElementById('root')!);

if (params.has('editor')) {
  // Editor de cenários (ferramenta de desenvolvimento, abre no navegador).
  import('./editor/SceneEditor').then(({ SceneEditor }) => {
    document.body.classList.add('editor-mode');
    root.render(<SceneEditor />);
  });
} else {
  boot().then(({ App, ctx }) => root.render(<App ctx={ctx} />)).catch(async (error) => {
    console.error('Falha ao carregar o SOULBAR', error);
    root.render(
      <div role="alert" className="sb-panel" style={{ position: 'absolute', bottom: 16, left: 12, right: 12 }}>
        <div className="sb-panel-head">Falha ao carregar o progresso</div>
        <div className="sb-panel-body">O save e os backups foram preservados. Feche pela bandeja e tente abrir o jogo novamente.</div>
      </div>,
    );
    const bridge = createBridge();
    await bridge.placeWindow(computeLayout(1), null, null);
    await bridge.setClickThrough(true);
    await bridge.show();
  });
}
