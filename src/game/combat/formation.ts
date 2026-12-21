// Formação do grupo: linha de frente, intermediária e retaguarda.
//
// Hoje só há um herói por combate. A formação já reserva lugar para até 4
// jogadores reais no mesmo combate (multiplayer futuro, com servidor
// autoritativo): cada jogador entra na linha da sua classe e, se a linha já
// tiver alguém, fica um pouco atrás dele. Nada aqui cria companheiros
// controlados pelo computador.
import type { Row } from '../types';

export const MAX_PARTY = 4;

/** Posição de descanso (x) da primeira vaga de cada linha. */
export const ROW_HOME: Record<Row, number> = { front: 210, mid: 175, back: 140 };

/** Recuo de cada vaga extra na mesma linha. */
export const SLOT_STEP = 18;

/** x de descanso da vaga `slot` (0 = primeira) na linha `row`. */
export function formationHome(row: Row, slot = 0): number {
  return ROW_HOME[row] - Math.max(0, Math.min(MAX_PARTY - 1, slot)) * SLOT_STEP;
}

/** Distribui jogadores (na ordem de chegada) pelas vagas da formação. */
export function formationSlots(rows: Row[]): number[] {
  const used: Record<Row, number> = { front: 0, mid: 0, back: 0 };
  return rows.slice(0, MAX_PARTY).map((row) => formationHome(row, used[row]++));
}
