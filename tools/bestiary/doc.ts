// docs/BESTIARY.md: espécies, elites, chefes e habilidades do Mundo do Caos, gerado dos JSON.
import monstersData from '../../src/game/data/monsters.json';
import stagesData from '../../src/game/data/stages.json';
import materialsData from '../../src/game/data/materials.json';

type Effect = { kind: string; duration?: number; value?: number; monster?: string; count?: number };
type Skill = { name: string; description: string; cooldown: number; effects?: Effect[] };
type Elite = { name: string; skills?: Skill[] };
type Mon = { id: string; name: string; tags: string[]; flying?: number; stats: Record<string, number>; attack: { kind: string; range: number; element?: string }; skills?: Skill[]; elites?: Elite[]; lore?: string };

const MON = monstersData as unknown as Record<string, Mon>;
const STAGES = (stagesData as unknown as { stages: Record<string, { id: string; name: string; level: number; available: boolean; waves: { monsters: [string, number, string?][] }[]; boss: string; materials: string[] }> }).stages;
const MAT = materialsData as Record<string, { name: string }>;
const TAG: Record<string, string> = { undead: 'morto-vivo', beast: 'fera', spirit: 'espírito', plant: 'planta', construct: 'constructo', demon: 'demônio', human: 'humano', aberration: 'aberração', boss: 'chefe' };
const ATK: Record<string, string> = { melee: 'corpo a corpo', projectile: 'projétil', magic: 'magia' };
const ORIGINAL = new Set(['ghoul', 'wolf', 'wisp', 'knight']);

const skillText = (s: Skill) => `**${s.name}** (${s.cooldown} s): ${s.description}`;
const tags = (m: Mon) => m.tags.filter((t) => t !== 'boss').map((t) => TAG[t] ?? t).join(', ');

export function bestiaryDoc(sprites: string[]): string {
  const out: string[] = [];
  const chaos = Object.values(STAGES).filter((s) => s.id.startsWith('1.'));
  const regular = Object.values(MON).filter((m) => !m.tags.includes('boss'));
  const bosses = Object.values(MON).filter((m) => m.tags.includes('boss'));
  out.push('# Bestiário do Mundo do Caos', '',
    'Gerado por `npm run bestiary` a partir de `monsters.json`, `stages.json` e `materials.json`. Não edite à mão.', '',
    `- **${Object.keys(MON).length} espécies** (${regular.length} comuns e ${bosses.length} chefes), ${ORIGINAL.size} da v0.0.1 e ${Object.keys(MON).length - ORIGINAL.size} da Fase 4.`,
    `- **Sprites:** os da v0.0.1 ficam no atlas protegido (\`atlas.png\`); os ${sprites.length} novos ficam em \`public/assets/bestiary.png\`, gerado por \`tools/bestiary/\`.`,
    '- **Elites:** toda espécie comum tem duas variantes de elite (uma por onda a cada quatro, ou quando a onda força), com mais vida, mais ataque, atributos próprios e, em geral, uma habilidade extra.',
    '- **Resistentes:** as ondas também usam a variante resistente (mais vida e defesa, mais lenta).',
    '- **Lacaios invocados** não dão XP, ouro, maestria nem loot, e cada invocador mantém no máximo três vivos.', '',
    'Folha de conferência com todas as poses: [bestiary/galeria-bestiario.png](bestiary/galeria-bestiario.png).', '');
  out.push('## Estágios', '', '| Estágio | Nível | Monstros | Chefe | Materiais |', '|---|---|---|---|---|');
  for (const st of chaos) {
    const ids = [...new Set(st.waves.flatMap((w) => w.monsters.map((m) => m[0])))];
    out.push(`| ${st.id} ${st.name} | ${st.level} | ${ids.map((id) => MON[id]?.name ?? id).join(', ')} | ${MON[st.boss]?.name ?? st.boss} | ${st.materials.map((m) => MAT[m]?.name ?? m).join(', ')} |`);
  }
  out.push('');
  for (const st of chaos) {
    const ids = [...new Set(st.waves.flatMap((w) => w.monsters.map((m) => m[0])))];
    out.push(`## ${st.id} ${st.name}`, '');
    for (const id of [...ids, st.boss]) {
      const m = MON[id];
      if (!m) continue;
      const boss = m.tags.includes('boss');
      const first = chaos.find((s) => s.waves.some((w) => w.monsters.some((e) => e[0] === id)) || s.boss === id);
      if (first && first.id !== st.id) { out.push(`- **${m.name}** (\`${id}\`): ${boss ? 'chefe' : 'reaparece'} de ${first.id} ${first.name}.`); continue; }
      out.push(`### ${boss ? 'Chefe: ' : ''}${m.name} \`${id}\`${ORIGINAL.has(id) ? ' (v0.0.1)' : ''}`, '');
      if (m.lore) out.push(`_${m.lore}_`, '');
      out.push(`- ${tags(m)}${m.flying ? ', voa' : ''}; ataque ${ATK[m.attack.kind] ?? m.attack.kind}${m.attack.element ? ` (${m.attack.element})` : ''}, alcance ${m.attack.range}`);
      out.push(`- Vida ${m.stats.maxHp}, ataque ${m.stats.atk}, defesa ${m.stats.def ?? 0}, resistência ${m.stats.res ?? 0} (valores base, multiplicados pela dificuldade do estágio)`);
      for (const s of m.skills ?? []) out.push(`- ${skillText(s)}`);
      for (const e of m.elites ?? []) out.push(`- Elite **${e.name}**${e.skills?.length ? `: ${e.skills.map(skillText).join('; ')}` : ''}`);
      out.push('');
    }
  }
  return out.join('\n');
}
