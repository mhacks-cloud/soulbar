import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './app/styles.css';
import { boot } from './app/boot';

const params = new URLSearchParams(location.search);
const root = createRoot(document.getElementById('root')!);

if (params.has('editor')) {
  // Editor de cenários (ferramenta de desenvolvimento, abre no navegador).
  import('./editor/SceneEditor').then(({ SceneEditor }) => {
    document.body.classList.add('editor-mode');
    root.render(<SceneEditor />);
  });
} else {
  boot().then(({ App, ctx }) => root.render(<App ctx={ctx} />));
}
