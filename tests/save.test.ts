// Persistência: serialização com checksum, migração, backups e recuperação.
import { describe, expect, it } from 'vitest';
import { checksum, chooseClass, deserialize, migrate, newGame, SaveCorruptError, serialize } from '../src/game/state/state';
import { MemoryStore } from '../src/persistence/store';
import { SaveManager } from '../src/persistence/saveManager';
import { GameSession } from '../src/game/session';

describe('serialização', () => {
  it('ida e volta preserva o estado', () => {
    const s = chooseClass(newGame(1000), 'mage');
    s.character.gold = 123;
    const back = deserialize(serialize(s));
    expect(back.classId).toBe('mage');
    expect(back.character.gold).toBe(123);
  });

  it('checksum detecta alteração e truncamento', () => {
    const text = serialize(newGame(1));
    expect(() => deserialize(text.slice(0, text.length - 10))).toThrow(SaveCorruptError);
    const env = JSON.parse(text);
    env.body = env.body.replace('"gold":0', '"gold":999999');
    expect(() => deserialize(JSON.stringify(env))).toThrow(SaveCorruptError);
    expect(checksum('abc')).toBe(checksum('abc'));
    expect(checksum('abc')).not.toBe(checksum('abd'));
  });

  it('migração preenche campos novos de saves antigos', () => {
    const m = migrate({ version: 0, classId: 'archer', settings: { scale: 2 } as never });
    expect(m.classId).toBe('archer');
    expect(m.settings.scale).toBe(2);
    expect(m.settings.fps).toBeGreaterThan(0);
    expect(m.world.unlocked).toContain('1.0');
  });

  it('a classe é permanente', () => {
    const s = chooseClass(newGame(), 'warrior');
    expect(() => chooseClass(s, 'mage')).toThrow();
  });
});

describe('SaveManager', () => {
  it('sem save => jogo novo', async () => {
    const r = await new SaveManager(new MemoryStore()).load();
    expect(r.source).toBe('new');
    expect(r.state.classId).toBeNull();
  });

  it('carrega o mais recente', async () => {
    const store = new MemoryStore();
    const m = new SaveManager(store);
    const s = chooseClass(newGame(), 'healer');
    await m.save(s);
    s.character.gold = 50;
    await m.save(s);
    const r = await m.load();
    expect(r.source).toBe('latest');
    expect(r.state.character.gold).toBe(50);
  });

  it('save corrompido => recupera do backup anterior', async () => {
    const store = new MemoryStore();
    const m = new SaveManager(store);
    const s = chooseClass(newGame(), 'archer');
    s.character.gold = 10;
    await m.save(s);
    s.character.gold = 20;
    await m.save(s);
    store.corruptLatest(m.slot);
    const r = await m.load();
    expect(r.source).toBe('backup');
    expect(r.corrupted).toBe(1);
    expect(r.state.character.gold).toBe(10);
  });

  it('mantém no máximo N backups por slot', async () => {
    const store = new MemoryStore(3);
    const m = new SaveManager(store);
    for (let i = 0; i < 8; i++) await m.save(newGame());
    expect((await store.history(m.slot)).length).toBe(3);
  });

  it('gravações concorrentes são serializadas e uma falha não trava as seguintes', async () => {
    const store = new MemoryStore();
    let fail = true;
    const orig = store.write.bind(store);
    store.write = async (slot, data) => {
      if (fail) {
        fail = false;
        throw new Error('disco cheio');
      }
      return orig(slot, data);
    };
    const m = new SaveManager(store);
    const a = m.save(newGame()).catch(() => 'falhou');
    const b = m.save(newGame());
    expect(await a).toBe('falhou');
    await b;
    expect((await store.history(m.slot)).length).toBe(1);
  });

  it('a sessão grava pela SaveManager e o reload restaura o progresso', async () => {
    const store = new MemoryStore();
    const m = new SaveManager(store);
    const sess = new GameSession(newGame(), m);
    sess.selectClass('warrior');
    sess.updateSettings({ scale: 1.5 });
    await sess.save();
    const r = await new SaveManager(store).load();
    const again = new GameSession(r.state);
    expect(again.mode).toBe('rest');
    expect(again.state.classId).toBe('warrior');
    expect(again.state.settings.scale).toBe(1.5);
  });

  it('lockSaves impede gravações (apagar progresso)', async () => {
    const store = new MemoryStore();
    const sess = new GameSession(newGame(), new SaveManager(store));
    sess.lockSaves();
    await sess.save();
    expect((await store.history('main')).length).toBe(0);
  });
});
