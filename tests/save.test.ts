// Persistência: serialização com checksum, migração, backups e recuperação.
import { talentPointsTotal } from '../src/game/progression/talents';
import { skillPointsTotal } from '../src/game/progression/classTree';
import { describe, expect, it } from 'vitest';
import { checksum, chooseClass, deserialize, migrate, newGame, SAVE_VERSION, SaveCorruptError, serialize } from '../src/game/state/state';
import { MemoryStore } from '../src/persistence/store';
import { SaveManager } from '../src/persistence/saveManager';
import { GameSession } from '../src/game/session';
import { CLASSES } from '../src/game/data';
import v1 from './fixtures/save-v0.0.1.json';

const v1Save = JSON.stringify(v1);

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

  it('migra um save serializado pela tag v0.0.1, preservando progresso e preferências', () => {
    const old = JSON.parse(v1.body);
    const state = deserialize(v1Save);
    expect(v1.v).toBe(1);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.classId).toBe(old.classId);
    const { priorities, talents, talentPoints, skillPoints, ...progress } = old.character;
    expect(state.character).toMatchObject(progress);
    // a árvore antiga (amostra de 18 nós) foi substituída: o ponto investido volta ao saldo
    expect(talents).toEqual({ root: 1, c1: 1 });
    expect(state.character.talents).toEqual({ root: 1 });
    expect(state.character.talentPoints).toBe(talentPointsTotal(old.character.level));
    expect(state.character.talentPoints).toBeGreaterThanOrEqual(talentPoints + 1);
    expect(state.character.skillPoints).toBe(skillPointsTotal(old.character.level));
    expect(state.character.skillPoints).toBeGreaterThanOrEqual(skillPoints);
    // regras antigas continuam todas na mesma ordem, agora com as habilidades novas
    const known = new Set(priorities.map((rule: { skill: string }) => rule.skill));
    expect(state.character.priorities.filter((rule) => known.has(rule.skill))).toEqual(priorities);
    expect(new Set(state.character.priorities.map((rule) => rule.skill))).toEqual(new Set(CLASSES.warrior.skills));
    expect(state.character.huntMode).toBe('farm');
    expect(state.character.combatSettings).toEqual({ manaReserve: 0, targeting: 'nearest' });
    expect(state.soul).toEqual({ ...old.soul, facets: {} });
    expect(state.settings).toEqual(old.settings);
    expect(state.world).toEqual(old.world);
    expect(deserialize(serialize(state))).toEqual(state);
  });

  it('mantém regras personalizadas da v0.0.1 e acrescenta as habilidades novas depois delas', () => {
    const old = JSON.parse(v1.body);
    // o jogador removeu w_charge, desligou w_warcry e inverteu a ordem
    const custom = old.character.priorities
      .filter((rule: { skill: string }) => rule.skill !== 'w_charge')
      .map((rule: { skill: string }) => (rule.skill === 'w_warcry' ? { ...rule, enabled: false } : rule))
      .reverse();
    const state = migrate({ ...old, character: { ...old.character, priorities: custom } });
    expect(state.character.priorities.slice(0, custom.length)).toEqual(custom);
    const added = state.character.priorities.slice(custom.length).map((rule) => rule.skill);
    expect(added).toContain('w_heavy');
    expect(added).not.toContain('w_charge');
    // um save que já é v2 não é alterado, mesmo com regras removidas pelo jogador
    const again = migrate({ ...state, character: { ...state.character, priorities: custom } });
    expect(again.character.priorities).toEqual(custom);
  });

  it('preserva a seleção explícita e as configurações novas no round trip', () => {
    const s = chooseClass(newGame(1), 'healer');
    const session = new GameSession(s);
    session.setActiveSkills(['h_smite', 'h_smite', 'm_fireball']);
    session.setHuntMode('rest');
    session.setCombatSettings({ manaReserve: 0.35, targeting: 'weakest' });
    const back = deserialize(serialize(s));
    expect(back.character.activeSkills).toEqual(['h_smite']);
    expect(back.character.huntMode).toBe('rest');
    expect(back.character.combatSettings).toEqual({ manaReserve: 0.35, targeting: 'weakest' });
    expect(back.settings.autoAdvance).toBe(false);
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

  it('recupera o original da migração depois que ele sai da rotação normal', async () => {
    const store = new MemoryStore(1);
    const manager = new SaveManager(store);
    await store.write(manager.slot, v1Save);
    const result = await manager.load();
    expect(result.source).toBe('latest');
    expect((await store.latest('main:pre-migration-v1'))?.data).toBe(v1Save);
    await manager.save(result.state);
    store.corruptLatest(manager.slot);
    const recovered = await new SaveManager(store).load();
    expect(recovered.source).toBe('backup');
    expect(recovered.state.character.gold).toBe(433);
  });

  it('tenta o backup da migração de novo antes de substituir um save antigo', async () => {
    const store = new MemoryStore(1);
    await store.write('main', v1Save);
    const write = store.write.bind(store);
    let canBackup = false;
    store.write = (slot, data) => slot.includes('pre-migration') && !canBackup
      ? Promise.reject(new Error('disco cheio')) : write(slot, data);
    const manager = new SaveManager(store);
    const result = await manager.load();
    expect(result.state.character.gold).toBe(433);
    await expect(manager.save(result.state)).rejects.toThrow('disco cheio');
    expect((await store.latest('main'))?.data).toBe(v1Save);
    canBackup = true;
    await manager.save(result.state);
    expect((await store.latest('main:pre-migration-v1'))?.data).toBe(v1Save);
    expect(JSON.parse((await store.latest('main'))!.data).v).toBe(SAVE_VERSION);
  });

  it('sinaliza a falha quando todo o histórico está ilegível', async () => {
    const store = new MemoryStore();
    await store.write('main', '<truncado>');
    await expect(new SaveManager(store).load()).rejects.toThrow('Nenhum save');
    expect((await store.latest('main'))?.data).toBe('<truncado>');
  });
});
