// Editor interno de cenários (ferramenta de desenvolvimento).
// Abra com  npm run dev  →  http://localhost:1420/?editor
// Mostra o limite real de 570x190, permite adicionar/remover/mover objetos,
// alterar escala, espelhar, ordem de renderização e exportar o JSON.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Application, Graphics } from 'pixi.js';
import { SCENES, type SceneDef, type SceneObject } from '@/game/data';
import { Atlas } from '@/render/atlas';
import { SceneView } from '@/render/sceneView';
import { STAGE_H, STAGE_W } from '@/desktop/layout';

const ZOOM = 2;

export function SceneEditor() {
  const [sceneId, setSceneId] = useState<keyof typeof SCENES>('rest_area');
  const [scene, setScene] = useState<SceneDef>(() => structuredClone(SCENES.rest_area));
  const [sel, setSel] = useState<string | null>(null);
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [bg, setBg] = useState('#2f3a48');
  const host = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const viewRef = useRef<SceneView | null>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  useEffect(() => {
    (async () => {
      const a = await Atlas.load('./assets/');
      const app = new Application();
      await app.init({ width: STAGE_W, height: STAGE_H, resolution: ZOOM, backgroundAlpha: 0, antialias: false, roundPixels: true });
      app.canvas.style.imageRendering = 'pixelated';
      host.current!.appendChild(app.canvas);
      appRef.current = app;
      setAtlas(a);
    })();
  }, []);

  // reconstrói a visualização a cada alteração (tempo real)
  useEffect(() => {
    const app = appRef.current;
    if (!app || !atlas) return;
    viewRef.current?.destroy();
    const v = new SceneView(atlas, scene);
    viewRef.current = v;
    app.stage.removeChildren();
    app.stage.addChild(v.root);
    const g = new Graphics();
    g.rect(0.5, 0.5, STAGE_W - 1, STAGE_H - 1).stroke({ color: 0xd93a4b, width: 1 });
    g.moveTo(0, scene.groundY).lineTo(STAGE_W, scene.groundY).stroke({ color: 0x86cc48, width: 1, alpha: 0.4 });
    for (const sp of scene.spawns) g.rect(sp.x - 1, scene.groundY - 8, 2, 8).fill({ color: 0xe0b04f });
    const o = scene.objects.find((x) => x.id === sel);
    if (o) {
      const f = atlas.json.frames[o.sprite ?? atlas.anim(o.anim!).frames[0]];
      const sc = o.scale ?? 1;
      g.rect(o.x - f.ax * sc, o.y - f.ay * sc, f.w * sc, f.h * sc).stroke({ color: 0xfbf8f4, width: 1 });
    }
    app.stage.addChild(g);
    const tick = (t: { deltaMS: number }) => v.update(t.deltaMS / 1000);
    app.ticker.add(tick);
    return () => {
      app.ticker.remove(tick);
    };
  }, [scene, atlas, sel]);

  const loadScene = (id: keyof typeof SCENES) => {
    setSceneId(id);
    setScene(structuredClone(SCENES[id]));
    setSel(null);
  };

  const update = (id: string, patch: Partial<SceneObject>) => setScene((s) => ({ ...s, objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  const remove = (id: string) => {
    setScene((s) => ({ ...s, objects: s.objects.filter((o) => o.id !== id) }));
    setSel(null);
  };
  const add = (key: string) => {
    if (!atlas) return;
    const isAnim = !!atlas.json.animations[key];
    const id = `${key}_${Date.now().toString(36)}`;
    setScene((s) => ({ ...s, objects: [...s.objects, { id, ...(isAnim ? { anim: key } : { sprite: key }), x: 285, y: s.groundY + 1, z: 15 }] }));
    setSel(id);
  };

  const pick = (e: React.PointerEvent) => {
    if (!atlas) return;
    const r = (e.target as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - r.left) / ZOOM, y = (e.clientY - r.top) / ZOOM;
    const objs = [...scene.objects].sort((a, b) => b.z - a.z);
    for (const o of objs) {
      const f = atlas.json.frames[o.sprite ?? atlas.anim(o.anim!).frames[0]];
      const sc = o.scale ?? 1;
      const lx = (o.flip ? -(x - o.x) : x - o.x) / sc + f.ax, ly = (y - o.y) / sc + f.ay;
      if (atlas.alphaAt(o.sprite ?? atlas.anim(o.anim!).frames[0], lx, ly) > 0) {
        setSel(o.id);
        drag.current = { id: o.id, dx: x - o.x, dy: y - o.y };
        return;
      }
    }
    setSel(null);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const r = (e.target as HTMLElement).getBoundingClientRect();
    update(d.id, { x: Math.round((e.clientX - r.left) / ZOOM - d.dx), y: Math.round((e.clientY - r.top) / ZOOM - d.dy) });
  };

  const palette = useMemo(() => {
    if (!atlas) return [];
    const anims = Object.keys(atlas.json.animations).filter((k) => !k.startsWith('hero_') && !k.startsWith('mon_') && !k.startsWith('fx_') && k !== 'petal' && k !== 'ember' && k !== 'steam');
    const statics = Object.keys(atlas.json.frames).filter((k) => /^(tree_|torii|bench|chaos_(deadtree|grave|pillar)|lantern_off)/.test(k));
    return [...statics, ...anims];
  }, [atlas]);

  const o = scene.objects.find((x) => x.id === sel);
  const json = JSON.stringify(scene, null, 2);

  return (
    <div className="ed">
      <style>{`
        .ed{font-family:'Pixelify Sans',monospace;color:#fbf8f4;padding:12px;font-size:13px;display:grid;grid-template-columns:auto 300px;gap:12px}
        .ed button,.ed select,.ed input{font-family:inherit;font-size:12px;background:#2a2127;color:#fbf8f4;border:1px solid #3a2f36;padding:2px 6px;cursor:pointer}
        .ed .stage{border:1px solid #3a2f36;display:inline-block;cursor:crosshair}
        .ed .pal{display:flex;flex-wrap:wrap;gap:4px;max-width:1140px;margin-top:8px}
        .ed textarea{width:100%;height:260px;background:#0e0a0c;color:#b5bac8;font-size:10px;border:1px solid #3a2f36}
        .ed label{display:flex;gap:6px;align-items:center;margin:3px 0}
        .ed h3{margin:4px 0;color:#d93a4b}
      `}</style>
      <div>
        <h3>Editor de Cenários · limite real 570×190 (zoom {ZOOM}×)</h3>
        <div style={{ marginBottom: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
          Cenário:
          <select value={sceneId} onChange={(e) => loadScene(e.target.value as keyof typeof SCENES)}>
            {Object.keys(SCENES).map((k) => <option key={k}>{k}</option>)}
          </select>
          Fundo de prévia: <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          <button onClick={() => navigator.clipboard.writeText(json)}>Copiar JSON</button>
          <button onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `${scene.id}.json`; a.click(); }}>Salvar JSON</button>
        </div>
        <div className="stage" style={{ background: bg }} ref={host} onPointerDown={pick} onPointerMove={move} onPointerUp={() => (drag.current = null)} />
        <div className="pal">
          {palette.map((k) => <button key={k} onClick={() => add(k)}>+ {k}</button>)}
        </div>
      </div>
      <div>
        <h3>Objeto</h3>
        {o ? (
          <div>
            <div>{o.id}</div>
            <label>x <input type="number" value={o.x} onChange={(e) => update(o.id, { x: +e.target.value })} /></label>
            <label>y <input type="number" value={o.y} onChange={(e) => update(o.id, { y: +e.target.value })} /></label>
            <label>z (ordem) <input type="number" value={o.z} onChange={(e) => update(o.id, { z: +e.target.value })} /></label>
            <label>escala <input type="number" step={1} min={1} max={4} value={o.scale ?? 1} onChange={(e) => update(o.id, { scale: Math.max(1, Math.round(+e.target.value)) })} /></label>
            <label><input type="checkbox" checked={!!o.flip} onChange={(e) => update(o.id, { flip: e.target.checked })} /> espelhar</label>
            <label><input type="checkbox" checked={!!o.glow} onChange={(e) => update(o.id, { glow: e.target.checked })} /> brilho</label>
            <button onClick={() => remove(o.id)}>Remover</button>
          </div>
        ) : (
          <div style={{ color: '#9a9499' }}>Clique em um objeto para selecionar; arraste para mover. Marcadores dourados = pontos de surgimento.</div>
        )}
        <h3>Pontos de surgimento</h3>
        {scene.spawns.map((sp, i) => (
          <label key={sp.id}>{sp.id} <input type="number" value={sp.x} onChange={(e) => setScene((s) => ({ ...s, spawns: s.spawns.map((q, k) => (k === i ? { ...q, x: +e.target.value } : q)) }))} /></label>
        ))}
        <h3>JSON</h3>
        <textarea readOnly value={json} />
      </div>
    </div>
  );
}
