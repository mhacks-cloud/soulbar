// Painéis da interface e a ordem dos atalhos na barra principal.
export type MenuId = 'worlds' | 'character' | 'inventory' | 'skills' | 'talents' | 'settings' | 'builds' | 'party';

export interface PanelDef {
  id: MenuId;
  label: string;
  /** Ícone do atlas original (os mesmos atalhos da v0.0.1). */
  icon: string;
  /** Dica do atalho na barra principal. */
  hint: string;
  width: number;
  /** Largura quando uma aba precisa de mais espaço (especialização, árvore da classe). */
  wideWidth?: number;
  /** Altura de referência para escolher onde abrir (a real é medida). */
  height: number;
}

/** Na ordem dos atalhos: Mundo, Personagem, Inventário, Habilidades, Talentos, Configurações e os demais. */
export const PANELS: PanelDef[] = [
  { id: 'worlds', label: 'Mundo', icon: 'icon_worlds', hint: 'Mapa da campanha e estágios', width: 560, height: 246 },
  { id: 'character', label: 'Personagem', icon: 'icon_character', hint: 'Equipamentos e ficha de atributos', width: 294, wideWidth: 552, height: 246 },
  { id: 'inventory', label: 'Inventário', icon: 'icon_inventory', hint: 'Mochila, venda e coleta automática', width: 270, wideWidth: 552, height: 246 },
  { id: 'skills', label: 'Habilidades', icon: 'icon_skills', hint: 'Habilidades, aprimoramentos e combate automático', width: 380, wideWidth: 552, height: 246 },
  { id: 'talents', label: 'Talentos', icon: 'icon_talents', hint: 'Árvore geral de talentos', width: 552, height: 246 },
  { id: 'settings', label: 'Configurações', icon: 'icon_settings', hint: 'Janela, desempenho e dados', width: 552, height: 246 },
  { id: 'builds', label: 'Builds', icon: 'icon_builds', hint: 'Configurações salvas', width: 552, height: 200 },
  { id: 'party', label: 'Party', icon: 'icon_party', hint: 'Grupo (multiplayer em fase futura)', width: 440, height: 150 },
];

export const PANEL_BY_ID = Object.fromEntries(PANELS.map((p) => [p.id, p])) as Record<MenuId, PanelDef>;
