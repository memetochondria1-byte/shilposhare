/* ShilpoShare scroll-driven 3D machines
 * Needs three.js r128 loaded BEFORE this file:
 * <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
 * Then: <script src="/shilposhare-3d.js" defer></script>
 *
 * HOW TO CUSTOMIZE: set window.ShilpoConfig before this script, e.g.
 * window.ShilpoConfig = { sections:[{selector:'#hero',machine:'robot'}], widthVW:44 }
 * Machine keys: factory, robot, delta, printer, laser, cnc, agv
 */
(function () {
  if (!window.THREE) { console.error('ShilpoShare 3D: load three.js first'); return; }
  var T = THREE;

  /* ---------- CONFIG (edit here or via window.ShilpoConfig) ---------- */
  var CONFIG = {
    // Which machine shows at which section. selector = any CSS selector of your section.
    sections: [
      { selector: '#hero, #home, .hero, #top, main > section:first-of-type', machine: 'factory' },
      { selector: '#demo',         machine: 'robot'   },
      { selector: '#factory',      machine: 'cnc'     },
      { selector: '#how',          machine: 'printer' },
      { selector: '#solution',     machine: 'delta'   },
      { selector: '#entrepreneur', machine: 'laser'   },
      { selector: '#owner',        machine: 'agv'     }
    ],
    autoSplit: true,      // if selectors are not found, split the whole page equally between machines
    order: ['factory', 'robot', 'cnc', 'printer', 'delta', 'laser', 'agv'], // used by autoSplit
    // Machine fades out whenever any of these touch the machine area.
    // Put data-no-3d on any element (marquee, stripe, dark section, form, footer) or add selectors here.
    hideSelectors: ['[data-no-3d]', 'footer'],
    hideMargin: 40,       // px of extra space before fading out
    desktopMin: 900,      // below this width (px) the 3D layer is hidden
    widthVW: 46,          // canvas width in vw (right side)
    top: 90,              // px kept free at top (so header buttons stay clickable)
    zIndex: 5,
    lang: ((document.documentElement.lang || 'bn').slice(0, 2) === 'en') ? 'en' : 'bn',
    showLabel: true,
    zoom: 1.15,           // machine size: bigger number = bigger machine (try 1 to 1.5)
    maxPixelRatio: 2      // sharpness: 2 = crisp on retina screens (use 1.5 if slow)
  };
  if (window.ShilpoConfig) Object.keys(window.ShilpoConfig).forEach(function (k) { CONFIG[k] = window.ShilpoConfig[k]; });

  var INFO = {
    factory: { en: 'Smart factory',              bn: 'আধুনিক স্মার্ট কারখানা',  pr: 'ভাড়া আলোচনা সাপেক্ষ / Rate varies' },
    robot:   { en: '6-axis robot arm',           bn: '৬-অ্যাক্সিস রোবটিক আর্ম', pr: '৳৫০০ / ঘণ্টা' },
    delta:   { en: 'Delta pick-and-place robot', bn: 'ডেল্টা প্যাকিং রোবট',      pr: '৳৪২০ / ঘণ্টা' },
    printer: { en: 'Enclosed 3D printer',        bn: 'থ্রিডি প্রিন্টার',        pr: '৳৩০০ / ঘণ্টা' },
    laser:   { en: 'Gantry laser cutter',        bn: 'লেজার কাটার',            pr: '৳৩৫০ / ঘণ্টা' },
    cnc:     { en: '5-axis CNC mill',            bn: '৫-অ্যাক্সিস সিএনসি',      pr: '৳৮০০ / ঘণ্টা' },
    agv:     { en: 'Autonomous delivery bot',    bn: 'অটোনোমাস ডেলিভারি বট',   pr: '৳২৫০ / ঘণ্টা' }
  };

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.id = 'shilpo3d';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.cssText = 'position:fixed;right:0;top:' + CONFIG.top + 'px;width:' + CONFIG.widthVW + 'vw;height:calc(100vh - ' + CONFIG.top + 'px);pointer-events:none;z-index:' + CONFIG.zIndex + ';transition:opacity .4s ease;';
  document.body.appendChild(wrap);
  var label = document.createElement('div');
  label.style.cssText = 'position:absolute;left:8%;bottom:6%;padding:8px 14px;border-radius:12px;font:500 14px/1.4 system-ui,sans-serif;transition:opacity .35s ease;';
  if (CONFIG.showLabel) wrap.appendChild(label);

  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;';
  wrap.insertBefore(renderer.domElement, wrap.firstChild);

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(34, 1, 0.1, 100);
  var hemi = new T.HemisphereLight(0xffffff, 0xd9c9b8, 0.7); scene.add(hemi);
  var dl = new T.DirectionalLight(0xffffff, 0.85); dl.position.set(4, 8, 5); dl.castShadow = true;
  dl.shadow.mapSize.set(2048, 2048);
  var sc = dl.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 24;
  scene.add(dl);
  var rim = new T.DirectionalLight(0xffd9c9, 0.4); rim.position.set(-5, 3, -4); scene.add(rim);
  var shadowMat = new T.ShadowMaterial({ opacity: 0.18 });
  var ground = new T.Mesh(new T.PlaneGeometry(30, 30), shadowMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  /* ---------- materials & helpers ---------- */
  var M = function (c, r, m, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {})); };
  var mat = {
    terra: M(0xD9735A, .55, .1), terraL: M(0xE8957F, .55, .1), terraD: M(0xB85A43, .55, .15),
    cream: M(0xF2EDE6, .6, 0), char: M(0x2A2725, .4, .5), steel: M(0xA7A19B, .3, .85),
    glass: M(0xdfe9ee, .1, 0, { transparent: true, opacity: .2, depthWrite: false }),
    glow: M(0xFFB59E, .3, 0, { emissive: 0xFF7A55, emissiveIntensity: 1.2 })
  };
  function put(m, p, x, y, z) { m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.material !== mat.glass; m.receiveShadow = true; p.add(m); return m; }
  var bx = function (w, h, d, mt, p, x, y, z) { return put(new T.Mesh(new T.BoxGeometry(w, h, d), mt), p, x, y, z); };
  var cy = function (r1, r2, h, mt, p, x, y, z, s) { return put(new T.Mesh(new T.CylinderGeometry(r1, r2, h, s || 40), mt), p, x, y, z); };
  var sp = function (r, mt, p, x, y, z) { return put(new T.Mesh(new T.SphereGeometry(r, 32, 24), mt), p, x, y, z); };
  var rod = function (r, mt, p) { var m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 12), mt); m.castShadow = true; p.add(m); return m; };
  var UP = new T.Vector3(0, 1, 0);
  function link(m, a, b) {
    var d = new T.Vector3().subVectors(b, a); var l = d.length();
    m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, d.normalize());
  }

  /* ---------- the 6 machines ---------- */
  function robot() {
    var g = new T.Group();
    cy(1, 1.1, .25, mat.char, g, 0, .125, 0, 48);
    var tu = new T.Group(); tu.position.y = .25; g.add(tu); cy(.6, .7, .5, mat.terra, tu, 0, .25, 0, 48);
    var sh = new T.Group(); sh.position.y = .55; tu.add(sh);
    var j1 = cy(.3, .3, .8, mat.char, sh, 0, 0, 0); j1.rotation.x = Math.PI / 2; bx(.4, 1.6, .42, mat.terra, sh, 0, .8, 0);
    var el = new T.Group(); el.position.y = 1.6; sh.add(el);
    var j2 = cy(.25, .25, .7, mat.char, el, 0, 0, 0); j2.rotation.x = Math.PI / 2; bx(.32, 1.3, .34, mat.terraL, el, 0, .65, 0);
    var wr = new T.Group(); wr.position.y = 1.3; el.add(wr); sp(.2, mat.char, wr, 0, 0, 0); bx(.55, .14, .3, mat.steel, wr, 0, .2, 0);
    var f1 = bx(.1, .35, .22, mat.char, wr, -.2, .4, 0), f2 = bx(.1, .35, .22, mat.char, wr, .2, .4, 0);
    bx(.5, .5, .5, mat.cream, g, 2, .25, 0); bx(.52, .1, .52, mat.terra, g, 2, .25, 0);
    return { g: g, up: function (t) {
      tu.rotation.y = Math.sin(t * .5) * .7; sh.rotation.z = -.6 + Math.sin(t * .8) * .15; el.rotation.z = -1.7 + Math.sin(t * 1.1) * .25;
      var o = .2 + .06 * Math.sin(t * 2.4); f1.position.x = -o; f2.position.x = o; } };
  }
  function delta() {
    var g = new T.Group();
    bx(4.6, .2, 1.3, mat.char, g, 0, .4, 0); bx(4.6, .12, .1, mat.terraD, g, 0, .55, .7); bx(4.6, .12, .1, mat.terraD, g, 0, .55, -.7);
    cy(1.35, 1.35, .2, mat.terra, g, 0, 3.3, 0, 48);
    var arms = [];
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI * 2 / 3 + Math.PI / 6;
      bx(.14, 2.9, .14, mat.char, g, Math.cos(a) * 1.2, 1.85, Math.sin(a) * 1.2);
      sp(.17, mat.char, g, Math.cos(a) * .95, 3.15, Math.sin(a) * .95);
      arms.push({ a: a, up: rod(.06, mat.terra, g), lo: [rod(.03, mat.steel, g), rod(.03, mat.steel, g)] });
    }
    var eff = new T.Group(); g.add(eff); cy(.3, .3, .08, mat.char, eff, 0, 0, 0, 32); cy(.06, .03, .28, mat.terraL, eff, 0, -.17, 0);
    var bxs = [0, 1, 2].map(function () { var b = new T.Group(); bx(.5, .35, .5, mat.cream, b, 0, 0, 0); bx(.52, .08, .52, mat.terra, b, 0, .05, 0); g.add(b); return b; });
    var E = new T.Vector3();
    return { g: g, up: function (t) {
      E.set(Math.sin(t * 1.1) * .7, 1.7 + Math.sin(t * 2.2) * .3, Math.cos(t * .9) * .3); eff.position.copy(E);
      arms.forEach(function (m) {
        var u = new T.Vector3(Math.cos(m.a), 0, Math.sin(m.a));
        var Mp = u.clone().multiplyScalar(.95).setY(3.15);
        var F = E.clone().addScaledVector(u, .3); F.y += .05;
        var Eb = Mp.clone().add(F).multiplyScalar(.5).addScaledVector(u, .4);
        link(m.up, Mp, Eb);
        var tn = new T.Vector3(-u.z, 0, u.x).multiplyScalar(.09);
        link(m.lo[0], Eb.clone().add(tn), F.clone().add(tn)); link(m.lo[1], Eb.clone().sub(tn), F.clone().sub(tn));
      });
      bxs.forEach(function (b, k) { b.position.set(((t * .45 + k * 1.5) % 4.5) - 2.25, .675, 0); });
    } };
  }
  function printer() {
    var g = new T.Group();
    bx(2.5, .3, 2.5, mat.char, g, 0, .15, 0); bx(2.1, .06, 2.1, mat.steel, g, 0, .33, 0);
    [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(function (p) { bx(.14, 2.7, .14, mat.terra, g, p[0], 1.65, p[1]); });
    bx(2.5, .12, .14, mat.terraD, g, 0, 3, -1.1); bx(2.5, .12, .14, mat.terraD, g, 0, 3, 1.1); bx(.14, .12, 2.2, mat.terraD, g, -1.1, 3, 0); bx(.14, .12, 2.2, mat.terraD, g, 1.1, 3, 0);
    bx(2.1, 2.6, .03, mat.glass, g, 0, 1.65, -1.1); bx(2.1, 2.6, .03, mat.glass, g, 0, 1.65, 1.1); bx(.03, 2.6, 2.1, mat.glass, g, -1.1, 1.65, 0); bx(.03, 2.6, 2.1, mat.glass, g, 1.1, 1.65, 0);
    var obj = new T.Mesh(new T.CylinderGeometry(.35, .55, 1, 36), mat.terra); obj.castShadow = true; g.add(obj);
    var gan = new T.Group(); g.add(gan); bx(2.2, .1, .12, mat.steel, gan, 0, 0, 0);
    var hd = new T.Group(); gan.add(hd); bx(.34, .3, .3, mat.terraL, hd, 0, 0, 0); cy(.07, .015, .2, mat.char, hd, 0, -.25, 0, 16);
    return { g: g, up: function (t) {
      var p = (t * .1) % 1, h = .02 + p * 1.5; obj.scale.y = h; obj.position.y = .36 + h / 2;
      gan.position.set(0, .36 + h + .35, Math.sin(t * 1.3) * .3); hd.position.x = Math.sin(t * 2.6) * .45; } };
  }
  function laser() {
    var g = new T.Group();
    bx(3.2, .9, 2.5, mat.terra, g, 0, .45, 0); bx(3.26, .06, 2.56, mat.terraD, g, 0, .93, 0); bx(2.4, .05, 1.7, mat.cream, g, 0, .98, 0);
    var ring = new T.Mesh(new T.TorusGeometry(.55, .02, 8, 64), mat.terraD); ring.rotation.x = Math.PI / 2; ring.position.y = 1.02; g.add(ring);
    [-1.45, 1.45].forEach(function (x) { bx(.16, 1, 2.4, mat.char, g, x, 1.4, 0); });
    var gz = new T.Group(); gz.position.y = 1.98; g.add(gz); bx(3.05, .14, .22, mat.steel, gz, 0, 0, 0);
    var hd = new T.Group(); gz.add(hd); bx(.3, .3, .3, mat.terraL, hd, 0, -.2, 0); cy(.05, .02, .18, mat.steel, hd, 0, -.42, 0, 16);
    var L = 1.98 - .51 - 1.005; cy(.015, .015, L, mat.glow, hd, 0, -.51 - L / 2, 0, 8);
    var spot = sp(.07, mat.glow, g, 0, 1.03, 0);
    bx(.9, .25, .05, mat.char, g, .9, .6, 1.27); bx(.7, .12, .02, mat.glow, g, .9, .6, 1.3);
    return { g: g, up: function (t) {
      var a = t * 1.3, x = Math.cos(a) * .55, z = Math.sin(a) * .55; gz.position.z = z; hd.position.x = x; spot.position.set(x, 1.03, z); } };
  }
  function cnc() {
    var g = new T.Group();
    bx(2.8, .5, 2.4, mat.char, g, 0, .25, 0); bx(2.4, 2.6, .7, mat.terra, g, 0, 1.8, -.95); bx(2.4, .18, 1, mat.terraD, g, 0, 3.1, -.75);
    bx(.15, .9, .8, mat.steel, g, -.95, .95, -.25); bx(.15, .9, .8, mat.steel, g, .95, .95, -.25);
    var tilt = new T.Group(); tilt.position.set(0, 1.1, -.25); g.add(tilt); var spin = new T.Group(); tilt.add(spin);
    cy(.7, .7, .12, mat.char, spin, 0, 0, 0, 48);
    var knot = new T.Mesh(new T.TorusKnotGeometry(.28, .09, 96, 12, 2, 3), mat.steel); knot.position.y = .4; knot.castShadow = true; spin.add(knot);
    var hd = new T.Group(); hd.position.set(0, 2.75, -.25); g.add(hd);
    bx(.8, .9, .7, mat.terraL, hd, 0, 0, 0); cy(.14, .14, .4, mat.steel, hd, 0, -.65, 0);
    var tool = new T.Group(); tool.position.y = -.9; hd.add(tool); cy(.04, .04, .5, mat.steel, tool, 0, -.05, 0, 12); bx(.1, .03, .03, mat.glow, tool, 0, .12, 0);
    return { g: g, up: function (t) {
      tilt.rotation.x = Math.sin(t * .7) * .5; spin.rotation.y = t * 1.2; hd.position.x = Math.sin(t * .8) * .25; hd.position.y = 2.75 + Math.sin(t * 1.6) * .1; tool.rotation.y = t * 14; } };
  }
  function agv() {
    var g = new T.Group();
    cy(.9, .9, .06, mat.char, g, 0, .03, 0, 64);
    var r = new T.Mesh(new T.TorusGeometry(.9, .03, 8, 64), mat.glow); r.rotation.x = Math.PI / 2; r.position.y = .07; g.add(r);
    cy(.12, .12, 1.2, mat.terraD, g, 0, .66, 0, 24); sp(.14, mat.glow, g, 0, 1.35, 0);
    var bot = new T.Group(); g.add(bot);
    bx(1.5, .14, .9, mat.char, bot, 0, .3, 0); bx(1.5, .5, 1, mat.terra, bot, 0, .62, 0); bx(1.3, .06, .9, mat.cream, bot, 0, .9, 0);
    bx(.6, .45, .6, mat.cream, bot, -.25, 1.17, 0); bx(.62, .1, .62, mat.terraL, bot, -.25, 1.17, 0);
    [[.5, .58], [-.5, .58], [.5, -.58], [-.5, -.58]].forEach(function (p) {
      var w = cy(.24, .24, .16, mat.char, bot, p[0], .24, p[1]); w.rotation.x = Math.PI / 2;
      var h = cy(.1, .1, .18, mat.steel, bot, p[0], .24, p[1]); h.rotation.x = Math.PI / 2; });
    cy(.13, .13, .12, mat.char, bot, .5, .99, .28);
    var spn = new T.Group(); spn.position.set(.5, 1.07, .28); bot.add(spn); bx(.2, .03, .05, mat.glow, spn, .08, 0, 0);
    bx(.04, .08, .7, mat.glow, bot, .77, .62, 0);
    return { g: g, up: function (t) {
      var a = t * .7; bot.position.set(Math.cos(a) * 1.7, 0, -Math.sin(a) * 1.7); bot.rotation.y = a + Math.PI / 2; spn.rotation.y = t * 8; } };
  }

  function factory() {
    var g = new T.Group(), f = new T.Group(); f.scale.setScalar(0.85); g.add(f);
    var slabM = M(0xE3DAD0, .9, 0);
    var winDark = M(0x2E3A44, .2, .6, { emissive: 0x1b2a35, emissiveIntensity: .2 });
    var winWarm = M(0xFFE2D4, .3, 0, { emissive: 0xFFB08F, emissiveIntensity: .6 });
    var solar = M(0x2B3A55, .3, .6);
    bx(5.8, .18, 4, slabM, f, 0, .09, 0);
    bx(3.6, 1.5, 2.2, mat.cream, f, -.5, .93, -.3);
    var tooth = new T.Shape(); tooth.moveTo(0, 0); tooth.lineTo(1.2, 0); tooth.lineTo(0, .65); tooth.lineTo(0, 0);
    for (var i = 0; i < 3; i++) {
      var tg = new T.ExtrudeGeometry(tooth, { depth: 2.2, bevelEnabled: false }); tg.translate(0, 0, -1.1);
      put(new T.Mesh(tg, mat.terra), f, -2.3 + i * 1.2, 1.68, -.3);
      bx(.05, .5, 2, winWarm, f, -2.3 + i * 1.2 - .03, 1.98, -.3);
    }
    [-1.9, -1.2, -.5].forEach(function (x) { bx(.55, .65, .05, winDark, f, x, .95, .83); });
    bx(1.1, 1.1, .06, mat.terraL, f, .7, .73, .83);
    bx(1.5, .2, .05, mat.terra, f, -1.2, 1.45, .83); bx(1.4, .06, .06, mat.glow, f, -1.2, 1.45, .86);
    bx(1.2, 2.6, 1.6, mat.terra, f, 2.2, 1.48, -.6);
    for (var k = 0; k < 4; k++) bx(1.24, .14, 1.3, mat.cream, f, 2.2, .8 + k * .55, -.6);
    var p1 = bx(.5, .04, .8, solar, f, 2.0, 2.9, -.6); p1.rotation.x = -.4;
    var p2 = bx(.5, .04, .8, solar, f, 2.5, 2.9, -.6); p2.rotation.x = -.4;
    [-1.9, -1.4].forEach(function (x) { cy(.16, .2, 1.5, mat.char, f, x, 2.3, -1, 24); cy(.205, .205, .18, mat.terra, f, x, 2.85, -1, 24); });
    var puffs = [];
    for (var n = 0; n < 8; n++) {
      var pm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .5, depthWrite: false });
      var pu = new T.Mesh(new T.SphereGeometry(.5, 16, 12), pm); f.add(pu); puffs.push(pu);
    }
    bx(5.2, .14, .5, mat.char, f, 0, .25, 1.5); bx(5.2, .04, .06, mat.terraD, f, 0, .34, 1.27); bx(5.2, .04, .06, mat.terraD, f, 0, .34, 1.73);
    var boxes = [0, 1, 2, 3, 4].map(function () { var b = new T.Group(); bx(.34, .3, .34, mat.cream, b, 0, 0, 0); bx(.36, .07, .36, mat.terra, b, 0, .05, 0); f.add(b); return b; });
    [[-2.6, 1.7], [-2.6, -1.5], [2.6, 1.6]].forEach(function (q) { cy(0, .25, .6, mat.terraL, f, q[0], .48, q[1], 16); });
    return { g: g, up: function (t) {
      puffs.forEach(function (m, k) {
        var p = ((t * .18 + k / 8) % 1);
        m.position.set(-1.65 + (k % 2 ? -.25 : .25) + p * .6, 3.1 + p * 1.6, -1 + p * .3);
        m.scale.setScalar(.2 + p * .55); m.material.opacity = .55 * (1 - p); });
      boxes.forEach(function (b, k) { b.position.set(((t * .35 + k * 1.04) % 5.2) - 2.6, .5, 1.5); });
    } };
  }
  var BUILD = { factory: factory, robot: robot, delta: delta, printer: printer, laser: laser, cnc: cnc, agv: agv };

  /* ---------- section mapping ---------- */
  var items = [];
  CONFIG.sections.forEach(function (s) {
    var el = document.querySelector(s.selector);
    if (el && BUILD[s.machine]) items.push({ el: el, machine: s.machine });
  });
  var hideEls = [];
  function refreshHide() {
    hideEls = [];
    CONFIG.hideSelectors.forEach(function (sel) {
      try { document.querySelectorAll(sel).forEach(function (el) { if (hideEls.indexOf(el) < 0 && !wrap.contains(el)) hideEls.push(el); }); } catch (e) {}
    });
  }
  refreshHide(); window.addEventListener('load', refreshHide); setInterval(refreshHide, 3000);
  var useAuto = items.length === 0 && CONFIG.autoSplit;

  function wantedMachine() {
    if (useAuto) {
      var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      var p = Math.min(0.9999, Math.max(0, scrollY / max));
      return CONFIG.order[Math.floor(p * CONFIG.order.length)];
    }
    var mid = innerHeight * 0.5, best = null, bd = 1e9;
    items.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      var d = (r.top <= mid && r.bottom >= mid) ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bd) { bd = d; best = it.machine; }
    });
    return best;
  }
  function shouldHide() {
    var w = wrap.getBoundingClientRect();
    var top = w.top + w.height * 0.12 - CONFIG.hideMargin, bottom = w.bottom - w.height * 0.12 + CONFIG.hideMargin;
    return hideEls.some(function (el) { var r = el.getBoundingClientRect(); return r.top < bottom && r.bottom > top; });
  }

  /* ---------- state ---------- */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clock = new T.Clock();
  var cur = null, curKey = null, nextKey = null, scale = 0.001, scaleT = 1, phase = 'in';
  var rot = 0.6, rotTarget = 0.6;
  function isDark() {
    var h = document.documentElement, b = document.body;
    return h.classList.contains('dark') || b.classList.contains('dark') || h.getAttribute('data-theme') === 'dark' || b.getAttribute('data-theme') === 'dark';
  }
  function applyTheme() {
    var d = isDark();
    hemi.intensity = d ? 0.5 : 0.7; shadowMat.opacity = d ? 0.35 : 0.18;
    label.style.background = d ? 'rgba(31,31,31,.85)' : 'rgba(242,237,230,.9)';
    label.style.color = d ? '#F2EDE6' : '#1F1F1F';
    label.style.border = '1px solid ' + (d ? 'rgba(217,115,90,.5)' : 'rgba(217,115,90,.35)');
  }
  function setLabel() {
    if (!curKey) return;
    var i = INFO[curKey];
    label.innerHTML = '<div>' + (CONFIG.lang === 'en' ? i.en : i.bn) + '</div><div style="color:#D9735A;font-size:13px">' + i.pr + '</div>';
  }
  function mount(key) {
    if (cur) { cur.g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); scene.remove(cur.g); }
    cur = BUILD[key](); cur.g.scale.setScalar(0.001); scene.add(cur.g); curKey = key; setLabel(); label.style.opacity = 1;
  }
  function resize() {
    var w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    var s = Math.max(0.75, 0.98 / cam.aspect) / CONFIG.zoom;
    cam.position.set(6 * s, 4.2 * s, 7 * s); cam.lookAt(0, 1.45, 0);
  }

  var enabled = true;
  function checkDesktop() {
    enabled = innerWidth >= CONFIG.desktopMin;
    wrap.style.display = enabled ? 'block' : 'none';
    if (enabled) resize();
  }
  window.addEventListener('resize', checkDesktop);
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  new MutationObserver(applyTheme).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  /* public API: ShilpoMachines.setLang('en'|'bn') */
  window.ShilpoMachines = { setLang: function (l) { CONFIG.lang = l === 'en' ? 'en' : 'bn'; setLabel(); } };

  var last = 0;
  function loop() {
    requestAnimationFrame(loop);
    if (!enabled || document.hidden) return;
    var now = clock.getElapsedTime(), dt = Math.min(0.05, now - last); last = now;
    var want = wantedMachine();
    var hidden = shouldHide();
    wrap.style.opacity = hidden ? 0 : 1;

    if (!curKey && want) { mount(want); phase = 'in'; }
    else if (want && want !== curKey) { nextKey = want; phase = 'out'; label.style.opacity = 0; }

    if (phase === 'out') { scale -= dt / 0.35; if (scale <= 0.001) { scale = 0.001; mount(nextKey); phase = 'in'; } }
    else if (phase === 'in') { scale = Math.min(1, scale + dt / 0.5); }

    rotTarget = 0.6 + scrollY * 0.0022;       // scroll drives rotation
    rot += (rotTarget - rot) * 0.08;
    if (cur) {
      cur.up(reduce ? 1.5 : now);
      var e = 1 - Math.pow(1 - scale, 3);
      cur.g.scale.setScalar(0.001 + e);
      cur.g.rotation.y = rot;
    }
    renderer.render(scene, cam);
  }
  applyTheme(); checkDesktop(); loop();
})();