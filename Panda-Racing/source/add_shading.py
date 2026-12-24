#!/usr/bin/env python3
"""Adds the shading pass to a finished Apex Oval HTML file (after add_pocono.py).   python3 add_shading.py apex-in.html apex-out.html
Needs shading.js next to this script. Stops with the text it could not find if the game code changed."""
import sys,os
H=os.path.dirname(os.path.abspath(__file__));src,dst=sys.argv[1:3];s=open(src,encoding='utf-8').read()
X=open(os.path.join(H,'shading.js'),encoding='utf-8').read()
if '8F. SHADING' in s:sys.exit('Shading is already in this file: run this on the version without it')
if 'POCONO_SCENE_JSON' not in s:sys.exit('Run add_pocono.py first')
def sub(a,b,n=1):
    global s
    if s.count(a)!=n:sys.exit(f'expected {n}, found {s.count(a)} of: {a[:160]}')
    s=s.replace(a,b)
# ---- settings
sub("pace: 'normal', steer: 1 };","pace: 'normal', steer: 1, shade: 'high' };")
sub("const o = JSON.parse(localStorage.getItem('apexSettings') || '{}'); ","const o = JSON.parse(localStorage.getItem('apexSettings') || '{}'); if (['high', 'low', 'off'].includes(o.shade)) settings.shade = o.shade; ")
sub('    <div class="set-note">The race is paused','''    <div class="set-row"><span>Shadows (in-car view)</span></div>
    <div class="set-seg"><button data-set="shade" data-val="high">High</button><button data-set="shade" data-val="low">Low</button><button data-set="shade" data-val="off">Off</button></div>
    <div class="set-note">The race is paused''')
sub("settings[b.dataset.set] = b.dataset.val; syncSettings(); });","settings[b.dataset.set] = b.dataset.val; if (b.dataset.set === 'shade') C3.autoLow = false; syncSettings(); });")
# ---- overhead scenery
sub("      patFill(pats.turfDaytona, 0.16);\n","      patFill(pats.turfDaytona, 0.16);\n      shadeGround(g, r, 0.17);\n")
sub("if (edge === true) { g.strokeStyle = PAL.edge;","if (edge === true) { g.strokeStyle = 'rgba(14,28,10,0.15)'; for (const w of [3.4, 1.9]) { g.lineWidth = w; g.stroke(); } g.strokeStyle = PAL.edge;")
sub("      // Tri-oval logo, painted on the grass\n","      shadeGround(g, r, 0.10);\n      // Tri-oval logo, painted on the grass\n")
sub("g.strokeStyle = 'rgba(126,205,214,0.11)'; for (const lw of [16, 12, 8, 4]) { g.lineWidth = lw; g.stroke(); } g.restore();",
"g.strokeStyle = 'rgba(126,205,214,0.11)'; for (const lw of [16, 12, 8, 4]) { g.lineWidth = lw; g.stroke(); } g.translate(SUN2.x * 1.6, SUN2.y * 1.6); g.strokeStyle = 'rgba(3,18,30,0.16)'; for (const lw of [7, 4]) { g.lineWidth = lw; g.stroke(); } g.restore();")
i=s.index("      g.fillStyle = 'rgba(6,10,16,0.30)';\n      for (const o of W_BLD) {");j=s.index("      for (let i = 0; i < DAY.veh.length; i += 6) {",i)
s=s[:i]+"      for (const o of W_BLD) shadeBuildingShadow(g, o, r);\n"+s[j:]
sub("g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180);\n      g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(-l / 2 + 0.35, -w / 2 + 0.4, l, w);","shadeVehicleShadow(g, x, y, l, w, deg, type, fine);\n      g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180);")
sub("g.fillStyle = '#111827'; g.fillRect(l / 2 - 1.7, -w * 0.38, 0.7, w * 0.76);\n      }\n","g.fillStyle = '#111827'; g.fillRect(l / 2 - 1.7, -w * 0.38, 0.7, w * 0.76);\n      }\n      if (fine) shadeVehicle(g, l, w, deg);\n")
sub("W = wide ? w : l; if (!wide) g.rotate(Math.PI / 2);","W = wide ? w : l; if (!wide) g.rotate(Math.PI / 2);\n      let turn = o.a * Math.PI / 180 + (wide ? 0 : Math.PI / 2); if (SUN2.y * Math.cos(turn) - SUN2.x * Math.sin(turn) < 0) { turn += Math.PI; g.rotate(Math.PI); }   // bright half of the roof faces the sun")
sub("      g.strokeStyle = 'rgba(30,38,50,0.55)'; g.lineWidth = 0.22; g.strokeRect(-L / 2, -W / 2, L, W);","      shadeRoof(g, L, W, turn, st === 1);\n      g.strokeStyle = 'rgba(30,38,50,0.55)'; g.lineWidth = 0.22; g.strokeRect(-L / 2, -W / 2, L, W);")
sub("        // banking light: upper lane catches the sky\n","        shadeBanking(g, ids);\n        // banking light: upper lane catches the sky\n")
sub("g.save(); g.translate(5, 7); g.fillStyle = 'rgba(6,10,16,0.28)'; band(30, 74); g.fill(); g.restore();","for (const [k, al] of [[1, 0.07], [0.93, 0.08], [0.86, 0.09], [0.79, 0.10]]) { g.save(); g.translate(SUN2.x * 15 * k, SUN2.y * 15 * k); g.fillStyle = `rgba(6,10,20,${al})`; band(30, 74); g.fill(); g.restore(); }")
sub("      // back wall and roof edge of the concourse\n","      shadeStand(g, band, c0, c1);\n      // back wall and roof edge of the concourse\n")
sub("R(P.x0 + 5, P.upY0 + 6, P.x1 + 5, P.backY + 6.5, 'rgba(6,10,16,0.28)'); R(s0 + 6, P.suiteY0 + 6, s1 + 6, P.suiteY1 + 7, 'rgba(6,10,16,0.28)');","for (const k of [1, 0.88]) { R(P.x0 + 8 * k, P.upY0 + 6, P.x1 + 8 * k, P.backY + 10 * k, 'rgba(6,10,20,0.16)'); R(s0 + 10 * k, P.suiteY0 + 6, s1 + 10 * k, P.suiteY1 + 13 * k, 'rgba(6,10,20,0.16)'); }")
sub("      if (fine) for (let x = s0 + 6; x < s1 - 5; x += 13)","      shadePoconoStand(R, P, s0, s1);\n      if (fine) for (let x = s0 + 6; x < s1 - 5; x += 13)")
sub("g.save(); g.translate(0.4, 0.5); g.strokeStyle = 'rgba(0,0,0,0.30)'; g.lineWidth = o.kind === 2 ? 1.6 : 0.7; g.beginPath(); pathOf(g, o.pts); g.stroke(); g.restore();","for (const [k, al] of [[0.55, 0.24], [1.1, 0.15]]) { g.save(); g.translate(SUN2.x * k, SUN2.y * k); g.strokeStyle = `rgba(4,8,18,${al})`; g.lineWidth = o.kind === 2 ? 1.7 : 1.0; g.beginPath(); pathOf(g, o.pts); g.stroke(); g.restore(); }")
sub("g.save(); g.translate(0.5, 0.7); g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.3; strokeNear(g, F, r, 8, true); g.restore();","for (const [k, al, w] of [[0.9, 0.26, 1.5], [1.9, 0.14, 2.2], [3.6, 0.08, 4.4]]) { g.save(); g.translate(SUN2.x * k, SUN2.y * k); g.strokeStyle = `rgba(4,8,18,${al})`; g.lineWidth = w; strokeNear(g, F, r, 14, true); g.restore(); }")
i=s.index("        const s = Math.min(4, h * 0.22);\n");j=s.index("      }\n      // Light poles",i)
s=s[:i]+'''        shadeTreeShadow(g, x, y, rad, h);
        const palm = rad < 2.7 && h > 4, d = rad * (palm ? 3.1 : 2.35);
        g.drawImage(litTree(palm, i / 4), x - d / 2, y - d / 2, d, d);
'''+s[j:]
# ---- overhead cars
i=s.index("      const sx = (timeOfDay === 'sunset' ? 10");j=s.index("      // Blit High-DPI Hand-Illustrated",i)
s=s[:i]+"      shadeCarGround(car, liftOff, liftScale);\n\n"+s[j:]
sub("      ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);\n","      ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);\n      shadeCarBody(car, liftScale);\n")
sub("      ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);\n","      if (car.isPlayer && carJackLift > 0.02) drawJackedCar(spr, drawW, drawH, carJackLift, carJackSide); else ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);\n")
# ---- in-car view
sub("mat.onBeforeCompile = (sh) => {\n        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec2 vWp;')","mat.shadeKey = 'vary' + amt + (stripes ? 's' : '');   // each strength needs its own shader\n      mat.onBeforeCompile = (sh) => {\n        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec2 vWp;')")
sub("add(inf, Lam({ vertexColors: true })); add(tw, Lam({ map: tyre }));","add(inf, Lam({ vertexColors: true })).userData.foot = [2.6, 0.42]; add(tw, Lam({ map: tyre })).userData.foot = [0.9, 0.45];")
sub("g.strokeStyle = 'rgba(18,20,24,0.55)'; g.lineWidth = 2.2; for (const u of [0.305","{ const q = g.createLinearGradient(w * 0.86, 0, w, 0); q.addColorStop(0, 'rgba(6,8,14,0)'); q.addColorStop(1, 'rgba(6,8,14,0.42)'); g.fillStyle = q; g.fillRect(w * 0.86, 0, w * 0.14, h); }   // shade at the foot of the wall\n        g.strokeStyle = 'rgba(18,20,24,0.55)'; g.lineWidth = 2.2; for (const u of [0.305")
sub("C3.scene.add(C3.world = new THREE.Group()); buildWorld3D(C3.world);","C3.scene.add(C3.world = new THREE.Group()); buildWorld3D(C3.world); shadeWorld3D(C3.world);")
sub("S.add(C3.world = new T.Group()); buildWorld3D(C3.world);","S.add(C3.world = new T.Group()); buildWorld3D(C3.world); shadeWorld3D(C3.world);")
sub("C3.ready = true; C3.t = 0;","shadeSetup(); C3.ready = true; C3.t = 0;")
sub("carSkin(c)); m.matrixAutoUpdate = false;","carSkin(c)); shadeCar3D(m, c === player); m.matrixAutoUpdate = false;")
sub("const k = TOD3[timeOfDay]; if (C3.tod === timeOfDay) return; C3.tod = timeOfDay;","const k = TOD3[timeOfDay]; if (C3.tod === timeOfDay) return; C3.tod = timeOfDay; shadeTod(k);")
sub("C3.inSun.position.copy(C3.sunDir).applyQuaternion(q);","C3.inSun.position.copy(C3.sunDir).applyQuaternion(q); shadeFrame(P);")
sub("gl.clear(); gl.render(C3.scene, C3.cam); gl.clearDepth(); gl.render(C3.inScene, C3.inCam);","gl.clear(); gl.render(C3.scene, C3.cam); gl.clearDepth(); if (C3.shadeOn === 'high') gl.shadowMap.needsUpdate = true; gl.render(C3.inScene, C3.inCam);")
# ---- pit stops: the crew jacks up the right side, then the left
sub("let carJackLift = 0;","let carJackLift = 0, carJackSide = 1;   // side on the jack: 1 right, -1 left")
sub("        carJackLift += (targetLift - carJackLift) * Math.min(1, dt * 14);","        carJackSide = pitStrategy === '4tires' && p > 0.5 ? -1 : 1;\n        carJackLift += (targetLift - carJackLift) * Math.min(1, realDt * 11);")
sub("carMatrix(c, M, me ? carJackLift * 0.12 : 0); if (me) { flatTilt(M);","carMatrix(c, M); if (me) { (C3.flatM = C3.flatM || new T.Matrix4()).copy(M); jackTilt(M); flatTilt(M);")
sub("C3.shadow.setMatrixAt(i, far ? hide : M);","C3.shadow.setMatrixAt(i, far ? hide : me ? C3.flatM : M);")
sub("(1 + carJackLift * 0.045)","(1 + carJackLift * 0.012)")
# ---- smoke
i=s.index("          radius: 10 + Math.random() * 8,\n");j=s.index("        });",i)
s=s[:i]+"          radius: 9 + Math.random() * 9,\n          life: 1.0 + Math.random() * 0.8, maxLife: 1.8,\n          kind, v: Math.random() * 3 | 0, spin: Math.random() * 6.283,\n"+s[j:]
sub("function spawnSmoke(x, y, vx = 0, vy = 0, count = 2) {","function spawnSmoke(x, y, vx = 0, vy = 0, count = 2, kind = 'tire') {   // kind: tire, dust, dark, steam")
sub("if (smokePuffs.length > 130) smokePuffs.splice(0, smokePuffs.length - 130);","if (smokePuffs.length > 260) smokePuffs.splice(0, smokePuffs.length - 260);")
sub("if (onGrass && player.speed > 200 && Math.random() < 0.4) spawnSmoke(player.x, player.y, player.vx, player.vy, 1);","if (onGrass && player.speed > 200 && Math.random() < 0.6) spawnSmoke(player.x, player.y, player.vx, player.vy, 1, 'dust');")
sub("if (Math.random() < 0.12) spawnSmoke(c.x, c.y, c.vx, c.vy, 1);","if (Math.random() < 0.12) spawnSmoke(c.x, c.y, c.vx, c.vy, 1, 'steam');")
sub("player.y - Math.cos(player.heading) * 40, player.vx, player.vy, 1);","player.y - Math.cos(player.heading) * 40, player.vx, player.vy, 1, 'dark');")
sub("if (Math.random() < 0.45) spawnSmoke(ai.x, ai.y, ai.vx, ai.vy, 1);","if (Math.random() < 0.8) spawnSmoke(ai.x, ai.y, ai.vx, ai.vy, 2);")
sub("player.speed = approachSpeed(player.speed, PIT_SPEED, 2.2, dt, 6.5);","player.speed = approachSpeed(player.speed, PIT_SPEED, 2.2, dt, 6.5);\n        if (player.speed < PIT_SPEED * 0.55 && Math.random() < 0.7) spawnSmoke(player.x - Math.sin(player.heading) * 34, player.y + Math.cos(player.heading) * 34, 0, 0, 1);   // rear tires spin on the way out")
i=s.index("        const alpha = Math.max(0, (s.life / s.maxLife) * 0.42);");j=s.index("      }\n      ctx.restore();",i);s=s[:i]+"        drawSmokeSprite(s);\n"+s[j:]
i=s.index("fill(C3.smoke, smokePuffs, (q, i, p, k) =>");j=s.index("\n",i);s=s[:i]+"fill(C3.smoke, smokePuffs, putSmoke3D);"+s[j:]
sub("C3.smoke = pts(130, 3.4, puff, false);","C3.smoke = buildSmoke3D(260);")
# ---- lights overhead: one list of lamps, light centred on them, no adding up to white
i=s.index("    function buildStadiumLights(splinePts, track) {");j=s.index("\n    }\n",i)+7;s=s[:i]+s[j:]
sub("stadiumLights = buildStadiumLights(spline, track);","stadiumLights = buildLights();")
i=s.index("      lctx.globalCompositeOperation = 'lighter';");j=s.index("      lctx.restore();",i)
s=s[:i]+"""      lctx.globalCompositeOperation = 'screen';
      const cullDist = Math.hypot(w, h) / camZoom + 750, night = timeOfDay === 'night';
      for (const lt of stadiumLights) if (Math.hypot(lt.poolX - camX, lt.poolY - camY) < cullDist) lightPool(lctx, lt, 1, lt.isPit ? '255,246,220' : '240,246,255', night ? 0.94 : 0.38);
"""+s[j:]
i=s.index("      ctx.globalCompositeOperation = 'lighter';",i);j=s.index("      ctx.restore();\n    }",i);s=s[:i]+"      drawLamps(cullDist);\n"+s[j:]
i=s.index("      for (let i = 0; i < DAY.poles.length; i += 2) {\n        const x = DAY.poles[i] / 10, y = DAY.poles[i + 1] / 10;\n");s=s[:i]+"      if (DAY.id !== 'pocono') for (const t of buildLights()) {\n        const x = t.poleX / PX_M, y = t.poleY / PX_M;\n"+s[s.index("        if (x < r.x0 - 2",i):]
i=s.index("      for (let i = 0; i < DAY.poles.length; i += 2) {");j=s.index("      add(pole, Lam({ vertexColors: true }));",i);s=s[:i]+"      lampPosts(pole, lampPts, steel);\n"+s[j:]
sub("add(pole, Lam({ vertexColors: true }));","C3.poleMesh = add(pole, Lam({ vertexColors: true }));")
sub('mat.blendSrcAlpha = 200;','mat.blendSrcAlpha = 201;')   # ground paint must leave the picture opaque
sub('C3.inSun.intensity = k.sun * 0.62;','C3.inSun.intensity = k.sun * 0.95;')
# more sun, less all-round light, so shapes and shadows read
for a,b in(("sun: 2.7, sky: '#cfe2f7', gnd: '#7a7d6c', amb: 1.75","sun: 3.1, sky: '#cfe2f7', gnd: '#7a7d6c', amb: 1.5"),("sun: 2.5, sky: '#d6b3b8', gnd: '#6d5c50', amb: 1.35","sun: 2.9, sky: '#d6b3b8', gnd: '#6d5c50', amb: 1.35"),("hor: '#101a30'","hor: '#1d2942'"),("fog: '#0b1222', f0: 160","fog: '#141d30', f0: 160")):sub(a,b)
sub("C3.inHemi.intensity = k.amb * k.dash * 1.1;","C3.inHemi.intensity = k.amb * k.dash * 2.3;")
# slow machine: lighter shadows first, then the resolution
sub("if (C3.slow > 0.6 && C3.scale > 0.6 && C3.n > 120) {","if (C3.slow > 0.6 && C3.n > 120 && shadeLevel() === 'high') { C3.autoLow = true; C3.slow = 0; }\n      else if (C3.slow > 0.6 && C3.scale > 0.6 && C3.n > 120) {")
a='    // =========================================================================\n    // 9. MAIN 60 FPS GAME LOOP';sub(a,X+a)
# the infield road has no lamps: a bit of moonlight there, so it can still be seen from above
sub("timeOfDay === 'night' ? 'rgb(36, 44, 64)'","timeOfDay === 'night' ? (trackLayout === 'road' ? 'rgb(92, 106, 142)' : 'rgb(36, 44, 64)')")
s=s.replace('BUILD V25<','BUILD V26C<').replace('(v25)</title>','(v26c)</title>')
open(dst,'w',encoding='utf-8').write(s);print('wrote',dst,len(s))
