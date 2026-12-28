// 3D GreyHull character for the hero. Built from simple shapes with three.js.
// He drops in, walks along the waterline after the cursor, watches it with his
// head, waves when it comes close, and jumps with a spin when the hero is clicked.
(function () {
  var header = document.querySelector("header");
  var canvas = document.getElementById("stage");
  if (!header || !canvas || !window.THREE) return;
  if (window.matchMedia("(max-width: 900px)").matches) return;

  var THREE = window.THREE;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scene = new THREE.Scene();
  var FOV = 18;
  var camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);

  // lights: white key from the upper left, red glow rising from the waterline
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3c4146, 0.85));
  var key = new THREE.DirectionalLight(0xffffff, 0.75);
  key.position.set(-0.6, 1, 1.2);
  scene.add(key);
  var glow = new THREE.PointLight(0xff3a1c, 0.22, 240, 1);
  scene.add(glow);

  // ---- character (1 unit = one Roblox stud, origin at the feet) ----
  function mat(c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 }); }
  var M = { torso: mat(0x5a5a5c), arm: mat(0xa3a2a5), leg: mat(0x4f4f51), head: mat(0xa3a2a5), cap: mat(0x1b1b1d), panTop: mat(0xa2a5a8), ink: new THREE.MeshBasicMaterial({ color: 0x0b0b0c }) };
  function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }

  var man = new THREE.Group();      // position on the ground
  var body = new THREE.Group();     // turns, squashes
  man.add(body);

  var torso = box(2, 2, 1, M.torso); torso.position.y = 3; body.add(torso);

  function limb(x, y, m) {
    var pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    var part = box(0.98, 2, 0.98, m); part.position.y = -1; pivot.add(part);
    body.add(pivot); return pivot;
  }
  var legL = limb(-0.5, 2, M.leg), legR = limb(0.5, 2, M.leg);
  var armL = limb(-1.5, 4, M.arm), armR = limb(1.5, 4, M.arm);

  var EYE = 1.05;
  var head = new THREE.Group(); head.position.y = 4; body.add(head);
  // classic Roblox head: a short cylinder with rounded top and bottom edges
  var prof = [], R = 0.625, HH = 1.12, BV = 0.2, k;
  prof.push(new THREE.Vector2(0, 0));
  for (k = 0; k <= 8; k++) { var a1 = -Math.PI / 2 + (k / 8) * (Math.PI / 2); prof.push(new THREE.Vector2(R - BV + Math.cos(a1) * BV, BV + Math.sin(a1) * BV)); }
  for (k = 0; k <= 8; k++) { var a2 = (k / 8) * (Math.PI / 2); prof.push(new THREE.Vector2(R - BV + Math.cos(a2) * BV, HH - BV + Math.sin(a2) * BV)); }
  prof.push(new THREE.Vector2(0, HH));
  var skull = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), M.head);
  head.add(skull);
  // the Smile face: round eyes set wide, and a short shallow smile
  var eyeGeo = new THREE.SphereGeometry(0.08, 20, 14);
  var eyeL = new THREE.Mesh(eyeGeo, M.ink), eyeR = new THREE.Mesh(eyeGeo, M.ink);
  eyeL.position.set(-0.24, 0.6, 0.577); eyeR.position.set(0.24, 0.6, 0.577);
  eyeL.rotation.y = -0.39; eyeR.rotation.y = 0.39;
  eyeL.scale.set(1, EYE, 0.3); eyeR.scale.set(1, EYE, 0.3);
  head.add(eyeL); head.add(eyeR);
  var pts = [], u;
  for (u = -1; u <= 1.001; u += 0.125) { var mx = 0.2 * u; pts.push(new THREE.Vector3(mx, 0.29 + 0.055 * u * u, Math.sqrt(0.63 * 0.63 - mx * mx))); }
  var smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.027, 10, false), M.ink);
  head.add(smile);
  [pts[0], pts[pts.length - 1]].forEach(function (p) { var e = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), M.ink); e.position.copy(p); head.add(e); });
  // the hat: an upside-down pan. Smooth flat top with a rounded edge, round handle pointing straight back
  var hat = new THREE.Group(); hat.position.set(0, 0.72, -0.01); hat.rotation.set(-0.04, 0, 0); head.add(hat);
  // black sides, with the pan's grey-white base facing up
  var side = [new THREE.Vector2(0.7, 0), new THREE.Vector2(0.705, 0.3), new THREE.Vector2(0.705, 0.63)], topP = [], q, SPLIT = 5;
  for (q = 1; q <= 12; q++) {
    var an = (q / 12) * (Math.PI / 2), pt = new THREE.Vector2(0.705 - 0.12 + Math.cos(an) * 0.12, 0.63 + Math.sin(an) * 0.12);
    if (q <= SPLIT) side.push(pt);
    if (q >= SPLIT) topP.push(pt);
  }
  topP.push(new THREE.Vector2(0.3, 0.75)); topP.push(new THREE.Vector2(0, 0.75));
  hat.add(new THREE.Mesh(new THREE.LatheGeometry(side, 64), M.cap));
  hat.add(new THREE.Mesh(new THREE.LatheGeometry(topP, 64), M.panTop));
  var handle = new THREE.Group(); handle.position.set(0, 0.24, -0.62); handle.rotation.x = -0.1; hat.add(handle);
  var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.85, 24), M.cap);
  rod.rotation.x = Math.PI / 2; rod.position.z = -0.425; handle.add(rod);
  var knob = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), M.cap); knob.position.z = -0.85; handle.add(knob);

  var shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; man.add(shadow);
  scene.add(man);

  // rope he hangs from once the hero has scrolled away
  var rope = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshStandardMaterial({ color: 0xd9caa4, roughness: 0.9 }));
  rope.visible = false; scene.add(rope);

  // ---- layout: the canvas covers the viewport; 1 world unit = 1 px, y up from the viewport bottom ----
  var W = 0, H = 0, heroScale = 1, ropeScale = 1, minX = 0, maxX = 0, heroMin = 200;
  function resize() {
    W = document.documentElement.clientWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    var d = (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, H / 2, d);
    camera.lookAt(0, H / 2, 0);
    camera.updateProjectionMatrix();
    var charH = Math.max(230, Math.min(360, W * 0.27));
    heroScale = charH / 6.1;
    ropeScale = Math.max(150, Math.min(195, W * 0.14)) / 6.1;
    heroMin = charH * 0.8;
    var gutter = Math.max(56, (W - 1180) / 2 + 56);
    maxX = W / 2 - gutter - heroScale * 2;             // right edge of the page column
    minX = Math.max(-W / 2 + gutter + 700, -W * 0.02); // stay clear of the intro text and buttons
    if (minX > maxX) minX = maxX;
  }
  resize();
  window.addEventListener("resize", resize);

  // ---- state ----
  var S = { x: maxX, vx: 0, y: H + 200, vy: 0, yaw: 0, spin: 0, phase: 0, squash: 0, squashV: 0, air: true, wave: 0, blink: 0, nextBlink: 2,
            m: 0, len: 200, th: 0, thV: 0, pop: 0, cx: 0, cy: 0, sc: 1, lastScroll: window.pageYOffset };
  var mouse = { x: 0, y: 0, inside: false, any: false };
  var TURN = parseFloat((location.search.match(/turn=([-\d.]+)/) || [])[1]) || 0; // ?turn=2.4 shows him from behind, for checking the model
  if (still || /nodrop/.test(location.search)) { S.y = 0; S.air = false; }
  var JUMP_TO = parseFloat((location.search.match(/scroll=(\d+)/) || [])[1]); // ?scroll=1500 opens the page already scrolled, for checking the rope
  if (JUMP_TO) { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, JUMP_TO); S.lastScroll = JUMP_TO; }

  window.addEventListener("pointermove", function (e) {
    var r = header.getBoundingClientRect();
    mouse.x = e.clientX - W / 2;
    mouse.y = H - e.clientY;
    mouse.any = true;
    mouse.inside = e.clientY >= r.top && e.clientY <= r.bottom + 60;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.inside = false; mouse.any = false; });
  header.addEventListener("click", function (e) {
    if (still || e.target.closest("a, button")) return;
    if (!S.air && S.m < 0.1) { S.vy = 1050; S.air = true; S.spin = Math.PI * 2 * (S.vx < 0 ? -1 : 1); }
  });

  // is this viewport point on him? (the canvas ignores the mouse, so hits are worked out by hand)
  function onHim(clientX, clientY) {
    var x = clientX - W / 2, y = H - clientY;
    var ux = -Math.sin(S.th * S.m), uy = Math.cos(S.th * S.m);          // his "up" direction
    var mxp = S.cx + ux * S.sc * 3, myp = S.cy + uy * S.sc * 3;         // middle of his body
    return Math.abs(x - mxp) < S.sc * 2.4 && Math.abs(y - myp) < S.sc * 3.4;
  }
  // click him on the rope: a hard shove away from the click, so he swings
  window.addEventListener("pointerdown", function (e) {
    if (still || S.m < 0.6 || !onHim(e.clientX, e.clientY)) return;
    var side = (e.clientX - W / 2) < S.cx ? 1 : -1;
    S.thV += side * (2.6 + Math.random() * 0.8);
    S.pop = 1;
  });
  window.addEventListener("pointermove", function (e) {
    var hit = !still && onHim(e.clientX, e.clientY);
    if (hit !== S.hover) { S.hover = hit; document.documentElement.classList.toggle("on-him", hit); }
  }, { passive: true });

  function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }
  function mix(a, b, m) { return a + (b - a) * m; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var HAND_X = 1.5, HAND_Y = 6.0; // right hand when the arm points straight up, in studs from the feet
  var last = performance.now(), t = 0;
  function frame(now) {
    if (!still) requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;

    var hr = header.getBoundingClientRect();
    var ground = H - hr.bottom + 10;                       // the waterline, in world y
    var roping = !still && hr.bottom < heroMin;            // hero has scrolled away
    S.m = still ? 0 : damp(S.m, roping ? 1 : 0, 5, dt);
    var m = S.m;

    // ---- on the waterline: walk toward the cursor, or back to the home spot on the right ----
    var target = mouse.inside && !roping ? clamp(mouse.x, minX, maxX) : maxX;
    var gap = target - S.x;
    var want = Math.abs(gap) > 70 ? clamp(gap * 2.2, -330, 330) : 0;
    if (S.air && S.y > 300) want = 0;
    S.vx = damp(S.vx, want, 7, dt);
    S.x += S.vx * dt;
    var speed = Math.abs(S.vx);
    S.phase += speed * dt * 0.045;
    if (S.air) {
      S.vy -= 2900 * dt; S.y += S.vy * dt;
      if (S.y <= 0) { S.squashV = Math.min(6, -S.vy * 0.004); S.y = 0; S.vy = 0; S.air = false; S.spin = 0; }
    }
    S.squashV += (-S.squash * 190 - S.squashV * 13) * dt;
    S.squash += S.squashV * dt;

    // ---- on the rope: lower him as the page scrolls, and let scrolling swing him ----
    var sy = window.pageYOffset, dScroll = sy - S.lastScroll; S.lastScroll = sy;
    var start = header.offsetTop + header.offsetHeight - heroMin;
    var end = Math.max(start + 1, document.documentElement.scrollHeight - H);
    var p = clamp((sy - start) / (end - start), 0, 1);
    var margin = clamp((W - 1180) / 2 * 0.55 + 40, 72, 220);
    var ax = W / 2 - margin, ay = H + 40;                  // where the rope is tied, just above the viewport
    var handYWant = H - H * (0.05 + 0.5 * p);              // hand height: lower as the page scrolls
    S.len = damp(S.len, ay - handYWant, 3.2, dt);
    S.thV += (-24 * S.th - 1.7 * S.thV) * dt + clamp(dScroll, -120, 120) * 0.0011;
    S.th = clamp(S.th + S.thV * dt, -0.95, 0.95);
    if (Math.abs(S.th) >= 0.95) S.thV *= -0.4;
    S.pop = damp(S.pop, 0, 6, dt);
    var th = S.th * m;
    var hx = ax + Math.sin(S.th) * S.len, hy = ay - Math.cos(S.th) * S.len;
    var rs = ropeScale, ox = HAND_X * rs, oy = HAND_Y * rs;
    var ropeX = hx - (ox * Math.cos(S.th) - oy * Math.sin(S.th));
    var ropeY = hy - (ox * Math.sin(S.th) + oy * Math.cos(S.th));

    // ---- blend the two ----
    var sc = mix(heroScale, ropeScale, m);
    man.scale.setScalar(sc);
    man.position.set(mix(S.x, ropeX, m), mix(ground + S.y, ropeY, m), 0);
    man.rotation.z = th;
    var cx = man.position.x, cy = man.position.y;
    S.cx = cx; S.cy = cy; S.sc = sc;

    // facing and looking
    var seen = roping ? mouse.any : mouse.inside;
    var lookX = seen ? clamp((mouse.x - cx) / 420, -1, 1) : 0;
    var lookY = seen ? clamp((mouse.y - (cy + sc * 4.7)) / 360, -1, 1) : (roping ? -0.6 : 0);
    var yawWant = roping ? Math.sin(t * 0.9) * 0.18 : (speed > 40 ? Math.sign(S.vx) * 1.15 : lookX * 0.35);
    S.yaw = damp(S.yaw, yawWant, 8, dt);
    var spinNow = 0;
    if (S.air && S.spin) { spinNow = S.spin * clamp(1 - (S.vy + 1050) / 2100, 0, 1); }

    var near = seen && !S.air && speed < 30 && Math.abs(mouse.x - cx) < 190 && (!roping || Math.abs(mouse.y - (cy + sc * 3)) < 220);
    S.wave = damp(S.wave, near ? 1 : 0, 9, dt);

    // pose
    var walk = Math.min(1, speed / 200) * (1 - m), sw = Math.sin(S.phase) * 0.75 * walk;
    var breathe = Math.sin(t * 2.1) * 0.012;
    body.rotation.y = S.yaw + spinNow + TURN;
    body.rotation.z = -S.vx * 0.00035 * (1 - m);
    body.scale.set(1 + S.squash * 0.5 + S.pop * 0.12, 1 - S.squash + breathe + S.pop * 0.12, 1 + S.squash * 0.5 + S.pop * 0.12);
    body.position.y = Math.abs(Math.sin(S.phase)) * 0.12 * walk;
    var dangle = Math.sin(t * 2.3) * 0.12 - S.thV * 0.25 + S.pop * 0.5;
    legL.rotation.x = mix(sw, 0.3 + dangle, m); legR.rotation.x = mix(-sw, -0.2 - dangle, m);
    var airPose = S.air ? 0.5 * (1 - m) : 0;
    var waveArm = S.wave * (2.55 + Math.sin(t * 9) * 0.28);
    // left arm: free. It waves while he hangs; on the ground the right arm waves instead
    armL.rotation.x = mix(-sw + airPose * -0.4, 0, m);
    armL.rotation.z = -0.13 - airPose * 1.2 - m * (0.35 + waveArm);
    // right arm: straight up the rope while hanging
    armR.rotation.x = mix(sw * (1 - S.wave), 0, m);
    armR.rotation.z = mix(0.13 + airPose * 1.2 + waveArm, Math.PI, m);
    head.rotation.y = damp(head.rotation.y, lookX * 0.85 - S.yaw * 0.6, 10, dt);
    head.rotation.x = damp(head.rotation.x, -lookY * 0.4, 10, dt);

    // blink
    S.nextBlink -= dt;
    if (S.nextBlink < 0) { S.blink = 0.12; S.nextBlink = 2 + Math.random() * 3.5; }
    S.blink = Math.max(0, S.blink - dt);
    var ey = S.blink > 0 ? 0.12 : EYE;
    eyeL.scale.y = ey; eyeR.scale.y = ey;

    // rope from the tie point down to wherever his raised hand actually is
    if (m > 0.02) {
      var gx = cx + (HAND_X * sc * Math.cos(th) - HAND_Y * sc * Math.sin(th));
      var gy = cy + (HAND_X * sc * Math.sin(th) + HAND_Y * sc * Math.cos(th));
      var dx = gx - ax, dy = gy - ay, len = Math.sqrt(dx * dx + dy * dy);
      rope.visible = true;
      rope.position.set((gx + ax) / 2, (gy + ay) / 2, 0);
      rope.scale.set(2.2, len, 2.2);
      rope.rotation.z = Math.atan2(dx, -dy);
    } else { rope.visible = false; }

    // contact shadow and waterline glow, only on the waterline
    var lift = Math.min(1, S.y / 500);
    shadow.position.y = (0.02 - S.y / sc);
    shadow.scale.setScalar(1 - lift * 0.6);
    shadow.material.opacity = 0.38 * (1 - lift) * (1 - m);
    glow.intensity = 0.22 * (1 - m);
    glow.position.set(cx, ground - 30, sc * 2.5);

    renderer.render(scene, camera);
  }
  canvas.classList.add("on");
  document.documentElement.classList.add("has-3d");
  if (still) {
    var once = function () { frame(performance.now()); };
    once(); window.addEventListener("scroll", once, { passive: true }); window.addEventListener("resize", once);
  } else { requestAnimationFrame(function (n) { last = n; frame(n); }); }
})();
