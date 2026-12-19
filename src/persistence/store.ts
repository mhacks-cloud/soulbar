// Abstração de armazenamento. Em produção (Tauri) usa SQLite via comandos
// Rust; no navegador (desenvolvimento) usa localStorage; nos testes, memória.

export interface SaveRecord {
  id: number;
  createdAt: number;
  data: string;
}

export interface SaveStore {
  readonly kind: string;
  write(slot: string, data: string): Promise<void>;
  latest(slot: string): Promise<SaveRecord | null>;
  history(slot: string): Promise<SaveRecord[]>;
  clear(slot: string): Promise<void>;
}

export class MemoryStore implements SaveStore {
  readonly kind = 'memory';
  private rows: (SaveRecord & { slot: string })[] = [];
  private id = 0;
  constructor(private keep = 10) {}
  async write(slot: string, data: string) {
    this.rows.push({ id: ++this.id, slot, createdAt: Date.now(), data });
    const mine = this.rows.filter((r) => r.slot === slot);
    if (mine.length > this.keep) {
      const drop = new Set(mine.slice(0, mine.length - this.keep).map((r) => r.id));
      this.rows = this.rows.filter((r) => !drop.has(r.id));
    }
  }
  async latest(slot: string) {
    return (await this.history(slot))[0] ?? null;
  }
  async history(slot: string) {
    return this.rows.filter((r) => r.slot === slot).sort((a, b) => b.id - a.id);
  }
  async clear(slot: string) {
    this.rows = this.rows.filter((r) => r.slot !== slot);
  }
  /** Apenas para testes: corrompe o último registro. */
  corruptLatest(slot: string) {
    const r = this.rows.filter((x) => x.slot === slot).pop();
    if (r) r.data = r.data.slice(0, Math.floor(r.data.length / 2));
  }
}

export class LocalStorageStore implements SaveStore {
  readonly kind = 'localStorage';
  constructor(private keep = 10) {}
  private key(slot: string) {
    return `soulbar:${slot}`;
  }
  private read(slot: string): SaveRecord[] {
    const records = JSON.parse(localStorage.getItem(this.key(slot)) ?? '[]');
    if (!Array.isArray(records)) throw new Error('Histórico local inválido');
    return records;
  }
  async write(slot: string, data: string) {
    const list = this.read(slot);
    const id = (list[0]?.id ?? 0) + 1;
    list.unshift({ id, createdAt: Date.now(), data });
    localStorage.setItem(this.key(slot), JSON.stringify(list.slice(0, this.keep)));
  }
  async latest(slot: string) {
    return this.read(slot)[0] ?? null;
  }
  async history(slot: string) {
    return this.read(slot);
  }
  async clear(slot: string) {
    localStorage.removeItem(this.key(slot));
  }
}

type Invoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

export class TauriSqliteStore implements SaveStore {
  readonly kind = 'sqlite';
  constructor(private invoke: Invoke) {}
  async write(slot: string, data: string) {
    await this.invoke('save_write', { slot, data });
  }
  async latest(slot: string) {
    const r = await this.invoke<{ id: number; created_at: number; data: string } | null>('save_read', { slot });
    return r ? { id: r.id, createdAt: r.created_at, data: r.data } : null;
  }
  async history(slot: string) {
    const rows = await this.invoke<{ id: number; created_at: number; data: string }[]>('save_history', { slot });
    return rows.map((r) => ({ id: r.id, createdAt: r.created_at, data: r.data }));
  }
  async clear(slot: string) {
    await this.invoke('save_delete_slot', { slot });
  }
}
