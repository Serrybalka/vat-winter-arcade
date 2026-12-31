import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exchange} from '../lib/arcade.mjs';

// Each read is an isolated snapshot. Concurrent readers of the same version
// must race on the conditional write, including the first insert.
class MemoryStore {
  records = new Map();
  revision = 0;
  conflicts = 0;
  blocked = false;

  async getWithMetadata(key, options) {
    assert.equal(options.type, 'json');
    return structuredClone(this.records.get(key) ?? null);
  }

  async setJSON(key, data, options) {
    const current = this.records.get(key);
    const matches = options.onlyIfNew === true
      ? !current
      : !!current && current.etag === options.onlyIfMatch;
    if (this.blocked || !matches) {
      this.conflicts++;
      return {modified: false};
    }
    const etag = 'v' + ++this.revision;
    this.records.set(key, {etag, data: structuredClone(data)});
    return {modified: true, etag};
  }

  async delete(key) { this.records.delete(key); }
}

const token = device => device.repeat(64);
const tab = name => name.repeat(24);
const blank = [0, 0, 0, 0];

function setup() {
  const store = new MemoryStore();
  let now = 1_800_000_000_000, seq = 0;
  const send = (device, options = {}) => exchange(store, {
    token: token(device), tab: tab('f'), seq: ++seq, at: -1, ...options
  }, () => now);
  // Prepare independent sessions before racing their conditional writes.
  async function begin(device, game, options = {}) {
    const {run: {id, stamp, turn}} = await send(device, {
      ...options, at: game, run: {op: 'open', game}
    });
    return async ([until, events]) => {
      now += until;
      const response = await send(device, {
        ...options, at: -1, run: {op: 'finish', id, stamp, turn: turn + 1, events, until}
      });
      assert.equal(response.run.closed, true);
      return response;
    };
  }
  async function play(device, game, input, options) {
    const finish = await begin(device, game, options);
    return finish(input);
  }
  return {store, send, begin, play, tick: ms => { now += ms; }};
}

// Each fixture holds a duration and legal input events. No score or level is sent.
const presses = n => [200*n, Array.from({length: n}, (_,i) => [(i+1)*200, 0])];
const fruit1 = [2600, [[500,0]]];
const fruit2 = [4200, [[500,0],[2800,3]]];
const orchard = [7000, [[500,0],[2800,3],[4200,1],[5600,2]]];
const glide = [1700, []];
const crystal = [400, [[300,0,3,0]]];
const pair = [400, [[300,0,3,2]]];

function presence(reply, online, counts, total) {
  assert.equal(reply.online, online);
  assert.equal(reply.playing, counts.reduce((x, y) => x + y, 0));
  assert.deepEqual(reply.counts, counts);
  assert.equal(reply.total, total);
}

test('Гость получает постоянный ник и аватар. Секреты остаются закрытыми', async () => {
  const {send, store} = setup();
  const a = await send('a', {requestCode: true, tab: tab('1')});
  assert.match(a.code, /^[a-f0-9]{12}$/);
  assert.match(a.me.id, /^[a-f0-9]{24}$/);
  assert.match(a.me.name, /^[\p{L} ]+ \d{2}$/u);
  assert.ok(a.me.name.length <= 20);
  assert.ok(Number.isInteger(a.me.avatar) && a.me.avatar >= 0 && a.me.avatar < 16);
  assert.deepEqual(a.me.best, blank);
  assert.deepEqual(a.me.done, blank);
  const again = await send('a');
  assert.deepEqual(again.me, a.me);
  assert.equal(again.code, undefined);
  const b = await send('b', {board: 0});
  assert.notEqual(a.me.name, b.me.name);
  assert.notEqual(a.me.id, b.me.id);
  for (const row of b.rows) {
    assert.deepEqual(Object.keys(row).sort(), ['avatar', 'done', 'id', 'name', 'online', 'rank', 'score']);
  }
  for (const secret of [a.code, token('a'), token('b'), tab('1'), tab('f')]) {
    assert.ok(!JSON.stringify([...store.records]).includes(secret));
    assert.ok(!JSON.stringify([again,b]).includes(secret));
  }
});

test('Одновременное создание и обновление профилей не теряет записи и рекорды', async () => {
  const {send, store, begin, play} = setup();
  const [a, b] = await Promise.all([send('a'), send('b', {at: 1})]);
  assert.notEqual(a.me.id, b.me.id);
  assert.ok(store.conflicts > 0);
  await play('a', 0, presses(10));
  await play('a', 2, glide);
  const vat = await begin('a', 1, {tab: tab('1')});
  const ice = await begin('a', 3, {tab: tab('2')});
  const previous = store.conflicts;
  await Promise.all([vat(orchard), ice(crystal)]);
  assert.ok(store.conflicts > previous);
  await play('a', 0, presses(2));
  await play('a', 1, fruit1);
  await play('a', 3, pair);
  const merged = await send('a', {at: 0});
  assert.equal(merged.me.id, a.me.id);
  assert.deepEqual(merged.me.best, [10, 60, 5, 57]);
  assert.deepEqual(merged.me.done, [0, 1, 0, 1]);
  presence(merged, 2, [1, 1, 0, 0], 2);
});

test('Связь устройств переносит лучшие достижения гостя один раз и сохраняет владельца', async () => {
  const {send, play} = setup();
  const profile = {name: 'Огонёк', avatar: 8};
  await play('a', 0, presses(9));
  await play('a', 2, glide);
  await play('a', 3, pair);
  const a = await send('a', {profile, requestCode: true});
  await play('b', 0, presses(4));
  await play('b', 1, orchard);
  await play('b', 3, crystal);
  const b = await send('b', {at: 1, requestCode: true});
  await send('b', {at: 2, tab: tab('3')});
  await assert.rejects(send('a', {link: a.code}), {status: 409});
  const linked = await send('b', {link: a.code, at: 2, board: 0});
  assert.equal(linked.me.id, a.me.id);
  assert.equal(linked.me.name, profile.name);
  assert.equal(linked.me.avatar, profile.avatar);
  assert.deepEqual(linked.me.best, [9, 60, 5, 57]);
  assert.deepEqual(linked.me.done, [0, 1, 0, 1]);
  presence(linked, 1, [0, 0, 1, 0], 1);
  assert.equal(linked.rows.length, 1);
  for (const code of [a.code, b.code]) {
    await assert.rejects(send('c', {link: code}), {status: 409});
  }
  const late = await send('b', {
    owner: b.me.id, profile: {name: 'Прошлый', avatar: 2}, requestCode: true
  });
  assert.equal(late.code, undefined);
  assert.deepEqual(late.me, linked.me);
  await play('b', 0, presses(12), {owner: a.me.id});
  const current = await send('a');
  assert.equal(current.me.best[0], 12);
  assert.deepEqual(current.me.done, [0, 1, 0, 1]);
});

test('При смене профиля с общим владельцем чужой результат остаётся у прежнего игрока', async () => {
  const {send, play} = setup();
  await play('a', 0, presses(6));
  await play('a', 1, orchard);
  await play('a', 3, crystal);
  const a = await send('a', {requestCode: true});
  await send('b', {link: a.code});
  await play('c', 2, glide);
  const c = await send('c', {requestCode: true});
  const switched = await send('b', {link: c.code});
  assert.equal(switched.total, 2);
  assert.equal(switched.me.id, c.me.id);
  assert.deepEqual(switched.me.best, c.me.best);
  assert.deepEqual((await send('a')).me.best, a.me.best);
});

test('При одновременном вводе одного кода привязывается ровно одно устройство', async () => {
  const {send, store} = setup();
  const a = await send('a', {requestCode: true});
  const results = await Promise.allSettled(['b','c'].map(id => send(id, {link: a.code})));
  assert.ok(store.conflicts > 0);
  const ok = results.filter(r => r.status === 'fulfilled');
  assert.equal(ok.length, 1);
  assert.equal(ok[0].value.me.id, a.me.id);
  assert.equal(results.find(r => r.status === 'rejected').reason.status, 409);
  assert.equal((await send('a')).total, 1);
});

test('Новый код заменяет прежний и действует строго меньше пяти минут', async () => {
  const {send, tick} = setup();
  const first = await send('a', {requestCode: true});
  const second = await send('a', {requestCode: true});
  await assert.rejects(send('b', {link: first.code}), {status: 409});
  tick(299_999);
  assert.equal((await send('b', {link: second.code})).me.id, first.me.id);
  const next = await send('a', {requestCode: true});
  tick(300_000);
  await assert.rejects(send('c', {link: next.code}), {status: 409});
  assert.equal((await send('a')).total, 1);
});

test('Запоздавшие запросы вкладки не меняют профиль, код, игру или привязку', async () => {
  const {send} = setup();
  const profile = {name: 'Новый', avatar: 4};
  const a = await send('a', {seq: 10, at: 1, profile, requestCode: true});
  const late = await send('a', {seq: 9, at: 3, requestCode: true, profile: {name: 'Старый', avatar: 0}});
  assert.equal(late.code, undefined);
  assert.deepEqual(late.me, a.me);
  presence(late, 1, [0, 1, 0, 0], 1);
  const b = await send('b', {seq: 8});
  await assert.rejects(send('b', {seq: 7, link: a.code}), {status: 409});
  assert.equal((await send('b', {seq: 9})).me.id, b.me.id);
  assert.equal((await send('b', {seq: 10, link: a.code})).me.id, a.me.id);
});

test('Счётчики учитывают одного игрока раз в нескольких вкладках, в меню и после выхода', async () => {
  const {send, tick} = setup();
  presence(await send('a', {at: 0}), 1, [1, 0, 0, 0], 1);
  tick(10);
  presence(await send('a', {at: 2, tab: tab('1')}), 1, [0, 0, 1, 0], 1);
  tick(10);
  presence(await send('a', {at: -1, tab: tab('2')}), 1, [0, 0, 1, 0], 1);
  presence(await send('b', {at: 2}), 2, [0, 0, 2, 0], 2);
  presence(await send('a', {at: -2, tab: tab('1')}), 2, [1, 0, 1, 0], 2);
  presence(await send('a', {at: -2}), 2, [0, 0, 1, 0], 2);
  presence(await send('a', {at: -2, tab: tab('2')}), 1, [0, 0, 1, 0], 2);
});

test('Статус онлайн истекает через 45 секунд, рекорд переживает удаление вкладок', async () => {
  const {send, tick, play} = setup();
  await play('a', 3, crystal);
  const a = await send('a', {at: 3});
  assert.equal(a.me.best[3], 57);
  tick(44_999);
  presence(await send('b'), 2, [0, 0, 0, 1], 2);
  tick(1);
  const atLimit = await send('b', {board: 3});
  presence(atLimit, 1, blank, 2);
  assert.equal(atLimit.rows[0].online, false);
  tick(45_001);
  presence(await send('b'), 1, blank, 2);
  assert.deepEqual((await send('a')).me, a.me);
});

test('Рейтинг учитывает ничьи, пропуски мест, нулевой счёт и независимые игры', async () => {
  const {send, play} = setup();
  for (const [device, taps, vat, ice] of [
    ['a', 10, fruit1, crystal], ['b', 10, fruit2, pair], ['c', 5, orchard, pair]
  ]) {
    await play(device, 0, presses(taps));
    await play(device, 1, vat);
    await play(device, 3, ice);
  }
  const c = await send('c');
  assert.deepEqual(c.me.ranks, [3, 1, null, 2]);
  const d = await send('d', {board: 0});
  assert.deepEqual(d.me.ranks, [null, null, null, null]);
  assert.deepEqual(d.rows.map(r => [r.score, r.rank]), [[10, 1], [10, 1], [5, 3], [0, null]]);
  assert.ok(d.rows[0].id.localeCompare(d.rows[1].id) < 0);
  const other = await send('d', {board: 1});
  assert.equal(other.rows[0].id, c.me.id);
  assert.equal(other.rows[0].done, 1);
  assert.equal(other.rows[0].score, 60);
});

test('Неверные данные не изменяют ни профиль, ни записи хранилища', async () => {
  const {send, store} = setup();
  const a = await send('a', {profile: {name: '  Зимний   Лис  ', avatar: 15}});
  assert.equal(a.me.name, 'Зимний Лис');
  const saved = structuredClone(store.records);
  for (const options of [
    {token: 'xyz'}, {tab: ''}, {seq: -1}, {at: 4}, {board: -1}, {link: 'not-a-code'},
    {profile: {name: '!!!', avatar: 1}}, {profile: {name: 'Снег', avatar: 16}},
    {best: [0, 0]}, {best: [-1, 0, 0, 0]}, {best: [0, 4801, 0, 0]},
    {best: [0, 0, 2426, 0]}, {best: [0, 0, 0, 1_000_000]},
    {done: [0, 51, 0, 0]}, {done: [1.5, 0, 0, 0]}
  ]) {
    await assert.rejects(send('a', options), {status: 400});
  }
  assert.deepEqual(store.records, saved);
  assert.deepEqual((await send('a')).me, a.me);
});

test('Очистка тестовой группы не влияет на другие группы и основной рейтинг', async () => {
  const {send, play} = setup();
  const qa = {qa: true, group: tab('1')};
  const other = {...qa, group: tab('2')};
  const main = await play('a', 0, presses(5));
  const testA = await send('a', qa);
  const testB = await send('a', other);
  assert.notEqual(testA.me.id, main.me.id);
  assert.deepEqual(testA.me.best, blank);
  assert.deepEqual(await send('a', {...qa, clear: true}), {cleared: true});
  assert.notEqual((await send('a', qa)).me.id, testA.me.id);
  assert.deepEqual((await send('a', other)).me, testB.me);
  assert.deepEqual((await send('a')).me, main.me);
});

test('При исчерпании попыток конфликт возвращает 503 и сохраняет прежний профиль', async () => {
  const {send, store, begin, play} = setup();
  const before = await play('a', 0, presses(1));
  const finish = await begin('a', 0);
  store.blocked = true;
  await assert.rejects(finish(presses(7)), {status: 503});
  assert.equal(store.conflicts, 12);
  store.blocked = false;
  assert.deepEqual((await send('a')).me, before.me);
});
