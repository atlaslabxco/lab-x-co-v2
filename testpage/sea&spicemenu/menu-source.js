/* ============================================================================
   Sea & Spice — MENU SOURCE (the ArmLoop link)
   ----------------------------------------------------------------------------
   This is the ONLY place the app gets its menu from. app.html never touches
   menu-data.js directly — it calls MenuSource.load(), which returns a Promise.

   Static:  menu-data.js (curated snapshot)          -> app
   Live:    ArmLoop POS API -> mapPlu() -> overlay() -> app

   HOW THE LIVE LINK WORKS — THE POS IS THE MASTER MENU
       POS decides   ->  which dishes exist, names, category, price, half price,
                         availability, set-menu choices, pot options
       We supply     ->  photos, descriptions, 热销 tags, page design, and the
                         step-by-step screens for pots and sets

   Add, rename, reprice or remove a dish on the POS and the site follows on its
   next menu load. A dish we have no photo for uses the POS photo. Dishes listed
   in HIDE_PLU are never shown. A NEW pot or set still needs a change here,
   because each has its own ordering steps.

   menu-data.js is the built-in copy used before the link is on, or if the POS
   cannot be reached (orders are refused then).

   CONTRACT — MenuSource.load() resolves to:
     { currency, table, potFee, condiment{cn,en,price,plu}, fish[], broths[],
       addons[], addonCats[], packages[] }
   Item shape: { id, cn, en, price, img, plu, avail?, cat?, hot?, desc?, note?,
                 tag?, half?, halfPrice? }
     cn = Chinese name   en = English name   plu = ArmLoop pluId
     halfPrice = POS half-portion price; when absent the app falls back to its
                 own 60% rule, which POS does NOT agree with — see §半份 below.
   ============================================================================ */

(function () {
  'use strict';

  /* ==========================================================================
     ★ 对接设定 POS CONNECTION SETTINGS — the only block that needs editing ★
     ========================================================================== */

  // false -> built-in menu only, orders are NOT sent (demo mode)
  // true  -> live POS menu/prices/availability, and orders are sent to POS
  var USE_ARMLOOP = false;

  // Which POS shop to talk to.
  var ENV = 'production';   // 'production' | 'sandbox'

  var SHOPS = {
    // Real Sea & Spice shop — the DINE-IN ordering point ("Tablet Ordering#2"),
    // read 2026-12-07 from ArmLoop's own table-ordering page
    // (order.armpos.com.au/self/6107722732739028, the link in the table sheet).
    // The earlier values (spot …739039 / T003) were the ONLINE ordering point.
    // ArmLoop to confirm.
    production: {
      // '' = same origin. The browser calls  https://www.sea-spice-hotpot.com/api/open/v1/...
      // and the server forwards  /api/open/v1/*  ->  <ArmLoop API>/api/open/v1/*
      // adding the X-API-KEY header. The key never appears in these files.
      baseUrl:    '',
      shopId:     '872ea4c06108b147ae0bc5c020c5c364',
      spotId:     '6107722732739028',
      siteId:     '872ea4c06108b147ae0bc5c020c5c364',   // their page reports siteId = shop key
      terminalId: 'T002',
      ordScan:    4000,
      ordLot:     null,         // optional for the open/closed check (739 in their config)
      imageServer: 'https://img1.cieltek.com/739',   // POS dish photos: <imageServer>/PIC/0301.jpg
    },
    // ArmLoop test shop. Orders here are always marked DO NOT PREPARE.
    // Calling it straight from a browser fails (needs the key + duplicate
    // Access-Control-Allow-Origin header), so it is for server-side/Node tests.
    sandbox: {
      baseUrl:    'https://proxy0.aclas.com.au/CTCOMM',
      shopId:     '70bbab81bdfe62831ea6b4f266ecfc18',
      spotId:     '62975427000220323116',
      siteId:     '1',
      terminalId: 'T001',
      ordScan:    -999,
      ordLot:     null,
    },
  };

  // Table name the customer sees (floor plan / sticker) -> POS table number (tabNo).
  // From the restaurant's table sheet "sea&spicetable order编号.xlsx" (2026-12-07).
  // They are NOT the same: the table called "15" is POS table 02.
  var TABLE_MAP = {
    '20': '01', '15': '02', '14': '03', '13': '04', '12': '05', '11': '06', '19': '07',
    '21': '08', '1': '09',  '2': '10',  '3': '11',  '16': '12', '10': '13', '18': '14',
    '4': '15',  '5': '16',  '6': '17',  '7': '18',  '8': '19',  '17': '20', '9': '21',
    '16A': '23',
    // POS table 22 is "Spare" (not a seating table) — used as the test table
    // until ArmLoop names another one.
    'TEST': '22',
  };
  // POS's own name for a table where it differs from what the customer types.
  var TABLE_POS_NAME = { '20': '20-包1', '21': '21-包2', 'TEST': 'Spare' };

  /* ======================================================================== */

  // On the POS but not for customers to order online (staff add these).
  var HIDE_PLU = [
    '0901', '0902',   // 打包盒 takeaway boxes
    '0606', '0607',   // 开瓶费 corkage
  ];

  // Lets a tester override any of the above without editing the file:
  //   <script>window.SEASPICE_POS = { USE_ARMLOOP:true, ENV:'sandbox' }</script>
  // placed before menu-source.js.
  var OVR = (typeof window !== 'undefined' && window.SEASPICE_POS) || {};
  if (typeof OVR.USE_ARMLOOP === 'boolean') USE_ARMLOOP = OVR.USE_ARMLOOP;
  if (OVR.ENV) ENV = OVR.ENV;
  // Test switch for the live site: open any page with ?pos=1 and the POS link is
  // on for THAT browser tab only (kept until the tab closes; ?pos=0 turns it off).
  // Everyone else keeps the built-in menu. Lets the forwarding be tested on the
  // real domain before USE_ARMLOOP is flipped for all customers.
  var POS_TEST = false;
  try {
    var q = /[?&]pos=([01])\b/.exec(location.search);
    if (q) { q[1] === '1' ? sessionStorage.setItem('seaspice_pos', '1') : sessionStorage.removeItem('seaspice_pos'); }
    if (!USE_ARMLOOP && sessionStorage.getItem('seaspice_pos') === '1') { USE_ARMLOOP = true; POS_TEST = true; }
  } catch (e) { /* no location / storage (Node tests, private mode) */ }
  var SHOP = Object.assign({}, SHOPS[ENV] || SHOPS.production, OVR.SHOP || {});
  if (OVR.TABLE_MAP) TABLE_MAP = OVR.TABLE_MAP;
  if (ENV === 'sandbox' && !OVR.TABLE_MAP) { TABLE_MAP = {}; TABLE_POS_NAME = {}; }   // the test shop has its own tables

  // --- ArmLoop connection ---------------------------------------------------
  var ARMLOOP = {
    baseUrl:     SHOP.baseUrl,
    // The X-API-KEY is NEVER hard-coded here — this file is served to browsers
    // and View Source would leak it. For local/Node testing only it can be
    // injected as window.ARMLOOP_KEY; in production the server-side forward
    // adds the header and no key exists in the browser at all.
    apiKey:      '',
    menuGroupNo: '',   // server returns the full menu when this is empty (verified)
    imageServer: SHOP.imageServer || '',   // imageUrl values are relative ("/PIC/0116.jpg")
    lang:        'cn', // 'en' | 'cn' | 'tw'
    showType:    2,    // 0-all 1-kiosk 2-self-ordering 3-cashier 4-online
  };

  // Live category ids, read off the server 2026-09-05. Kept for reference and
  // used by followPos(); the overlay path matches on pluId and doesn't need them.
  var CAT = {
    condiment: '09',   // 调料/位          -> 0105 $3.50
    packages:  'A',    // 套餐             -> A01..A04, all subMenu:1
    pkgParts:  'A9',   // 套餐内容          -> $0 option items, submenu use only
    broths:    '01',   // 香海鱼火锅(先选锅底后选鱼）
    fish:      '10',   // 加鱼
    meat:      '03',   // 荤菜
    veg:       '04',   // 素菜
    snacks:    '05',   // 小吃
    drinks:    '07',   // 饮料
    alcohol:   '06',   // 酒
    other:     '11',   // 其他             -> 1101 菌菇, 1102 番茄
    fishInfo:  '998',  // 鱼种介绍          -> display duplicates of cat 10
  };

  var RAW = {};                      // pluId -> full POS object, from the last live fetch
  var STORE_KEY = 'seaspice_menu';   // admin overlay written by menu-admin.html
  var AVAIL_KEY = 'seaspice_avail';  // last-known availability, per §5 of the plan
  var AVAIL_MAX_AGE = 15 * 60 * 1000;   // beyond this, stop trusting the cache

  /* --------------------------------------------------------------------------
     AVAILABILITY CACHE
     The snapshot has everything available, so falling back to it on a network
     blip would put sold-out items back on sale. Remember what POS last told us
     and keep using that instead. Fail open while browsing, closed at checkout.
     -------------------------------------------------------------------------- */
  function eachItem(menu, fn) {
    ['fish', 'pots', 'addons', 'packages'].forEach(function (k) {
      if (Array.isArray(menu[k])) menu[k].forEach(fn);
    });
    if (menu.condiment) fn(menu.condiment);
  }

  function saveAvail(menu) {
    try {
      var a = {};
      eachItem(menu, function (it) { if (it.plu) a[String(it.plu)] = it.avail === false ? 0 : 1; });
      localStorage.setItem(AVAIL_KEY, JSON.stringify({ t: Date.now(), a: a }));
    } catch (e) { /* private mode / quota — the app still works, just without memory */ }
  }

  function readAvail() {
    try {
      var c = JSON.parse(localStorage.getItem(AVAIL_KEY));
      if (c && c.a && typeof c.t === 'number') return c;
    } catch (e) { /* corrupt -> treat as absent */ }
    return null;
  }

  // Used when the live fetch fails. Never widens availability — it can only take
  // items off sale, so a stale cache cannot resurrect something POS retired.
  function applyCachedAvail(menu) {
    var c = readAvail();
    if (!c) {
      eachItem(menu, function (it) { if (!it.plu) it.avail = false; });
      menu._availAge = null; menu._availStale = true; return menu;
    }
    eachItem(menu, function (it) {
      // No pluId means POS cannot receive it — unorderable regardless of cache.
      if (!it.plu) { it.avail = false; return; }
      if (c.a[String(it.plu)] === 0) it.avail = false;
    });
    menu._availAge = Date.now() - c.t;
    menu._availStale = menu._availAge > AVAIL_MAX_AGE;
    return menu;
  }

  /* ==========================================================================
     STATIC SOURCE (curated) — the localStorage overlay from menu-admin.html
     wins over menu-data.js so edits made in the editor show up live.
     ========================================================================== */
  function resolveSync() {
    try {
      var o = JSON.parse(localStorage.getItem(STORE_KEY));
      // an overlay saved before pots existed would break ordering -> ignore it
      if (o && o.addons && o.addonCats && o.packages && o.pots) return o;
    } catch (e) { /* corrupt overlay -> fall through to the deployed snapshot */ }
    return window.SEASPICE;
  }

  /* ==========================================================================
     NAME MATCHING
     ArmLoop's export mixes CJK radical/compatibility glyphs into product names
     (⻥ for 鱼, ⽜ for 牛, ⼈ for 人 …) and writes "超值4人套餐" where the app says
     "超值四人套餐". Fold both sides before comparing or nothing matches.
     ========================================================================== */
  var FOLD = { '⻥':'鱼','⽜':'牛','⾁':'肉','⼈':'人','⾖':'豆','⽩':'白','⼤':'大',
               '⾦':'金','⼟':'土','⽟':'玉','⽺':'羊','⼿':'手','⼴':'广','⾎':'血',
               '⽶':'米','⽅':'方','⻘':'青','⽣':'生','⽔':'水','⽕':'火','⼩':'小',
               '⽪':'皮','⾹':'香','⼲':'干','⻄':'西','⾯':'面','⻓':'长','⻔':'门',
               '⻛':'风','⻋':'车','⻉':'贝','⻅':'见','⼦':'子' };
  var DIGIT = { '一':'1','二':'2','两':'2','三':'3','四':'4','五':'5','六':'6',
                '七':'7','八':'8','九':'9','十':'10' };

  function norm(s) {
    return String(s || '').normalize('NFKC').toLowerCase()   // folds look-alike glyphs, e.g. ⼘ -> 卜
      .replace(/[⺀-⿟︰-﹏]/g, function (c) { return FOLD[c] || c; })
      .split('').map(function (c) { return DIGIT[c] || c; }).join('')
      .replace(/[\s（）()·・,，.。\/\-—]/g, '')
      .replace(/330ml|每份|一份/g, '');
  }

  /* ==========================================================================
     ARMLOOP MAPPING — their Plu object -> our item shape.
     pluName1 is the primary/default-language name, pluName2 the secondary.
     ========================================================================== */
  function mapPlu(p) {
    return {
      id:    p.pluId,
      plu:   p.pluId,
      en:    p.pluName1 || '',
      cn:    p.pluName2 || '',
      desc:  p.description || '',
      price: pickPrice(p),
      halfPrice: halfOf(p),
      img:   p.imageUrl && ARMLOOP.imageServer ? ARMLOOP.imageServer + p.imageUrl : '',
      avail: p.available !== 0,
      cat:   p.catName || '',
      hot:   p.popular === 1 || undefined,
      tag:   p.featured === 1 ? '店长推荐' : (p.special === 1 ? '特价' : ''),
      // carried through so the order builder can honour ArmLoop's rules:
      _multiPrice: p.multiPrice,   // 1 -> priceList carries the real prices
      _priceList:  p.priceList,    // only entries with price!=0 or subName!='' are real
      _subMenu:    p.subMenu,      // 1 -> /shop/plu/submenu/v1 for option groups
      _spicy:      p.spicy,
      _raw:        p,              // full POS object — the order builder sends this back
    };
  }

  // Base price. multiPrice items keep their real prices in priceList; entry 0
  // is the full portion. Never recalculated client-side.
  function pickPrice(p) {
    if (p.multiPrice === 1 && Array.isArray(p.priceList)) {
      var real = p.priceList.filter(function (x) {
        return x.price !== 0 || (x.subName && x.subName !== '');
      });
      if (real.length) return real[0].price;
    }
    return p.price;
  }

  // 半份 — POS carries the half price as the priceList entry whose subName is
  // "半份（Half）". It is NOT 60% of the full price: POS says 秘制鱼丸 half is
  // $9.50 where the app's rule computes $11.28. Where POS gives us a number we
  // use it; where it doesn't, the app falls back to its own rule and the price
  // is unverified (28 vegetable items are in that state — see the sync report).
  function halfOf(p) {
    if (!Array.isArray(p.priceList)) return undefined;
    var h = p.priceList.find(function (x) { return x.subName && /半份|half/i.test(x.subName); });
    return h ? h.price : undefined;
  }

  /* ========================================================================== */
  // Whole JSON response. Some endpoints answer in `map` (openClose, payOrder),
  // others in `data`, so callers that need `map` use this directly.
  // extra: optional headers, e.g. { Authorization: <member userId> } after member login
  function call(path, body, extra) {
    var headers = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
    var key = ARMLOOP.apiKey || (typeof window !== 'undefined' && window.ARMLOOP_KEY);
    if (key) headers['X-API-KEY'] = key;   // omitted when a server-side proxy adds it
    return fetch(ARMLOOP.baseUrl + path, {
      method: 'POST', headers: headers, body: JSON.stringify(body),
    }).then(function (r) {
      return r.text().then(function (txt) {
        try { return JSON.parse(txt); }
        catch (e) { throw new Error('ArmLoop ' + path + ': HTTP ' + r.status + ', not JSON'); }
      });
    });
  }

  function api(path, body) {
    return call(path, body).then(function (j) {
      // NOTE: ArmLoop reports success in `code`, not reliably in the HTTP status.
      if (!j || j.code !== 200) throw new Error('ArmLoop ' + path + ': ' + (j && (j.message || j.code)));
      return j.data;
    });
  }

  // Menu = categories, then the items of each category.
  function fetchArmLoop() {
    return api('/api/open/v1/shop/categories', {
      lang: ARMLOOP.lang, menuGroupNo: ARMLOOP.menuGroupNo,
      showType: ARMLOOP.showType, catType: 3,
    }).then(function (cats) {
      return Promise.all(cats.map(function (c) {
        return api('/api/open/v1/shop/category/plus', {
          // The docs say pageSize -1 means "no paging", but -1 makes the server
          // return code:null with no data. 10000 works. Verified 2026-08-20.
          catId: c.catId, lang: ARMLOOP.lang, page: 1, pageSize: 10000,
          pluType: 0, showType: ARMLOOP.showType,
          virtualCategory: c.beingVirtual === 1 ? 1 : 0,
        }).then(function (d) {
          (d.dataList || []).forEach(function (p) { RAW[String(p.pluId)] = p; });
          return { cat: c, items: (d.dataList || []).map(mapPlu) };
        });
      }));
    });
  }

  // Option groups for a subMenu:1 item (the four set packages).
  // Group shape: { pluId, pluName1, single, must, min, max, attrs[] }
  //   single 1 = pick one · must 1 = required · min/max = how many
  // A01 has 9 groups, A02 6, A03/A04 1. attrs are ordinary PLUs, so the order
  // builder can reference their pluIds directly.
  // showType 0, as ArmLoop's own dine-in page asks: at showType 2 the pots' spice
  // and fish-placement groups are left out.
  function fetchSubmenu(pluId) {
    return api('/api/open/v1/shop/plu/submenu/v1',
      { pluId: pluId, lang: ARMLOOP.lang, showType: 0 })
      .then(function (groups) { return groups || []; });
  }

  /* ==========================================================================
     OVERLAY — live POS data laid over the curated snapshot.
     Money fields come from ArmLoop; everything else stays as curated.
     ========================================================================== */
  function overlay(snapshot, groups) {
    var menu = JSON.parse(JSON.stringify(snapshot));   // never mutate the source
    var byPlu = {}, byName = {};
    groups.forEach(function (g) {
      g.items.forEach(function (it) {
        byPlu[String(it.plu)] = it;
        [it.cn, it.en].forEach(function (n) {
          if (n) (byName[norm(n)] = byName[norm(n)] || []).push(it);
        });
      });
    });

    var report = { priced: 0, linked: 0, missing: [], noHalf: [] };

    function bind(item) {
      var live = item.plu ? byPlu[String(item.plu)] : null;
      if (!live) {                                   // no pluId yet — match by name
        var hit = byName[norm(item.cn)] || byName[norm(item.en)];
        if (hit && hit.length) { live = hit[0]; item.plu = live.plu; report.linked++; }
      }
      // An item POS removed from this channel simply does not come back in the
      // feed. "Absent" therefore means UNAVAILABLE — not "leave unchanged".
      // 18 items are channel-hidden today; without this they would stay on sale.
      if (!live) { report.missing.push(item.cn || item.en); item.avail = false; item._absent = true; return item; }

      if (typeof live.price === 'number') { item.price = live.price; report.priced++; }
      if (typeof live.halfPrice === 'number') item.halfPrice = live.halfPrice;
      else if (item.half) report.noHalf.push(item.cn || item.en);
      if (live.avail === false) item.avail = false;
      item._multiPrice = live._multiPrice;
      item._priceList  = live._priceList;
      item._subMenu    = live._subMenu;
      item._raw        = live._raw;
      return item;
    }

    // broths are not POS items: they are only the flavours shown inside 三鲜锅
    // dishes (addons) are not bound here: followPos() builds that list from the POS
    ['fish', 'pots', 'packages'].forEach(function (k) {
      if (Array.isArray(menu[k])) menu[k] = menu[k].map(bind);
    });
    if (menu.condiment) bind(menu.condiment);

    menu._live = report;
    return menu;
  }

  // Attach live option groups to the four set packages so the wizard can read
  // ArmLoop's own single/must/min/max rules instead of the hardcoded ones.
  function attachPackageGroups(menu) {
    var sets = (menu.packages || []).concat(menu.pots || []).filter(function (p) { return p.plu && p._subMenu === 1; });
    if (!sets.length) return Promise.resolve(menu);
    return Promise.all(sets.map(function (p) {
      return fetchSubmenu(p.plu).then(function (gs) { p.liveGroups = gs; })
        .catch(function () { p.liveGroups = null; p.avail = false; });   // options unknown -> cannot be ordered
    })).then(function () { return menu; });
  }

  /* ==========================================================================
     FOLLOW THE POS — the dish list, fish list and set-menu choices.
     `menu` is the overlaid snapshot; our own entries only lend a photo,
     description and 热销 tag to the POS dish with the same code.
     ========================================================================== */
  // POS category -> our tab. Categories not listed here or in NOT_DISHES get a
  // tab of their own, named as on the POS.
  var TAB = { '10': '加鱼', '03': '荤菜', '04': '素菜', '05': '主食和小吃', '07': '饮料', '06': '酒类' };
  var TAB_ORDER = ['热销首选', '加鱼', '荤菜', '素菜', '主食和小吃', '饮料', '酒类', '儿童套餐'];
  var NOT_DISHES = [CAT.condiment, CAT.packages, CAT.pkgParts, CAT.broths, CAT.other, CAT.fishInfo];
  var MIN_FEED = 20;   // fewer dishes than this means a broken feed, not a small menu

  // POS text goes into the page's HTML, so drop anything that could break it.
  function cleanName(s) {
    return String(s || '').normalize('NFKC').replace(/[⺀-⿟]/g, function (c) { return FOLD[c] || c; })
      .replace(/'/g, '’').replace(/[<>"`\\]/g, '').replace(/\s+/g, ' ').trim();
  }
  // 盲曹一条(约1kg) / 盲曹(一份) / 盲曹 -> the same dish
  function baseName(s) {
    return norm(cleanName(s).replace(/\(.*?\)|\[.*?\]/g, '').replace(/一条|一份|限量|和/g, ''));
  }
  // Same dish under the same code? If the POS reused a code for something else,
  // our old photo and description must not follow it.
  function sameDish(a, b) {
    a = baseName(a); b = baseName(b);
    if (!a || !b) return false;
    var s = a.length <= b.length ? a : b, l = s === a ? b : a, hit = 0;
    for (var i = 0; i < s.length; i++) if (l.indexOf(s[i]) >= 0) hit++;
    return hit / s.length >= 0.5;
  }

  function followPos(menu, groups) {
    var ours = {}, dishes = [], everyDish = [], catEn = {}, tabs = [];
    (menu.addons || []).forEach(function (x) { if (x.plu) ours[String(x.plu)] = x; });

    groups.forEach(function (g) {
      var id = String(g.cat.catId);
      if (id === CAT.fishInfo || id === CAT.broths) everyDish = everyDish.concat(g.items);
      if (NOT_DISHES.indexOf(id) >= 0 || g.cat.beingVirtual === 1) return;
      var tab = TAB[id] || cleanName(g.cat.catName2 || g.cat.catName1);
      if (!TAB[id]) catEn[tab] = cleanName(g.cat.catName1);
      g.items.forEach(function (p) {
        var plu = String(p.plu), cn = cleanName(p.cn || p.en), en = cleanName(p.en);
        everyDish.push(p);
        if (HIDE_PLU.indexOf(plu) >= 0 || !cn || typeof p.price !== 'number') return;
        var c = ours[plu];
        if (c && !sameDish(c.cn, cn) && !(p.en && sameDish(c.en, p.en))) c = null;
        var d = {
          id: c ? c.id : 'p' + plu.replace(/[^\w-]/g, ''), plu: plu, cn: cn, en: en, price: p.price,
          cat: /儿童/.test(cn) ? '儿童套餐' : tab, hot: !!((c && c.hot) || p.hot),
          desc: (c && c.desc) || '', img: (c && c.img) || p.img || '',
          _multiPrice: p._multiPrice, _priceList: p._priceList, _subMenu: p._subMenu, _raw: p._raw,
        };
        if (typeof p.halfPrice === 'number') { d.half = true; d.halfPrice = p.halfPrice; }
        if (p.avail === false) d.avail = false;
        // A dish with compulsory options of its own needs a screen we don't have.
        if (p._subMenu === 1) d.avail = false;
        if (tabs.indexOf(d.cat) < 0) tabs.push(d.cat);
        dishes.push(d);
      });
    });
    if (dishes.length < MIN_FEED) throw new Error('POS menu looks incomplete: ' + dishes.length + ' dishes');

    menu.addons = dishes;
    menu.catEn = catEn;
    menu.addonCats = TAB_ORDER.filter(function (t) { return tabs.indexOf(t) >= 0 || (t === '热销首选' && dishes.some(function (d) { return d.hot; })); })
      .concat(tabs.filter(function (t) { return TAB_ORDER.indexOf(t) < 0; }));
    if (menu._live) menu._live.priced += dishes.length;

    followFish(menu, groups);
    (menu.packages || []).forEach(function (p) { followSet(p, everyDish, dishes); });
    menu.packages = (menu.packages || []).filter(function (p) { return !p._absent; });
    return menu;
  }

  // Fish for the pots: POS category 998. A fish no pot lists as an option is sold out.
  function followFish(menu, groups) {
    var feed = [], inPots = {}, potsKnown = false;
    groups.forEach(function (g) { if (String(g.cat.catId) === CAT.fishInfo) feed = g.items; });
    if (!feed.length) return;
    (menu.pots || []).forEach(function (p) {
      (p.liveGroups || []).forEach(function (g) { (g.attrs || []).forEach(function (a) { inPots[String(a.pluId)] = true; }); });
    });
    potsKnown = feed.some(function (f) { return inPots[String(f.plu)]; });
    menu.fish = (menu.fish || []).filter(function (f) { return !f._absent; });
    feed.forEach(function (f) {
      var plu = String(f.plu), mine = menu.fish.filter(function (x) { return String(x.plu) === plu; })[0];
      if (!mine) {
        if (!inPots[plu]) return;                    // listed for information only
        mine = { id: 'f' + plu.replace(/[^\w-]/g, ''), plu: plu, cn: cleanName(f.cn).replace(/\(一份\)/, ''), price: f.price, tag: '', desc: '', note: '', img: f.img, _raw: f._raw };
        menu.fish.push(mine);
      }
      mine.en = cleanName(f.en) || mine.en;
      if (f.avail === false || (potsKnown && !inPots[plu])) mine.avail = false;
    });
  }

  // Set choices from the POS groups. Photos come from our own list, then the dish
  // of the same name, then the POS. A dish that is sold out by itself is sold out
  // inside the sets too, so staff only mark it once.
  function followSet(p, everyDish, dishes) {
    if (p._absent || !Array.isArray(p.liveGroups)) return;
    function alone(name) {
      var n = baseName(name), same = everyDish.filter(function (d) { return baseName(d.cn) === n; });
      // the fish sold for the pots decides, not the whole fish sold by weight
      var potFish = same.filter(function (d) { return d._raw && String(d._raw.catId) === CAT.fishInfo; });
      if (potFish.length) return potFish;
      if (same.length || n.length < 2) return same;
      var near = everyDish.filter(function (d) { var b = baseName(d.cn); return b.length > 1 && (b.indexOf(n) >= 0 || n.indexOf(b) >= 0); });
      return near.length === 1 ? near : [];
    }
    var old = p.groups || [], oldOpts = old.reduce(function (a, g) { return a.concat(g.opts || []); }, []);
    function toOpt(a) {
      var n = cleanName(a.pluName2 || a.pluName1), twin = alone(n);
      var mine = oldOpts.filter(function (o) { return norm(o.n) === norm(n); })[0] ||
                 oldOpts.filter(function (o) { return sameDish(o.n, n) && (norm(n).indexOf(norm(o.n)) >= 0 || norm(o.n).indexOf(norm(n)) >= 0); })[0];
      var ourDish = twin.length ? dishes.filter(function (d) { return String(d.plu) === String(twin[0].plu); })[0] : null;
      return {
        n: n, en: cleanName(a.pluName1), plu: String(a.pluId), price: a.price || 0,
        img: (mine && mine.img) || (ourDish && ourDish.img) || (a.imageUrl && ARMLOOP.imageServer ? ARMLOOP.imageServer + a.imageUrl : ''),
        desc: (mine && mine.desc) || '',
        avail: a.available !== 0 && !(twin.length && twin.every(function (t) { return t.avail === false; })),
      };
    }
    if (p.fixed) {
      var up = p.liveGroups.length ? (p.liveGroups[0].attrs || [])[0] : null;
      if (!up) { p.drinkUp = null; return; }
      var u = toOpt(up);
      p.drinkUp = u.avail ? { cn: u.n, en: u.en, price: u.price, img: u.img || (p.drinkUp && p.drinkUp.img) } : null;
      return;
    }
    var next = [];
    p.liveGroups.forEach(function (g, gi) {
      if (!(g.must === 1 || g.min > 0)) return;       // optional extras have no screen yet
      var en = cleanName(g.pluName1), was = old.filter(function (o) { return norm(o.en) === norm(en); })[0] || (old.length === p.liveGroups.length ? old[gi] : null);
      var opts = (g.attrs || []).map(toOpt);
      next.push({ label: cleanName(g.pluName2) || (was && was.label) || en, en: en, pick: g.min || 1, opts: opts, _gi: gi });
      if (!opts.some(function (o) { return o.avail; })) p.avail = false;   // nothing left to choose
    });
    if (next.length) p.groups = next; else p.avail = false;
  }

  /* ========================================================================== */
  window.MenuSource = {
    // Synchronous best-effort, used for the app's initial binding so the UI can
    // paint immediately. Always returns the static snapshot.
    resolveSync: resolveSync,

    // The real entry point. app.html renders from whatever this resolves to.
    // If ArmLoop is unreachable we fall back to the snapshot rather than
    // showing an empty menu — keep that behaviour.
    load: function () {
      if (!USE_ARMLOOP) return Promise.resolve(resolveSync());
      var snapshot = window.SEASPICE;      // not the local editor's copy: the POS leads here
      return fetchArmLoop()
        .then(function (groups) {
          return attachPackageGroups(overlay(snapshot, groups)).then(function (menu) { return followPos(menu, groups); });
        })
        .then(function (menu) {
          var r = menu._live || {};
          console.info('[MenuSource] ArmLoop live: ' + r.priced + ' prices, ' +
                       r.linked + ' newly linked, ' + (r.missing || []).length + ' unavailable');
          saveAvail(menu);
          menu._availAge = 0; menu._availStale = false;
          return menu;
        })
        .catch(function (err) {
          // Fall back to the snapshot for names and prices, but carry the last
          // known availability across so nothing sold-out comes back on sale.
          console.error('[MenuSource] ArmLoop fetch failed, using cached availability:', err);
          return applyCachedAvail(JSON.parse(JSON.stringify(snapshot)));
        });
    },

    // exposed for testing and for the order builder
    _mapPlu:      mapPlu,
    _overlay:     overlay,
    _followPos:   followPos,
    _sameDish:    sameDish,
    _fetchMenu:   fetchArmLoop,
    _fetchSubmenu: fetchSubmenu,
    _norm:        norm,
    // is the live ArmLoop link on? the app skips refreshes when it isn't
    live:         function () { return USE_ARMLOOP; },
    posTest:      function () { return POS_TEST; },   // on via ?pos=1 only
    // availability cache — the app reads these to decide what to do at checkout
    availAge:     function () { var c = readAvail(); return c ? Date.now() - c.t : null; },
    availStale:   function () { var a = this.availAge(); return a === null || a > AVAIL_MAX_AGE; },
    _saveAvail:   saveAvail,
    _applyCachedAvail: applyCachedAvail,
    _config:      ARMLOOP,
    _cats:        CAT,
    // used by pos-order.js
    _call:        call,
    shop:         SHOP,
    env:          ENV,
    tableMap:     TABLE_MAP,
    tablePosName: TABLE_POS_NAME,
    rawPlu:       function (id) { return RAW[String(id)] || null; },
  };
})();
