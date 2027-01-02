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

test("a list's address", () => {
  const { labAddr, listCmd, isPageTop } = load(['labAddr', 'listCmd', 'isPageTop'], { LAB_STEP: 200 });
  const a = labAddr({ batch: '0-label-xetru34w7hkdv-eps-singles-' }, 3);
  assert.equal(a.id, '0-label-xetru34w7hkdv-eps-singles-600');
  assert.deepEqual(listCmd(a), { command: ['qobuzbrowser', 'items'], params: ['menu:qobuzbrowser', 'item_id:' + a.id] });
  assert.equal(isPageTop(listCmd(a)), false);
  assert.deepEqual(listCmd({ tag: 't', id: '', genres: 'Jazz' }).params, ['menu:t', 'genres:Jazz']);
});

test("a label's own image and text", async () => {
  const asked = [], env = { S: {}, store: { state: { lang: 'nl-NL' } }, rpc: (c) => { asked.push(c.join('|')); return env.answer; } };
  const read = (answer) => { env.answer = answer; env.S.reads = {}; return load(['once', 'kept', 'labelInfo'], env).labelInfo('ECM (DG)'); };
  assert.deepEqual(await read(Promise.resolve({ text: 'x', image: '/a.png' })), { text: 'x', image: '/a.png' });
  assert.deepEqual(asked, ['qobuzbrowser|labelinfo|name:ECM (DG)|lang:nl']);
  assert.deepEqual(await read(Promise.resolve({})), { text: '', image: '' });
  assert.deepEqual(await read(Promise.reject(new Error('no'))), { text: '', image: '' }, 'an older server');
});

test('Markdown', () => {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const { mdHtml } = load(['mdHtml'], { esc });
  const a = (u, t) => '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + t + '</a>';
  [
    ['one\ntwo\r\n\r\nthree', '<p>one two</p><p>three</p>'],
    ['# Title #\ntext', '<h3>Title</h3><p>text</p>'],
    ['Artists:\n- **Karajan**\n- *Argerich*\n  and more\n\nend', '<p>Artists:</p><ul><li><b>Karajan</b></li><li><i>Argerich</i> and more</li></ul><p>end</p>'],
    ['see [the *site*](https://x.org/a_(b)?c=1&d=*2*).', '<p>see ' + a('https://x.org/a_(b)?c=1&amp;d=*2*', 'the *site*') + '.</p>'],
    ['<img src=x onerror=1> [x](javascript:alert(1)) [y](https://a"b)', '<p>&lt;img src=x onerror=1&gt; [x](javascript:alert(1)) ' + a('https://a&quot;b', 'y') + '</p>'],
    ['5 * 3 * 2, 1898 - now', '<p>5 * 3 * 2, 1898 - now</p>'],
    ['', '']
  ].forEach(([md, html]) => assert.equal(mdHtml(md), html));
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

test("an artist's sections", () => {
  const T = { SONGS: 'Nummers', ALBUMS: 'Albums', RELEASE_TYPE_EPS: 'EPs', RELEASE_TYPE_SINGLES: 'Singles', PLUGIN_QOBUZ_SIMILAR_ARTISTS: 'Vergelijkbaar' }, HIDDEN = [];
  const group = (t) => ({ title: t, head: t + ' (1)', count: 1, items: [], addr: {} });
  const A = { m: { rows: { Nummers: {}, Vergelijkbaar: {} } }, groups: ['Albums', 'EPs', 'Singles', 'Live'].map(group) };
  const { artLists } = load(['shows', 'artLists'], { T, HIDDEN });
  const names = () => artLists(A).map((l) => l.title).join();
  assert.equal(names(), 'Nummers,Albums,EPs,Singles,Live,Vergelijkbaar');
  HIDDEN.push('latest', 'songs', 'singles');
  assert.equal(names(), 'Albums,EPs,Live,Vergelijkbaar', 'a type we do not know: shown');
});

test('the info button on the picture itself', () => {
  const at = (w, h, nw, nh) => {
    const b = { style: {} }, img = { naturalWidth: nw, naturalHeight: nh, addEventListener() { img.waits = true; } };
    const c = { clientWidth: w, clientHeight: h, querySelector: (q) => (q === '.rinfo-btn' ? b : img) };
    load(['placeInfo'], { R: { querySelector: () => c } }).placeInfo();
    return [b.style.right, b.style.bottom, !!img.waits];
  };
  assert.deepEqual(at(400, 400, 600, 600), ['8px', '8px', false]);
  assert.deepEqual(at(400, 300, 600, 600), ['58px', '8px', false], 'a cover narrower than its place');
  assert.deepEqual(at(400, 400, 800, 400), ['8px', '108px', false], 'a wide photo');
  assert.deepEqual(at(400, 400, 0, 0), ['8px', '8px', true], 'not loaded: placed when it is');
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
  const T = { ALBUMS: 'Albums', RELEASE_TYPE_EPS: 'EPs', RELEASE_TYPE_SINGLES: 'Singles' }, HIDDEN = ['singles'], ART = {};
  const { artLists, artOpts } = load(['shows', 'labAddr', 'relsNow', 'artLists', 'artOpts'], { T, HIDDEN, LAB_STEP: 200, ART, ART_RELS: { type: 'art' }, LAB_RELS: { type: 'lab' } });
  const g = (title, head) => ({ title, head, count: 3, items: [], addr: { id: 'row' } });
  const A = { m: { rows: {} }, groups: [g('Albums', 'Albums (3)'), g('EPs', 'EPs (3)')], by: { batch: '0-releases-42-', total: 900 } };
  const lists = artLists(A).map((l) => artOpts(l).list);
  assert.deepEqual(lists.map((l) => l.addr.id), ['0-releases-42-eps-singles-0', '0-releases-42-albums-singles-0']);
  assert.deepEqual([lists[0].total, lists[0].pages, artLists(A)[0].d.more], [900, 1, true]);
  assert.equal(artOpts(artLists({ ...A, groups: [g('Releases', '')] })[0]).list.addr.id, '0-releases-42-singles-0', 'not grouped: the types shown');
  const few = artOpts(artLists({ ...A, by: null })[0]).list;
  assert.equal(few.addr.id, 'row', "200 or fewer, and an artist: the plugin's row");
  assert(!few.batch);
  assert.equal(few.type, 'art');
  ART.label = {};
  const l = artOpts(artLists({ ...A, by: { batch: '0-label-xyz9-', total: 900 } })[0]).list;
  assert.deepEqual([l.addr.id, l.type], ['0-label-xyz9-eps-singles-0', 'lab'], "a label's, with the sort kept for labels");
});

test('a photo from the Music and Artist Information plugin', () => {
  const { bestPhoto } = load(['bestPhoto']);
  const p = (url, width, height, credits) => ({ url, width, height, credits });
  assert.equal(bestPhoto(undefined), null);
  assert.equal(bestPhoto([]), null);
  assert.deepEqual(bestPhoto([p('https://i.discogs.com/a b.jpg', 425, 436, 'Discogs'), p('https://x/2', 900, 900)]),
    { url: '/imageproxy/https%3A%2F%2Fi.discogs.com%2Fa%20b.jpg/image_600x600_f', by: 'Discogs' }, 'the first');
  assert.match(bestPhoto([p('https://x/tiny', 150, 200), p('https://x/fine', 400, 300)]).url, /fine/, 'not a tiny one');
  assert.match(bestPhoto([p('https://x/tiny', 150, 200), p('https://x/less')]).url, /tiny/, 'only tiny ones: the first');
  assert.deepEqual(bestPhoto([p('imageproxy/mai/artist/Bach/image.png')]), { url: '/imageproxy/mai/artist/Bach/image.png', by: '' }, 'one of LMS itself');
});

test('where things are while Material moves its pages', () => {
  const page = { offsetLeft: 0, offsetTop: -48, offsetParent: null }, list = { offsetLeft: 10, offsetTop: 96, offsetWidth: 900, offsetHeight: 400, offsetParent: page };
  const { layoutRect } = load(['layoutRect']);
  assert.deepEqual(layoutRect(list), { left: 10, top: 48, width: 900, height: 400, bottom: 448 });
  const moves = (sliding, card) => load(['moving', 'browseView'], { document: {
    getElementById: () => ({ parentNode: { classList: { contains: () => sliding } } }), documentElement: { hasAttribute: () => card } } }).moving();
  assert.deepEqual([moves(true, false), moves(false, true), moves(false, false)], [true, true, false]);
});

test('a finger on a row of covers', () => {
  const drops = (at, x, scrollLeft, desktop, window_) => {
    let n = 0;
    const row = { scrollLeft }, tile = { closest: () => row }, window = window_ || { npCardDrop: () => { n++; } };
    load(['ownTouch'], { window, store: { state: { desktopLayout: desktop } } }).ownTouch({ target: { closest: () => (at ? tile : null) }, touches: [{ clientX: x }] });
    return n;
  };
  assert.equal(drops(true, 200, 0), 1, 'scrolls the row');
  assert.equal(drops(false, 200, 0), 0, 'elsewhere: moves the page');
  assert.equal(drops(true, 20, 0), 0, 'from the edge: goes back');
  assert.equal(drops(true, 20, 80), 1, 'from the edge, the row scrolled: the row');
  assert.equal(drops(true, 200, 0, true), 0, 'a computer');
  assert.equal(drops(true, 200, 0, false, {}), 0, 'Material before 6.6');
});

test('large pictures', () => {
  const { bigPic } = load(['bigPic'], { changeImageSizing: (s) => s.replace('_300x300_f', '') });
  assert.equal(bigPic('/a/image_300x300_f.jpg'), '/a/image.jpg');
  assert.equal(bigPic(''), '');
  assert.equal(bigPic(undefined), undefined);
});
