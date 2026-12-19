// Salvamento automático com recuperação: se o save mais recente estiver
// corrompido, tenta os backups anteriores em ordem.
import { deserializeRecord, newGame, SAVE_VERSION, serialize, type GameState } from '../game/state/state';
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
  private migrationBackup?: { version: number; data: string };
  lastSavedAt = 0;
  constructor(readonly store: SaveStore, readonly slot = MAIN_SLOT) {}

  async load(): Promise<LoadResult> {
    await this.pending.catch(() => undefined);
    const history = await this.store.history(this.slot);
    let corrupted = 0;
    for (let i = 0; i < history.length; i++) {
      const record = history[i];
      let decoded: ReturnType<typeof deserializeRecord>;
      try {
        decoded = deserializeRecord(record.data);
      } catch {
        corrupted++;
        continue;
      }
      // O original fica fora da rotação do slot principal, inclusive se a primeira gravação v2 falhar.
      if (decoded.version < SAVE_VERSION) {
        this.migrationBackup = { version: decoded.version, data: record.data };
        await this.keepMigrationBackup().catch(() => undefined);
      }
      return { state: decoded.state, source: i === 0 ? 'latest' : 'backup', recoveredFrom: i === 0 ? undefined : record.id, corrupted };
    }
    for (let version = SAVE_VERSION - 1; version >= 0; version--) {
      for (const backup of await this.store.history(this.migrationSlot(version))) {
        try {
          const decoded = deserializeRecord(backup.data);
          if (decoded.version !== version) throw new Error('Versão de backup inválida');
          return { state: decoded.state, source: 'backup', recoveredFrom: backup.id, corrupted };
        } catch {
          corrupted++;
        }
      }
    }
    if (corrupted) throw new Error('Nenhum save ou backup pôde ser lido.');
    return { state: newGame(), source: 'new', corrupted };
  }

  /** Serializa gravações para nunca intercalar escritas. */
  save(state: GameState): Promise<void> {
    state.updatedAt = Date.now();
    const data = serialize(state);
    this.pending = this.pending.catch(() => undefined).then(async () => {
      await this.keepMigrationBackup();
      await this.store.write(this.slot, data);
      this.lastSavedAt = Date.now();
    });
    return this.pending;
  }

  flush() {
    return this.pending;
  }

  async reset() {
    await this.pending.catch(() => undefined);
    for (let version = 0; version < SAVE_VERSION; version++) await this.store.clear(this.migrationSlot(version));
    await this.store.clear(this.slot);
    this.migrationBackup = undefined;
  }

  private async keepMigrationBackup() {
    const backup = this.migrationBackup;
    if (!backup) return;
    const slot = this.migrationSlot(backup.version);
    const records = await this.store.history(slot);
    for (const record of records) {
      try {
        if (deserializeRecord(record.data).version !== backup.version) continue;
        if (this.migrationBackup === backup) this.migrationBackup = undefined;
        return;
      } catch {
        // Preserva o registro existente e cria uma cópia recuperável.
      }
    }
    await this.store.write(slot, backup.data);
    if (this.migrationBackup === backup) this.migrationBackup = undefined;
  }

  private migrationSlot(version: number) {
    return `${this.slot}:pre-migration-v${version}`;
  }
}
