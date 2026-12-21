// Gera a documentação de referência a partir dos dados (sempre em sincronia):
// docs/TALENTS.md, docs/SPECIALIZATIONS.md e docs/SKILL_UPGRADES.md.
// Uso: npm run talents (depois de gerar os JSON).
import { writeFileSync } from 'node:fs';
import talentsJson from '../../src/game/data/talents.json';
import treesJson from '../../src/game/data/class-trees.json';
import upgradesJson from '../../src/game/data/skill-upgrades.json';
import skillsJson from '../../src/game/data/skills.json';
import classesJson from '../../src/game/data/classes.json';
import masteriesJson from '../../src/game/data/masteries.json';
import soulJson from '../../src/game/data/soul.json';
import type { ClassTreeNode, SpecDef, TalentNode } from '../../src/game/types';

const CATEGORY: Record<string, string> = {
  physical: 'Ofensiva física', magical: 'Ofensiva mágica', defense: 'Defesa', support: 'Suporte e cura',
  experience: 'Experiência', economy: 'Economia', utility: 'Utilidade', idle: 'Idle e offline',
};
const SIZE: Record<string, string> = { minor: 'menor', notable: 'intermediário', keystone: 'principal' };
const esc = (s: string) => s.replace(/\|/g, '\\|');
const HEADER = '<!-- Gerado por tools/content/build-docs.ts (npm run talents). Não edite à mão. -->\n\n';

// ---------------------------------------------------------------- talentos
const nodes = (talentsJson as { nodes: TalentNode[] }).nodes;
const byId = new Map(nodes.map((n) => [n.id, n]));
const parents = new Map<string, string[]>();
for (const n of nodes) for (const l of n.links) parents.set(l, [...(parents.get(l) ?? []), n.id]);
const general = nodes.filter((n) => n.id !== 'root');
const count = (f: (n: TalentNode) => boolean) => general.filter(f).length;
let t = `${HEADER}# Os 240 talentos gerais\n\n`;
t += `A árvore geral é compartilhada por todas as classes. ${general.length} talentos em 8 categorias, ligados ao núcleo **Despertar da Alma** (custo 0, já investido).\n\n`;
t += `| Tamanho | Quantidade | Níveis | Custo por nível | Requisito |\n|---|---:|---:|---:|---|\n`;
t += `| Menor | ${count((n) => n.size === 'minor')} | 3 | 1 | ligação com um nó investido |\n`;
t += `| Intermediário | ${count((n) => n.size === 'notable')} | 2 | 2 | ligação + 3 pontos na categoria |\n`;
t += `| Principal | ${count((n) => n.size === 'keystone')} | 1 | 4 | ligação + 10 pontos na categoria |\n\n`;
t += 'Regras: só se investe num talento ligado a outro já investido; não se remove um talento que sustenta outro (nem um que deixaria a categoria abaixo do requisito de um nó investido); pares exclusivos não combinam; a redistribuição completa ou parcial só acontece na Área de Descanso e custa `ceil(pontos × (5 + 1,5 × nível))` de ouro. Pontos: 1 por nível e 1 extra a cada 10 níveis.\n\n';
for (const cat of Object.keys(CATEGORY)) {
  const list = general.filter((n) => n.category === cat);
  t += `## ${CATEGORY[cat]} (${list.length})\n\n| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |\n|---|---|---|---|---|---|---|\n`;
  for (const n of list) {
    const from = (parents.get(n.id) ?? []).map((p) => byId.get(p)?.name ?? p).join(', ');
    const ex = (n.exclusive ?? []).map((p) => byId.get(p)?.name ?? p).join(', ');
    t += `| \`${n.id}\` | ${esc(n.name)} | ${SIZE[n.size]} | ${n.maxRank} × ${n.cost} | ${esc(n.description)} | ${esc(from)} | ${esc(ex)} |\n`;
  }
  t += '\n';
}
writeFileSync('docs/TALENTS.md', t);

// ---------------------------------------------------------------- especializações
const trees = treesJson as { specs: Record<string, SpecDef[]>; nodes: ClassTreeNode[] };
const classes = classesJson as unknown as Record<string, { name: string }>;
let s = `${HEADER}# Especializações e árvores de classe\n\n`;
s += 'Cada classe tem uma árvore própria com seis ramificações, uma por especialização, de cinco degraus. Não existe subclasse: a especialização é **reconhecida** a partir do investimento e muda sozinha quando o investimento muda. A classe nunca muda.\n\n';
s += '- Degraus 1 e 2: 3 níveis de 1 ponto. Degraus 3 e 4: 2 níveis de 2 pontos. Degrau 5 (ápice): 1 nível de 3 pontos.\n';
s += '- Cada degrau exige o anterior; os degraus 3, 4 e 5 exigem proficiência de classe 2, 4 e 7.\n';
s += '- Usa os mesmos pontos de habilidade dos aprimoramentos (2 por nível; total `1 + (nível − 1) × 2`).\n';
s += '- Nós marcados com arma só valem com aquela arma equipada; o resto vale sempre (builds híbridas).\n';
s += '- Pontuação da especialização = `3 × pontos na ramificação + maior nível de maestria entre as armas dela + mín(30, maestria das habilidades dela ÷ 2 + níveis de aprimoramento ÷ 2)`. O Elementalista soma ainda `0,4 × soma` quando as quatro escolas elementais estão equilibradas (a menor ≥ 50% da maior).\n';
s += '- Reconhecida a partir de 12 pontos; completa com 90. A predominante concede o selo. Duas ou mais reconhecidas com ≥ 60% da maior formam uma build híbrida.\n\n';
for (const [cls, specs] of Object.entries(trees.specs)) {
  s += `## ${classes[cls]?.name ?? cls}\n\n`;
  for (const spec of specs) {
    s += `### ${spec.name} — ${spec.focus}\n\n${spec.description}\n\n`;
    s += `- Armas: ${spec.weapons.length ? spec.weapons.join(', ') : 'qualquer'} · Habilidades do estilo: ${spec.skills.join(', ')}\n`;
    s += `- Selo: *${spec.seal.text}*\n`;
    if (spec.companion) s += '- Companheiro animal: **reservado** para uma fase futura (sem efeito nesta versão).\n';
    s += '\n| Degrau | Nó | Níveis × custo | Efeito | Arma |\n|---:|---|---|---|---|\n';
    for (const n of trees.nodes.filter((x) => x.classId === cls && x.spec === spec.id)) {
      s += `| ${n.tier} | ${esc(n.name)} | ${n.maxRank} × ${n.cost} | ${esc(n.description)} | ${n.weapons?.join(', ') ?? '—'} |\n`;
    }
    s += '\n';
  }
}
writeFileSync('docs/SPECIALIZATIONS.md', s);

// ---------------------------------------------------------------- aprimoramentos
type UpgradeData = { skills: Record<string, { paths: { id: string; name: string; description: string }[]; upgrades: { id: string; name: string; description: string; maxRank: number; path: string; tier: number; mastery?: number }[] }> };
const ups = upgradesJson as UpgradeData;
const skillList = Object.values(skillsJson as unknown as Record<string, { id: string; name: string; classId: string }>);
let u = `${HEADER}# Aprimoramentos das 39 habilidades\n\n`;
u += 'Cada habilidade tem três caminhos com três degraus. Degrau 1: até 3 níveis. Degrau 2: até 2 níveis, exige o degrau 1 e maestria 2 da habilidade. Degrau 3 (ápice): 1 nível, exige o degrau 2 e maestria 5, e bloqueia os ápices dos outros dois caminhos. Cada nível custa 1 ponto de habilidade; devolver só na Área de Descanso.\n\n';
u += 'Maestria da habilidade: sobe com usos válidos (acertou um inimigo, curou pelo menos 1 de vida, ou bônus/defesa usado com inimigos por perto). Cada nível dá −0,5% de recarga, −0,5% de mana e +0,5% de potência, até o nível 50.\n\n';
for (const sk of skillList) {
  const d = ups.skills[sk.id];
  if (!d) continue;
  u += `## ${sk.name} (\`${sk.id}\`)\n\n| Caminho | Degrau | Aprimoramento | Níveis | Efeito |\n|---|---:|---|---:|---|\n`;
  for (const p of d.paths) for (const x of d.upgrades.filter((y) => y.path === p.id)) {
    u += `| ${esc(p.name)} | ${x.tier} | ${esc(x.name)} | ${x.maxRank} | ${esc(x.description)}${x.mastery ? ` (maestria ${x.mastery})` : ''} |\n`;
  }
  u += '\n';
}
writeFileSync('docs/SKILL_UPGRADES.md', u);

// ---------------------------------------------------------------- maestrias e Alma (resumo)
const m = masteriesJson as { maxLevel: number; weapons: { id: string; name: string; milestones: { level: number; description: string }[] }[] };
const soul = soulJson as { facets: { name: string; theme: string; perRank: { description: string }; seals: { rank: number; description: string }[] }[]; achievements: { name: string; description: string; points: number }[]; maxRank: number };
let p = `${HEADER}# Maestrias e Núcleo de Alma\n\n## Maestria de armas\n\nSobe com abates feitos com a arma equipada (até o nível ${m.maxLevel}). Marcos:\n\n| Arma | Marcos |\n|---|---|\n`;
for (const w of m.weapons) p += `| ${w.name} | ${w.milestones.map((x) => `Nv ${x.level}: ${esc(x.description)}`).join('<br>')} |\n`;
p += `\n## Núcleo de Alma\n\nProgressão permanente da conta, separada de nível, talentos, habilidades e equipamento. Pontos vêm de marcos únicos (sem duplicar) e conquistas; nada é apagado para evoluir (sem renascimento). Cada faceta vai até o nível ${soul.maxRank}; custo por nível 1, 1, 2, 2, 3, 3, 4, 4, 5, 5.\n\n| Faceta | Tema | Por nível | Selos |\n|---|---|---|---|\n`;
for (const f of soul.facets) p += `| ${f.name} | ${f.theme} | ${esc(f.perRank.description)} | ${f.seals.map((x) => `${x.rank}: ${esc(x.description)}`).join('<br>')} |\n`;
p += '\n### Conquistas\n\n| Conquista | Condição | Pontos |\n|---|---|---:|\n';
for (const a of soul.achievements) p += `| ${esc(a.name)} | ${esc(a.description)} | ${a.points} |\n`;
writeFileSync('docs/MASTERY_AND_SOUL.md', p);

console.log('docs: TALENTS.md, SPECIALIZATIONS.md, SKILL_UPGRADES.md, MASTERY_AND_SOUL.md');
