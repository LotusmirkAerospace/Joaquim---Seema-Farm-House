/* Lotusmirk left location menu - self-contained drop-in for a 3DVista web export.
 * Add to index.htm (see APPLY.md):
 *   <link rel="stylesheet" href="lm-left-menu.css"> in <head>
 *   <script src="lm-left-menu.js" defer></script> before </body>
 * It reads the scenes from the running player (window.tour), so it does NOT touch
 * script.js / script_general.js / script_mobile.js. Scenes are found by panorama id first,
 * then by label pattern. Scenes it does not know are appended at the end under their own label.
 */
(function () {
  'use strict';
  // Edit this list to rename / reorder. id = 3DVista panorama id, match = label fallback (case-insensitive).
  var LOCATIONS = [
    { id: 'panorama_0A443868_06FE_9A4A_4185_3F2F27BEED19', name: 'Aerial View (100 m)',      match: /aerial view\s*100|center view/i },
    { id: 'panorama_0A39F0B6_06FE_8AC6_4191_4E4676C359BC', name: 'Near the Entry Gate',      match: /entry gate/i },
    { id: 'panorama_0A44C97F_06FE_BA46_4175_1BFEB80708DD', name: 'North Boundary',           match: /^north side|boundary point 1$/i },
    { id: 'panorama_0A44122F_06FE_89C5_4194_0FB2D6908A7D', name: 'North-East Corner',        match: /north[- ]?east corner|^corner 1$/i },
    { id: 'panorama_0A44DAD1_06FE_9E5A_4184_CECF73FCC4E1', name: 'East Boundary',            match: /^east side|boundary point 2$/i },
    { id: 'panorama_0A446371_06FE_8E5A_4170_3A3D05163E70', name: 'South-East Corner',        match: /south[- ]?east corner|^corner 2$/i },
    { id: 'panorama_0A449C12_06FE_79DE_4175_F1E10DAA3ED9', name: 'South-East Boundary',      match: /south[- ]?east side|boundary point 3$/i },
    { id: 'panorama_0A479479_06FD_8A4A_418E_AFFFAC3E868E', name: 'South Boundary',           match: /^south side|boundary point 4$/i },
    { id: 'panorama_0A478D38_06FD_9BCB_4193_EBC677E9DCDA', name: 'South-West Boundary',      match: /south[- ]?west side|^corner 3/i },
    { id: 'panorama_0A47A5BF_06FD_8AC6_4197_5B83C4E73BBF', name: 'West Boundary (South)',    match: /west side south|boundary point 5$/i },
    { id: 'panorama_0A479E40_06FD_B9BB_4171_E8B1F3EA52C8', name: 'West Boundary (Middle)',   match: /^west side\s*\d|boundary point 6$/i },
    { id: 'panorama_0A478695_06FD_96DA_4181_DBD10A5DFC6D', name: 'North-West Corner',        match: /north[- ]?west corner|^corner 4$/i },
    { id: 'panorama_0BD65C1B_0705_B9CE_4192_C0AD5B742703', name: 'Gat 110 North',            match: /gat 110 north/i },
    { id: 'panorama_0BD62437_0705_89C6_4191_F29104B86E42', name: 'Gat 110 South',            match: /gat 110 south/i },
    { id: 'panorama_0A9F5D00_06FE_7BBB_4198_E259650C7B68', name: '99-Year Lease Land',       match: /99 year lease|adivasi/i },
    { id: 'panorama_08B5401A_06FE_89CE_418C_5C4740BDFCC2', name: 'Aerial View \u2013 Whole Land', match: /aerial view\s*285|highest/i }
  ];
  var TITLE = 'Locations';
  var T = null, playlist = null, entries = [], buttons = [], menu = null, toggle = null, built = false;

  function tourObj() { try { return window.tour && window.tour.player ? window.tour : null; } catch (e) { return null; } }
  function g(o, k) { try { return o.get(k); } catch (e) { return undefined; } }

  // The main playlist = the PlayList that holds the most panorama items.
  function findPlaylist(player) {
    var best = null, bestN = 0;
    (player.getByClassName('PlayList') || []).forEach(function (pl) {
      var items = g(pl, 'items') || [], n = 0;
      items.forEach(function (it) { var m = g(it, 'media'); if (m && g(m, 'class') === 'Panorama') n++; });
      if (n > bestN) { best = pl; bestN = n; }
    });
    return best;
  }

  function collect() {
    var items = g(playlist, 'items') || [];
    var scenes = items.map(function (it, idx) {
      var m = g(it, 'media');
      return m ? { idx: idx, id: g(m, 'id'), label: String(g(m, 'label') || '').trim(), cls: g(m, 'class') } : null;
    }).filter(function (s) { return s && s.cls === 'Panorama'; });
    var used = {}, out = [];
    LOCATIONS.forEach(function (loc) {
      var s = scenes.filter(function (x) { return !used[x.idx] && x.id === loc.id; })[0] ||
              scenes.filter(function (x) { return !used[x.idx] && loc.match && loc.match.test(x.label); })[0];
      if (s) { used[s.idx] = 1; out.push({ idx: s.idx, name: loc.name }); }
    });
    scenes.forEach(function (s) { if (!used[s.idx]) out.push({ idx: s.idx, name: s.label || ('Scene ' + (s.idx + 1)) }); });
    return out;
  }

  function currentIndex() { var i = g(playlist, 'selectedIndex'); return typeof i === 'number' ? i : -1; }
  function refresh() {
    var cur = currentIndex();
    buttons.forEach(function (b) {
      var on = Number(b.getAttribute('data-idx')) === cur;
      b.classList.toggle('lm-active', on);
      if (on) { b.setAttribute('aria-current', 'true'); } else { b.removeAttribute('aria-current'); }
    });
    var act = menu && menu.querySelector('.lm-active');
    if (act && act.scrollIntoView) {
      var list = menu.querySelector('.lm-list'), top = act.offsetTop - list.offsetTop;
      if (top < list.scrollTop || top + act.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, top - 40);
    }
  }

  function go(idx) {
    try { playlist.set('selectedIndex', idx); }
    catch (e) { try { T.setMediaByIndex(idx); } catch (e2) { if (window.console) console.warn('lm-left-menu: cannot switch scene', e2); } }
    if (window.matchMedia && window.matchMedia('(max-width: 760px), (max-height: 500px)').matches) setOpen(false);
    refresh();
  }
  function setOpen(o) { menu.classList.toggle('lm-open', !!o); toggle.setAttribute('aria-expanded', o ? 'true' : 'false'); }

  function build() {
    if (built) return; built = true;
    entries = collect();
    if (!entries.length) return;
    menu = document.createElement('nav'); menu.id = 'lm-menu'; menu.setAttribute('aria-label', TITLE);
    var head = document.createElement('div'); head.className = 'lm-head';
    var h = document.createElement('span'); h.textContent = TITLE; head.appendChild(h);
    var x = document.createElement('button'); x.className = 'lm-close'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '&times;';
    x.addEventListener('click', function () { setOpen(false); }); head.appendChild(x);
    var ul = document.createElement('ul'); ul.className = 'lm-list';
    entries.forEach(function (e, n) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'lm-item'; b.setAttribute('data-idx', e.idx);
      b.innerHTML = '<span class="lm-num"></span><span class="lm-name"></span>';
      b.querySelector('.lm-num').textContent = n + 1; b.querySelector('.lm-name').textContent = e.name;
      b.addEventListener('click', function () { go(e.idx); });
      li.appendChild(b); ul.appendChild(li); buttons.push(b);
    });
    menu.appendChild(head); menu.appendChild(ul);
    toggle = document.createElement('button'); toggle.id = 'lm-toggle'; toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'lm-menu'); toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span class="lm-burger">&#9776;</span>' + TITLE;
    toggle.addEventListener('click', function () { setOpen(!menu.classList.contains('lm-open')); });
    // keep pointer events on the menu from reaching the panorama viewer
    ['mousedown', 'touchstart', 'pointerdown', 'wheel'].forEach(function (ev) {
      [menu, toggle].forEach(function (el) { el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
    });
    document.body.appendChild(menu); document.body.appendChild(toggle);
    try { playlist.bind('change', refresh); } catch (e) {}
    setInterval(refresh, 600); // safety net for exports where the playlist event differs
    refresh();
    window.LMLeftMenu = { entries: entries, go: go, refresh: refresh };
  }

  var tries = 0;
  (function wait() {
    T = tourObj();
    if (T) { try { playlist = findPlaylist(T.player); } catch (e) { playlist = null; } }
    if (T && playlist && (g(playlist, 'items') || []).length) { build(); return; }
    if (++tries < 240) setTimeout(wait, 250); // give up after about 60 s
    else if (window.console) console.warn('lm-left-menu: tour player not found, menu not shown');
  })();
})();
