// The page's own logic (page.js), run without Material: functions taken from the file by name, with stand-ins.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../QobuzBrowser/HTML/EN/plugins/QobuzBrowser/html/page/page.js'), 'utf8');

// A function of the page, by its name (they are indented by two).
function fn(name) {
  const i = src.indexOf('  function ' + name + '(');
  assert(i >= 0, 'no function ' + name + ' in page.js');
  const line = src.slice(i, src.indexOf('\n', i));
  return (/\}(\s*\/\/.*)?$/.test(line) ? line : src.slice(i, src.indexOf('\n  }\n', i) + 4)) + '\n';
}
function own() { const i = src.indexOf('  var OWN = {'); return src.slice(i, src.indexOf('\n  };\n', i) + 6); }
// the named functions, among the stand-ins (env), as an object; run: more code in their scope
function load(names, env, run) {
  const keys = Object.keys(env || {});
  return new Function(...keys, (run || '') + names.map(fn).join('') + 'return {' + names.join(',') + '};')(...keys.map((k) => env[k]));
}

test('track titles without their work', () => {
  const { shortTitle } = load(['wordsOf', 'shortTitle']);
  const rach = 'Serge Rachmaninoff: Piano Concerto No. 1 in F-Sharp Minor, Op. 1';
  const cases = [
    ['Piano Concerto No. 1 in F-Sharp Minor, Op. 1: I. Vivace', rach, 'I. Vivace'],
    ['Il barbiere di Siviglia, Act I: No. 1, Introduzione', 'Gioachino Rossini: Il barbiere di Siviglia, Act I', 'No. 1, Introduzione'],
    ['Symphony No. 2 - Allegro maestoso', 'Gustav Mahler: Symphony No. 2 in C minor “Resurrection Symphony” in C Minor, 900240', 'Allegro maestoso'],
    ['Mozart: Horn Concerto No. 4 in E-Flat Major, K. 495: III. Rondo. Allegro vivace', 'Wolfgang Amadeus Mozart: Horn Concerto No. 4 in E-Flat Major, K. 495', 'III. Rondo. Allegro vivace'],
    ['Má vlast – Vltava', 'Bedřich Smetana: Ma Vlast', 'Vltava'],
    // not the work's name: whole
    ['Vocalise, Op. 34, No. 14 (Arr. Trifonov for Piano)', 'Serge Rachmaninoff: Vocalise, Op. 34, No. 14', 'Vocalise, Op. 34, No. 14 (Arr. Trifonov for Piano)'],
    ['No. 25, The Call of the Dairy Maid', 'Geirr Tveitt: Fifty Folk Tunes from Hardanger, Op. 150', 'No. 25, The Call of the Dairy Maid'],
    ['Piano Concerto No. 3 in D Minor, Op. 30: I. Allegro', rach, 'Piano Concerto No. 3 in D Minor, Op. 30: I. Allegro'],
    ['Piano Concerto No. 1 in F-Sharp Minor, Op. 1', rach, 'Piano Concerto No. 1 in F-Sharp Minor, Op. 1'],
    ['Interlude: Night', 'Disc 1', 'Interlude: Night'],
    ['Piano Concerto No. 1 in F-Sharp Minor, Op. 1: ', rach, 'Piano Concerto No. 1 in F-Sharp Minor, Op. 1: ']
  ];
  cases.forEach(([title, head, want]) => assert.equal(shortTitle(title, head), want));
});

test('translations', () => {
  const material = { More: 'Meer' }, state = { lang: 'nl' };
  const env = { store: { state }, i18n: (s, v) => (material[s] || s).replace('%1', v === undefined ? '%1' : v) };
  const { tr } = load(['tr'], env, own());
  assert.equal(tr('My Stuff'), 'Mijn Qobuz');
  assert.equal(tr('More'), 'Meer');
  assert.equal(tr("Nothing matches '%1'", 'bach'), "Niets gevonden voor 'bach'");
  material.Discover = 'Van Material';
  assert.equal(tr('Discover'), 'Van Material', "Material's own comes first");
  state.lang = 'en-GB';
  assert.equal(tr('My Stuff'), 'My Stuff');
  state.lang = undefined;
  assert.equal(tr('My Stuff'), 'My Stuff');
});

test('every text of the page that Dutch needs is there', () => {
  const nl = new Function(own() + 'return OWN.nl;')();
  Object.keys(nl).forEach((k) => assert(src.split(k).length > 2 || src.includes('"' + k + '"'), 'not on the page any more: ' + k));
});

test("a label's address", async () => {
  const env = { HIDDEN: [], readSettings: () => Promise.resolve(), LAB_STEP: 200 }, row = { mat: 1 };
  const { labelAt, labAddr, listCmd, isPageTop } = load(['shows', 'qobuzId', 'labelAt', 'labAddr', 'listCmd', 'isPageTop'], env);
  const it = { image: 'https://static.qobuz.com/images/covers/dv/hk/xetru34w7hkdv_600.jpg' }, l = {}, m = {}, no = {};
  assert.equal((await labelAt(l, row, it)).id, '0-label-xetru34w7hkdv-none-0');
  assert.equal(l.pages, 1);
  env.HIDDEN.push('latest', 'eps', 'singles');
  const a = await labelAt(m, row, it);
  assert.equal(a.id, '0-label-xetru34w7hkdv-eps-singles-0');
  assert.equal(labAddr(m, 3).id, '0-label-xetru34w7hkdv-eps-singles-600');
  assert.equal(await labelAt(no, row, {}), row, 'no id: the plugin\'s row');
  assert(!no.batch);
  assert.deepEqual(listCmd(a), { command: ['qobuzbrowser', 'items'], params: ['menu:qobuzbrowser', 'item_id:' + a.id] });
  assert.equal(isPageTop(listCmd(a)), false);
  assert.deepEqual(listCmd({ tag: 't', id: '', genres: 'Jazz' }).params, ['menu:t', 'genres:Jazz']);
});

test('when more of a label comes', () => {
  const S = { sort: 'qobuz', q: '' }, CUR = {};
  const { labMore, labGoes } = load(['labMore', 'labWhole', 'labGoes'], { S, CUR, LAB_STEP: 200, LAB_ALL: 5 });
  const l = (pages, total, batch = 'x') => ({ pages, total, batch });
  assert.deepEqual([l(1, 201), l(1, 200), l(1), l(1, 900, '')].map(labMore), [true, false, false, false]);
  assert.equal(labGoes(l(9, 5000)), true, "Qobuz's order: on and on");
  S.sort = 'new';
  assert.deepEqual([l(4, 5000), l(5, 5000)].map(labGoes), [true, false], 'sorted: five batches by itself');
  S.sort = 'qobuz'; S.q = 'bach';
  assert.equal(labGoes(l(5, 5000)), false);
  S.q = ''; CUR.failed = true;
  assert.equal(labGoes(l(1, 5000)), false, 'after a failure: its button');
});

test("an artist's sections and play buttons", async () => {
  const T = { SONGS: 'Nummers', ALBUMS: 'Albums', RELEASE_TYPE_EPS: 'EPs', RELEASE_TYPE_SINGLES: 'Singles', PLUGIN_QOBUZ_SIMILAR_ARTISTS: 'Vergelijkbaar' };
  const HIDDEN = [], calls = [], S = { sort: 'qobuz' };
  const album = (t, playable = true) => ({ kind: 'album', title: t, playable, addr: { id: '5.' + t, mat: { id: t } } });
  const group = (t, ...items) => ({ title: t, head: t + ' (1)', count: items.length, items, addr: {} });
  const ART = { m: { rows: { Nummers: { id: '9', mat: { id: 'songs' } }, Vergelijkbaar: { mat: {} } } },
    groups: [group('Albums', album('B'), album('A'), album('soon', false)), group('EPs', album('E')), group('Singles', album('S'))] };
  const env = { T, HIDDEN, S, ART, view: { itemAction: (...x) => calls.push(['item', x[0], x[1].id]) }, tapWaits: () => false, tr: (x) => x, failed: (e) => { throw e; },
    PLAY_ACTION: 0, INSERT_ACTION: 1, ADD_ACTION: 2, PLAY_SHUFFLE_ACTION: 3, SHOW_IMAGE_ACTION: 9, bus: { $emit() { } },
    sorted: (l) => (S.sort === 'alpha' ? l.slice().sort((x, y) => x.title.localeCompare(y.title)) : l), rpc: (c) => { calls.push(c); return Promise.resolve(); },
    browseDoList: (v, m, act) => calls.push(['list', act, m.map((x) => x.params.item_id).join()]), browseDoListAction: (v, m, act) => calls.push(['shuffled', act, m.length]) };
  const { artLists, artPlay } = load(['shows', 'artLists', 'artSorted', 'artPlays', 'playMat', 'act', 'artPlay'], env);
  const names = () => artLists(ART).map((l) => l.title).join();
  const play = (n) => { calls.length = 0; artPlay(n); return calls[0]; };
  assert.equal(names(), 'Nummers,Albums,EPs,Singles,Vergelijkbaar');
  assert.deepEqual(play('play'), ['item', 0, 'songs']);
  HIDDEN.push('latest', 'songs', 'singles');
  assert.equal(names(), 'Albums,EPs,Vergelijkbaar');
  assert.deepEqual(play('play'), ['list', 0, '5.B,5.A,5.E']);
  assert.deepEqual(play('insert'), ['list', 1, '5.E,5.A,5.B']);
  play('shuffle'); await null; await null;
  assert.deepEqual(calls, [['playlist', 'shuffle', 1], ['shuffled', 0, 3]]);
  S.sort = 'alpha';
  assert.deepEqual(play('play'), ['list', 0, '5.A,5.B,5.E']);
});

test('the buttons under an album', () => {
  const T = { PLUGIN_QOBUZ_LABEL: 'Label', COLON: ':', PLUGIN_QOBUZ_PERFORMERS: 'Credits', PLUGIN_QOBUZ_BOOKLET: 'Boekje', PLUGIN_QOBUZ_GOODIES: 'Extras' }, HIDDEN = [];
  const { albumLinks } = load(['shows', 'qobuzId', 'qobuzAlbum', 'albumLinks'], { T, HIDDEN, linkPill: (cls, icon, text) => text });
  const it = { image: 'https://static.qobuz.com/images/covers/dv/hk/xetru34w7hkdv_600.jpg' };
  const a = { facts: { label: 'DG' }, labelAddr: {}, info: { cred: {}, book: {} } };
  assert.deepEqual(albumLinks(it, a), ['DG', 'Credits', 'Boekje', 'Qobuz']);
  HIDDEN.push('credits', 'qobuz');
  assert.deepEqual(albumLinks(it, a), ['DG', 'Boekje'], 'as the settings start');
  assert.deepEqual(albumLinks(it, { facts: {}, info: { goodies: {} } }), ['Extras']);
  HIDDEN.push('label', 'booklet');
  assert.deepEqual(albumLinks(it, a), []);
});

test('the settings read', async () => {
  const classes = {}, env = { OPEN: {}, R: { classList: { toggle: (k, v) => { classes[k] = v; } } }, rpc: () => Promise.resolve({ artistHidden: 'songs', albumHidden: 'credits|qobuz', hiresOnCovers: 0, blurredSides: '1' }) };
  const one = load(['once', 'readSettings', 'shows'], env, 'var HIDDEN = [];');
  await one.readSettings();
  assert.deepEqual(['songs', 'credits', 'qobuz', 'label', 'albums'].map(one.shows), [false, false, false, true, true]);
  assert.deepEqual(classes, { hrcov: false, blursides: true });
  const no = load(['once', 'readSettings', 'shows'], { ...env, OPEN: {}, rpc: () => Promise.reject(new Error('no')) }, 'var HIDDEN = [];');
  await no.readSettings();
  assert.deepEqual(['songs', 'credits', 'qobuz', 'label'].map(no.shows), [true, false, false, true], 'no answer: as they start');
});

test("an album's composers", async () => {
  const HIDDEN = [], asked = [], env = { HIDDEN, S: {}, rpc: (c) => { asked.push(c.join(' ')); return Promise.resolve(env.answer); } };
  env.answer = { composers: [{ id: 1, name: 'Clara Schumann' }, { id: 2, name: 'Dmitri Kabalevsky' }, { id: '3', name: 'Tōru Takemitsu' }] };
  const { composersOf } = load(['once', 'kept', 'shows', 'wordsOf', 'qobuzId', 'composersOf'], { ...env, rpc: (c) => env.rpc(c) });
  const it = { image: 'https://static.qobuz.com/images/covers/dv/hk/xetru34w7hkdv_600.jpg' }, a = { artists: [{ name: 'Toru Takemitsu' }] };
  const got = await composersOf(it, a);
  assert.deepEqual(got.map((c) => c.name), ['Clara Schumann', 'Dmitri Kabalevsky'], 'without one who is an artist of it');
  assert.deepEqual(got[0].addr, { tag: 'qobuzbrowser', id: '0-composer-1' });
  assert.deepEqual(asked, ['qobuzbrowser composers album:xetru34w7hkdv']);
  assert.deepEqual(await composersOf({}, a), [], 'no id');
  HIDDEN.push('composers');
  assert.deepEqual(await composersOf(it, a), [], 'switched off');
  assert.equal(asked.length, 1);
  const { composersOf: failing } = load(['once', 'kept', 'shows', 'wordsOf', 'qobuzId', 'composersOf'], { HIDDEN: [], S: {}, rpc: () => Promise.reject(new Error('no')) });
  assert.deepEqual(await failing(it, a), [], 'no answer');
});

test('people as pills', () => {
  const { peoplePills } = load(['peoplePills'], { esc: String, linkPill: (cls, icon, text, tip, attr) => '[' + text + attr + ']' });
  const some = (n) => Array.from({ length: n }, (_, i) => ({ name: 'P' + i, addr: {} }));
  assert.equal(peoplePills(some(5), 'composer', 'x').match(/\[/g).length, 5, 'five: all');
  const seven = peoplePills(some(7), 'composer', 'x');
  assert.equal(seven.match(/\[/g).length, 4);
  assert(seven.includes('+3</span>') && seven.includes('data-all="composer"') && seven.includes('P4, P5, P6'));
  assert.equal(peoplePills(some(7), 'composer', 'x', true).match(/\[/g).length, 7);
  assert(peoplePills([{ name: 'No page' }], 'artist', 'x').includes('lplain'));
});

test("a composer's lists go on", () => {
  const T = { ALBUMS: 'Albums', RELEASE_TYPE_EPS: 'EPs', RELEASE_TYPE_SINGLES: 'Singles' }, HIDDEN = ['singles'];
  const { artLists, artOpts } = load(['shows', 'labAddr', 'artLists', 'artOpts'], { T, HIDDEN, LAB_STEP: 200 });
  const g = (title, head) => ({ title, head, count: 3, items: [], addr: { id: 'row' } });
  const A = { m: { rows: {} }, groups: [g('Albums', 'Albums (3)'), g('EPs', 'EPs (3)')], by: { id: '42', total: 900 } };
  const lists = artLists(A).map((l) => artOpts(l).list);
  assert.deepEqual(lists.map((l) => l.addr.id), ['0-releases-42-eps-singles-0', '0-releases-42-albums-singles-0']);
  assert.deepEqual([lists[0].total, lists[0].pages, artLists(A)[0].d.more], [900, 1, true]);
  assert.equal(artOpts(artLists({ ...A, groups: [g('Releases', '')] })[0]).list.addr.id, '0-releases-42-singles-0', 'not grouped: the types shown');
  const few = artOpts(artLists({ ...A, by: null })[0]).list;
  assert.equal(few.addr.id, 'row', "200 or fewer, and an artist: the plugin's row");
  assert(!few.batch);
});
