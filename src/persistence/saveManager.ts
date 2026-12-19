// Salvamento automático com recuperação: se o save mais recente estiver
// corrompido, tenta os backups anteriores em ordem.
import { deserialize, newGame, serialize, type GameState } from '../game/state/state';
import type { SaveStore } from './store';

export const MAIN_SLOT = 'main';

export interface LoadResult {
  state: GameState;
  source: 'latest' | 'backup' | 'new';
  recoveredFrom?: number;
  corrupted: number;
}

export class SaveManager {
  private pending: Promise<void> = Promise.resolve();
  lastSavedAt = 0;
  constructor(readonly store: SaveStore, readonly slot = MAIN_SLOT) {}

  async load(): Promise<LoadResult> {
    const history = await this.store.history(this.slot);
    let corrupted = 0;
    for (let i = 0; i < history.length; i++) {
      try {
        const state = deserialize(history[i].data);
        return { state, source: i === 0 ? 'latest' : 'backup', recoveredFrom: i === 0 ? undefined : history[i].id, corrupted };
      } catch {
        corrupted++;
      }
    }
    return { state: newGame(), source: 'new', corrupted };
  }

  /** Serializa gravações para nunca intercalar escritas. */
  save(state: GameState): Promise<void> {
    state.updatedAt = Date.now();
    const data = serialize(state);
    this.pending = this.pending.catch(() => undefined).then(() => this.store.write(this.slot, data)).then(() => {
      this.lastSavedAt = Date.now();
    });
    return this.pending;
  }

  flush() {
    return this.pending;
  }

  async reset() {
    await this.store.clear(this.slot);
  }
}
