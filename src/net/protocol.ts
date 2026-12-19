// Camada de multiplayer (FUTURO — Fase 5). Nada aqui é usado na Fase 1.
//
// Define apenas o contrato para que as demais camadas não dependam de rede:
// - A simulação de combate é determinística (Rng com seed + passo fixo de
//   50 ms), então uma party pode rodar em lockstep: o servidor (ou o host)
//   distribui seed e as entradas de cada jogador por tick.
// - O estado persistente do personagem continua sendo um GameState
//   serializável; em modo online o servidor passa a ser a fonte da verdade.
import type { ClassId, PriorityRule } from '../game/types';

export type PlayerId = string;

export interface PartyMember {
  id: PlayerId;
  name: string;
  classId: ClassId;
  level: number;
  row: 'front' | 'mid' | 'back';
}

/** Entradas por tick enviadas por cada jogador (lockstep). */
export interface TickInput {
  tick: number;
  player: PlayerId;
  priorities?: PriorityRule[];
  retreat?: boolean;
}

export type ClientMessage =
  | { t: 'hello'; version: string; player: PlayerId }
  | { t: 'joinParty'; party: string }
  | { t: 'leaveParty' }
  | { t: 'input'; input: TickInput }
  | { t: 'chat'; text: string };

export type ServerMessage =
  | { t: 'welcome'; serverTime: number }
  | { t: 'partyState'; party: string; members: PartyMember[]; leader: PlayerId }
  | { t: 'huntStart'; stageId: string; seed: number; startTick: number }
  | { t: 'inputs'; tick: number; inputs: TickInput[] }
  | { t: 'error'; code: string; message: string };

/** Transporte plugável (WebSocket, WebRTC, ou loopback nos testes). */
export interface NetTransport {
  send(msg: ClientMessage): void;
  onMessage(cb: (msg: ServerMessage) => void): () => void;
  close(): void;
}
