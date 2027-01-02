// Qobuz Browser: the Qobuz page inside Material, which loads this file and its look (page.css) for Plugin.pm (Material 6.5.1's
// registerPluginJS and registerPluginCSS). A tap on Qobuz Browser (Apps, My Music, a pin) opens the page in Material's browse page;
// a tap on Qobuz itself still opens the Qobuz plugin's own menu. The page is a layout, in the box of Material's list and over
// that list; the toolbar above it, its Back and Home, its loading sign, scroll bars and page moves are Material's own. Every tile
// and row is the plugin's row as Material parses it, and every tap, play and item menu on it is Material's own (its click,
// itemAction and itemMenu). Every step of the page (a list, an album, an artist, a search, Credits) is one of Material's
// own: Material reads it (its click on the row, its entry on the plugin's New search row, or its fetchItems for a step
// with no row), keeps it in its history, and its Back, Esc and phone back restore it with no read (except the step a typed
// search was made from: Material re-reads that one, as in Qobuz's own menu); the page draws the step from Material's read
// and the reads it makes for it, kept with the step. A playlist opens on Material's own page; back from it, the page shows
// again as it was. A Material without what this needs: nothing here acts, and Qobuz Browser's menu says why.
//
// Every list is the Qobuz plugin's own menu (its XMLBrowser feed, as Material reads it), found by the server's own words for its
// rows (getstring), so any language works; Discover's four lists under All genres are its Material Home rows. Lists in chosen
// genres and the favourites come from the Qobuz plugin through ours (HomeExtras.pm, Plugin.pm). The page's
// own: its layout, its search fields and menus, the sort, the genre filter and the playlists category (each changes the step on
// view), the ⓘ review or biography.
(function () {
  'use strict';

  // ------------------------------------------------------------------ Material's frame
  var view = null;      // Material's browse view
  var BOX = null;       // the box of Material's list (its search button is in it too, and lies over the page)
  var R = null;         // the page, in that box
  var BAR = null;       // its two search fields, in Material's toolbar
  var MENU = null;      // its menu (a step's tools, a sort, a playlists category), beside Material's menus

  // Qobuz Browser's own menu (its app entry), not Qobuz's: Qobuz keeps its own menu.
  function isPageTop(command) {
    return !!command && Array.isArray(command.command) && command.command[0] === 'qobuzbrowser' && command.command[1] === 'items' &&
      !(command.params || []).some(function (p) { return /^(item_id|search):/.test(p); });
  }
  // A Home shelf's album: the page opens on it, over Home; Back closes it.
  // Returns the step's item: a copy of the tile (stepItem), or what was tapped if it is no tile of our shelves.
  function openShelf(command, item) {
    var i = shelfTile(command), m = Object.assign({}, item);
    if (i < 0) { return item; }
    SRC.set(m, item);
    // the tile as Material listed it (its row's text and picture; its address, Material's command), made a tile when drawn
    var row = { text: (item.title || '') + (item.subtitle ? '\n' + item.subtitle : ''), icon: item.image, params: { item_id: String(i) },
      presetParams: item.presetParams, _tag: command.command[0], _mat: item, _ix: 0 };
    // the genres its shelf was read in (HomeExtras.pm), for the page's own reads of it: its place is one in that list
    var g = command.params.filter(function (p) { return /^genres:/.test(p); })[0];
    openPage(m, { page: 'release', rel: { it: null, row: row }, genre: g ? g.slice(7) : '', own: true });
    return m;
  }
  // A tile of one of Qobuz Browser's Material Home shelves (HomeExtras.pm, tag QobuzBrowserExtras<list>): its position in
  // the shelf's list, or -1.
  function shelfTile(command) {
    var ok = !!command && Array.isArray(command.command) && /^QobuzBrowserExtras/.test(command.command[0]) && command.command[1] === 'items';
    var id = ok && (command.params || []).filter(function (p) { return /^item_id:\d+$/.test(p); })[0];
    return id ? Number(id.slice(8)) : -1;
  }

  // The page made for a step a tap opens; its reads start now, and it shows when Material shows the step (followMaterial).
  // start: the step it opens on (a Home shelf's tile: its album, drawn from Material's read of it); Discover by default.
  function openPage(item, start) {
    closePage();
    build();
    reset();
    if (start) { Object.assign(S, start); }
    REC.set(item, S);
    if (!start) { render(); }
  }

  function closePage() {
    if (!R) { return; }
    closeMenus();   // its menus leave Material's open menus
    follow.disconnect();
    [R, BAR, MENU].forEach(function (e) { e.remove(); });
    R = BAR = MENU = DRAWN = null;
    OPEN = {};
    matFrame();
  }

  // Material shows one of the page's steps: the page shows it. It shows another of its pages, with a step of the page's in its
  // history (a playlist opened from the page): the page waits, as it was. Anything else (Back out of it, Home, a search):
  // the page closes.
  function followMaterial(current) {
    var rec = REC.get(current);
    if (!rec && !chain().length) { closePage(); return; }
    if (!R) { if (!rec) { return; } build(); }   // the browser's Forward, to a step of a page closed since
    if (R.hidden === !!rec) {
      closeMenus();
      if (!rec) { S.top = scroller().scrollTop; }
      R.hidden = BAR.hidden = !rec;
      if (rec) { scroller().scrollTop = S.top; }   // as it was left
    }
    matFrame();
    if (rec && rec !== DRAWN) { enter(rec); } else if (rec) { bar(); }
  }
  function shown() { return !!R && !R.hidden; }
  // The box of Material's list is what the page fills while it is on view (a phone's has its place already).
  function matFrame() { BOX.toggleAttribute('data-qbox', shown()); }
  // The page's size changes with the box it is in (the window, the queue pinned): laid out again.
  var follow = new ResizeObserver(function () { layout(); });
  // Material's grey card on the item Material is loading (its fetchingItem), as on its own lists.
  // Material greys by id within its one list; the page's rows come from several reads whose ids repeat (Discover's rows
  // each number theirs from 0), so the row greyed is the one Material is loading: the item its fetchItems took (a step's
  // copy of a row: that row).
  var FETCH = null, SRC = new WeakMap();
  function grey() {
    if (!R) { return; }
    R.querySelectorAll('.lact').forEach(function (e) { e.classList.remove('lact'); });
    var f = view.fetchingItem, id = f && typeof f === 'object' ? f.id : f;
    if (id === undefined || !FETCH || FETCH.id !== id) { return; }
    var row = SRC.get(FETCH) || FETCH;
    R.querySelectorAll('.qmain [data-r]').forEach(function (e) { var a = itemAt(e); if (a && a.mat === row) { e.classList.add('lact'); } });
  }

  // Material's browse view: its fetchItems opens a menu. Wrapped for Qobuz Browser's menu and for the page's own steps only;
  // anything else passes as it is.
  function hook() {
    var el = document.getElementById('browse-view'), v = el && el.__vue__;
    if (!v || !el.querySelector('.subtoolbar') || !el.querySelector('.lms-list') ||
        typeof v.fetchItems !== 'function' || typeof v.$watch !== 'function' ||
        typeof ResizeObserver !== 'function' ||
        typeof lmsCommand !== 'function' || typeof bus !== 'object' || typeof store !== 'object' ||
        typeof v.entry !== 'function' || typeof v.click !== 'function' || typeof v.itemAction !== 'function' || typeof v.itemMenu !== 'function' ||
        typeof v.showMore !== 'function' || typeof v.calcSizes !== 'function' || typeof v.allowShuffle !== 'function' ||
        typeof store.commit !== 'function' || !(store.state.visibleMenus instanceof Set)) {
      return false;
    }
    view = v;
    BOX = el.querySelector('#browse-list').parentNode;
    var fetchItems = v.fetchItems, itemAction = v.itemAction;
    // Material's Show image on a row of the page's own reads: the page's gallery (see gallery()); anything else, Material's.
    v.itemAction = function (act, item) {
      try {
        if (act === SHOW_IMAGE_ACTION && gallery(item)) { return; }
      } catch (e) { }
      return itemAction.apply(this, arguments);
    };
    // The page's own buttons and its favourites row are Material's custom actions (bar, menuActs): Material runs their script
    window.QobuzBrowser = {
      search: function () { if (!menuOpen()) { openSearch(true); } },   // (they leave the step be while a menu is open, as Material's do: browseHeaderAction)
      more: function () { if (!menuOpen()) { openMore(); } },
      favourite: function () { v.doTextClick(FAVROW); }
    };
    v.fetchItems = function (command, item) {
      var args = [].slice.call(arguments);
      try {
        // (a second tap while Material is still fetching is dropped by Material: no page for it either; a step of the
        // open page's own is never a new page)
        if (v.fetchingItem === undefined) {
          if (!R || !REC.has(item)) {
            if (isPageTop(command)) { openPage(item); } else { args[1] = openShelf(command, item); }
          }
          FETCH = args[1];
        }
      } catch (e) { }
      return fetchItems.apply(this, args);
    };
    // A shelf's album with no type (one Qobuz won't stream yet) is a text row to Material: its tap comes here instead
    // (a step of the open page's own is never a new page, as above).
    var doTextClick = v.doTextClick;
    if (typeof doTextClick === 'function' && typeof v.buildCommand === 'function') {
      v.doTextClick = function (item) {
        var args = [].slice.call(arguments);
        try {
          if (v.fetchingItem === undefined) {
            if (!R || !REC.has(item)) { args[0] = openShelf(v.buildCommand(item), item); }
            FETCH = args[0];
          }
        } catch (e) { }
        return doTextClick.apply(this, args);
      };
    }
    // Material's search within its list (searchActive, 2), closed by its Back (browseGoBack: its back arrow, Esc, a phone's back
    // and a finger from the edge all come to it) or by its next step: the page's field closes with it (openField); opened by its
    // key: the page's opens
    v.$watch('searchActive', function (n) {
      try {
        if (!shown()) { return; }
        if (n !== 2) { closeWithin(true); openSearch(false); } else if (!isOpen(qField()) && !isOpen(wField())) { openWithin(); }
      } catch (e) { }
    });
    // Material's Esc or a phone's back with a menu open (main.js handleEsc): each of its menus closes; the page's too
    bus.$on('closeMenu', function () { try { closeMenus(); } catch (e) { } });
    // Material's keys (browse-page.js, its 'keyboard' event and conditions) on the page while it is on view: search within (6.6.0
    // asks for it only where its own toolbar has one), Page Up and Page Down
    bus.$on('keyboard', function (key, mod) {
      if (!shown() || store.state.openDialogs.length > 0 || menuOpen() || (!store.state.desktopLayout && store.state.page !== 'browse')) { return; }
      if (mod === 'mod' && key === LMS_SEARCH_KEYBOARD) { openWithin(); }
      if (!mod && key === 'pageup') { scroller().scrollBy(0, -1 * scroller().clientHeight); }
      if (!mod && key === 'pagedown') { scroller().scrollBy(0, scroller().clientHeight); }
    });
    // Vuetify's click-outside for the page's menus (outside), on Material's app element as Vuetify puts it
    (document.querySelector('[data-app]') || document.body).addEventListener('click', function (e) { try { outside(e); } catch (x) { } }, true);
    // Material's read of one of the page's steps (its fetchItems, entry or refreshList): the page keeps a copy of its rows
    // before Material's parse rewrites them (its title, subtitle, image), each with the item Material made of it, and draws
    // the step from them. Material loads browse-resp.js after the window's load event (later than this file on a slow link)
    // and reads no step before it, so it is wrapped once there.
    (function wrapParse() {
      if (typeof window.parseBrowseResp !== 'function') { setTimeout(wrapParse, 200); return; }
      var parse = window.parseBrowseResp;
      window.parseBrowseResp = function (data, parent, options, cacheKey) {
        var rec = null, rows = null;
        try { if (parent && REC.has(parent) && data && data.result) { ownIds(data.result.item_loop); rec = REC.get(parent); rows = JSON.parse(JSON.stringify(data.result.item_loop || [])); } } catch (e) { }
        // The favourites row answered: the favourites are read again (LMS's "Empty" row goes: Material would open it as a list)
        try { if (parent && parent.qfav) { delete data.result.item_loop; favsAgain(); } } catch (e) { }
        // A step is read as the kind of item its row is, and shown as none: Material draws its plain toolbar for it, not its tall one
        if (rec && SRC.has(parent)) { parent.stdItem = SRC.get(parent).stdItem; }
        var resp = parse.call(this, data, parent, rec ? parseOpts() : options, cacheKey);
        if (rec && SRC.has(parent)) { parent.stdItem = parent.altStdItem = undefined; }
        if (rec && rec.page === 'credits') { resp.canUseGrid = true; }   // rows without pictures: Material would give them no Toggle view
        // (the step on view read again: Material puts its own words in the toolbar)
        try { if (rec) { got(rec, data, rows, resp); if (rec === S) { if (rec.next) { changed(rec); } else { v.$nextTick(bar); } } } } catch (e) { }
        return resp;
      };
    })();
    // Material's name for a list's grid or list setting: Credits its own, the favourites' lists Qobuz's
    var gridCmd = window.gridCommand;
    window.gridCommand = function () {
      var c = gridCmd.apply(this, arguments), rec = REC.get(view.current);
      if (c && c.command && rec && rec.page === 'credits') { return { command: ['qobuzbrowser-credits'] }; }
      return c && c.command && c.command[0] === 'qobuzbrowser' && !isPageTop(c) ? { command: ['qobuz'] } : c;
    };
    // Material's item menu on one of the page's items (its ⋮, a right click, a track's tap): the item on
    // Material's grey card while it shows, as on Material's own list
    v.$watch(function () { return v.menu && v.menu.show ? v.menu.item : null; }, function (item) {
      try {
        if (!R) { return; }
        R.querySelectorAll('.mact').forEach(function (e) { e.classList.remove('mact'); });
        if (item) { R.querySelectorAll('[data-r]').forEach(function (e) { var a = itemAt(e); if (a && a.mat === item) { e.classList.add('mact'); } }); }
        menuActs(item);
      } catch (e) { }
    });
    v.$watch('current', function (current) {
      try { followMaterial(current); } catch (e) { }
    });
    // Material's load ended without Material moving (a Back stopped it, or a text row's load failed): 'current' stays as it
    // was, so the page follows Material here (a page opened on the tap closes).
    v.$watch('fetchingItem', function (f) {
      try { grey(); if (f === undefined) { followMaterial(v.current); } } catch (e) { }
    });
    // Material's theme changed between dark and light: the page's svg icons in the new one's colour, as Material's own
    v.$watch('darkUi', function () {
      document.querySelectorAll('.qroot .svg-list-img, .qtools .svg-list-img').forEach(function (e) { e.outerHTML = svg(e.dataset.svg); });
      document.querySelectorAll('.qroot .lbtns [data-svg]').forEach(function (e) { e.src = view.$options.filters.svgIcon(e.dataset.svg, view.darkUi, false); });
    });
    return true;
  }

  // ------------------------------------------------------------------ Material's helpers
  // The page's own words that Material has no translation for, by language (another language: a list as nl's).
  var OWN = {
    nl: {
      'Discover': 'Ontdekken', 'My Stuff': 'Mijn Qobuz', 'All genres': 'Alle genres',
      'Search Qobuz': 'Zoeken in Qobuz', 'Search within': 'Zoeken in lijst', 'Recent searches': 'Recente zoekopdrachten',
      "Nothing matches '%1'": "Niets gevonden voor '%1'", 'Review': 'Recensie', 'track': 'nummer', 'tracks': 'nummers',
      'Favourite Artists': 'Favoriete artiesten', 'Favourite Releases': 'Favoriete releases', 'Favourite Songs': 'Favoriete nummers',
      'My Playlists': 'Mijn afspeellijsten', 'My Purchases': 'Mijn aankopen',
      'About this label': 'Over dit label', 'Load more': 'Meer laden', 'Only the first %1 releases are loaded': 'Alleen de eerste %1 releases zijn geladen',
      'Sort': 'Sorteren', "Qobuz's order": 'Volgorde van Qobuz', 'Default order': 'Standaardvolgorde', 'Alphabetically': 'Alfabetisch',
      'By artist and album': 'Op artiest en album', 'Year (newest first)': 'Jaar (nieuwste eerst)', 'Year (oldest first)': 'Jaar (oudste eerst)'
    }
  };
  // Material's translation; where it has none, ours
  function tr(str) {
    var a = [].slice.call(arguments), own = (OWN[String(store.state.lang || '').slice(0, 2).toLowerCase()] || {})[str];
    if (own && i18n(str) === str) { a[0] = own; }
    return i18n.apply(null, a);
  }
  function rpc(cmd) {
    return lmsCommand(view.playerId(), cmd).then(function (r) { return (r && r.data && r.data.result) || {}; });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function mi(name) { return '<i class="material-icons">' + name + '</i>'; }
  // One of Material's svg icons, in its colour for the theme (its svgIcon), with its class for one in a list
  function svg(name) { return '<img class="svg-list-img" data-svg="' + name + '" alt="" src="' + view.$options.filters.svgIcon(name, view.darkUi) + '">'; }
  function maskSvg(name) { var u = 'url(/material/svg/' + name + '?c=000)'; return '<span class="svgi" style="-webkit-mask-image: ' + u + '; mask-image: ' + u + '"></span>'; }
  function failed(e) { logAndShowError(e); }

  // ------------------------------------------------------------------ the plugin's menus
  // The server's words for the plugin's rows (its menus are in them), once.
  var TOKENS = ['PLUGIN_QOBUZ_NOT_RELEASED', 'SEARCH', 'GENRES', 'ARTISTS', 'SONGS', 'PLAYLISTS', 'DISC', 'ARTIST', 'GENRE', 'COLON', 'DESCRIPTION', 'ALBUMLENGTH',
    'PLUGIN_QOBUZ_RELEASES', 'PLUGIN_QOBUZ_USERPURCHASES', 'PLUGIN_QOBUZ_USERPLAYLISTS',
    'PLUGIN_QOBUZ_PUBLICPLAYLISTS', 'PLUGIN_QOBUZ_BESTSELLERS', 'PLUGIN_QOBUZ_NEW_RELEASES', 'PLUGIN_QOBUZ_PRESS',
    'PLUGIN_QOBUZ_EDITOR_PICKS', 'PLUGIN_QOBUZ_HIRES', 'PLUGIN_QOBUZ_RELEASE_TYPE', 'PLUGIN_QOBUZ_RELEASED_AT', 'PLUGIN_QOBUZ_LABEL',
    'PLUGIN_QOBUZ_AWARDS', 'PLUGIN_QOBUZ_BOOKLET', 'PLUGIN_QOBUZ_GOODIES', 'PLUGIN_QOBUZ_PERFORMERS', 'PLUGIN_QOBUZ_ADD_FAVORITE_RELEASE',
    'PLUGIN_QOBUZ_REMOVE_FAVORITE_RELEASE', 'TECHNICAL_INFORMATION', 'PLUGIN_QOBUZ_ADD_FAVORITE_ARTIST', 'PLUGIN_QOBUZ_REMOVE_FAVORITE_ARTIST',
    'PLUGIN_QOBUZ_BIOGRAPHY', 'PLUGIN_QOBUZ_SIMILAR_ARTISTS', 'ALBUMS', 'RELEASE_TYPE_EPS', 'RELEASE_TYPE_SINGLES', 'ALBUMREPLAYGAIN', 'PLUGIN_QOBUZBROWSER_LATEST_RELEASE'];
  var T = {}, WORDS = {};
  function loadStrings() {
    return once(WORDS, 'read', function () {
      return rpc(['getstring', TOKENS.join(',')]).then(function (r) {
        TOKENS.forEach(function (k) { T[k] = r[k] !== undefined ? String(r[k]) : k; });
      });
    });
  }

  // A row's address: its menu (tag) and its item_id (a search's rows: an artist carries it in its go action), for the
  // page's reads of it; and its Material item (mat, ix: its place in its list), for Material's acts on it.
  function rowId(x) {
    if (x.params && x.params.item_id !== undefined) { return String(x.params.item_id); }
    var g = x.actions && x.actions.go && x.actions.go.params;
    return g && g.item_id !== undefined ? String(g.item_id) : null;
  }
  function at(x) {
    var id = x && rowId(x);
    return id ? { tag: x._tag, id: id, mat: x._mat, ix: x._ix, hover: !!x._hover } : null;
  }
  // Material's hover buttons for a list (its view.hoverBtns): Home, a mouse (goHome); any other list (handleListResponse,
  // browse-functions.js), a mouse and a list whose first item is one of its standard items (not a genre or a year), or
  // whose parse found something in it to play (allowHoverBtns); in party mode never on a list of its standard items other
  // than tracks. Its tiles' and rows' hover buttons, Show image too, are drawn only where its list has them.
  function hoverList(resp) {
    var it = (resp && resp.items) || [];
    if (IS_MOBILE || !it.length) { return false; }
    if (queryParams.party && undefined !== it[0].stdItem && [STD_ITEM_TRACK, STD_ITEM_ALBUM_TRACK, STD_ITEM_PLAYLIST_TRACK, STD_ITEM_REMOTE_PLAYLIST_TRACK].indexOf(it[0].stdItem) < 0) { return false; }
    return (undefined !== it[0].stdItem && it[0].stdItem !== STD_ITEM_GENRE && it[0].stdItem !== STD_ITEM_WORK_GENRE && it[0].stdItem !== STD_ITEM_YEAR) ||
      (it.length > 1 && !!it[0].header && undefined !== it[1].stdItem && it[1].stdItem !== STD_ITEM_GENRE && it[1].stdItem !== STD_ITEM_YEAR) ||
      !!resp.allowHoverBtns;
  }
  function hov(a) { return !!(a && a.hover); }
  // The options of Material's parse, as for its own Home rows (ihe): without it, Material takes a list whose rows all have
  // one picture for a radio app's, hides the pictures and gives it no grid.
  function parseOpts() { return { ihe: true, pinned: view.options.pinned, sortFavorites: false }; }
  // A read of the plugin's menu (tag, item_id): its rows, each with the item Material makes of it (withMat). The step's own
  // read (Material's, LMS_BATCH_SIZE rows) is the step's: no second read of it, unless again.
  function items(tag, n, id, again) {
    if (!again && n === LMS_BATCH_SIZE && S && S.raw && S.tag === tag && S.rid === (id || '')) { return Promise.resolve(S.raw); }
    var cmd = [tag, 'items', 0, n, 'menu:1'];
    if (id) { cmd.push('item_id:' + id); }
    if (S.genre && /^qobuzbrowser/i.test(tag) && !(tag === 'qobuzbrowser' && id)) { cmd.push('genres:' + S.genre); }
    return lmsCommand(view.playerId(), cmd).then(function (x) {
      var data = (x && x.data) || {}, r = data.result || {}, rows = JSON.parse(JSON.stringify(ownIds(r.item_loop) || []));
      var resp = parseBrowseResp(data, { id: 'qobuzbrowser.read' }, parseOpts());   // Material's parse (of its own copy of the rows)
      withMat(rows, r.item_loop || [], resp.baseActions, hoverList(resp));
      return rowsIn(r, rows, tag);
    });
  }
  // A favourite's own address (Plugin.pm: its ids) for its place in the list, which moves when another is removed
  function ownIds(rows) {
    (rows || []).forEach(function (x) {
      [x.params, x.actions && x.actions.go && x.actions.go.params].forEach(function (p) { if (p && x.extid) { p.item_id = x.extid; } });
    });
    return rows;
  }
  function rowsIn(r, rows, tag) {
    rows.forEach(function (x) { x._tag = tag; });
    return { count: r.count || 0, rows: rows, title: r.title || '', window: r.window || {} };
  }
  // Each row's Material item (mats: the rows as Material's parse left them; its click, itemAction and itemMenu act on it):
  // with its read's base actions where it has none of its own, as SlimBrowse means them and as Material's Home gives its
  // rows from other lists (its own way, topExtra, is Home's alone); without Material's Select (the page has no select
  // mode). (Their custom actions: menuActs, as Material's menu opens on one.)
  function withMat(rows, mats, base, hover) {
    rows.forEach(function (x, i) {
      x._hover = !!hover;
      var m = mats[i];
      if (!m || typeof m !== 'object') { return; }
      var a = Object.assign({}, m.actions || {});
      for (var k in base || {}) { if (k !== 'parentParams' && !a[k] && !(k === 'go' && a.do)) { a[k] = base[k]; } }
      x._mat = Object.assign({}, m, { actions: a, menu: (m.menu || []).filter(function (n) { return n !== SELECT_ACTION; }) });
      x._ix = i;
    });
  }
  // Material's read of a step: its rows (rows: copied before Material's parse), each with Material's own item for it.
  function got(rec, data, rows, resp) {
    var c = data.params && data.params[1] || [], r = data.result;
    var id = c.filter(function (x) { return /^item_id:/.test(x); })[0], search = c.some(function (x) { return /^search:/.test(x); });
    withMat(rows, r.item_loop || [], resp && resp.baseActions, hoverList(resp));
    rec.raw = rowsIn(r, rows, c[0]);
    rec.tag = c[0];
    rec.rid = search ? null : id ? id.slice(8) : '';   // a typed search's read is its step's alone
  }
  // The address of the row with one of the server's words (tok) for its text; none: null.
  function rowAt(rows, tok) {
    return at(rows.filter(function (x) { return String(x.text) === T[tok]; })[0]);
  }
  // The same for a row that must be there; without it, what the plugin says instead (its only row).
  function needRow(rows, tok) {
    var a = rowAt(rows, tok);
    if (!a) { throw new Error(rows.length === 1 && rows[0].text ? String(rows[0].text) : 'Qobuz: no "' + T[tok] + '"'); }
    return a;
  }
  // Rows as names with their addresses (genres, playlists categories, recent searches).
  function named(rows) {
    return rows.map(function (x) { return { name: String(x.text), type: x.type, addr: at(x) }; });
  }
  // The reads made for a step, kept with it (S.reads) as Material keeps the step in its history: Back draws it again with
  // no read; a step opened anew reads anew (a failure is never kept). The plugin's top menu and its genres, where the page
  // finds its lists by their names, are read once while the page is open (OPEN).
  var OPEN = {};
  // A read made once and kept in box under k; a failed one is not kept.
  function once(box, k, make) {
    if (!box[k]) {
      var p = box[k] = make();
      p.catch(function () { if (box[k] === p) { delete box[k]; } });
    }
    return box[k];
  }
  function kept(k, make) { return once(S.reads || (S.reads = {}), k, make); }
  // The whole of the plugin's menu at an address; again: read anew (the step's own read too).
  function menuAt(a, again) { return items(a.tag, LMS_BATCH_SIZE, a.id, again); }
  function rowsOf(a) {
    return kept('rows ' + a.tag + ' ' + a.id, function () { return menuAt(a).then(function (r) { return r.rows; }); });
  }
  // An album's or an artist's own menu (kind), kept with the step as parse reads it.
  function ownMenu(kind, a, again, parse) {
    var k = kind + ' ' + a.tag + ' ' + a.id;
    if (again && S.reads) { delete S.reads[k]; }
    return kept(k, function () {
      return Promise.all([loadStrings(), menuAt(a, again)]).then(function (r) { return parse(r[1]); });
    });
  }
  function top() {
    return once(OPEN, 'top', function () {
      return Promise.all([loadStrings(), menuAt({ tag: 'qobuz' })]).then(function (r) { return r[1].rows; });
    });
  }
  function topRow(tok) {
    return top().then(function (rows) { return needRow(rows, tok); });
  }

  // A row's picture, as Material's parse set it.
  function matImage(row) { return (row._mat && row._mat.image) || ''; }
  // "Title\nArtist (Year)" -> a tile. Hi-Res: the plugin's own " (Hi-Res)" on the title (its Hi-Res label setting).
  function tile(row, kind) {
    var t = String(row.text || '').split('\n'), img = matImage(row);
    var hr = ' (' + T.PLUGIN_QOBUZ_HIRES + ')', title = t[0] || '', hires = false;
    if ((kind === 'album' || kind === 'track') && title.indexOf(hr) >= 0) { hires = true; title = title.replace(hr, ''); }
    var sub = t.slice(1).join(' · '), ym = /\s*\((\d{4})\)\s*$/.exec(sub);
    return {
      title: title, sub: sub, artist: ym ? sub.slice(0, ym.index) : kind === 'track' ? sub.replace(/ - [^-]*$/, '') : sub,
      year: ym ? Number(ym[1]) : 0, image: img, kind: kind, hires: hires,
      playable: canPlay(row._mat),
      addr: at(row)
    };
  }
  // A list's rows; the plugin's own text rows (its "Empty" for a list with nothing in it) are not items.
  function listOf(r, kind) {
    var rows = r.rows.filter(function (x) { return x.style !== 'itemNoAction' && x.type !== 'text' && x.type !== 'textarea'; });
    return { count: r.count - (r.rows.length - rows.length),
      items: rows.map(function (x) { return tile(x, kind === 'mixed' ? (isAudioTrack(x._mat) ? 'track' : 'album') : kind); }) };
  }
  function readList(addr, n, kind) {
    return kept('list ' + addr.tag + ' ' + addr.id + ' ' + n + ' ' + kind, function () {
      return Promise.all([loadStrings(), items(addr.tag, n, addr.id)]).then(function (r) { return listOf(r[1], kind); });   // (a tile needs the word for Hi-Res)
    });
  }

  // The plugin's Search: its New search row and its recent searches, read each time the field is focused (a typed search
  // renumbers them). The last read is kept (OPEN.search), for the Enter or tap that follows it.
  function searchMenu() {
    delete OPEN.search;
    return once(OPEN, 'search', function () {
      return topRow('SEARCH').then(menuAt).then(function (r) { return named(r.rows); });
    });
  }
  // ---- Discover: the plugin's lists. All genres: its Material Home rows (HomeExtras.pm, QobuzExtras<type>), the four in one
  // request as Material's Home asks for them (its home-extra); a See all reads its row's own command. In genres: our own
  // lists of the same (HomeExtras.pm), which take several.
  var SECS = [
    { key: 'new', tok: 'PLUGIN_QOBUZ_NEW_RELEASES', icon: 'new_releases', type: 'new-releases-full' },
    { key: 'best', tok: 'PLUGIN_QOBUZ_BESTSELLERS', icon: 'trending_up', type: 'best-sellers' },
    { key: 'press', tok: 'PLUGIN_QOBUZ_PRESS', icon: 'article', type: 'press-awards' },
    { key: 'sel', tok: 'PLUGIN_QOBUZ_EDITOR_PICKS', icon: 'thumb_up', type: 'editor-picks' }
  ];
  function secOf(key) { return SECS.filter(function (s) { return s.key === key; })[0]; }
  function homeTag(s) { return 'QobuzExtras' + s.type; }
  // Where a list of Discover is, and Qobuz's playlists in genres (S.genre: their names, "Jazz|Electronic"; '' for all)
  function secAddr(s, genre) { return { tag: genre ? 'QobuzBrowserExtras' + s.type : homeTag(s), id: '', genres: genre }; }
  function plAddr(genre) { return { tag: 'qobuzbrowser', id: '', genres: genre }; }
  // Each list's rows parsed as Material's Home parses them (its home-extra answer, one list at a time).
  function homeRows(n) {
    var cmd = ['material-skin-client', 'home-extra'].concat(SECS.map(function (s) { return homeTag(s) + ':1'; }), 'count:' + n);
    return kept('home ' + n, function () {
      return Promise.all([loadStrings(), lmsCommand(view.playerId(), cmd)]).then(function (x) {
        var data = (x[1] && x[1].data) || {}, r = data.result || {};
        return SECS.map(function (s) {
          var o = r['material_home_' + homeTag(s) + '_obj'] || {}, rows = JSON.parse(JSON.stringify(o.item_loop || []));
          var one = { id: 2, method: data.method, params: data.params, result: { item_loop: JSON.parse(JSON.stringify(rows)), base: o.base, count: o.count, offset: o.offset } };
          parseBrowseResp(one, undefined, parseOpts());
          withMat(rows, one.result.item_loop, o.base && o.base.actions, !IS_MOBILE);
          rows.forEach(function (x) { x._tag = homeTag(s); });
          return listOf({ count: o.count || 0, rows: rows }, 'album');
        });
      });
    });
  }

  // The genre filter's genres (the plugin's Genres rows): read when first needed.
  function genres() {
    return once(OPEN, 'genres', function () {
      return topRow('GENRES').then(menuAt).then(function (r) {
        return named(r.rows);
      });
    });
  }

  // Playlists: Qobuz Playlists' categories; in genres, first All (their own Qobuz Playlists).
  var CATS = [], CAT = 0;   // the step's categories, the one shown (S.picked: the one the listener chose, kept into See all and back)
  function playlistCats() {
    return topRow('PLUGIN_QOBUZ_PUBLICPLAYLISTS').then(rowsOf).then(named);
  }
  function catsIn(cats, genre) {
    var all = genre ? [{ name: tr('All'), addr: null }].concat(cats) : cats;
    return { cats: all, cat: Math.max(0, all.map(function (c) { return c.name; }).indexOf(S.picked)) };
  }
  function setCats(cats, genre) { var k = catsIn(cats, genre); CATS = k.cats; CAT = k.cat; }
  function catPlaylists(n) {
    if (!CATS.length) { return Promise.resolve({ count: 0, items: [] }); }
    return readList(CATS[CAT].addr || plAddr(S.genre), n, 'wide');
  }

  // ---- My Stuff: the plugin's My Favourites (Artists, Releases, Songs: each only when the account has some), My Playlists,
  // My Purchases (albums, then songs bought on their own).
  var MS = {
    art:  { fav: 'ARTISTS', kind: 'round', title: 'Favourite Artists', icon: 'person', sorts: ['alpha'] },
    rel:  { fav: 'PLUGIN_QOBUZ_RELEASES', kind: 'album', title: 'Favourite Releases', icon: 'album', sorts: ['as', 'alpha', 'artist', 'new', 'old'] },
    song: { fav: 'SONGS', kind: 'track', title: 'Favourite Songs', icon: 'music_note', sorts: ['as', 'alpha', 'artist'] },
    pl:   { top: 'PLUGIN_QOBUZ_USERPLAYLISTS', kind: 'wide', title: 'My Playlists', icon: 'queue_music', sorts: ['as', 'alpha'] },
    pur:  { top: 'PLUGIN_QOBUZ_USERPURCHASES', kind: 'mixed', title: 'My Purchases', icon: 'shopping_cart', sorts: ['as', 'alpha', 'artist', 'new', 'old'] }
  };
  function msAddr(key) {
    var m = MS[key];
    return m.top ? topRow(m.top)
      : loadStrings().then(function () { return rowsOf({ tag: 'qobuzbrowser', id: '0-favourites' }); }).then(function (rows) { return rowAt(rows, m.fav); });   // (Plugin.pm)
  }
  function msLoad(key, n) {
    return msAddr(key).then(function (a) { return a ? readList(a, n, MS[key].kind) : { count: 0, items: [] }; });
  }

  // ---- An album's own menu (the plugin's QobuzGetTracks), read for the release view. Its rows, in order: the tracks (style
  // itemplay), a classical album's work headings (text) and work playlists, a multi-disc album's Disc rows; then
  // "Artist: X" (one per main artist), Add/Remove Qobuz favourites, Booklet, Credits, the facts ("Genre: ..."), Description,
  // "Released at: ...", "Label: ...", Awards, Copyright. Told apart by the server's own words for them.
  function album(a, again) { return ownMenu('album', a, again, parseAlbum); }
  function starts(t, s) { return !!s && t.indexOf(s) === 0; }
  // Qobuz's favourites row, found by the plugin's own two strings for it (Add, Remove: the name in place of %s), whole.
  // Qobuz picks which one by its own favourite check; the page shows the row as Qobuz words it and decides nothing.
  function isFavRow(t, add, del) {
    return [add, del].some(function (s) {
      var h = String(s || '').split('%s');
      return h.length === 2 && !!h[0] && t.length > h[0].length + h[1].length && t.indexOf(h[0]) === 0 && t.lastIndexOf(h[1]) === t.length - h[1].length;
    });
  }
  function parseAlbum(r) {
    var a = { flow: [], artists: [], facts: {}, info: {}, fav: null, tracks: 0, discs: 0 };
    var works = {}, disc = 0, n = 0, inTracks = true;
    var label = function (tok) { return T[tok] + T.COLON + ' '; };
    var FACTS = { GENRE: 'genre', PLUGIN_QOBUZ_RELEASE_TYPE: 'type', ALBUMLENGTH: 'length', PLUGIN_QOBUZ_RELEASED_AT: 'date', PLUGIN_QOBUZ_LABEL: 'label',
      TECHNICAL_INFORMATION: 'format', ALBUMREPLAYGAIN: 'gain' };
    r.rows.forEach(function (x) {
      var t = String(x.text || ''), lines = t.split('\n'), me = at(x);
      var track = function (off) {
        n++;
        a.tracks++;
        a.flow.push({ kind: 'track', off: off, title: lines[0].trim(), line: lines[1] || '', n: n, disc: disc, addr: me });
      };
      if (isAudioTrack(x._mat)) { track(false); return; }
      if (starts(t, label('ARTIST'))) { inTracks = false; a.artists.push({ name: t.slice(label('ARTIST').length), addr: me, big: matImage(x) }); return; }
      if (isFavRow(t, T.PLUGIN_QOBUZ_ADD_FAVORITE_RELEASE, T.PLUGIN_QOBUZ_REMOVE_FAVORITE_RELEASE)) { inTracks = false; a.fav = { title: t, icon: x._mat, addr: me }; return; }
      if (t === T.PLUGIN_QOBUZ_PERFORMERS) { inTracks = false; a.info.cred = me; return; }
      // The album's booklet (the plugin's Booklet row, its PDF as the row's weblink) or its Qobuz Goodies (a list of them)
      if (t === T.PLUGIN_QOBUZ_BOOKLET) { inTracks = false; if (x.weblink) { a.info.book = me; } return; }
      if (t === T.PLUGIN_QOBUZ_GOODIES) { inTracks = false; a.info.goodies = me; return; }
      if (t === 'Copyright') { inTracks = false; return; }
      if (t === T.DESCRIPTION) { inTracks = false; a.info.desc = me; return; }
      if (t === T.PLUGIN_QOBUZ_AWARDS) { inTracks = false; a.info.awards = me; return; }
      for (var f in FACTS) {
        if (starts(t, label(f))) {
          inTracks = false; a.facts[FACTS[f]] = t.slice(label(f).length);
          if (f === 'PLUGIN_QOBUZ_LABEL') { a.labelAddr = me; }   // the plugin's label row opens the label's albums
          return;
        }
      }
      if (!inTracks) { return; }
      if (t === '--------') { a.flow.push({}); return; }   // the plugin's line where a work ends: not drawn
      if (x.type === 'playlist' && starts(t, T.DISC + ' ')) { disc++; n = 0; a.flow.push({ head: t, addr: me }); return; }
      // A composition's own row (the plugin lists them as playlists), where Qobuz's Work playlist position puts it: before
      // the tracks, after them, or as the heading over its tracks. A text heading of its name plays it too.
      if (x.type === 'playlist') { works[t] = me; a.flow.push({ head: t, addr: me }); return; }
      // The plugin's headings in the tracks (a work's title, its notices: not released yet, not available) are its text
      // rows, or a work's title with nothing to play (no artist line); any other row there is a track Qobuz won't
      // stream (its "* " row, the notice under it): drawn, not played.
      if (x.type !== 'text' && lines.length > 1) { track(true); return; }
      a.flow.push({ head: t, text: x.type === 'text' });
      if (starts(t, T.PLUGIN_QOBUZ_NOT_RELEASED)) { a.flow.push({}); }   // a notice has no tracks of its own
    });
    a.flow.forEach(function (f) { if (f.text) { f.addr = works[f.head]; } });
    a.discs = disc;
    return a;
  }
  // The album's review or awards (its Description, Awards rows): opened by position, so the row is checked by its title; the
  // album's menu can gain or lose its Booklet row between reads: read again, once.
  function albumInfo(addr, key, tok) {
    function open(a, again) {
      var ri = a.info[key];
      if (!ri) { return Promise.resolve(null); }
      return menuAt(ri).then(function (r) {
        if (r.title && r.title !== T[tok]) { throw new Error('opened "' + r.title + '"'); }
        if (r.window && r.window.textarea) { return { text: String(r.window.textarea) }; }
        var rows = r.rows.filter(function (x) { return String(x.text || ''); });
        return { rows: rows.map(function (x) { return String(x.text); }) };
      }).catch(function (e) {
        if (again) { throw e; }
        return album(addr, true).then(function (b) { return open(b, true); });
      });
    }
    return album(addr).then(function (a) { return open(a, false); });
  }

  // ------------------------------------------------------------------ Material's acts on the page's items
  // A play, a tap, an item menu: Material's own (its itemAction, click and itemMenu) on the row's Material item, with its
  // checks (one load at a time, its floating queue, an open menu), its shuffle setting, its messages and Now Playing.
  // (A play of a menu row whose item_id is in its go action alone, the artist's Songs: Material's play needs it in its params.)
  function playMat(addr) {
    var m = addr.mat;
    return m.params && m.params.item_id !== undefined ? m : Object.assign({}, m, { params: Object.assign({}, m.params, { item_id: addr.id }) });
  }
  function act(addr, name, ev) {
    if (!addr || !addr.mat) { return; }
    var a = { play: PLAY_ACTION, insert: INSERT_ACTION, add: ADD_ACTION, shuffle: PLAY_SHUFFLE_ACTION, image: SHOW_IMAGE_ACTION }[name], m = addr.mat;
    if (a !== SHOW_IMAGE_ACTION) { m = playMat(addr); }
    view.itemAction(a, m, addr.ix || 0, ev);
  }
  // Material's checks on a tap on a row (browseClick), for a row the page opens itself (a credits person, Qobuz Goodies,
  // a heading): its floating queue shown is closed, a load or an open menu leaves the step be.
  function tapWaits() {
    var st = store.state;
    if (st.desktopLayout && !st.pinQueue && st.showQueue) { store.commit('setShowQueue', false); return true; }
    if (view.fetchingItem !== undefined) { return true; }
    if (view.menu.show) { view.menu.show = false; return true; }
    return menuOpen();
  }
  // Qobuz's favourites row for an album or an artist, read now (Add or Remove, as Qobuz has it); null: none, or not read
  function readFav(it) {
    return (it.kind === 'album' ? album(it.addr, true) : artistMenu(it.addr, true)).then(function (a) { return a.fav; }, function () { return null; });
  }
  // That row for Material to run (its doTextClick): no nextWindow, the step stays; qfav: its answer is known by this (wrapParse)
  function favRow(f) {
    return Object.assign({}, f.addr.mat, { qfav: true, actions: { go: Object.assign({}, f.addr.mat.actions.go, { nextWindow: '' }) } });
  }
  function itemMenu(addr, ev) {
    if (!addr || !addr.mat) { return; }
    // Material's ⋮ on the item its menu is open for (by id) closes it; another of the page's rows with that id (another
    // read's) has it closed first, so Material opens it there, as on its own lists (whose ids never repeat)
    var m = view.menu, open = !!(m && m.show && m.item === addr.mat);
    if (m && m.show && m.item && m.item !== addr.mat && m.item.id === addr.mat.id) { m.show = false; }
    var it = open ? null : regOf(addr.mat);
    if (!hasFav(it)) { view.itemMenu(addr.mat, addr.ix || 0, ev); return; }
    // An album or an artist: Material's way for a menu it has to read (browseItemMenu: the open menu's own ⋮ closes it
    // first; a More menu is read, then shown, with no other check): Qobuz's favourites row is read, then Material's menu
    // opens with it in (Vuetify places a menu by its height as it opens, so an entry joining later would run off the screen)
    readFav(it).then(function (f) {
      FAV = { item: addr.mat, fav: f };
      view.itemMenu(addr.mat, addr.ix || 0, ev);
    });
  }
  // Material's Show image: its gallery of the pictures in its own list for the step (view.items), from the item (by id),
  // its play buttons acting on that list by position. A row of the page's own reads isn't in it (Discover, an artist, a
  // search, Credits): Material's own code for it is given the row's own list (its panel), without the play
  // buttons (they would act on Material's list). A row Material holds (a list's See all, an album's tracks): Material's.
  function gallery(item) {
    if (!shown() || !item || !item.image) { return false; }
    if ((view.items || []).some(function (x) { return x && x.id === item.id && x.title === item.title; })) { return false; }
    var rows = [], el = null;
    R.querySelectorAll('.qmain [data-r]').forEach(function (e) { var a = itemAt(e); if (!el && a && a.mat === item) { el = e; } });
    if (!el) { return false; }
    var panel = el.closest('.panel');   // no panel (the album's own header): its picture alone
    (panel ? [].slice.call(panel.querySelectorAll('[data-r]')) : [el]).forEach(function (e) {
      var a = itemAt(e), x = a && a.mat;
      if (x && rows.indexOf(x) < 0) { rows.push(x); }
    });
    browseItemAction({ $store: view.$store, items: rows.map(function (x) { return Object.assign({}, x, { menu: undefined, stdItem: undefined }); }) }, SHOW_IMAGE_ACTION, item);
    return true;
  }
  // A copy for the step: the row's own item is never a step's (Material's menu and plays act on it as they are)
  function stepItem(addr, next) {
    var m = Object.assign({}, addr.mat);
    REC.set(m, stepRec(next));
    SRC.set(m, addr.mat);
    return m;
  }
  // A tap: Material's click on the row. next: the page's step it opens (an album, an artist, a list, a search, Credits);
  // none: Material's own (a playlist's page, a track's menu or its play on a second tap). The tapped item greys until
  // Material shows the step, or its load ends (followMaterial). (The page closed: no step of its own to open.)
  function tap(addr, next, ev) {
    if (!addr || !addr.mat || !R) { return; }
    var m = next ? stepItem(addr, next) : addr.mat;
    // a heading row (an artist's "Albums (13)"): Material's click leaves it to its More (showMore), which opens it
    if (m.header && m.slimbrowse && m.actions) { view.showMore(m); } else { view.click(m, addr.ix || 0, ev || {}); }
  }

  // ------------------------------------------------------------------ the page's state and its steps
  // S: the step on view. Each step's own record (its tab, list, album, search within, sort, ⓘ, scroll) rides on the item
  // Material opened it with (REC), so Material's history holds it and its Back brings it back.
  var S = null, REC = new WeakMap(), DRAWN = null, steps = 0;
  function reset() {   // in the genres picked last (Material's settings)
    S = { tab: 'discover', page: 'discover', genre: getLocalStorageVal('qobuzbrowser-genres', ''), q: '', sort: '', list: null, rel: null, info: false, search: '', picked: '', top: 0 };
    CATS = []; CAT = 0;
  }
  function body() { return R.querySelector('.qb'); }
  // What scrolls the lists on view: on a wide album or artist, its own list; else the page.
  function scroller() {
    var l = R.querySelector('.qmain .rlist');
    return l && l.scrollHeight > l.clientHeight + 1 ? l : body();
  }
  // A step's record: the step on view's (its tab, its genre, its sort, its playlists category), what the step opens, no
  // reads yet; the step on view keeps its scroll for Back.
  function stepRec(next) {
    S.top = scroller().scrollTop;
    return Object.assign({}, S, { q: '', info: false, top: 0, raw: null, tag: null, rid: null, reads: null, ART: null, REL: null, own: true }, next);
  }
  // A step with no row of its own (a Home list's See all): Material's fetchItems on its command.
  function step(next, cmd) {
    if (!R) { return; }   // the page closed: no step of its own to open
    var s = stepRec(next), item = { id: 'qobuzbrowser:' + (++steps), title: stepName(s), cancache: false };
    REC.set(item, s);
    view.fetchItems(cmd, item);
  }
  // The plugin's top menu, as Material reads it from Qobuz's own app entry: for a tab, and for genres picked on Discover
  var TOPCMD = { command: ['qobuz', 'items'], params: ['menu:qobuz'] };
  // Material shows one of the page's steps: drawn at its own scroll.
  function enter(rec) {
    S = rec;
    render(rec.top || 0);
  }
  // The page's steps in Material's history, the one on view last
  function chain() {
    return (view.history || []).map(function (h) { return h && h.current; }).concat(view.current).filter(function (c) { return c && REC.has(c); })
      .map(function (c) { return REC.get(c); });
  }

  // ------------------------------------------------------------------ the page
  // A part of the page, put in its place.
  function make(cls, into, html) {
    var e = document.createElement('div');
    e.className = cls;
    e.innerHTML = html;
    into.appendChild(e);
    return e;
  }
  // A search field in Material's toolbar: its icon, its words, its ✕.
  function field(cls, icon, name) {
    return '<label class="qfield ' + cls + '" hidden>' + icon + '<input type="search" enterkeyhint="search" placeholder="' + esc(name) + '" aria-label="' + esc(name) + '">' +
      '<button class="ib clr" type="button" aria-label="' + esc(tr('Clear')) + '">' + mi('close') + '</button></label>';
  }
  function build() {
    R = make('qroot', BOX,
      '<div class="qrecent" hidden></div>' +
      '<header class="qhead"><span class="qlogo">' + svg('qobuz') + '<span class="wm">qobuz</span></span></header>' +
      '<div class="qbar">' +
        '<div class="qfilter"><button class="pick gpick" type="button" aria-haspopup="dialog" aria-label="' + esc(tr('Genre')) + '">' +
          mi('filter_list') + '<span class="pt"></span>' + mi('arrow_drop_down') + '</button></div>' +
        '<nav class="qtabs" role="tablist">' +
          '<button class="qtab" role="tab" type="button" data-tab="discover">' + esc(tr('Discover')) + '</button>' +
          '<button class="qtab" role="tab" type="button" data-tab="mystuff">' + esc(tr('My Stuff')) + '</button></nav>' +
      '</div>' +
      '<div class="qb grid-scroll"><main class="qmain"></main></div>');
    var toolbar = document.querySelector('#browse-view .subtoolbar');
    BAR = make('qtools', toolbar, field('qsearch', mi('search'), tr('Search Qobuz')) + field('within', svg('text-search'), tr('Search within')));
    toolbar.prepend(BAR);   // first in it: page.css reaches Material's own field and buttons after it
    MENU = make('qmenu', document.querySelector('[data-app]'), '');
    MENU.setAttribute('role', 'listbox');
    R.hidden = BAR.hidden = MENU.hidden = true;
    bind();
    readSettings();
    follow.observe(R);
  }

  var lastW = 0;
  function layout(drawing) {
    var W = R ? R.clientWidth : 0, H = R ? R.clientHeight : 0;
    if (!W) { return; }   // not shown
    R.classList.toggle('square', store.state.roundCovers === false);   // Material's Round covers off
    R.classList.toggle('narrow', W < 720);
    BAR.classList.toggle('narrow', W < 720);
    R.classList.toggle('mid', W >= 720 && W < 1100);
    R.classList.toggle('wide', W >= 600 && H > 0 && W / H >= 1.25);
    sizeTiles();
    sizeRel();
    if (W !== lastW) {
      var n = ROWMAX;
      lastW = W;
      if (rowMax() !== n && !drawing && (S.page === 'discover' || S.page === 'mystuff' || S.page === 'search')) { render(scroller().scrollTop); }
    }
  }

  // Material's toolbar for the step on view (Material keeps it with the step in its history): the step's name (the page's start:
  // Material's name for it), under it a list's count (Material's); Qobuz's search; the step's tools in one ⋮.
  function bar() {
    if (!shown() || REC.get(view.current) !== S) { return; }
    var start = (S.page === 'discover' || S.page === 'mystuff') && chain()[0] === S;
    if (!start) { view.headerTitle = stepName(S) || view.headerTitle; }
    if (S.page !== 'list') { view.headerSubTitle = undefined; } else if (CUR && S.list.batch) { view.headerSubTitle = listCount(); }   // (Material counts the first batch)
    view.tbarActions = [];
    view.currentActions = [{ title: tr('Search Qobuz'), icon: 'search', custom: true, script: 'QobuzBrowser.search()' }]
      .concat(canSearch() || S.page === 'credits' ? [{ title: tr('More'), icon: 'more_vert', custom: true, script: 'QobuzBrowser.more()' }] : []);
  }
  function moreBtn() { return document.querySelector('#browse-view .browse-commands .toolbar-button:last-of-type'); }
  // The ⋮ in the active colour while a search within or a genre is on.
  function markMore() {
    BAR.classList.toggle('on', !!S.q || (!!S.genre && !R.querySelector('.qfilter').hidden));
  }

  // ---- tile sizes: Material's own (browse-page.js layoutGrid, its calcSizes called). A tile grows 5px at a time while the
  // preferred columns (4; 3 for Home on a phone) still fit the page's width, up to a cap set by the window's width.
  // Discover's rows are Material's Home rows; a list's grid is a plugin's album grid (its standard caps).
  function matTile(home) {
    var W = innerWidth, listWidth = R.clientWidth - ((IS_MOBILE ? 0 : getScrollBarSize()) + JUMP_LIST_WIDTH + 4 + 4);   // Material: scroll bar, jump list, left + right padding
    var small = home && W <= 440;
    var max = small ? (W > 340 ? 140 : 100) : W > 3500 ? (home ? 230 : 268) : W > 2500 ? (home ? 185 : 218) : W > 1750 ? (home ? 165 : 188) : (home ? 140 : 163);
    var grid = { grid: { type: small ? GRID_ICON_ONLY_ONLY : GRID_STANDARD } };
    function calc(q, adjust) { return view.$options.methods.calcSizes.call(grid, q, listWidth, max, adjust); }
    var sz;
    for (var i = small ? 3 : 4; i >= 1; --i) { sz = calc(i, 0); if (sz.mc >= i) { break; } }
    if (sz.nc === 1) { var alt = calc(2, 2 * GRID_STEP); if (alt.nc > sz.nc) { sz = alt; } }
    // ih: Material's tile height (calcSizes' h, its grid.ih)
    return { w: sz.w, h: sz.h - 5, ih: sz.h };
  }
  function sizeTiles() {
    var h = matTile(true), g = matTile(false);
    R.style.setProperty('--rw', h.w + 'px');
    R.style.setProperty('--rh', h.h + 'px');
    R.style.setProperty('--gw', g.w + 'px');
    R.style.setProperty('--gh', g.h + 'px');
    // Material's Play shuffled over a tile only where its tile is 180px tall or more (grid.ih >= 180): a row's tiles, a grid's
    R.classList.toggle('noshuf-r', h.ih < 180);
    R.classList.toggle('noshuf-g', g.ih < 180);
  }
  // How many tiles a row shows and reads: Material's numScrollItems, as its Home rows and search strips ask it (on the browse
  // view). More opens the rest.
  var ROWMAX = 10;
  function rowMax() {
    return (ROWMAX = numScrollItems(view, document.getElementById('browse-view')));
  }

  // A row's length on the page, by its kind: songs five, the rest rowMax().
  function shelfSize(kind) { return kind === 'track' ? 5 : rowMax(); }

  // ---- pieces of the page
  // Every tile and track row is kept here by its data-r, for its menu and its buttons.
  var REG = [];
  // Material's hover buttons on what can be played (browse-page.js, its grid tile and its list row, for the row's Material
  // item m): Append (its allowAdd; not where kiosk mode hides it), Play next (its allowInsert; not in party mode, nor where
  // kiosk mode hides it), Play shuffled (its allowShuffle; on a tile only where Material's tile is 180px tall or more:
  // sizeTiles), Play (not in party mode, nor where kiosk mode hides it); their titles Material's, their pictures its own
  // (its svgIcon: over a cover and on a row of its long-list layout always its dark pair, on a list row the theme's).
  function kioskHides(act) { return !!LMS_KIOSK_MODE && HIDE_FOR_KIOSK.has(act); }
  function hoverHtml(m, list) {
    if (!m) { return ''; }
    var party = !!queryParams.party;
    return [[ADD_ACTION, 'add', 'other-btn', 'hover-add', !kioskHides(ADD_ACTION) && view.allowAdd(m)],
      [INSERT_ACTION, 'insert', 'other-btn', 'hover-playnext', !party && !kioskHides(INSERT_ACTION) && view.allowInsert(m)],
      [PLAY_SHUFFLE_ACTION, 'shuffle', 'other-btn shuf', 'hover-shuffle', view.allowShuffle(m)],
      [PLAY_ACTION, 'play', 'main-btn', 'hover-play', !party && !kioskHides(PLAY_ACTION)]]
      .filter(function (b) { return b[4]; }).map(function (b) {
        return '<img class="' + b[2] + '"' + (list ? ' data-svg="' + b[3] + '"' : '') + ' data-act="' + b[1] + '" alt="" title="' + esc(ACTIONS[b[0]].title) + '" src="' + view.$options.filters.svgIcon(b[3], view.darkUi, !list) + '">';
      }).join('');
  }
  // Material's play buttons for a step, its toolbar's (browse-page.js; browse-functions.js handleListResponse): none in
  // party mode (its toolbar actions emptied); Play and Append each not where kiosk mode hides it; Play shuffled where its
  // allowShuffle has it. A tap on one does nothing while a menu is open (browseHeaderAction: click).
  function playPills(attr, m) {
    if (!m || queryParams.party) { return ''; }
    var d = ' data-' + attr + '="';
    return (kioskHides(PLAY_ACTION) ? '' : '<button class="qpill" type="button"' + d + 'play" title="' + esc(tr('Play now')) + '">' + mi('play_circle_outline') + '<span>' + esc(tr('Play')) + '</span></button>') +
      (view.allowShuffle(m) ? '<button class="qpill" type="button"' + d + 'shuffle" title="' + esc(tr('Play shuffled')) + '">' + svg('play-shuffle') + '<span>' + esc(tr('Shuffle')) + '</span></button>' : '') +
      (kioskHides(ADD_ACTION) ? '' : '<button class="qpill" type="button"' + d + 'add" title="' + esc(tr('Append to queue')) + '">' + mi('add_circle_outline') + '<span>' + esc(tr('Append')) + '</span></button>') +
      '<button class="qpill" type="button"' + d + 'insert" title="' + esc(tr('Play next')) + '">' + svg('playnext') + '<span>' + esc(tr('Next')) + '</span></button>';
  }
  // Material's Show image on a tile with a picture (its grid tile's other hover button, at the cover's foot)
  function imageBtn(it) {
    return it.image && hov(it.addr) ? '<span class="gbtns gimg"><img class="other-btn" data-act="image" alt="" title="' + esc(ACTIONS[SHOW_IMAGE_ACTION].title) + '" src="' + view.$options.filters.svgIcon('hover-expand', view.darkUi, true) + '"></span>' : '';
  }
  // Material's custom actions in its menu on one of the page's items. Material's view holds one list, its read's (the
  // step's); the page's items come from several reads, so as the menu opens on one the list is that item's, by Material's
  // own rule (browse-resp.js: the app's own "<command>-<type>" category where one is defined, else "online-<type>"), and
  // the step's comes back as the menu closes. With them, for an album or an artist, Qobuz's favourites: the plugin offers
  // it only as a row inside the album or the artist, so it is a custom action of the page's: the item's menu gets
  // Material's marker for them (after a divider, as Material adds it); the row is read before the menu opens (itemMenu)
  // and shown as Material shows it in the plugin's own menu (its words, Qobuz's Add or Remove, and its icon), and the
  // action's script runs it (QobuzBrowser.favourite).
  function hasFav(it) { return !!(it && it.addr && it.addr.mat) && (it.kind === 'album' || it.kind === 'round'); }
  function regOf(mat) { return REG.filter(function (x) { return x && x.addr && x.addr.mat === mat; })[0] || null; }
  function favMark(it) {
    if (!hasFav(it)) { return; }
    var m = it.addr.mat;
    if (!m.menu) { m.menu = []; }
    if (m.menu.indexOf(CUSTOM_ACTIONS) < 0) { if (m.menu.length) { m.menu.push(DIVIDER); } m.menu.push(CUSTOM_ACTIONS); }
  }
  function matActs(tag, type, m) {
    var cat = tag + '-' + type, own = (customActions && cat in customActions) || (pluginCustomActions && cat in pluginCustomActions);
    return getCustomActions(own ? cat : 'online-' + type, false, m.presetParams ? m.presetParams.favorites_url : undefined, true) || [];
  }
  // ACTS: the list Material's open menu shows; FAV: Qobuz's row for the item, read before Material opened the menu
  // (itemMenu)
  var ACTS = null, FAV = null, FAVROW = null;   // FAVROW: that row, for Material to run
  function menuActs(item) {
    if (ACTS) { if (view.itemCustomActions === ACTS.list) { view.itemCustomActions = ACTS.base; } ACTS = null; }
    if (!item || !R || !item.menu || item.menu.indexOf(CUSTOM_ACTIONS) < 0) { return; }
    var it = regOf(item);
    if (!it) { return; }
    // a copy: Material's own list for the category is never changed
    var my = ACTS = { base: view.itemCustomActions, list: matActs(it.addr.tag, it.kind === 'round' ? 'artist' : it.kind === 'track' ? 'track' : 'album', item).slice() };
    // Qobuz favourites, in the list as the menu opens (its words and its row)
    var f = hasFav(it) && FAV && FAV.item === item ? FAV.fav : null;
    if (f && f.addr) {
      FAVROW = favRow(f);
      my.list.push({ title: f.title, icon: f.icon.icon, svg: f.icon.svg, script: 'QobuzBrowser.favourite()' });
    }
    view.itemCustomActions = my.list;
  }
  // Qobuz's favourites changed: the lists of them the steps keep go, to be read again, and the step on view is drawn again
  function favsAgain() {
    chain().forEach(function (s) {
      Object.keys(s.reads || {}).forEach(function (k) { if (/ qobuzbrowser 0-favourites/.test(k)) { delete s.reads[k]; s.rid = null; } });
    });
    if (R && (S.page === 'mystuff' || (S.page === 'list' && S.list.type === 'ms'))) { render(scroller().scrollTop); }
  }
  // Material's own rules for an item's buttons (browse-page.js): its ⋮ where the item has a menu, its play buttons where
  // the menu starts with Play
  function hasMenu(m) { return !!m && ((m.stdItem !== undefined && m.stdItem <= STD_ITEM_MAX) || !!(m.menu && m.menu.length)); }
  function canPlay(m) { return !!m && ((m.stdItem !== undefined && m.stdItem <= STD_ITEM_MAX) || !!(m.menu && (m.menu[0] === PLAY_ACTION || m.menu[0] === PLAY_ALL_ACTION))); }
  function menuBtn(it) {
    favMark(it);
    var a = it && (it.addr || it.credit);
    return hasMenu(a && a.mat) ? '<button class="ib tmenu" type="button" aria-label="Menu">' + mi('more_vert') + '</button>' : '';
  }
  // A list row's play buttons (a mouse). long: as rowHtml's.
  function rowBtns(it, long) {
    return it.playable && hov(it.addr) ? '<span class="lbtns">' + hoverHtml(it.addr.mat, !long) + '</span>' : '';
  }
  var PH = { round: 'person', wide: 'queue_music', album: 'album', track: 'music_note' };
  // The picture for a place bigger than Material's tiles: Qobuz's own (600px), not the size Material's lists ask for.
  function bigPic(src) { return changeImageSizing(src); }
  // A cover, or the icon of its kind where there is none. round: an artist's in a list row (Material's own class for it)
  function pic(src, icon, lazy, round) {
    return src ? '<img alt=""' + (lazy ? ' loading="lazy"' : '') + (round ? ' class="circular"' : '') + ' src="' + esc(src) + '" onerror="this.src=DEFAULT_COVER">' : '<i class="ph material-icons">' + icon + '</i>';
  }
  // The Hi-Res badge.
  function badge(it) { return it.hires ? '<span class="hires">' + esc(T.PLUGIN_QOBUZ_HIRES) + '</span>' : ''; }
  // An item as one of Material's list rows: its cover small, the title and subtitle, the hover buttons (a mouse), the ⋮.
  // long: a row of the step's own list where Material draws that list in its long-list layout (useRecyclerForLists: more
  // than 100 rows), whose row buttons have its pictures over a cover (the dark pair) whatever the theme
  function rowHtml(it, long) {
    var r = REG.push(it) - 1;
    return '<div class="trk' + (it.kind === 'round' ? ' round' : '') + '" data-r="' + r + '">' +
      pic(it.image, PH[it.kind], true, it.kind === 'round') +
      (it.hires ? '<span class="tx"><span class="t hr"><span class="tt">' + esc(it.title) + '</span>' + badge(it) + '</span>'
        : '<span class="tx"><span class="t">' + esc(it.title) + '</span>') +
      (it.sub || it.tracks ? '<span class="s">' + esc([it.sub, it.tracks].filter(Boolean).join(' ')) + '</span>' : '') + '</span>' +
      rowBtns(it, long) + menuBtn(it) + '</div>';
  }
  function tileHtml(it) {
    if (it.kind === 'track') { return rowHtml(it); }
    var r = REG.push(it) - 1, cls = it.kind === 'round' ? 'gi round' : it.kind === 'wide' ? 'gi wide' : 'gi';
    return '<div class="' + cls + '" data-r="' + r + '"><div class="cov">' +
      pic(it.kind === 'wide' ? bigPic(it.image) : toggleBrowseImageSize(it.image, true), PH[it.kind], true) + badge(it) +
      (it.playable && hov(it.addr) ? '<span class="gbtns">' + hoverHtml(it.addr.mat, false) + '</span>' : '') + imageBtn(it) + '</div>' +
      '<span class="git" title="' + esc(it.title) + '">' + esc(it.title) + '</span>' + (it.sub ? '<span class="gis" title="' + esc(it.sub) + '">' + esc(it.sub) + '</span>' : '') +
      (it.tracks ? '<span class="gis gtr">' + esc(it.tracks) + '</span>' : '') + menuBtn(it) + '</div>';
  }
  function head(title, count, more, extra, icon) {
    return '<div class="ghdr">' + (icon ? '<span class="hico">' + mi(icon) + '</span>' : '') + '<span class="gt">' + esc(title) + '</span>' + (extra || '') +
      (count ? '<span class="n">' + count + '</span>' : '') + '<span class="spacer"></span>' +
      (more ? '<button class="more" type="button" data-more="' + esc(more.key) + '"' + (more.hidden ? ' hidden' : '') + '>' + esc(tr('More')) + '</button>' : '') + '</div>';
  }
  // Material's row: its first rowMax() tiles (songs: the first five), More only when the list holds more than that.
  var MORE = [];   // what each More opens (a list page)
  function shelfHtml(title, data, opts) {
    var open = '<section class="panel"' + (opts.pl ? ' data-pl="1"' : '') + '>';
    if (!data || !data.items.length) { return opts.always ? open + head(title, 0, null, opts.chooser, opts.icon) + none() + '</section>' : ''; }
    var tracks = data.items[0].kind === 'track', shown = data.items.slice(0, shelfSize(data.items[0].kind));
    var body = tracks ? '<div class="tracks">' + shown.map(function (x) { return rowHtml(x); }).join('') + '</div>'
      : '<div class="scroller grid-scroll">' + shown.map(tileHtml).join('') + '</div>';
    var more = opts.list ? { key: String(MORE.push(opts.list) - 1), hidden: !(data.more || data.count > shown.length) } : null;
    return open + head(title, data.count + (data.more ? '+' : ''), more, opts.chooser, opts.icon) + body + '</section>';
  }
  // A row read only when it comes into view, as Material reads a list only when it is opened: its heading and Material's
  // dots until then. LAZY: what each placeholder reads (cleared with each drawing); settle() watches the new ones.
  var LAZY = [], seen = null;
  function lazyHtml(title, icon, load) {
    return '<section class="panel lazy" data-lazy="' + (LAZY.push(load) - 1) + '">' + head(title, 0, null, null, icon) + loading() + '</section>';
  }
  function lazyIn(es) {
    es.forEach(function (e) {
      var p = e.target, load = LAZY[p.dataset.lazy];
      if (!e.isIntersecting || !p.isConnected) { return; }
      seen.unobserve(p);
      if (!load) { return; }
      // drawn into its row while the row is still on the page (another step or a redraw replaced it: nothing to draw into)
      load().then(function (html) {
        if (!p.isConnected) { return; }
        var box = document.createElement('div');
        box.innerHTML = html;
        p.replaceWith.apply(p, [].slice.call(box.childNodes));
      }).catch(function (x) { if (p.isConnected) { p.querySelector('.loading').outerHTML = failHtml(x); } });
    });
  }
  // A line of text in a list's place: Material's dots, a failure, nothing to show (none: nothing search within matches).
  function note(text) { return '<div class="loading">' + esc(text) + '</div>'; }
  function loading() { return note('…'); }
  function failHtml(e) { return note(e && e.message || e); }
  function none() { return note(S.q ? tr("Nothing matches '%1'", S.q) : tr('None')); }

  // ---- Discover
  function discover() {
    var n = rowMax();
    var secs = !S.genre ? homeRows(n) : Promise.all(SECS.map(function (s) { return readList(secAddr(s, S.genre), n, 'album'); }));
    return Promise.all([loadStrings(), secs, playlistsHtml(n)]).then(function (r) {
      var l = r[1];
      return SECS.map(function (s, i) {
        return shelfHtml(T[s.tok], l[i], { icon: s.icon, list: { type: 'sec', key: s.key, title: T[s.tok], icon: s.icon } });
      }).join('') +
        r[2];
    });
  }
  // Discover's Playlists: its categories and their playlists read when the row comes into view; a step that has read them
  // (Back to it) draws them at once, so it stands where it was scrolled.
  function playlistsHtml(n) {
    var reads = S.reads || (S.reads = {}), draw = function () {
      return playlistCats().then(function (cats) {
        setCats(cats, S.genre);
        return catPlaylists(n);
      }).then(function (pl) {
        reads.playlists = true;
        return plShelf(pl);
      });
    };
    return reads.playlists ? draw() : loadStrings().then(function () { return lazyHtml(T.PLAYLISTS, 'queue_music', draw); });
  }
  // Discover's Playlists row, as first drawn and as another category is picked.
  function plShelf(pl) {
    return shelfHtml(T.PLAYLISTS, pl, { icon: 'queue_music', chooser: catChooser(), pl: true, always: true, list: { type: 'pl', title: T.PLAYLISTS, icon: 'queue_music' } });
  }
  function catChooser() {
    return CATS.length ? '<button class="pick cpick" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="pt">' +
      esc(CATS[CAT].name) + '</span>' + mi('arrow_drop_down') + '</button>' : '';
  }

  // ---- My Stuff: each list a row whose More opens the list on its own page. A favourites list the account has none of: left out.
  function mystuff() {
    var keys = ['art', 'rel', 'song', 'pl', 'pur'];
    return Promise.all(keys.map(function (k) { return msLoad(k, shelfSize(MS[k].kind)); })).then(function (r) {
      var html = keys.map(function (k, i) {
        var m = MS[k];
        return shelfHtml(tr(m.title), r[i], { icon: m.icon, list: { type: 'ms', key: k, title: tr(m.title), icon: m.icon } });
      }).join('');
      return html || none();
    });
  }

  // ---- Search: results take the tab's place (Artists, Releases, Songs, Playlists; each a row, More for the rest).
  var RES = [['ARTISTS', 'round', 'person'], ['PLUGIN_QOBUZ_RELEASES', 'album', 'album'], ['SONGS', 'track', 'music_note'], ['PLAYLISTS', 'wide', 'queue_music']];
  function results(r) {
    return Promise.all(RES.map(function (x) {
      var a = rowAt(r.rows, x[0]);
      if (!a) { return null; }
      return readList(a, shelfSize(x[1]), x[1]).then(function (d) { return { d: d, a: a, x: x }; });
    }));
  }
  function searchPage() {
    var r = S.raw;
    return loadStrings().then(function () {
      return results(r).then(function (rs) {
        return rs.map(function (r) {
          if (!r) { return ''; }
          var t = T[r.x[0]];
          return shelfHtml(t, r.d, { icon: r.x[2], list: { type: 'res', title: t, icon: r.x[2], addr: r.a, kind: r.x[1] } });
        }).join('') || none();
      });
    });
  }

  // ---- A list on its own page (a section's See all, a My Stuff list, a search's): search within (as you type), the sort,
  // Material's Toggle view; its items as a grid (songs: a list). Its name and count are in Material's toolbar.
  var SORTN = { qobuz: "Qobuz's order", as: 'Default order', alpha: 'Alphabetically', artist: 'By artist and album',
    new: 'Year (newest first)', old: 'Year (oldest first)' };
  var CUR = null;   // the list on view: { d, sorts, songs }
  function listSorts(l, d) {
    var s = l.type === 'ms' ? MS[l.key].sorts : l.type === 'pl' || l.kind === 'wide' || l.kind === 'round' ? ['qobuz', 'alpha'] : ['qobuz', 'alpha', 'artist', 'new', 'old'];
    var years = d.items.some(function (x) { return x.year; });
    return s.filter(function (k) { return years || (k !== 'new' && k !== 'old'); });
  }
  // The sort kept for a list of releases, as Material keeps its own (commandAlbumSortKey): one a section, one for every
  // artist's releases (ART_RELS), one for every label's; none for search results, as Material sorts none.
  var ART_RELS = { type: 'art', kind: 'album' }, LAB_RELS = { type: 'lab', kind: 'album' };
  function relsNow() { return ART && ART.label ? LAB_RELS : ART_RELS; }   // (of the artist or label on view)
  function sortKey(l) {
    var k = listKind(l);
    return (k === 'album' || k === 'mixed') && l.type !== 'res' ? 'qobuzbrowser-sort-' + l.type + (l.key ? '-' + l.key : '') : '';
  }
  // read when a list is opened (Material's getAlbumSort)
  function keptSort(l) { var k = sortKey(l); return k ? getLocalStorageVal(k, 'qobuz') : ''; }
  // The list's own row (its address, its Material item), in a genre (the step's by default). A Home list has none.
  function listTarget(l, genre) {
    if (genre === undefined) { genre = S.genre; }
    if (l.type === 'sec') { return Promise.resolve(secAddr(secOf(l.key), genre)); }
    if (l.type === 'pl') {
      return playlistCats().then(function (c) {
        var k = catsIn(c, genre);
        if (genre === S.genre) { CATS = k.cats; CAT = k.cat; }   // the step's own, for its chooser
        return !k.cats.length ? null : k.cats[k.cat].addr || plAddr(genre);
      });
    }
    if (l.type === 'ms') { return msAddr(l.key); }
    return Promise.resolve(l.addr);
  }
  function listKind(l) { return l.type === 'sec' ? 'album' : l.type === 'pl' ? 'wide' : l.type === 'ms' ? MS[l.key].kind : l.kind; }
  function loadList(l) {
    if (l.batch) { return labRead(l); }
    return listTarget(l).then(function (a) { return a ? readList(a, LMS_BATCH_SIZE, listKind(l)) : { count: 0, items: [] }; });
  }
  // ---- A label's releases and a composer's (artLists): read 200 of Qobuz's at a time (Plugin.pm: labelReleases,
  // composerReleases), without the types the settings leave out, more as the end of the list comes near. l.batch: the address of a batch but
  // for its place; l.total: how many Qobuz has, of all types; l.pages: the batches read (kept with the step, so Back to it has them).
  var LAB_STEP = 200, LAB_ALL = 5;   // LAB_ALL: a sort or a search within reads this many batches by itself
  function labAddr(l, i) { return { tag: 'qobuzbrowser', id: l.batch + i * LAB_STEP }; }
  function labMore(l) { return !!l.batch && l.pages * LAB_STEP < (l.total || 0); }
  // in an order or a search of its own, which is right only over all of them
  function labWhole() { return !!S.q || S.sort !== 'qobuz'; }
  // more comes by itself (else by its button)
  function labGoes(l) { return labMore(l) && !CUR.failed && (!labWhole() || l.pages < LAB_ALL); }
  // The batches this step has (l.pages), as one list
  function labRead(l) {
    var reads = [];
    for (var i = 0; i < l.pages; i++) { reads.push(readList(labAddr(l, i), LMS_BATCH_SIZE, 'album')); }
    return Promise.all(reads).then(function (ds) {
      var items = [].concat.apply([], ds.map(function (d) { return d.items; }));
      return { count: items.length, items: items };
    });
  }
  // The next batch, put after the others; in an order or a search of its own, the list drawn again.
  function labNext() {
    var my = S, l = S.list, cur = CUR;
    if (!cur || cur.busy || !labMore(l)) { return; }
    cur.busy = true;
    cur.failed = false;
    readList(labAddr(l, l.pages), LMS_BATCH_SIZE, 'album').then(function (d) {
      if (my !== S || cur !== CUR || !R) { return; }   // another step is on view: read again when this one is
      l.pages++;
      cur.busy = false;
      // the same ones once more: Qobuz has no others
      var id = function (x) { return [x.title, x.sub, x.image].join('\n'); }, have = new Set(cur.d.items.map(id));
      if (d.items.length && d.items.every(function (x) { return have.has(id(x)); })) { l.total = 0; d = { count: 0, items: [] }; }
      cur.d = { count: cur.d.count + d.items.length, items: cur.d.items.concat(d.items) };
      var box = !labWhole() && R.querySelector('.qmain .xbody ' + (gridOn() ? '.agrid' : '.tracks'));
      if (box) {
        box.insertAdjacentHTML('beforeend', d.items.map(function (x) { return gridOn() ? tileHtml(x) : rowHtml(x, view.useRecyclerForLists); }).join(''));
        settle();
      } else { redrawX(); }
      bar();
    }).catch(function () {
      if (my !== S || cur !== CUR || !R) { return; }
      cur.busy = false;
      cur.failed = true;
      settle();
    });
  }
  // The foot of the list: dots while more comes, read as they come near (at once for an order or a search); its button where
  // more doesn't come by itself.
  var nearEnd = null;
  function labFoot() {
    if (nearEnd) { nearEnd.disconnect(); nearEnd = null; }
    var f = R.querySelector('.qmain .lfoot'), l = S.list;
    if (!f || !CUR || !l) { return; }
    if (!labMore(l)) { f.innerHTML = ''; return; }
    if (CUR.busy) { f.innerHTML = loading(); return; }
    if (!labGoes(l)) {
      f.innerHTML = '<div class="rclose lnote">' + (labWhole() ? '<span>' + esc(tr('Only the first %1 releases are loaded', l.pages * LAB_STEP)) + '</span>' : '') +
        '<button class="qpill" type="button" data-lmore="1">' + mi('expand_more') + '<span>' + esc(tr('Load more')) + '</span></button></div>';
      return;
    }
    f.innerHTML = loading();
    if (labWhole()) { labNext(); return; }
    nearEnd = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { labNext(); } }, { root: body(), rootMargin: '0px 0px 800px 0px' });
    nearEnd.observe(f);
  }
  function listCount() { var n = CUR.d.count; return n ? i18np('1 Item', '%1 Items', n).replace(String(n), n + (labMore(S.list) ? '+' : '')) : i18n('Empty'); }
  function listCmd(a) { return { command: [a.tag, 'items'], params: ['menu:' + a.tag].concat(a.id ? ['item_id:' + a.id] : [], a.genres ? ['genres:' + a.genres] : []) }; }
  // A list opened (See all): once its row is read (reading), Material's tap on it; a Home list, Material's fetchItems on
  // its command.
  function openList(target, next, ev) {
    reading(view.current, target, function (a) {
      if (!a) { throw new Error(tr('Empty')); }
      if (a.mat) { tap(a, next, ev); } else { step(next, listCmd(a)); }
    });
  }
  function listPage() {
    var l = S.list;
    return loadList(l).then(function (d) {
      CUR = { d: d, sorts: listSorts(l, d) };
      if (CUR.sorts.indexOf(S.sort) < 0) { S.sort = CUR.sorts[0]; }
      var songs = d.items.length && d.items.every(function (x) { return x.kind === 'track'; });
      CUR.songs = songs;
      return '<div class="xbody">' + xbody() + '</div>' + (l.batch ? '<div class="lfoot"></div>' : '');
    });
  }
  // Search within is there once the list, the artist or the album it looks in is read.
  function canSearch() { return !!{ list: CUR, artist: S.ART, release: S.REL }[S.page]; }
  // the sorts this step offers: a list's (by its kind), an artist's (its releases'; Songs and Similar Artists by name only)
  function sortsNow() {
    if (S.page === 'artist') { return listSorts(relsNow(), { items: ART ? [].concat.apply([], ART.groups.map(function (g) { return g.items; })) : [] }); }
    return S.page === 'list' && CUR ? CUR.sorts : [];
  }
  // Material's grid or list for the list on view: its own setting for the step (browseHandleListResponse sets it, per list
  // with "grid per view", else one for all), changed by its Toggle view (changeLayout).
  function gridOn() { return !!view.grid.use; }
  function setGrid(on) {
    view.changeLayout(on);
    if (S.page === 'credits') { render(0); } else { redrawX(); }
    scroller().scrollTop = 0;   // to the top, as changeLayout does with Material's own list
  }
  function sorted(list) {
    var by = {
      artist: function (a, b) { return a.artist.localeCompare(b.artist, undefined, { sensitivity: 'base' }) || a.title.localeCompare(b.title); },
      alpha: function (a, b) { return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }); },
      new: function (a, b) { return (b.year - a.year) || a.title.localeCompare(b.title); },
      old: function (a, b) { return (a.year - b.year) || a.title.localeCompare(b.title); }
    }[S.sort];
    return by ? list.slice().sort(by) : list;
  }
  // Search within: Material's matching (its search-list's: the words as typed, in an item's title, subtitle or album)
  function matches(it) {
    var q = S.q.trim().replace(/\s+/g, ' ').toLowerCase();
    return !q || searchListHasStr(it.addr && it.addr.mat ? it.addr.mat : { title: it.title, subtitle: it.sub }, q);
  }
  function group(title, icon, list, extra) {
    var tracks = list[0].kind === 'track';
    return '<section class="panel">' + (title ? head(title, list.length, null, extra, icon) : '') +
      (tracks || !gridOn() ? '<div class="tracks">' + list.map(function (x) { return rowHtml(x, view.useRecyclerForLists); }).join('') + '</div>' : '<div class="agrid">' + list.map(tileHtml).join('') + '</div>') +
      '</section>';
  }
  function xbody() {
    var l = S.list, list = sorted(CUR.d.items.filter(matches));
    if (!list.length && l.batch && labGoes(l)) { return ''; }   // (more comes: its foot says so)
    if (!list.length) {
      return (l.type === 'pl' ? '<section class="panel">' + head(l.title, 0, null, catChooser(), l.icon) + '</section>' : '') + none();
    }
    if (l.type === 'pl') { return group(l.title, l.icon, list, catChooser()); }
    var songs = list.filter(function (x) { return x.kind === 'track'; }), rest = list.filter(function (x) { return x.kind !== 'track'; });
    if (!songs.length || !rest.length) { return group('', '', list); }
    return group(l.title, l.icon, rest) + group(T.SONGS, 'music_note', songs);
  }
  // search within or the sort changed: an artist's rows or an album's tracks (its biography or review closing first), or a list
  function qChanged() {
    if (S.page !== 'artist' && S.page !== 'release') { redrawX(); return; }
    markClear();
    if (S.info) { toggleInfo(); return; }
    if (S.page === 'artist') { artFilter(); return; }
    var m = R.querySelector('.qmain .rlist');
    if (!m || !REL) { return; }
    fill(m, relMain());
  }
  function redrawX() {
    var b = R.querySelector('.qmain .xbody');
    if (!b || !CUR) { return; }
    REG = [];   // every row of a list is in its body: the ones before go
    fill(b, xbody());
    markClear();
  }
  // Search within's ✕: there while it holds words.
  function markClear() { wField().parentNode.querySelector('.clr').hidden = !S.q; }

  // ---- The release view: an album opened from a tile (the Discography plugin's album view, without its Versions tab): the cover and its facts,
  // Material's pills (Play, Shuffle, Append, Next) under the cover, the tracks; the ⓘ after the pills (only when the album
  // has a review or awards) swaps the tracks for them. Wide (a computer, a tablet on its side): the cover at the left, the tracks at the right
  // on one screen; upright: the cover centred, the tracks under it.
  var REL = null;   // the album on view: { it, a, info }
  // An album's title in Material's toolbar is the section it was opened from (its row's name, a list's, the artist's latest release)
  function openRelease(it, from, ev) { tap(it.addr, { page: 'release', rel: { it: it, from: from } }, ev); }
  function sectionOf(el) {
    var g = el.closest('.panel') && el.closest('.panel').querySelector('.ghdr .gt'), l = el.closest('.rlatest');
    return g ? g.textContent : l ? l.querySelector('.rlab').textContent : stepName(S);
  }

  // ---- An artist: the plugin's artist menu (Releases, under its Albums / EPs / Singles headings when the plugin groups
  // them; Songs; Biography; Similar Artists; its Qobuz favourite row), read once; each list read at what it shows.
  function openArtist(it, ev) { tap(it.addr, artistStep(it), ev); }
  function artistStep(it) { return { page: 'artist', art: { it: it }, sort: keptSort(ART_RELS) }; }
  // An album's Credits on a page of their own (Material's read of its Credits row): the plugin's rows ("Name: roles") as a
  // shelf of people, or a list of them (Toggle view). A person is the plugin's search row for the name (Releases, Artists,
  // Songs): Qobuz gives credits as names, no artist. A tap opens the album's own artist of that name (its "Artist:" row, the
  // real one; no read), else the artist of that exact name in the row's Artists (read on the tap), else the name's own
  // results (its row): each Material's tap on the row, as any artist or search opens.
  function creditsPage() {
    return loadStrings().then(function () {
      // the plugin gives a row per person per set of roles, with its tracks unless it is on them all ("Name: roles ( 1-3 )";
      // _albumPerformers): one tile a person, where they come first, each role once, their tracks together (none: on them
      // all); every row of a name is the same search
      var people = [], byName = new Map();
      S.raw.rows.forEach(function (x) {
        var m = /^(.*?)(?: \( ([^()]*) \))?$/.exec(String(x.text || '')), w = m ? m[1] : '', k = w.indexOf(': '), name = k > 0 ? w.slice(0, k) : w, p = byName.get(name.toLowerCase());
        if (!w) { return; }
        if (!p) { p = { kind: 'round', title: name, roles: [], on: new Map(), all: false, credit: at(x) }; byName.set(name.toLowerCase(), p); people.push(p); }
        (k > 0 ? w.slice(k + 2).split(', ') : []).forEach(function (o) { if (p.roles.indexOf(o) < 0) { p.roles.push(o); } });
        if (m[2]) { addTracks(p.on, m[2]); } else { p.all = true; }
      });
      people.forEach(function (p) { p.sub = p.roles.join(', '); p.tracks = p.all ? '' : tracksText(p.on, S.cred.tracks); });
      return '<section class="panel">' + head(T.PLUGIN_QOBUZ_PERFORMERS, people.length, null, null, 'people') +
        (gridOn() ? '<div class="scroller grid-scroll people">' + people.map(tileHtml).join('') : '<div class="tracks people">' + people.map(function (p) { return rowHtml(p); }).join('')) + '</div></section>';
    });
  }
  // The plugin's track list ("1-3, 5"; several discs: "Disc 1: 1-3;  Disc 2: 5") added to a person's own (each disc's numbers).
  function addTracks(on, text) {
    text.split(';').forEach(function (part) {
      var m = /^\s*(.*?)\s*(\d[\d, -]*)$/.exec(part);
      if (!m) { return; }
      if (!on.has(m[1])) { on.set(m[1], new Set()); }
      m[2].split(',').forEach(function (r) {
        var e = r.split('-').map(Number);
        for (var n = e[0]; n <= (e[1] || e[0]); n++) { on.get(m[1]).add(n); }
      });
    });
  }
  // A person's tracks in the plugin's own form, a disc a line, a range never split over two; none when they are on all of
  // the album's (total), as the plugin leaves them off.
  function tracksText(on, total) {
    var count = 0, discs = [];
    on.forEach(function (set, disc) {
      var runs = [];
      count += set.size;
      Array.from(set).sort(function (a, b) { return a - b; }).forEach(function (n) {
        var last = runs[runs.length - 1];
        if (last && n === last[1] + 1) { last[1] = n; } else { runs.push([n, n]); }
      });
      discs.push((disc ? disc.replace(/ /g, '\u00a0') + '\u00a0' : '') + runs.map(function (x) { return x[0] === x[1] ? x[0] : x[0] + '\u2060-\u2060' + x[1]; }).join(', '));
    });
    return count >= total ? '' : '(\u00a0' + discs.join(';\n') + '\u00a0)';
  }
  function openCredit(it, ev) {
    var c = it.credit, lc = it.title.toLowerCase();
    var own = (S.cred.artists || []).filter(function (x) { return x.addr && x.name.toLowerCase() === lc; })[0];
    reading(c.mat, own ? Promise.resolve({ kind: 'round', title: own.name, addr: own.addr, big: own.big }) : rowsOf(c).then(function (rows) {
      var a = rowAt(rows, 'ARTISTS');
      return !a ? null : readList(a, LMS_BATCH_SIZE, 'round').then(function (d) {
        return d.items.filter(function (x) { return x.title.toLowerCase() === lc; })[0] || null;
      });
    }), function (a) {
      if (a) { openArtist(a, ev); } else { tap(c, { page: 'search', search: it.title }, ev); }
    });
  }
  function artistMenu(a, again) { return ownMenu('artist', a, again, parseArtist); }
  function parseArtist(r) {
    var m = { rows: {}, fav: null, image: '' };
    r.rows.forEach(function (x) {
      var t = String(x.text || ''), me = at(x);
      if (!me) { return; }
      if (isFavRow(t, T.PLUGIN_QOBUZ_ADD_FAVORITE_ARTIST, T.PLUGIN_QOBUZ_REMOVE_FAVORITE_ARTIST)) { m.fav = { title: t, icon: x._mat, addr: me }; return; }
      m.rows[t] = me;
      // the plugin's Biography row carries the artist's picture
      if (t === T.PLUGIN_QOBUZ_BIOGRAPHY) { m.image = matImage(x); }
    });
    return m;
  }
  // The releases: one list, its headings ("Albums (11)") starting each group; no headings: one group.
  function releaseGroups(addr) {
    return kept('rel ' + addr.tag + ' ' + addr.id, function () { return menuAt(addr).then(function (r) {
      var groups = [], g = null;
      r.rows.forEach(function (x) {
        if (x.type === 'header') {
          var hm = /^(.*?)\s*\((\d+)\)$/.exec(String(x.text || ''));
          g = { title: hm ? hm[1] : String(x.text || ''), head: String(x.text || ''), count: hm ? Number(hm[2]) : 0, items: [],
            addr: at(x) };
          groups.push(g);
          return;
        }
        if (x.style === 'itemNoAction' || x.type === 'text') { return; }
        if (!g) { g = { title: T.PLUGIN_QOBUZ_RELEASES, head: '', count: 0, items: [], addr: addr }; groups.push(g); }
        g.items.push(tile(x, 'album'));
      });
      groups.forEach(function (x) { x.count = x.count || x.items.length; });
      return groups;
    }); });
  }
  // The plugin's settings (Settings.pm), read once while the page is open: the sections of an artist's page and
  // the buttons under an album to leave out (HIDDEN), and whether covers have the Hi-Res label and a picture narrower than
  // its place blurred sides (classes: page.css). Not read (the server said no): as the settings start.
  var HIDDEN = [];
  function readSettings() {
    return once(OPEN, 'settings', function () {
      var root = R;
      return rpc(['qobuzbrowser', 'settings']).then(function (r) {
        HIDDEN = [r.artistHidden, r.albumHidden].join('|').split('|');
        root.classList.toggle('hrcov', Number(r.hiresOnCovers) === 1);
        root.classList.toggle('blursides', Number(r.blurredSides) === 1);
      }, function () { HIDDEN = ['credits', 'qobuz']; });
    });
  }
  function shows(key) { return HIDDEN.indexOf(key) < 0; }
  // A label's image and text, where its people have made them (Plugin.pm: labelInfo); none: neither
  function labelInfo(name) {
    return kept('label ' + name, function () { return rpc(['qobuzbrowser', 'labelinfo', 'name:' + name, 'lang:' + String(store.state.lang || '').slice(0, 2)]); })
      .then(function (r) { return { image: String(r.image || ''), text: String(r.text || '') }; }, function () { return { image: '', text: '' }; });
  }
  // Such a text's Markdown: headings, lists, bold, italic and links; anything else as it is
  function mdHtml(md) {
    var inline = function (s) {
      return s.split(/(\[[^\]]+\]\(https?:\/\/[^\s()]*(?:\([^\s()]*\)[^\s()]*)*\))/).map(function (x, i) {
        if (i % 2) { var l = /^\[([^\]]+)\]\((.*)\)$/.exec(x); return '<a href="' + esc(l[2]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[1]) + '</a>'; }
        return esc(x).replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '<b>$1</b>').replace(/\*(\S(?:.*?\S)?)\*/g, '<i>$1</i>');
      }).join('');
    };
    var out = [], para = [], list = [];
    var end = function () {
      if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; }
      if (list.length) { out.push('<ul>' + list.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul>'); list = []; }
    };
    String(md).split(/\r\n?|\n/).forEach(function (line) {
      var t = line.trim(), h = /^#{1,6}\s+(.*?)\s*#*$/.exec(t), li = /^[-*+]\s+(.*)$/.exec(t);
      if (!t || h) { end(); if (h) { out.push('<h3>' + inline(h[1]) + '</h3>'); } return; }
      if (li) { if (para.length) { end(); } list.push(li[1]); return; }
      if (list.length) { list[list.length - 1] += ' ' + t; } else { para.push(t); }
    });
    end();
    return out.join('');
  }
  // How many releases a composer or a label has (what: the command, its argument)
  function totalOf(cmd, arg) {
    return kept('total ' + arg, function () { return rpc(['qobuzbrowser', cmd, arg]); }).then(function (r) { return Number(r.total) || 0; }, function () { return 0; });
  }
  var ART = null;
  function artistPage() {
    var it = S.art.it, my = S;
    // a composer (composersOf) or a label (its page is an artist's; Plugin.pm: label): their releases go on past the first 200 (artLists), so how many there are
    var own = it.addr.tag === 'qobuzbrowser' ? it.addr.id : '', by = /^0-composer-(\d+)$/.exec(own), lab = /^0-labelpage-(\w+)$/.exec(own);
    var total = by ? totalOf('composertotal', 'id:' + by[1]) : lab ? totalOf('labeltotal', 'album:' + lab[1]) : 0;
    return Promise.all([artistMenu(it.addr), readSettings(), total, lab ? labelInfo(it.title) : null]).then(function (x) {
      var m = x[0], batch = by ? '0-releases-' + by[1] + '-' : lab ? '0-label-' + lab[1] + '-' : '';
      var rel = m.rows[T.PLUGIN_QOBUZ_RELEASES];
      // Songs and Similar Artists: read when their rows come into view (artRow)
      return (rel ? releaseGroups(rel) : Promise.resolve([])).then(function (groups) {
        if (my !== S) { return ''; }   // another step is on view: this answer is dropped (Material's isCurrentReq)
        var was = S.ART && S.ART.it === it ? S.ART : {};   // the step's, drawn again (Back, a resize)
        ART = S.ART = { it: it, m: m, groups: groups, songs: was.songs || null, sim: was.sim || null, songsAll: was.songsAll, simAll: was.simAll, bio: x[3] ? x[3].text || null : was.bio !== undefined ? was.bio : null, latest: latestOf(groups), photo: was.photo || undefined, label: x[3],
          by: x[2] > LAB_STEP ? { batch: batch, total: x[2] } : null };
        if (sortsNow().indexOf(S.sort) < 0) { S.sort = 'qobuz'; }
        return (S.info && m.rows[T.PLUGIN_QOBUZ_BIOGRAPHY] ? loadBio(ART) : Promise.resolve()).then(artistHtml);
      });
    });
  }
  // The latest album: the newest by year in the plugin's Albums group (its other releases when it groups none); the first
  // of a year as the plugin lists them.
  function latestOf(groups) {
    var g = groups.filter(function (x) { return x.head && x.title === T.ALBUMS; })[0];
    var pool = g ? g.items : groups.length === 1 && !groups[0].head ? groups[0].items : [];
    return pool.reduce(function (best, x) { return !best || x.year > best.year ? x : best; }, null);
  }
  // the artist's biography, kept with that artist (A: the artist it was asked for)
  function loadBio(A) {
    if (A.bio !== null) { return Promise.resolve(); }
    var b = A.m.rows[T.PLUGIN_QOBUZ_BIOGRAPHY];
    return menuAt(b).then(function (r) { A.bio = String(r.window.textarea || ''); });
  }
  // An album's or an artist's own pieces: its ⓘ (its name: Review, Biography), its title's line (with its ⋮), the text ⓘ shows
  // and the Close at its foot.
  function infoBtn(name) {
    return '<button class="rinfo-btn" type="button" aria-pressed="' + S.info + '" aria-label="' + esc(name) + '" title="' + esc(name) + '">' + mi('info_outline') + '</button>';
  }
  function titleHtml(it) {
    return '<div class="rtl" data-r="' + (REG.push(it) - 1) + '"><h2 class="rt">' + esc(it.title) + '</h2>' + menuBtn(it) + '</div>';
  }
  // (html: the text, drawn already)
  function textPanel(title, icon, text, credit, html) {
    return '<section class="panel"><div class="ghdr rfocus" tabindex="-1"><span class="hico">' + mi(icon) + '</span><span class="gt">' + esc(title) + '</span></div><div class="rtext selectable">' +
      (html || paras(text).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('')) + (credit ? '<p class="rcred">' + esc(credit) + '</p>' : '') + '</div></section>';
  }
  function closeHtml() {
    return '<div class="rclose"><button class="qpill" type="button" data-rclose="1">' + mi('close') + '<span>' + esc(tr('Close')) + '</span></button></div>';
  }
  // An artist or composer Qobuz has no photo of: one from the Music and Artist Information plugin, where LMS has it (it looks
  // in the music folder, on Discogs and Last.fm), put in its place once it is loaded; the page doesn't wait for it. Asked for
  // as a list: its command for one photo never answers a second time (1.30).
  function findPhoto(A) {
    A.photo = null;
    rpc(['musicartistinfo', 'artistphotos', 'artist:' + A.it.title]).then(function (r) {
      var p = bestPhoto(r.item_loop), im = new Image();
      if (!p) { return; }
      im.addEventListener('load', function () {
        A.photo = p;
        var c = ART === A && R && R.querySelector('.qmain .rel.art .rcov'), ph = c && c.querySelector('.ph');
        if (!ph) { return; }
        ph.outerHTML = photoHtml(p.url, p.by);
        placeInfo();
      });
      im.src = p.url;
    }, function () { });
  }
  // The first of its photos, or the first that is not tiny; through LMS, which keeps it.
  function bestPhoto(photos) {
    var all = (photos || []).filter(function (x) { return x.url; });
    var p = all.filter(function (x) { return Math.min(x.width || 0, x.height || 0) >= 300; })[0] || all[0];
    return p ? { url: /^https?:/.test(p.url) ? '/imageproxy/' + encodeURIComponent(p.url) + '/image_600x600_f' : '/' + p.url.replace(/^\//, ''), by: p.credits || '' } : null;
  }
  function photoHtml(img, by) {
    return '<img class="blur" src="' + esc(img) + '" alt="" aria-hidden="true">' + (by ? pic(img, 'person').replace('<img ', '<img title="' + esc(by) + '" ') : pic(img, 'person'));
  }
  function artistHtml() {
    var A = ART, m = A.m, it = A.it, img = A.label ? A.label.image : bigPic(m.image || it.big || it.image), by = '';
    var info = A.label ? A.label.text && tr('About this label') : m.rows[T.PLUGIN_QOBUZ_BIOGRAPHY] && T.PLUGIN_QOBUZ_BIOGRAPHY;
    if (!img && A.photo) { img = A.photo.url; by = A.photo.by; }
    if (!img && !A.label && A.photo === undefined) { findPhoto(A); }
    var facts = A.groups.filter(function (g) { return g.head; }).map(function (g) { return A.by ? g.head.replace(/\)$/, '+)') : g.head; }).join(' · ');
    return '<div class="rel art">' +
      '<div class="rside">' +
        // Qobuz's whole photo, fitted in the cover's square over a blurred copy of itself
        '<div class="rcov photo">' + (img ? photoHtml(img, by) : pic('', A.label ? 'album' : 'person')) + (info ? infoBtn(info) : '') + '</div>' +
        // (no play pills: all of an artist's songs or releases at once is more than anyone plays)
        '<div class="rbar"></div>' +
        '<div class="rinfo">' +
          titleHtml(Object.assign({}, it, { kind: 'round', big: img })) +
          (facts ? '<div class="rsub">' + esc(facts) + '</div>' : '') +
          (A.latest && shows('latest') ? '<div class="rlatest"><div class="rlab">' + esc(T.PLUGIN_QOBUZBROWSER_LATEST_RELEASE) + '</div>' + tileHtml(A.latest) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="rmain"><div class="rlist grid-scroll">' + artMain() + '</div></div>' +
      '</div>';
  }
  // The artist's lists, in order: Songs, each release group (its rows are in: d), Similar Artists; without those the settings
  // leave out (releases the plugin doesn't group are always there). Each is a row whose More opens it on its own page
  // (artOpts; a group with no address: no More). A composer with more releases than were read (A.by): there the group is read
  // on in batches (labRead), without the other types.
  function artLists(A) {
    var TYPES = {};
    TYPES[T.ALBUMS] = 'albums'; TYPES[T.RELEASE_TYPE_EPS] = 'eps'; TYPES[T.RELEASE_TYPE_SINGLES] = 'singles';
    var L = [], add = function (key, title, kind, icon) { if (A.m.rows[title] && shows(key)) { L.push({ key: key, title: title, addr: A.m.rows[title], kind: kind, icon: icon }); } };
    add('songs', T.SONGS, 'track', 'music_note');
    A.groups.filter(function (g) { return !g.head || shows(TYPES[g.title]); }).forEach(function (g) {
      var out = ['albums', 'eps', 'singles'].filter(function (k) { return g.head ? k !== TYPES[g.title] : !shows(k); });
      L.push({ title: g.title, addr: g.addr, kind: 'album', icon: 'album', d: { count: g.count, items: g.items, more: !!A.by },
        batch: A.by ? A.by.batch + (out.join('-') || 'none') + '-' : '', total: A.by && A.by.total });
    });
    add('sim', T.PLUGIN_QOBUZ_SIMILAR_ARTISTS, 'round', 'person');
    return L;
  }
  function artOpts(l) {
    var type = relsNow().type, list = l.addr ? { type: type, addr: l.addr, kind: l.kind, title: l.title, icon: l.icon } : null;
    if (l.batch) { list = { type: type, kind: l.kind, title: l.title, icon: l.icon, batch: l.batch, total: l.total, pages: 1 }; list.addr = labAddr(list, 0); }
    return { icon: l.icon, list: list };
  }
  function artMain() {
    var A = ART;
    if (S.info && A.bio !== null) { return bioHtml() + artLists(A).filter(function (l) { return l.key === 'sim'; }).map(artRow).join(''); }
    return artLists(A).map(artRow).join('') || none();
  }
  // Search within an artist: each of its lists read whole on the first word typed (as its More reads it; once), its matches
  // in its row, More opening the list on the same words; a row with none goes. scrollTo: where Back left it, set once the rows
  // are in (Material's browseGoBack).
  var artSeq = 0;
  function artFilter(scrollTo) {
    var A = ART, my = ++artSeq, list = R.querySelector('.qmain .rlist');
    markClear();
    if (!A || !list || (S.info && A.bio !== null)) { return; }
    if (!S.q) { fill(list, artMain()); return; }
    artAll().then(function (all) {
      if (my !== artSeq || ART !== A || !list.isConnected || (S.info && A.bio !== null)) { return; }   // (the biography is on view)
      var h = all.map(function (x) {
        var hit = artSorted(x.l, x.d.items.filter(matches));
        return hit.length ? shelfHtml(x.l.title, { count: hit.length, items: hit }, artOpts(x.l)) : '';
      }).join('');
      fill(list, h || none());
      if (scrollTo) { scroller().scrollTop = scrollTo; }
    }).catch(function (e) { if (my === artSeq) { failed(e); } });
  }
  function artAll() {
    var A = ART;
    return once(A, 'all', function () {
      return Promise.all(artLists(A).map(function (l) {
        return (l.addr ? readList(l.addr, LMS_BATCH_SIZE, l.kind) : Promise.resolve(l.d)).then(function (d) { return { l: l, d: d }; });
      }));
    });
  }
  // the artist's sort: its releases; Songs and Similar Artists only by name
  function artSorted(l, items) { return l.kind === 'album' || S.sort === 'alpha' ? sorted(items) : items; }
  // One of the artist's lists as a row, sorted; Songs and Similar Artists are read the first time theirs comes into view
  // (key), whole when sorted by name.
  function artRow(l) {
    var A = ART, whole = S.sort === 'alpha', key = l.key + (whole ? 'All' : ''), d = l.d || A[key];
    var row = function (d) { return shelfHtml(l.title, { count: d.count, items: artSorted(l, d.items), more: d.more }, artOpts(l)); };
    if (d) { return row(d); }
    return lazyHtml(l.title, l.icon, function () {
      return readList(l.addr, whole ? LMS_BATCH_SIZE : shelfSize(l.kind), l.kind).then(function (d) { A[key] = d; return row(d); });
    });
  }
  // The biography in the lists' place (as an album's review): its paragraphs, Close at its foot.
  function bioHtml() {
    return (ART.label ? textPanel(tr('About this label'), 'album', '', '', mdHtml(ART.bio)) : textPanel(T.PLUGIN_QOBUZ_BIOGRAPHY, 'person', ART.bio)) + closeHtml();
  }
  function hasInfo(a) { return !!(a.info.desc || a.info.awards); }
  function release() {
    // opened from a Home shelf's tile: the tile's row as Material listed it, named by the shelf's list (Discover's)
    var rel = S.rel;
    var row = rel.it ? Promise.resolve() : loadStrings().then(function () {
      var sec = SECS.filter(function (x) { return 'QobuzBrowserExtras' + x.type === rel.row._tag; })[0];
      rel.it = tile(rel.row, 'album');
      rel.from = sec ? T[sec.tok] : '';
    });
    return Promise.all([row.then(function () { return album(rel.it.addr); }), readSettings()]).then(function (x) {
      return composersOf(rel.it, x[0]).then(function (c) { return [x[0], c]; });
    }).then(function (x) {
      var it = rel.it, a = x[0];
      var was = S.REL && S.REL.it === it ? S.REL : {};   // the step's, drawn again
      REL = S.REL = { it: it, a: a, composers: x[1], info: was.info || null, whole: was.whole || {} };   // (whole: the people shown in full, their +3)
      if (a.info.goodies) { rowsOf(a.info.goodies); }   // read now, for openGoodies
      return (S.info && hasInfo(a) ? loadInfo(REL) : Promise.resolve()).then(relHtml);
    });
  }
  function loadInfo(rel) {
    if (rel.info) { return Promise.resolve(); }
    var addr = rel.it.addr;
    return Promise.all([albumInfo(addr, 'desc', 'DESCRIPTION'), albumInfo(addr, 'awards', 'PLUGIN_QOBUZ_AWARDS')]).then(function (r) {
      rel.info = { desc: r[0], awards: r[1] };
    });
  }
  // A link of the album's facts: a pill with its icon (cls: what a tap on it opens, in click); tip: what it is, where its
  // words don't say.
  // (icon: one of Material's font, or "svg:" one of its pictures)
  function linkPill(cls, icon, text, tip, attr) {
    return '<button class="lpill ' + cls + '" type="button"' + (attr || '') + (tip ? ' title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : '') + '>' + (icon.indexOf('svg:') === 0 ? maskSvg(icon.slice(4)) : mi(icon)) + '<span>' + esc(text) + '</span></button>';
  }
  // People as pills (what: artist, composer), plain words for one with no page of its own. More than five: the first four
  // and a pill with how many more, which shows them all (whole).
  function peoplePills(all, what, icon, whole) {
    var n = whole || all.length <= 5 ? all.length : 4, rest = all.slice(n);
    return all.slice(0, n).map(function (x, i) {
      return x.addr ? linkPill('rwho', icon, x.name, '', ' data-' + what + '="' + i + '"') : '<span class="lplain">' + esc(x.name) + '</span>';
    }).join('') + (rest.length ? '<button class="lpill rwho rmore" type="button" data-all="' + what + '" aria-label="' + esc('+' + rest.length + ': ' + rest.map(function (x) { return x.name; }).join(', ')) + '"><span>+' + rest.length + '</span></button>' : '');
  }
  function artistPills() {
    var it = REL.it;
    return peoplePills(REL.a.artists.length ? REL.a.artists : [{ name: it.artist || it.sub }], 'artist', 'person', REL.whole.artist);
  }
  function composerPills() { return peoplePills(REL.composers, 'composer', 'svg:composer', REL.whole.composer); }
  function showAll(what) {
    var box = R.querySelector(what === 'artist' ? '.rarts' : '.rcomps');
    REL.whole[what] = true;
    box.innerHTML = what === 'artist' ? artistPills() : composerPills();
    sizeRel();
    if (box.children[4]) { box.children[4].focus({ preventScroll: true }); }
  }
  // The album's composers (Plugin.pm: composers), each with the address of their page there; none who is one of its artists.
  // Not told: none.
  function composersOf(it, a) {
    var id = qobuzId(it);
    if (!id || !shows('composers')) { return Promise.resolve([]); }
    return kept('composers ' + id, function () { return rpc(['qobuzbrowser', 'composers', 'album:' + id]); }).then(function (r) {
      var there = a.artists.map(function (x) { return wordsOf(x.name).join(' '); });
      return (Array.isArray(r.composers) ? r.composers : []).filter(function (c) { return there.indexOf(wordsOf(c.name).join(' ')) < 0; })
        .map(function (c) { return { name: String(c.name), addr: { tag: 'qobuzbrowser', id: '0-composer-' + c.id } }; });
    }, function () { return []; });
  }
  // The buttons under the album's artists, those there are something for and the settings show
  function albumLinks(it, a) {
    var f = a.facts;
    return [shows('label') && f.label && a.labelAddr && linkPill('rlabel', 'album', f.label, T.PLUGIN_QOBUZ_LABEL + T.COLON + ' ' + f.label),
      shows('credits') && a.info.cred && linkPill('rcredits', 'people', T.PLUGIN_QOBUZ_PERFORMERS),
      shows('booklet') && (a.info.book || a.info.goodies) && linkPill('rbook', 'picture_as_pdf', a.info.book ? T.PLUGIN_QOBUZ_BOOKLET : T.PLUGIN_QOBUZ_GOODIES),
      shows('qobuz') && qobuzAlbum(it) && linkPill('rqobuz', 'open_in_new', 'Qobuz')].filter(Boolean);
  }
  function relHtml() {
    var it = REL.it, a = REL.a, f = a.facts;
    // two lines of facts: "Album · Classical · 11-12-2026", "21 tracks · 1:07:23 · 24 bits / 48.0 kHz · -1.72 dB" (stereo goes
    // without saying; the last is the album's volume adjustment); a label with no page of its own is a third
    var lines = [[f.type, f.genre, f.date],
      [a.tracks ? a.tracks + ' ' + (a.tracks === 1 ? tr('track') : tr('tracks')) : '', a.tracks && f.length ? f.length.replace(/^0:/, '') : '', f.format && f.format.replace(/ - Stereo$/i, ''), f.gain],
      [shows('label') && f.label && !a.labelAddr ? T.PLUGIN_QOBUZ_LABEL + T.COLON + ' ' + f.label : '']].map(function (l) {
      return l.filter(Boolean).map(function (x) { return '<span class="rfact"' + (x === f.gain ? ' title="' + esc(T.ALBUMREPLAYGAIN) + '"' : '') + '>' + esc(x) + '</span>'; }).join(' · ');
    }).filter(Boolean);
    var links = albumLinks(it, a);
    var can = a.tracks > 0;
    return '<div class="rel">' +
      '<div class="rside">' +
        // whole, over a blurred copy of itself where the side is wider than it (sizeRel), as an artist's photo
        '<div class="rcov photo">' + (it.big || it.image ? '<img class="blur" src="' + esc(bigPic(it.big || it.image)) + '" alt="" aria-hidden="true">' : '') + pic(bigPic(it.big || it.image), 'album') + badge(it) + (hasInfo(a) ? infoBtn(tr('Review')) : '') + '</div>' +
        '<div class="rbar">' + (can ? playPills('rp', it.addr && it.addr.mat) : '') + '</div>' +
        '<div class="rinfo">' +
          titleHtml(it) +
          lines.map(function (l) { return '<div class="rsub">' + l + '</div>'; }).join('') +
          '<div class="lpills rarts">' + artistPills() + '</div>' +
          (REL.composers.length ? '<div class="lpills rcomps">' + composerPills() + '</div>' : '') +
          (links.length ? '<div class="lpills">' + links.join('') + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="rmain">' +
        '<div class="rlist grid-scroll">' + relMain() + '</div>' +
      '</div>' +
      '</div>';
  }
  function stepName(s) {
    return s.page === 'search' ? s.search : s.page === 'credits' ? T.PLUGIN_QOBUZ_PERFORMERS : s.page === 'list' ? s.list.title : s.page === 'release' ? s.rel.from || (s.rel.it ? s.rel.it.title : '') : s.page === 'artist' ? s.art.it.title : s.tab === 'mystuff' ? tr('My Stuff') : tr('Discover');
  }
  // A track's title without the work it stands under (head: "Composer: Work"), where it starts with it: "Piano Concerto No. 1,
  // Op. 1: I. Vivace" -> "I. Vivace". Its start is what comes before a ": " or a " - ", and is the work's name or the
  // beginning of it, with or without the composer (their last name too). Compared by their words, whatever the accents and
  // the punctuation; anything else stays whole.
  function wordsOf(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; }
  function shortTitle(title, head) {
    var k = head.indexOf(': '), by = k > 0 ? wordsOf(head.slice(0, k)) : [], works = [wordsOf(head)].concat(k > 0 ? [wordsOf(head.slice(k + 2))] : []);
    var begins = function (w, p) { return p.length <= w.length && p.every(function (x, i) { return x === w[i]; }); };
    var re = /:\s+|\s+[-\u2013\u2014]\s+/g, m, out = title;
    while ((m = re.exec(title))) {
      var start = wordsOf(title.slice(0, m.index)), rest = title.slice(m.index + m[0].length).trim();
      if (!start.length || !rest) { continue; }
      var last = by.length && start[0] === by[by.length - 1] ? start.slice(1) : null;
      if (works.some(function (w) { return begins(w, start) || (last && begins(w, last)); })) { out = rest; }
    }
    return out;
  }
  function relMain() {
    var a = REL.a, it = REL.it;
    if (S.info && hasInfo(a) && REL.info) { return relInfo(); }
    // The tracks: Material's album rows (the number where the cover would be); an artist line on every track or none (none
    // when each is the album's artist). Disc and work headings as in Material's own library: each
    // plays, and a tap opens its menu. Where Qobuz gives a work's heading nothing to play, it plays its one track, or the album.
    var main = (a.artists[0] && a.artists[0].name) || it.artist || '';
    var suffix = ' - ' + it.title;
    var tracks = a.flow.filter(function (x) { return x.kind === 'track'; });
    // "Artist - Album" (a composition's track: "Artist - Album - Work"): the artist is what comes before the album.
    tracks.forEach(function (t) { var k = t.line.indexOf(suffix); t.artist = k >= 0 ? t.line.slice(0, k) : t.line.replace(/ - [^-]*$/, ''); });
    var showArt = tracks.some(function (t) { return t.artist && t.artist !== main; });
    // search within: the tracks it matches (title or artist), and the headings over them
    var hit = function (x) { return !S.q || matches({ title: x.title, sub: x.artist || '', addr: x.addr }); };
    if (S.q && !tracks.some(hit)) { return none(); }
    var under = '';   // the heading a track stands under
    var html = a.flow.map(function (x, i) {
      if (!x.kind) { under = x.head || ''; }
      if (x.head) {
        var list = [];
        for (var j = i + 1; j < a.flow.length && a.flow[j].kind; j++) { list.push(a.flow[j]); }
        if (S.q && !list.some(function (y) { return y.kind === 'track' && hit(y); })) { return ''; }
        var own = x.addr ? x : list.length === 1 ? list[0] : list.length === a.tracks ? it : x, play = canPlay(own.addr && own.addr.mat);
        // (a copy of the item, as other rows have it too: Material's grey card is on this one alone)
        var hd = x.addr || play ? { kind: own.kind, addr: Object.assign({}, own.addr, { mat: Object.assign({}, own.addr.mat), hover: hov((list[0] || own).addr) }), playable: play } : null, r = hd ? REG.push(hd) - 1 : -1;
        return '<div class="rhd' + (hd && hd.playable ? ' rplay' : '') + '"' + (hd ? ' data-r="' + r + '"' : '') + '><span class="t" title="' + esc(x.head) + '">' + esc(x.head) + '</span>' +
          (hd ? '<span class="spacer"></span>' + rowBtns(hd, view.useRecyclerForLists) + menuBtn(hd) : '') + '</div>';
      }
      if (!x.kind || !hit(x)) { return ''; }
      var t = { kind: 'track', sub: showArt ? x.artist : '', addr: x.addr, playable: canPlay(x.addr && x.addr.mat) };
      var rr = REG.push(t) - 1;
      return '<div class="trk rtrk' + (x.off ? ' off' : '') + '" data-r="' + rr + '"><span class="tnum">' + formatTrackNum({ tracknum: x.n, disc: x.disc, disccount: a.discs }) + '</span><span class="tx"><span class="t" title="' + esc(x.title) + '">' + esc(under ? shortTitle(x.title, under) : x.title) + '</span>' +
        (t.sub ? '<span class="s">' + esc(t.sub) + '</span>' : '') + '</span>' + rowBtns(t, view.useRecyclerForLists) + menuBtn(t) + '</div>';
    }).join('');
    return '<section class="panel"><div class="tracks">' + html + '</div></section>';
  }
  // A review's or biography's paragraphs: its line breaks, and the places the plugin's stripped HTML ran two together
  // ("finesse.From"): a stop, or a closing quote, straight before a capital. A straight quote there closes the sentence
  // only after an odd count of them (else it opens the next paragraph); an opening quote ("track, "Satellite"), a stop
  // after a space, and initials (R.E.M.) never split.
  // (Qobuz's texts can have HTML's own characters written out, the © even without its ;)
  function plain(text) {
    return String(text).replace(/&(?:#\d+|#x[\da-f]+|[a-z]+\d*);|&copy\b/gi, function (c) {
      return new DOMParser().parseFromString(c.replace(/;?$/, ';'), 'text/html').documentElement.textContent;
    });
  }
  function paras(text) {
    var out = [];
    plain(text).split(/\s*\r?\n\s*/).forEach(function (t) {
      var from = 0, re = /[.!?…”»]/g, m;
      while ((m = re.exec(t))) {
        var i = m.index, prev = t.charAt(i - 1), at = i + 1;
        if (!prev || (/\s/.test(prev) && m[0] !== '»' && m[0] !== '”')) { continue; }
        if (m[0] === '.' && /[A-Z.]/.test(prev)) { continue; }
        if (t.charAt(at) === '"' && t.slice(from, i).split('"').length % 2 === 0) { at++; }
        if (!/^["“«]?\p{Lu}/u.test(t.slice(at, at + 2))) { continue; }
        out.push(t.slice(from, at)); from = at;
      }
      out.push(t.slice(from));
    });
    return out.map(function (p) { return p.trim(); }).filter(Boolean);
  }
  // Qobuz's own page for the album (the app, or the website), as Material's Now Playing links a track: Qobuz names a cover
  // after its album ("…/covers/dv/hk/xetru34w7hkdv_600.jpg"), the album's id the page has.
  function qobuzId(it) {
    var m = /\/covers\/\w+\/\w+\/(\w+)_\d+\.jpg/.exec(decodeURIComponent(it.big || it.image || ''));
    return m ? m[1] : '';
  }
  function qobuzAlbum(it) { var id = qobuzId(it); return id ? 'https://open.qobuz.com/album/' + id : ''; }
  function relInfo() {
    var x = REL.info, out = '';
    if (x.desc && x.desc.text) {
      // The plugin strips the review's HTML and runs its paragraphs together ("another.The"): split there. Its entities
      // decoded (the plugin leaves "&copy"); the writer's credit at its foot ("© name /TiVo") on a line of its own.
      var dec = document.createElement('textarea');
      dec.innerHTML = x.desc.text.replace(/&copy(?!;)/g, '&copy;');
      var txt = dec.value, cm = /\s*(©[^©]{1,80})$/.exec(txt), credit = cm ? cm[1].trim() : '';
      if (cm) { txt = txt.slice(0, cm.index); }
      out += textPanel(tr('Review'), 'rate_review', txt, credit);
    }
    if (x.awards && x.awards.rows && x.awards.rows.length) {
      out += '<section class="panel">' + head(T.PLUGIN_QOBUZ_AWARDS, x.awards.rows.length, null, null, 'emoji_events') + '<div class="tracks">' +
        x.awards.rows.map(function (w) {
          var m = /^(.*?) - (.*)$/.exec(w);
          return '<div class="trk rawd"><span class="tx"><span class="t">' + esc(m ? m[2] : w) + '</span>' + (m ? '<span class="s">' + esc(m[1]) + '</span>' : '') + '</span></div>';
        }).join('') + '</div></section>';
    }
    // At the foot of the review: Close, back to the album.
    return out + closeHtml();
  }
  // The view fits the page's frame: wide, the cover, its pills and its facts down the side (at most 40% of the width), the
  // tracks scrolling in their own panel; upright, the cover centred (at most 360px, under half the frame), sized from the
  // frame at its tallest at this width (the keyboard, a phone's address bar only change the height: never shrink it, and a
  // first album opened while the keyboard closes grows to the frame once it has). The pills under the cover either way, as
  // Material's icon buttons where their words don't fit.
  var uprightAt = { w: 0, h: 0 };
  function sizeRel() {
    var rel = R && R.querySelector('.qmain .rel');
    if (!rel) { return; }
    // Measured as laid out, not as shown: Material shows the page scaled while it grows from a cover on its Home.
    // (H rounded down: clientHeight can round up, and the page would get a scroll bar beside the list's)
    var side = rel.querySelector('.rside'), H = Math.floor(parseFloat(getComputedStyle(body()).height)), W = R.clientWidth, wide = R.classList.contains('wide');
    if (!wide) {
      if (uprightAt.w !== W || H > uprightAt.h) { uprightAt = { w: W, h: H }; }
      H = uprightAt.h;
    }
    R.style.setProperty('--rfh', (H - 16) + 'px');
    // Wide: the cover, and the side with it, in whole track rows less the gap above the pills (as upright), so they sit on a
    // track row; the gap under them is the gap above. It starts three rows fewer than the frame holds over a fact block, then
    // grows (below).
    var w = wide ? Math.max(4, Math.round(Math.min(W * 0.4, H - 16 - REL_FACTS) / ROW) - 3) * ROW - BAR_GAP : Math.min(360, Math.round(H * 0.45), side.clientWidth);
    var cover = function (n) { w = n; R.style.setProperty('--rcw', n + 'px'); R.style.setProperty('--rch', n + 'px'); };
    cover(w);
    var bar = side.querySelector('.rbar'), last = side.querySelector('.rinfo').lastElementChild, art = rel.classList.contains('art');
    // the pills' width in a row, as icons or with their words (page.css .rside > .rbar gap: 8)
    var pillsWidth = function (icons) { bar.classList.toggle('ic', icons); return [].reduce.call(bar.children, function (n, x) { return n + x.offsetWidth + 8; }, -8); };
    if (wide) {
      // never narrower than its pills WITH their words (desktop's look) while the frame still holds the cover over the facts
      var words = pillsWidth(false);
      var room = Math.floor((H - 16 - REL_FACTS) / ROW) * ROW - BAR_GAP, wr = Math.ceil((words + BAR_GAP) / ROW) * ROW - BAR_GAP;
      if (w < wr && wr <= room) { cover(wr); }
      // never narrower than its pills as icons (a short frame); an album's in whole rows, as above
      var need = pillsWidth(true);
      if (w < need) { cover(art ? need : Math.ceil((need + BAR_GAP) / ROW) * ROW - BAR_GAP); }
      // The side is wider where the window has room: up to 420px or 40% of its width, its pills with their words where that
      // holds them. The picture is as wide as the side, and gives up in height what the facts would run past the frame's foot
      // (page.css .rcov.photo: whole, over a blurred copy), down to 65% of its width (55% over an artist's latest release);
      // longer facts scroll in the side, and a latest release that still doesn't fit heads the lists.
      var info = side.querySelector('.rinfo'), lat = art && rel.querySelector('.rlatest');
      if (lat && lat.parentNode !== info) { info.appendChild(lat); }
      var most = Math.min(W * 0.4, 420), rows = Math.floor((most + BAR_GAP) / ROW) * ROW - BAR_GAP;
      cover(Math.max(w, rows < words && words <= most ? Math.ceil(words) : rows));
      bar.classList.toggle('ic', words > w);
      var past = function () { return info.offsetTop + info.offsetHeight - rel.offsetTop - (H - 16); };
      var at = W + 'x' + H, high = Math.max(Math.min(need, w), Math.round(w * (lat ? 0.55 : 0.65)), Math.min(w, w - past()));
      // an album with all its artists or composers shown (their +3) keeps the size it had
      if (!art && REL) { if ((REL.whole.artist || REL.whole.composer) && REL.fit && REL.fit.at === at) { high = REL.fit.high; } else { REL.fit = { at: at, high: high }; } }
      R.style.setProperty('--rch', high + 'px');
      if (lat && past() > 0) {
        rel.querySelector('.rmain').insertBefore(lat, rel.querySelector('.rlist'));
        R.style.setProperty('--rch', Math.max(high, Math.min(w, high - past())) + 'px');
      }
    } else {
      var lt = art && rel.querySelector('.rmain > .rlatest');
      if (lt) { side.querySelector('.rinfo').appendChild(lt); }
      // upright too: the cover as wide as its pills WITH their words (desktop's look) where the side holds them; else icons
      var wd = pillsWidth(false);
      if (w < wd && wd <= side.clientWidth) { cover(wd); }
    }
    bar.classList.remove('ic');
    bar.classList.toggle('ic', bar.scrollWidth > bar.clientWidth + 1);
    placeInfo();
    // Wide: the list ends on the track row level with the facts' last line (an artist's lists: the frame's height).
    var list = rel.querySelector('.rlist');
    if (art) { R.style.setProperty('--rlh', 'none'); return; }
    if (!wide || !last) { return; }
    R.style.setProperty('--rlh', (Math.floor((last.offsetTop + last.offsetHeight - 12 - list.offsetTop) / ROW) + 1) * ROW + 'px');
  }
  // The ⓘ at the lower right corner of the picture itself, which can be smaller than its place (.rcov.photo: whole in it).
  function placeInfo() {
    var c = R && R.querySelector('.qmain .rcov'), b = c && c.querySelector('.rinfo-btn'), img = c && c.querySelector('img:not(.blur)');
    if (!b) { return; }
    var w = c.clientWidth, h = c.clientHeight, x = 0, y = 0;
    if (img && !img.naturalWidth) { img.addEventListener('load', placeInfo, { once: true }); }
    if (img && img.naturalWidth) {
      var k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      x = (w - img.naturalWidth * k) / 2;
      y = (h - img.naturalHeight * k) / 2;
    }
    b.style.right = Math.round(x + 8) + 'px';
    b.style.bottom = Math.round(y + 8) + 'px';
  }
  var ROW = 47, REL_FACTS = 218, BAR_GAP = 8;   // BAR_GAP: page.css .rside > .rbar margin-top
  // ⓘ: the review (an artist's biography) in the lists' place, brought into view; Close puts the page back where it was.
  var infoAt = null;
  function toggleInfo() {
    S.info = !S.info;
    var on = S.info, b = R.querySelector('.rinfo-btn'), m0 = R.querySelector('.qmain .rlist');
    if (b) { b.setAttribute('aria-pressed', String(on)); }
    var art = S.page === 'artist';
    if (on) { infoAt = { page: body().scrollTop, list: m0 ? m0.scrollTop : 0 }; }
    var my = S;
    (on ? (art ? loadBio(ART) : loadInfo(REL)) : Promise.resolve()).then(function () {
      if (my !== S || my.info !== on || !R) { return; }   // another step, or ⓘ tapped again, meanwhile
      var m = R.querySelector('.qmain .rlist');
      if (!m) { return; }
      fill(m, art ? artMain() : relMain()); m.scrollTop = 0;
      if (art && !on && S.q) { artFilter(); }
      if (on) {
        // its head at the top of the page's frame; wide, where it is already, nothing moves
        body().scrollTop += m.getBoundingClientRect().top - body().getBoundingClientRect().top - 8;
        var h = m.querySelector('.rfocus');
        if (h) { h.focus({ preventScroll: true }); }
      } else {
        var at = infoAt || { page: 0, list: 0 };
        infoAt = null;
        m.scrollTop = at.list;
        body().scrollTop = at.page;
        if (b && !isOpen(wField())) { b.focus({ preventScroll: true }); }   // (typing in search within closed it: the field keeps the cursor)
      }
    }).catch(function (e) {
      if (my !== S || my.info !== on || !R) { return; }
      my.info = false;
      var b2 = R.querySelector('.rinfo-btn');
      if (b2) { b2.setAttribute('aria-pressed', 'false'); }
      failed(e);
    });
  }

  // ------------------------------------------------------------------ the page's choosers
  // The choosers: a button showing what is chosen; it opens a list of every choice, the current one ticked
  // (which there are: showChooser).
  function placeList(btn, right) {
    var r = btn.getBoundingClientRect(), w = MENU.offsetWidth;
    MENU.style.left = Math.round(Math.max(8, Math.min(right ? r.right - w : r.left, innerWidth - w - 8))) + 'px';
    MENU.style.maxHeight = Math.max(160, Math.min(440, innerHeight - r.bottom - 16)) + 'px';
    // no room under the button: moved up to stay in the window, as Material's menus (Vuetify's calcYOverflow)
    MENU.style.top = Math.round(Math.min(r.bottom + 4, innerHeight - MENU.offsetHeight - 12)) + 'px';
    if (btn.matches('.pick')) { btn.setAttribute('aria-expanded', 'true'); }
    var on = MENU.querySelector('[aria-selected="true"]');
    MENU.scrollTop = on ? on.offsetTop - MENU.clientHeight / 2 + on.offsetHeight / 2 : 0;
  }
  function optHtml(i, name, on) {
    return '<div class="mitem" role="option" tabindex="-1" data-i="' + i + '" aria-selected="' + on + '"><i class="material-icons chk">check</i><span class="mt2">' + esc(name) + '</span></div>';
  }
  // A step's tools in Material's ⋮: search within, the sort (where it has more than one), a Qobuz list's genre, the view;
  // last, an album's or an artist's Qobuz favourites (STEPFAV: its row, read before the menu opens).
  var STEPFAV = null;
  function moreHtml() {
    var it = function (i, icon, name, sub) {
      return '<div class="mitem xitem" role="menuitem" tabindex="-1" data-i="' + i + '">' + icon + '<span class="mt2">' + esc(name) + '</span>' + (sub ? '<span class="xsub">' + esc(sub) + '</span>' : '') + '</div>';
    };
    var filt = !R.querySelector('.qfilter').hidden;
    return (canSearch() ? it(0, svg('text-search'), tr('Search within'), S.q) : '') +
      (sortsNow().length > 1 ? it(1, mi('sort'), tr('Sort'), tr(SORTN[S.sort])) : '') +
      (filt ? it(2, mi('filter_list'), tr('Genre'), genreLabel()) : '') +
      ((S.page === 'list' && !CUR.songs) || S.page === 'credits' ? it(3, svg(gridOn() ? 'list' : 'grid'), tr('Toggle view')) : '') +
      (STEPFAV ? it(4, STEPFAV.icon.svg ? svg(STEPFAV.icon.svg) : mi(STEPFAV.icon.icon), STEPFAV.title) : '');
  }
  function pickMore(i) {
    closeMenus();
    if (i === 0) { openWithin(); }
    if (i === 1) { showChooser('s', sortsNow().map(function (k, n) { return optHtml(n, tr(SORTN[k]), k === S.sort); }).join(''), moreBtn(), true); }
    if (i === 2) { openMenu(R.querySelector('.gpick')); }
    if (i === 3) { setGrid(!gridOn()); }
    if (i === 4) { view.doTextClick(favRow(STEPFAV)); }
  }
  function openMore() {
    var of = S.page === 'artist' ? ART.it : S.page === 'release' ? REL.it : null, open = function (f) { STEPFAV = f; showChooser('x', moreHtml(), moreBtn(), true); };
    if (of) { reading({ id: view.current.id }, readFav(of), open); } else { open(null); }
  }
  function openMenu(btn) {
    // the genres read first (reading: other taps wait), then their dialog
    if (btn.classList.contains('gpick')) { reading(view.current, genres(), function (g) { openGenres(g.map(function (x) { return x.name; })); }); return; }
    showChooser('p', CATS.map(function (c, i) { return optHtml(i, c.name, i === CAT); }).join(''), btn, false);
  }
  // A chooser shown (mode: s sort, p playlists category, x the ⋮, b Qobuz Goodies), one of Material's menus
  // while it shows (menuShown).
  function showChooser(mode, html, btn, right) {
    var was = !MENU.hidden && MENU.getAttribute('data-mode');
    if (was && was !== mode) { menuShown(was, false); }
    MENU.setAttribute('data-mode', mode);
    MENU.innerHTML = html;
    MENU.hidden = false;
    menuShown(mode, true);
    placeList(btn, right);
  }
  // Qobuz Goodies: the plugin's list of them, one opened straight away, more as a menu. The list is read as the album opens
  // (release): Safari blocks a PDF opened after a read made on the tap.
  var GOODIES = [];
  function openGoodies(btn) {
    rowsOf(REL.a.info.goodies).then(function (rows) {
      GOODIES = rows.filter(function (y) { return y.weblink; }).map(function (y) { return { weblink: y.weblink, title: String(y.text || '') }; });
      if (GOODIES.length === 1) { openWebLink(GOODIES[0]); return; }
      if (!GOODIES.length || !R) { return; }
      showChooser('b', GOODIES.map(function (g, i) { return optHtml(i, g.title, false); }).join(''), btn, false);
    }).catch(failed);
  }
  // The step on view changed (a genre, a tab, a playlists category), as Material's sort does (browseHeaderAction: its
  // command changed, then refreshList(false)).
  function change(target, next) {
    reading(view.current, target, function (a) {
      if (!a) { throw new Error(tr('Empty')); }
      S.next = next;
      view.command = a.command ? a : a.mat ? view.buildCommand(a.mat) : listCmd(a);
      view.refreshList(false);
    });
  }
  // Material's read of a changed step is back: the step's record takes the change, its grid or list as its list is set
  // (browseHandleListResponse), and is drawn from the top as a step just opened.
  function changed(rec) {
    Object.assign(rec, rec.next, { next: null, reads: null, info: false, REL: null, ART: null });
    if (store.state.gridPerView) { view.grid.use = isSetToUseGrid(gridCommand(view), view.current); }
    DRAWN = null;
    view.$nextTick(function () { render(0); });
  }
  // A read a tap waits for, as Material's doTextClick makes one: its load (fetchingItem: other taps wait), dropped by Back
  // (nextReqId), then its answer acted on.
  function reading(item, read, then) {
    if (view.fetchingItem !== undefined) { return; }
    var my = view.nextReqId();
    FETCH = item;
    view.fetchingItem = item.id;
    read.then(function (a) {
      if (my !== view.reqId) { return; }
      view.fetchingItem = undefined;
      then(a);
    }).catch(function (e) { if (my === view.reqId) { view.fetchingItem = undefined; } failed(e); });
  }
  // The genre filter's dialog: Material's Synchronise dialog (sync-dialog.js: its template, its buttons, its closing) with
  // the genres in it. Only OK picks the ticked ones; Cancel, a tap outside or Esc leaves the page as it was.
  var GENRES = null;
  function openGenres(names) {
    if (!GENRES) {
      GENRES = new Vue({
        parent: view, store: store,
        template: `
<v-dialog v-model="show" v-if="show" persistent width="600" class="lms-dialog">
 <v-card v-clickoutside="outsideClick">
  <v-card-text class="sync-dialog">
   <v-container grid-list-md style="padding: 4px">
    <v-layout wrap>
     <v-flex xs12 class="dlgtitle">{{i18n('Genres')}}</v-flex>
     <v-flex xs12>
      <v-list class="sleep-list dialog-main-list">
       <v-list-tile @click="picked=[]">
        <v-list-tile-avatar :tile="true" class="lms-avatar"><v-icon>{{picked.length ? 'check_box_outline_blank' : 'check_box'}}</v-icon></v-list-tile-avatar>
        <v-list-tile-title class="sleep-item">{{i18n('All genres')}}</v-list-tile-title>
       </v-list-tile>
       <v-divider></v-divider>
       <template v-for="g in genres">
        <v-list-tile @click="toggle(g)">
         <v-list-tile-avatar :tile="true" class="lms-avatar"><v-icon>{{picked.includes(g) ? 'check_box' : 'check_box_outline_blank'}}</v-icon></v-list-tile-avatar>
         <v-list-tile-title class="sleep-item">{{g}}</v-list-tile-title>
        </v-list-tile>
        <v-divider></v-divider>
       </template>
      </v-list>
     </v-flex>
    </v-layout>
   </v-container>
  </v-card-text>
  <v-card-actions v-if="queryParams.altBtnLayout">
   <v-spacer></v-spacer>
   <v-btn flat @click.native="ok()">{{i18n('OK')}}</v-btn>
   <v-btn flat @click.native="close()">{{i18n('Cancel')}}</v-btn>
  </v-card-actions>
  <v-card-actions v-else>
   <v-spacer></v-spacer>
   <v-btn flat @click.native="close()">{{i18n('Cancel')}}</v-btn>
   <v-btn flat @click.native="ok()">{{i18n('OK')}}</v-btn>
  </v-card-actions>
 </v-card>
</v-dialog>`,
        data: { show: false, genres: [], picked: [] },
        methods: {
          i18n: tr,
          outsideClick: function () { setTimeout(this.close, 50); },
          close: function () { this.show = false; },
          toggle: function (g) { this.picked = this.picked.includes(g) ? this.picked.filter(function (x) { return x !== g; }) : this.picked.concat(g); },
          ok: function () { this.close(); pickGenres(this.genres.filter(function (g) { return GENRES.picked.includes(g); }).join('|')); }
        },
        watch: { show: function (val) { this.$store.commit('dialogOpen', { name: 'qobuzgenres', shown: val }); } }
      });
      GENRES.$mount();
      bus.$on('noPlayers', function () { GENRES.show = false; });
      bus.$on('closeDialog', function (dlg) { if (dlg === 'qobuzgenres') { GENRES.show = false; } });
    }
    GENRES.genres = names;
    GENRES.picked = S.genre ? S.genre.split('|') : [];
    GENRES.show = true;
  }
  // The genre button pointed at: every genre picked, one to a line, under it, in Material's tooltip (nowplaying-page.js: its time's)
  var TIP = null;
  function genreTip(on) {
    if (!TIP) {
      if (!on) { return; }
      TIP = new Vue({
        parent: view,
        template: '<v-tooltip bottom :position-x="x" :position-y="y" v-model="show"><div v-for="g in genres">{{g}}</div></v-tooltip>',
        data: { show: false, x: 0, y: 0, genres: [] }
      });
      TIP.$mount();
    }
    if (on) {
      var r = R.querySelector('.gpick').getBoundingClientRect();
      TIP.x = r.left + r.width / 2; TIP.y = r.bottom;
      TIP.genres = S.genre.split('|');
    }
    TIP.show = on;
  }
  function closeChooser() {
    if (!MENU.hidden) { MENU.hidden = true; menuShown(MENU.getAttribute('data-mode'), false); }
    R.querySelectorAll('.pick[aria-expanded="true"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  // The recent searches under the search field, one of Material's menus while they show.
  function recentShown(on) {
    R.querySelector('.qrecent').hidden = !on;
    menuShown('recent', on);
  }
  function closeMenus() {
    if (!R) { return; }
    closeChooser();
    recentShown(false);
    genreTip(false);
  }
  // The page's menus are Material's menus while they show (store.js menuVisible, as each of Material's own menus tells it,
  // under a name of its own): in its visibleMenus, so Material's own taps, Back and Home leave the step be while one shows
  // (browseClick, backBtnPressed, homeBtnPressed), as do the page's own (menuOpen); Esc and a
  // phone's back close it (main.js handleEsc: closeMenu); a tap outside closes it (outside).
  var MENUS = {};
  function menuShown(name, on) {
    if (!!MENUS[name] === on) { return; }
    MENUS[name] = on;
    store.commit('menuVisible', { name: 'qobuzbrowser-' + name, shown: on });
  }
  function menuOpen() { return store.state.visibleMenus.size > 0; }
  // Vuetify 1.5's v-menu (its click-outside, on Material's app element as the click starts): a click outside a menu
  // shown (the recent searches: outside the search field that holds them) closes it once the click is done, so the click
  // meets the menu still open; a click made by a script, or one with no pointer, is left alone (Vuetify's own rule).
  function outside(e) {
    if (!R || ('isTrusted' in e && !e.isTrusted) || ('pointerType' in e && !e.pointerType)) { return; }
    var path = e.composedPath(), rs = R.querySelector('.qrecent'), mode = !MENU.hidden && path.indexOf(MENU) < 0 ? MENU.getAttribute('data-mode') : null;
    var rec = !rs.hidden && path.indexOf(rs) < 0 && path.indexOf(qField().parentNode) < 0;
    if (mode) { setTimeout(function () { if (R && !MENU.hidden && MENU.getAttribute('data-mode') === mode) { closeChooser(); } }, 0); }
    if (rec) { setTimeout(function () { if (R && !R.querySelector('.qrecent').hidden) { recentShown(false); } }, 0); }
  }
  // Genres picked: the step on view changed to them: a list, to that list in them; Discover, read again.
  // The server keeps them too, for the Home shelves (Plugin.pm), also when they are this page's already: OK sets both.
  function pickGenres(g) {
    setLocalStorageVal('qobuzbrowser-genres', g);
    rpc(['qobuzbrowser', 'homegenres', 'genres:' + g]).catch(failed);
    if (g === S.genre) { return; }
    if (S.page === 'list') { change(listTarget(S.list, g), { genre: g, q: '' }); return; }
    change(Promise.resolve(TOPCMD), { genre: g });
  }
  function genreLabel() {
    return S.genre ? S.genre.split('|').join(', ') : tr('All genres');
  }
  // A sort picked: kept for this kind of list (Material's setAlbumSort), then the list drawn in it.
  function pickSort(i) {
    var k = sortKey(S.page === 'artist' ? relsNow() : S.list);
    S.sort = sortsNow()[i];
    if (k) { setLocalStorageVal(k, S.sort); }
    closeMenus();
    qChanged();
    scroller().scrollTop = 0;
  }
  // A playlists category picked: on a list, the list changed to that category's row; on Discover, its row anew.
  function pickPlaylists(i) {
    closeMenus();
    var c = CATS[i], my = S;
    if (!c) { return; }
    if (S.page === 'list') { change(Promise.resolve(c.addr || plAddr(S.genre)), { picked: c.name, q: '' }); return; }
    CAT = i;
    S.picked = c.name;
    var panel = R.querySelector('.qmain .panel[data-pl]');
    if (!panel) { return; }
    panel.querySelector('.cpick .pt').textContent = CATS[i].name;
    catPlaylists(rowMax()).then(function (pl) {
      if (my !== S || !R || CAT !== i) { return; }   // another step, or another category picked, meanwhile
      panel.outerHTML = plShelf(pl);
    }).catch(failed);
  }

  // The two fields in Material's toolbar, Qobuz's search and search within (their inputs): each shows while it is open.
  // To Material an open one is its own search within its list (its searchActive, 2).
  function qField() { return BAR.querySelector('.qsearch input'); }
  function wField() { return BAR.querySelector('.within input'); }
  function isOpen(f) { return !f.parentNode.hidden; }
  function openField(f, on) {
    f.parentNode.hidden = !on;
    BAR.classList.toggle('open', on);
    if (on) { view.searchActive = 2; f.focus(); return; }
    f.blur();
    if (view.searchActive === 2) { view.searchActive = 0; }
  }
  // Recent searches (the plugin's own list), under Qobuz's search while it is empty and focused.
  var RECENT = [];
  function showRecent() {
    var rec = R.querySelector('.qrecent');
    searchMenu().then(function (rs) {
      rs = RECENT = rs.filter(function (x) { return x.type !== 'search'; });
      if (!R || !rs.length || qField().value || document.activeElement !== qField()) { return; }
      rec.innerHTML = '<div class="rh">' + esc(tr('Recent searches')) + '</div>' + rs.map(function (x, i) {
        return '<div class="ri" data-recent="' + i + '">' + mi('history') + '<span class="t">' + esc(x.name) + '</span></div>';
      }).join('');
      recentShown(true);
    }).catch(function () { });
  }
  // Search within's field closed (the ⋮ in the active colour while it holds words).
  function closeWithin(force) {
    var w = wField();
    if (!isOpen(w) || (!force && document.activeElement === w)) { return; }
    openField(w, false);
    markMore();
    markClear();
  }
  // Material's search-within key: the page's search within where the step has one, else Qobuz's search; with Qobuz's search
  // open, that search (Material's: a search open is the one its key goes to)
  function openWithin() {
    var w = wField();
    if (!canSearch() || isOpen(qField())) { openSearch(true); return; }
    w.parentNode.querySelector('.clr').hidden = false;
    openField(w, true);
  }
  // Qobuz's search opened or closed: empty each time it opens, as Material's own field is (text-field.js mounted)
  function openSearch(on) {
    var q = qField();
    if (on && !isOpen(q)) { q.value = ''; }
    if (on) { openField(q, true); } else if (isOpen(q)) { openField(q, false); recentShown(false); }
  }
  // A typed search: Material's entry on the plugin's New search row (from the read made when the field was focused); when
  // that read is still on its way, it waits (reading). A recent search tapped is searched for by its words: its place in
  // Qobuz's list changes with every search, so Back to it would read another one.
  function search(term) {
    term = term.trim();
    if (!term) { return; }
    closeMenus();
    reading(view.current, OPEN.search || searchMenu(), function (rs) {
      var ns = rs.filter(function (r) { return r.type === 'search'; })[0];
      if (!ns || !ns.addr || !ns.addr.mat) { throw new Error('Qobuz: no new search'); }
      var item = Object.assign({}, ns.addr.mat);
      REC.set(item, stepRec({ page: 'search', search: term }));
      view.entry(item, term);
    });
  }

  // ------------------------------------------------------------------ the page's events
  function itemAt(el) { var r = el && REG[Number(el.getAttribute('data-r'))]; return r ? r.addr || r.credit : null; }
  function bind() {
    [R, BAR, MENU].forEach(function (e) { e.addEventListener('click', click); });
    var gp = R.querySelector('.gpick');
    if (!IS_MOBILE) {
      gp.addEventListener('mouseenter', function () { if (S.genre) { genreTip(true); } });
      ['mouseleave', 'click'].forEach(function (n) { gp.addEventListener(n, function () { genreTip(false); }); });
    }
    // Material's item menu on a right click (its contextMenu: off a mobile only), as on its own rows; else its ⋮
    R.addEventListener('contextmenu', function (e) {
      var t = e.target.closest('.gi[data-r], .trk[data-r], .rhd[data-r], .rtl[data-r]');
      if (!t) { return; }
      e.preventDefault();
      if (!IS_MOBILE) { itemMenu(itemAt(t), e); }
    });
    BAR.addEventListener('input', function (e) {
      if (e.target === wField()) { S.q = e.target.value; qChanged(); } else if (e.target.value) { recentShown(false); } else { showRecent(); }
    });
    BAR.addEventListener('focusin', function (e) { if (e.target === qField() && !e.target.value) { showRecent(); } });
    // (Esc in a field is Material's: its keyup, handleEsc, then its Back, which closes the field: searchActive above)
    BAR.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target === qField()) { e.preventDefault(); search(e.target.value); }
      if (e.key === 'Enter' && e.target === wField()) { closeWithin(true); }
    });
    // As the page scrolls (not a row of covers, sideways): its chooser closes, and Material does as for its own list (its
    // handleScroll: its item menu closes, its scroll bar shows on a phone or a tablet, as while the page is touched: msRegister)
    msRegister(view, body());
    body().addEventListener('scroll', function (e) { if (!e.target.matches('.scroller')) { closeChooser(); view.handleScroll(); } }, { passive: true, capture: true });
    // A swipe on a row of covers, or on any tile, changes no page and opens no queue, as on Material's own tiles
    R.addEventListener('touchend', function (e) { if (e.target.closest('.gi, .scroller')) { view.$root.touch = undefined; } });
  }
  // Each tap is Material's own (its click, itemAction or itemMenu, with their checks), or a step of Material's; the page's
  // own choosers and fields act at once, and leave the step be while a menu is open (menuOpen; the tap closes the menu: outside).
  function click(e) {
    var t = e.target;
    if (!t.closest('.within')) { closeWithin(); }
    if (!t.closest('.qsearch, .qrecent') && !qField().value) { openSearch(false); }
    // A tab: the step on view changed to it (the plugin's top menu, as Material reads it)
    var tab = t.closest('.qtab');
    if (tab) {
      var to = tab.getAttribute('data-tab');
      if (!menuOpen() && to !== S.page) { qField().value = ''; change(Promise.resolve(TOPCMD), { tab: to, page: to }); }
      return;
    }
    // A field's ✕: clears it and keeps the cursor in it (Material's clearable field); an empty field: closes it
    var clr = t.closest('.clr');
    if (clr && clr.closest('.within')) {
      e.preventDefault();
      if (!S.q) { closeWithin(true); return; }
      S.q = wField().value = '';
      qChanged();
      wField().focus();
      return;
    }
    if (clr) {
      var q = qField();
      if (!q.value) { openSearch(false); return; }
      q.value = '';
      if (document.activeElement === q) { showRecent(); } else { q.focus(); }
      return;
    }
    var rc = t.closest('[data-recent]');
    if (rc) {
      var x = RECENT[Number(rc.getAttribute('data-recent'))];
      if (x) {
        qField().value = x.name;
        search(x.name);
      }
      return;
    }
    var more = t.closest('.more[data-more]');
    if (more) {
      var l = MORE[Number(more.getAttribute('data-more'))];
      if (l.batch) { l = Object.assign({}, l); }   // (its own count of batches: MORE's may have been opened before)
      openList(listTarget(l), { page: 'list', list: l, sort: keptSort(l) || (S.page === 'artist' && S.sort === 'alpha' ? S.sort : ''), q: S.page === 'artist' ? S.q : '' }, e);
      return;
    }
    var tm = t.closest('.tmenu');
    if (tm) { e.stopPropagation(); itemMenu(itemAt(tm.closest('[data-r]')), e); return; }
    var ha = t.closest('[data-act]');
    if (ha) { act(itemAt(ha.closest('[data-r]')), ha.getAttribute('data-act'), e); return; }
    // The release view: its pills, its review, its links (Credits, the label, Qobuz's page, the booklet, an artist)
    var rp = t.closest('[data-rp]');
    if (rp) { if (!menuOpen()) { act(REL.it.addr, rp.getAttribute('data-rp'), e); } return; }
    if (t.closest('.rinfo-btn') || t.closest('[data-rclose]')) { if (!menuOpen()) { toggleInfo(); } return; }
    if (t.closest('.rcredits')) { tap(REL.a.info.cred, { page: 'credits', cred: { artists: REL.a.artists, tracks: REL.a.tracks } }, e); return; }
    if (t.closest('.rlabel')) {
      var name = REL.a.facts.label, of = qobuzId(REL.it);
      // (an album whose id is not known: the plugin's own label row, a list)
      if (!of) { openList(Promise.resolve(REL.a.labelAddr), { page: 'list', list: { type: 'lab', addr: REL.a.labelAddr, kind: 'album', title: name, icon: 'album' }, sort: keptSort(LAB_RELS), q: '' }, e); return; }
      var at1 = { tag: 'qobuzbrowser', id: '0-labelpage-' + of };
      openList(Promise.resolve(at1), { page: 'artist', art: { it: { kind: 'round', title: name, addr: at1 } }, sort: keptSort(LAB_RELS) }, e);
      return;
    }
    if (t.closest('.rqobuz')) { view.click({ id: 'qobuzbrowser:web', weblink: qobuzAlbum(REL.it), title: REL.it.title }, 0, e); return; }
    if (t.closest('.rbook') && REL.a.info.book) { tap(REL.a.info.book, null, e); return; }
    if (t.closest('.rbook')) { if (!tapWaits()) { openGoodies(t.closest('.rbook')); } return; }
    if (t.closest('[data-lmore]')) { if (!menuOpen()) { labNext(); labFoot(); } return; }
    var all = t.closest('.rmore');
    if (all) { if (!menuOpen()) { showAll(all.getAttribute('data-all')); } return; }
    var cp = t.closest('.rwho[data-composer]');
    if (cp) {
      var by = REL.composers[Number(cp.getAttribute('data-composer'))];
      openList(Promise.resolve(by.addr), { page: 'artist', art: { it: { kind: 'round', title: by.name, addr: by.addr } }, sort: keptSort(ART_RELS) }, e);
      return;
    }
    var rl = t.closest('.rwho[data-artist]');
    if (rl) {
      var who = REL.a.artists[Number(rl.getAttribute('data-artist'))];
      if (who && who.addr) { openArtist({ kind: 'round', title: who.name, addr: who.addr, big: who.big }, e); }
      return;
    }
    // A tile or a list row: an album opens the release view, an artist the artist view, a person their artist; a
    // playlist Material's own page; a track Material's menu, a second tap its play; a disc or work heading its menu
    // (browseClick, item.header).
    var at0 = t.closest('.qmain .gi[data-r], .qmain .trk[data-r], .qmain .rhd[data-r]');
    if (at0) {
      var ai = REG[Number(at0.getAttribute('data-r'))];
      if (!ai) { return; }
      if (at0.classList.contains('rhd')) { if (!tapWaits()) { itemMenu(ai.addr, e); } return; }
      // Material's grid tile (browse-page.js): a tap on its title under a picture opens its item menu; on its subtitle,
      // its clickSubtitle: on a touch screen without its "touch links" setting, the item menu (the tile is in a grid);
      // else the tile's own tap, as a Credits tile's always is: Material has no grid there (its links to an artist
      // or a year are its library albums'; Qobuz's rows have none)
      if (at0.classList.contains('gi') && ((t.closest('.git') && ai.image) || (t.closest('.gis') && IS_MOBILE && !lmsOptions.touchLinks && !ai.credit))) {
        itemMenu(itemAt(at0), e);
        return;
      }
      if (ai.credit) { if (!tapWaits()) { openCredit(ai, e); } } else if (ai.kind === 'album') { openRelease(ai, sectionOf(at0), e); } else if (ai.kind === 'round') { openArtist(ai, e); } else { tap(ai.addr, null, e); }
      return;
    }
    var pk = t.closest('.pick');
    if (pk) { if (!menuOpen()) { openMenu(pk); } return; }
    var mit = t.closest('.mitem');
    if (mit) {
      var mode = MENU.getAttribute('data-mode'), mix = Number(mit.getAttribute('data-i'));
      if (mode === 'x') { pickMore(mix); } else if (mode === 's') { pickSort(mix); } else if (mode === 'b') { closeMenus(); if (GOODIES[mix]) { openWebLink(GOODIES[mix]); } } else { pickPlaylists(mix); }
    }
  }

  // ------------------------------------------------------------------ drawing a step
  var seq = 0;   // a redraw of the step on view (a genre, a tab, a resize): the latest one draws (as Material's nextReqId)
  // A step drawn as Material moves between its pages: what is on view stays (the item tapped on Material's grey card) while
  // Material reads the next step; then the step is shown at once, the page's own reads for it under its loading line.
  function render(scrollTo) {
    if (!R) { return; }
    var my = ++seq, page = S.page, main = R.querySelector('.qmain');
    layout(true);
    R.removeAttribute('data-ready');
    closeMenus();
    if (page !== 'list') { CUR = null; }
    infoAt = null;
    // a step Material has just shown: shown at once, its rows as they come in (the step before is gone, as Material's list);
    // the step on view drawn again (its width changed): what is on view stays, and works, until its rows are in
    if (DRAWN !== S || !main.firstChild || main.querySelector(':scope > .loading')) {
      REG = [];
      MORE = [];
      LAZY = [];
      if (seen) { seen.disconnect(); }
      frame(page);
      main.innerHTML = loading();
    }
    DRAWN = S;
    var draw = { discover: discover, mystuff: mystuff, list: listPage, search: searchPage, release: release, artist: artistPage, credits: creditsPage }[page];
    (S.own && !S.raw ? Promise.reject(new Error(tr('Empty'))) : draw()).then(function (html) {
      if (my !== seq || !R) { return; }
      frame(page);
      main.innerHTML = html;
      sizeRel();
      if (document.fonts) { document.fonts.ready.then(function () { if (my === seq) { sizeRel(); } }); }
      scroller().scrollTop = scrollTo || 0;
      settle();
      if (page === 'artist' && S.q) { artFilter(scrollTo); }
      R.setAttribute('data-ready', '1');
    }).catch(function (e) {
      if (my !== seq || !R) { return; }
      frame(page);
      main.innerHTML = failHtml(e);
      R.setAttribute('data-ready', '1');
    });
  }
  // What stands round a step's rows: the logo, the genre filter (Discover and its lists) and the tabs, or none of them (a list,
  // an album, an artist, a search, Credits); the fields closed; Material's toolbar.
  function frame(page) {
    R.classList.toggle('relview', page === 'release' || page === 'artist');
    R.classList.toggle('sub', page !== 'discover' && page !== 'mystuff');
    R.querySelector('.qfilter').hidden = !(page === 'discover' || (page === 'list' && (S.list.type === 'sec' || S.list.type === 'pl')));
    R.querySelector('.gpick .pt').textContent = genreLabel();
    R.querySelectorAll('.qtab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === S.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    wField().value = S.q;
    openField(qField(), false);
    openField(wField(), false);
    bar();
    markMore();
  }
  // New content put in a part of the page, its rows watched (settle).
  function fill(el, html) {
    el.innerHTML = html;
    settle();
  }
  function settle() {
    R.querySelectorAll('.qmain .panel.lazy:not([data-w])').forEach(function (p) {
      seen = seen || new IntersectionObserver(lazyIn);
      p.setAttribute('data-w', '1');
      seen.observe(p);
    });
    labFoot();
  }

  // Material's browse view is mounted before this file runs (it loads after main.js); a phone's may come a moment later.
  var tries = 0;
  (function start() {
    try { if (hook()) { return; } } catch (e) { return; }
    if (++tries < 50) { setTimeout(start, 200); }
  })();
})();
