/* Five Nights at STONKIES — all of the canvas art, drawn in code. */
const Render = (() => {
  const W = 960;
  const H = 540;
  const FONT = 'ui-monospace, "SF Mono", Menlo, monospace';
  const INFO = {
    start: { cam: 'CAM 01', name: 'SHOW STAGE' },
    L1: { cam: 'CAM 02', name: 'WEST HALL' },
    L2: { cam: 'CAM 03', name: 'WEST CORNER' },
    R1: { cam: 'CAM 04', name: 'EAST HALL' },
    R2: { cam: 'CAM 05', name: 'EAST CORNER' }
  };

  let cv, ctx, noise = [];
  let scv, sctx, sdpr = 1, sw = 0, sh = 0;

  function init() {
    cv = document.getElementById('scene');
    ctx = cv.getContext('2d');
    scv = document.getElementById('scare-canvas');
    sctx = scv.getContext('2d');
    buildNoise();
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () {
      setTimeout(resize, 300);
    });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    sdpr = Math.min(window.devicePixelRatio || 1, 2);
    sw = window.innerWidth;
    sh = window.innerHeight;
    scv.width = Math.round(sw * sdpr);
    scv.height = Math.round(sh * sdpr);
    sctx.setTransform(sdpr, 0, 0, sdpr, 0, 0);
  }

  function buildNoise() {
    for (let k = 0; k < 4; k++) {
      const n = document.createElement('canvas');
      n.width = 160;
      n.height = 90;
      const c = n.getContext('2d');
      const img = c.createImageData(160, 90);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      noise.push(n);
    }
  }

  function rrect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  /* ------------------------------------------------------------------ */
  /* main frame                                                          */
  /* ------------------------------------------------------------------ */

  function draw(s, t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (s.camsUp && s.power > 0) drawCam(s, t);
    else drawOffice(s, t);
  }

  /* ------------------------------------------------------------------ */
  /* office                                                              */
  /* ------------------------------------------------------------------ */

  function drawOffice(s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#151121');
    g.addColorStop(0.5, '#221d30');
    g.addColorStop(1, '#0e0b17');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(200,190,220,0.06)';
    ctx.lineWidth = 2;
    for (let x = 120; x < W; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x, 420);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, W, 36);

    const fg = ctx.createLinearGradient(0, 420, 0, H);
    fg.addColorStop(0, '#181427');
    fg.addColorStop(1, '#0a0814');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 420, W, H - 420);

    ctx.strokeStyle = 'rgba(150,140,185,0.1)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(480 + i * 120, 420);
      ctx.lineTo(480 + i * 300, H);
      ctx.stroke();
    }

    drawSign(t);
    drawDigitalClock(s, t);

    /* the office lamp: a warm pool of light over the desk */
    const amb = ctx.createRadialGradient(480, 260, 30, 480, 260, 580);
    amb.addColorStop(0, 'rgba(255,200,150,0.14)');
    amb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = amb;
    ctx.fillRect(0, 0, W, H);

    drawDoorway('L', s, t);
    drawDoorway('R', s, t);
    drawDesk(s, t);
    drawTorchPool('L', s, t);
    drawTorchPool('R', s, t);
    drawDoorPresence('L', s, t);
    drawDoorPresence('R', s, t);

    /* dust */
    ctx.fillStyle = 'rgba(220,210,190,0.05)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 211 + t * (6 + i % 5)) % W;
      const y = (i * 137 + t * (4 + i % 7)) % H;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawSign(t) {
    const flick = 0.55 + 0.45 * (Math.sin(t * 13) > 0.75 ? 0.5 : 1);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px ' + FONT;
    ctx.shadowColor = 'rgba(210,25,25,0.9)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = 'rgba(226,138,120,' + (0.55 * flick) + ')';
    ctx.fillText('STONKIES', 480, 104);
    ctx.shadowBlur = 6;
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = 'rgba(226,180,168,' + (0.36 * flick) + ')';
    ctx.fillText('P  I  Z  Z  A', 480, 128);
    ctx.restore();
  }

  function drawDigitalClock(s, t) {
    const w = 196;
    const h = 84;
    const x = 480 - w / 2;
    const y = 148;

    /* casing */
    ctx.fillStyle = '#0b0910';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#3a3250';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);

    /* screen */
    const sg = ctx.createLinearGradient(0, y, 0, y + h);
    sg.addColorStop(0, '#1f0709');
    sg.addColorStop(1, '#0a0305');
    ctx.fillStyle = sg;
    ctx.fillRect(x + 7, y + 7, w - 14, h - 14);

    /* the night time, glowing on the wall */
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px ' + FONT;
    ctx.shadowColor = 'rgba(255,36,64,0.9)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(255,96,112,0.96)';
    ctx.fillText(s.clockLabel || '12:00 AM', x + w / 2, y + 45);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.font = '8px ' + FONT;
    ctx.fillStyle = 'rgba(168,86,96,0.55)';
    ctx.fillText('NIGHT CLOCK', x + w / 2, y + 68);

    const on = Math.sin(t * 6) > 0;
    ctx.fillStyle = on ? 'rgba(255,92,110,0.85)' : 'rgba(90,24,32,0.5)';
    ctx.beginPath();
    ctx.arc(x + w - 18, y + h - 16, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDoorway(side, s, t) {
    const w = 214;
    const h = 374;
    const y = 96;
    const x = side === 'L' ? 54 : 692;

    /* hall darkness */
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#070611');
    g.addColorStop(0.7, '#11101f');
    g.addColorStop(1, '#08060e');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    /* hall perspective lines */
    ctx.strokeStyle = 'rgba(140,150,180,0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + h);
    ctx.lineTo(x + 98, y + 232);
    ctx.moveTo(x + w - 40, y + h);
    ctx.lineTo(x + w - 98, y + 232);
    ctx.moveTo(x + 40, y);
    ctx.lineTo(x + 98, y + 140);
    ctx.moveTo(x + w - 40, y);
    ctx.lineTo(x + w - 98, y + 140);
    ctx.stroke();

    /* far wall of the hall */
    ctx.fillStyle = '#15131f';
    ctx.fillRect(x + 98, y + 140, w - 196, 92);
    ctx.strokeStyle = 'rgba(160,170,200,0.12)';
    ctx.strokeRect(x + 98, y + 140, w - 196, 92);

    /* indicator light above the door */
    ctx.fillStyle = s.doors[side] ? '#e02720' : 'rgba(60,220,140,0.65)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y - 14, 5, 0, Math.PI * 2);
    ctx.fill();

    /* frame */
    ctx.strokeStyle = '#332c46';
    ctx.lineWidth = 10;
    ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
    ctx.strokeStyle = 'rgba(150,140,185,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    /* door panel */
    const da = s.doorAnim[side];
    if (da > 0.02) {
      const dh = h * da;
      const dg = ctx.createLinearGradient(0, y, 0, y + dh);
      dg.addColorStop(0, '#2a2536');
      dg.addColorStop(0.6, '#1a1724');
      dg.addColorStop(1, '#242030');
      ctx.fillStyle = dg;
      ctx.fillRect(x, y, w, dh);

      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      for (let yy = y + 16; yy < y + dh - 6; yy += 26) {
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.lineTo(x + w, yy);
        ctx.stroke();
      }
      ctx.fillStyle = '#4b4460';
      ctx.fillRect(x, y + dh - 6, w, 6);
      ctx.fillStyle = 'rgba(200,21,26,0.55)';
      ctx.fillRect(x, y + dh - 14, w, 4);
    }
  }

  function drawTorchPool(side, s, t) {
    if (!s.torch || !s.torch[side] || s.torchLevel <= 0) return;
    const x = side === 'L' ? 54 : 692;
    const w = 214;
    const y = 96;
    const h = 374;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x + w / 2, y + 200, 10, x + w / 2, y + 200, 250);
    g.addColorStop(0, 'rgba(255,232,190,0.52)');
    g.addColorStop(0.45, 'rgba(255,205,135,0.24)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 100, y - 80, w + 200, h + 160);

    /* the beam reaches back into the office */
    ctx.fillStyle = 'rgba(255,225,175,0.1)';
    ctx.beginPath();
    ctx.moveTo(side === 'L' ? 240 : 720, 540);
    ctx.lineTo(x + 24, y);
    ctx.lineTo(x + w - 24, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* the lit doorway frame */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,150,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const dx = x + 20 + ((i * 71) % (w - 40));
      const dy = y + ((t * 24 + i * 37) % 100) * 3.4;
      ctx.fillStyle = 'rgba(255,240,200,' + (0.16 + 0.1 * Math.sin(t * 5 + i)) + ')';
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDoorPresence(side, s, t) {
    const st = s.stonky;
    if (st.room !== side + '2') return;
    if (s.doorAnim[side] > 0.5) return;
    const x = side === 'L' ? 54 : 692;
    const cx = x + 214 / 2;
    ctx.save();
    ctx.translate(cx, 470);
    ctx.scale(1.12, 1.12);
    ctx.fillStyle = 'rgba(4,3,7,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, -96, 60, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 86, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.arc(i * 52, -142, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    const pulse = 0.55 + 0.45 * Math.sin(t * 7);
    ctx.shadowColor = '#ff2a18';
    ctx.shadowBlur = 20;
    ctx.fillStyle = 'rgba(255,58,32,' + pulse + ')';
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.arc(i * 22, -110, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDesk(s, t) {
    const dg = ctx.createLinearGradient(0, 452, 0, H);
    dg.addColorStop(0, '#241e31');
    dg.addColorStop(0.15, '#181324');
    dg.addColorStop(1, '#0c0916');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 452, W, H - 452);
    ctx.fillStyle = 'rgba(150,140,190,0.22)';
    ctx.fillRect(0, 452, W, 2);

    /* the office computer screen, dead centre in front of the player */
    const mx = 236;
    const my = 396;
    const mw = 176;
    const mh = 96;
    ctx.fillStyle = '#0a0912';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#3a3250';
    ctx.lineWidth = 5;
    ctx.strokeRect(mx, my, mw, mh);

    const on = s.camsUp && s.power > 0;
    const sg = ctx.createLinearGradient(0, my, 0, my + mh);
    sg.addColorStop(0, on ? '#0f2419' : '#0a1010');
    sg.addColorStop(1, '#050808');
    ctx.fillStyle = sg;
    ctx.fillRect(mx + 8, my + 8, mw - 16, mh - 16);

    ctx.fillStyle = on ? '#57f08c' : '#b3281f';
    ctx.beginPath();
    ctx.arc(mx + mw - 16, my + mh - 14, 3, 0, Math.PI * 2);
    ctx.fill();

    if (!on) {
      ctx.fillStyle = 'rgba(110,160,130,0.2)';
      ctx.font = '9px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('STANDBY', mx + mw / 2, my + mh / 2);
      ctx.strokeStyle = 'rgba(90,140,110,0.1)';
      for (let y = my + 10; y < my + mh - 10; y += 6) {
        ctx.beginPath();
        ctx.moveTo(mx + 10, y);
        ctx.lineTo(mx + mw - 10, y);
        ctx.stroke();
      }
    }

    /* papers and cups */
    ctx.fillStyle = 'rgba(205,195,175,0.16)';
    ctx.fillRect(70, 486, 90, 26);
    ctx.fillRect(650, 492, 74, 22);
    ctx.fillRect(120, 508, 60, 16);

    /* the desk lamp, lighting the room a little */
    const lx = 604;
    const ly = 418;
    ctx.fillStyle = '#1d1826';
    ctx.fillRect(lx - 3, ly + 22, 6, 24);
    ctx.fillStyle = '#2b2436';
    ctx.beginPath();
    ctx.moveTo(lx - 28, ly + 24);
    ctx.lineTo(lx + 28, ly + 24);
    ctx.lineTo(lx + 15, ly - 6);
    ctx.lineTo(lx - 15, ly - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,225,170,0.85)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 23, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lampGlow = ctx.createRadialGradient(lx, ly + 30, 4, lx, ly + 30, 175);
    lampGlow.addColorStop(0, 'rgba(255,214,150,0.24)');
    lampGlow.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(lx - 190, ly - 70, 380, 280);
    ctx.restore();

    /* the fan */
    const fx = 706;
    const fy = 428;
    const fr = 40;
    ctx.fillStyle = '#16121e';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 48, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241f30';
    ctx.fillRect(fx - 6, fy + 12, 12, 38);

    ctx.strokeStyle = 'rgba(165,158,195,0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(t * 9);
    ctx.fillStyle = 'rgba(165,158,195,0.26)';
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.ellipse(fr * 0.38, 0, fr * 0.34, fr * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#3a3248';
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ------------------------------------------------------------------ */
  /* stonky figure                                                       */
  /* ------------------------------------------------------------------ */

  function figure(x, gy, k, o) {
    o = o || {};
    ctx.save();
    ctx.translate(x, gy);
    ctx.scale(k, k);

    const sh = ctx.createRadialGradient(0, 0, 4, 0, 0, 120);
    sh.addColorStop(0, 'rgba(0,0,0,0.55)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 0, 120, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    /* legs */
    ctx.fillStyle = o.sil ? '#07050a' : '#2e2b21';
    rrect(ctx, -58, -76, 36, 76, 14);
    ctx.fill();
    rrect(ctx, 22, -76, 36, 76, 14);
    ctx.fill();
    /* feet */
    ctx.fillStyle = o.sil ? '#050407' : '#181610';
    rrect(ctx, -64, -14, 48, 16, 8);
    ctx.fill();
    rrect(ctx, 16, -14, 48, 16, 8);
    ctx.fill();

    /* torso */
    const tg = ctx.createLinearGradient(-70, -230, 70, -60);
    if (o.sil) {
      tg.addColorStop(0, '#0a0810');
      tg.addColorStop(1, '#050408');
    } else {
      tg.addColorStop(0, '#3d392b');
      tg.addColorStop(0.6, '#2c2920');
      tg.addColorStop(1, '#1a1812');
    }
    ctx.fillStyle = tg;
    rrect(ctx, -66, -222, 132, 156, 40);
    ctx.fill();

    ctx.fillStyle = o.sil ? 'rgba(0,0,0,0)' : 'rgba(150,142,112,0.22)';
    rrect(ctx, -40, -196, 80, 108, 32);
    ctx.fill();

    /* bow tie */
    ctx.fillStyle = o.sil ? '#1a0305' : '#8c1418';
    ctx.beginPath();
    ctx.moveTo(0, -196);
    ctx.lineTo(-22, -206);
    ctx.lineTo(-22, -186);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -196);
    ctx.lineTo(22, -206);
    ctx.lineTo(22, -186);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(0, -196, 6, 0, Math.PI * 2);
    ctx.fill();

    /* arms */
    ctx.fillStyle = o.sil ? '#08060b' : '#333026';
    rrect(ctx, -99, -210, 30, 118, 15);
    ctx.fill();
    rrect(ctx, 69, -210, 30, 118, 15);
    ctx.fill();
    ctx.fillStyle = o.sil ? '#07050a' : '#242117';
    ctx.beginPath();
    ctx.arc(-84, -92, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(84, -92, 16, 0, Math.PI * 2);
    ctx.fill();

    /* head */
    const hg = ctx.createRadialGradient(-16, -290, 6, 0, -262, 66);
    if (o.sil) {
      hg.addColorStop(0, '#0d0a12');
      hg.addColorStop(1, '#050408');
    } else {
      hg.addColorStop(0, '#5c5643');
      hg.addColorStop(0.55, '#413c2d');
      hg.addColorStop(1, '#211e15');
    }
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0, -262, 54, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    /* ears */
    ctx.fillStyle = o.sil ? '#08060b' : '#38342a';
    ctx.beginPath();
    ctx.arc(-46, -306, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(46, -306, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = o.sil ? '#050407' : '#1c1a12';
    ctx.beginPath();
    ctx.arc(-46, -306, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(46, -306, 9, 0, Math.PI * 2);
    ctx.fill();

    /* muzzle */
    ctx.fillStyle = o.sil ? '#0b0910' : '#655f47';
    ctx.beginPath();
    ctx.ellipse(0, -242, 36, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    /* nose */
    ctx.fillStyle = '#14110c';
    ctx.beginPath();
    ctx.moveTo(0, -252);
    ctx.quadraticCurveTo(-8, -244, 0, -240);
    ctx.quadraticCurveTo(8, -244, 0, -252);
    ctx.fill();

    /* grin */
    if (!o.sil) {
      ctx.strokeStyle = 'rgba(20,16,12,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -242, 22, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = 'rgba(225,215,190,0.55)';
      for (let i = -2; i <= 2; i++) ctx.fillRect(i * 8 - 2, -238, 4, 5);
    }

    /* eyes */
    if (o.glow !== false) {
      const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 180);
      ctx.save();
      ctx.shadowColor = '#ff2a18';
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(255,64,36,' + pulse + ')';
      ctx.beginPath();
      ctx.arc(-19, -272, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19, -272, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,210,0.95)';
      ctx.beginPath();
      ctx.arc(-19, -272, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19, -272, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* camera feed                                                         */
  /* ------------------------------------------------------------------ */

  function drawCam(s, t) {
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, W, H);

    drawRoom(s.camRoom, s, t);
    if (s.stonky.room === s.camRoom) drawRoomStonky(s.camRoom, s, t);

    ctx.fillStyle = 'rgba(70,130,90,0.09)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);

    const tile = noise[(Math.random() * noise.length) | 0];
    ctx.save();
    ctx.globalAlpha = 0.12 + Math.random() * 0.05;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tile, -20, -20, W + 40, H + 40);
    ctx.restore();

    const rollY = ((t * 100) % (H + 140)) - 140;
    const rg = ctx.createLinearGradient(0, rollY, 0, rollY + 90);
    rg.addColorStop(0, 'rgba(255,255,255,0)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, rollY, W, 90);

    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    drawCamHud(s, t);
  }

  function drawCamHud(s, t) {
    const info = INFO[s.camRoom] || INFO.start;
    ctx.save();
    ctx.textAlign = 'left';

    const blink = Math.sin(t * 4) > 0 ? 1 : 0.25;
    ctx.fillStyle = 'rgba(230,60,40,' + blink + ')';
    ctx.beginPath();
    ctx.arc(46, 44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,230,220,0.75)';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('REC', 62, 49);

    ctx.font = 'bold 24px ' + FONT;
    ctx.fillStyle = 'rgba(225,235,225,0.82)';
    ctx.fillText(info.cam, 40, 86);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = 'rgba(190,205,190,0.55)';
    ctx.fillText(info.name, 40, 106);

    ctx.strokeStyle = 'rgba(220,235,220,0.35)';
    ctx.lineWidth = 2;
    const b = 26;
    ctx.beginPath();
    ctx.moveTo(20, 20 + b); ctx.lineTo(20, 20); ctx.lineTo(20 + b, 20);
    ctx.moveTo(W - 20 - b, 20); ctx.lineTo(W - 20, 20); ctx.lineTo(W - 20, 20 + b);
    ctx.moveTo(20, H - 20 - b); ctx.lineTo(20, H - 20); ctx.lineTo(20 + b, H - 20);
    ctx.moveTo(W - 20 - b, H - 20); ctx.lineTo(W - 20, H - 20); ctx.lineTo(W - 20, H - 20 - b);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = 'rgba(220,210,190,0.7)';
    ctx.fillText('POWER ' + Math.round(s.power) + '%', W - 40, 50);
    ctx.fillStyle = 'rgba(190,205,190,0.45)';
    ctx.fillText('TORCH ' + Math.round(s.torchLevel) + '%', W - 40, 70);

    if (s.stonky.room === s.camRoom) {
      ctx.fillStyle = 'rgba(230,80,60,' + (0.6 + 0.3 * Math.sin(t * 5)) + ')';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText('MOTION FROZEN', W - 40, 96);
    }

    if (s.power < 25) {
      ctx.fillStyle = 'rgba(255,60,50,' + (0.55 + 0.45 * Math.sin(t * 8)) + ')';
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText('LOW POWER', W - 40, 120);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* rooms                                                               */
  /* ------------------------------------------------------------------ */

  function drawRoom(key, s, t) {
    if (key === 'start') return roomStage(t);
    if (key === 'L1' || key === 'R1') return roomHall(t);
    return roomCorner(key, t);
  }

  function roomStage(t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1a0e14');
    bg.addColorStop(1, '#070405');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (let x = 0; x < W; x += 44) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x + 38, 0, 6, H);
      ctx.fillStyle = 'rgba(130,30,50,0.05)';
      ctx.fillRect(x, 0, 44, H);
    }

    ctx.fillStyle = '#121016';
    ctx.fillRect(0, 356, W, H - 356);
    ctx.fillStyle = '#201b27';
    ctx.fillRect(0, 356, W, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 348, W, 12);

    const sp = ctx.createRadialGradient(480, 40, 20, 480, 40, 470);
    sp.addColorStop(0, 'rgba(255,200,140,0.14)');
    sp.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px ' + FONT;
    ctx.fillStyle = 'rgba(90,20,26,0.5)';
    ctx.shadowColor = 'rgba(220,30,30,0.45)';
    ctx.shadowBlur = 22;
    ctx.fillText('STONKIES', 480, 116);
    ctx.restore();

    ctx.strokeStyle = 'rgba(160,160,180,0.18)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 380);
    ctx.lineTo(160, 300);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(300, 380);
    ctx.lineTo(320, 300);
    ctx.stroke();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = -1; i <= 1; i += 2) {
      const x = 480 + i * 200;
      const lg = ctx.createLinearGradient(x, 70, x, 356);
      lg.addColorStop(0, 'rgba(255,210,150,0.08)');
      lg.addColorStop(1, 'rgba(255,210,150,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(x - 16, 70);
      ctx.lineTo(x + 16, 70);
      ctx.lineTo(x + 120, 356);
      ctx.lineTo(x - 120, 356);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function roomHall(t) {
    const vx = 480;
    const vy = 240;
    ctx.fillStyle = '#08070c';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0e0c15';
    ctx.fillRect(vx - 84, vy - 54, 168, 122);

    ctx.beginPath();
    ctx.moveTo(-10, H + 10);
    ctx.lineTo(W + 10, H + 10);
    ctx.lineTo(vx + 84, vy + 68);
    ctx.lineTo(vx - 84, vy + 68);
    ctx.closePath();
    ctx.fillStyle = '#0b0a11';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(vx - 84, vy - 54);
    ctx.lineTo(vx - 84, vy + 68);
    ctx.lineTo(-10, H + 10);
    ctx.closePath();
    ctx.fillStyle = '#0d0b14';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W + 10, -10);
    ctx.lineTo(vx + 84, vy - 54);
    ctx.lineTo(vx + 84, vy + 68);
    ctx.lineTo(W + 10, H + 10);
    ctx.closePath();
    ctx.fillStyle = '#0c0a12';
    ctx.fill();

    ctx.strokeStyle = 'rgba(140,155,190,0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const xr = -10 + (W + 20) * i / 4;
      const xt = vx - 84 + 168 * i / 4;
      ctx.beginPath();
      ctx.moveTo(xr, H + 10);
      ctx.lineTo(xt, vy + 68);
      ctx.stroke();
    }

    const lg = ctx.createRadialGradient(vx, vy - 70, 6, vx, vy - 70, 230);
    lg.addColorStop(0, 'rgba(255,230,180,0.13)');
    lg.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0a0810';
    ctx.fillRect(40, 250, 90, 240);
    ctx.fillRect(W - 130, 250, 90, 240);
    ctx.strokeStyle = 'rgba(160,160,190,0.12)';
    ctx.strokeRect(40, 250, 90, 240);
    ctx.strokeRect(W - 130, 250, 90, 240);

    ctx.fillStyle = 'rgba(200,50,60,0.12)';
    ctx.fillRect(vx - 50, vy - 40, 100, 60);
    ctx.fillStyle = 'rgba(200,150,140,0.4)';
    ctx.font = '9px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('STONKIES', vx, vy - 8);
  }

  function roomCorner(key, t) {
    ctx.fillStyle = '#0a0810';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0e0c15';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(556, 74);
    ctx.lineTo(556, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0b0a12';
    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(556, 74);
    ctx.lineTo(556, H);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(150,160,195,0.1)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(556, 74);
    ctx.lineTo(556, H);
    ctx.stroke();

    const vx = key === 'L2' ? 320 : 700;

    ctx.fillStyle = '#100e16';
    rrect(ctx, vx - 90, 250, 180, 96, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,160,190,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(vx - 90, 250, 180, 96);
    for (let y = 258; y < 344; y += 12) {
      ctx.beginPath();
      ctx.moveTo(vx - 84, y);
      ctx.lineTo(vx + 84, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(150,160,190,0.1)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(vx + 120, 90);
    ctx.lineTo(vx + 120, 330);
    ctx.lineTo(vx + 170, 360);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120,125,150,0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.quadraticCurveTo(280, 190, 556, 150);
    ctx.stroke();

    const fl = 0.5 + 0.5 * Math.sin(t * 21);
    const lg = ctx.createRadialGradient(vx, 200, 4, vx, 200, 210);
    lg.addColorStop(0, 'rgba(255,235,190,' + (0.16 * fl) + ')');
    lg.addColorStop(1, 'rgba(255,235,190,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  }

  function drawRoomStonky(key, s, t) {
    if (key === 'start') {
      figure(480, 402, 1.0, { glow: true });
    } else if (key === 'L1' || key === 'R1') {
      figure(key === 'L1' ? 360 : 600, 420, 0.95, { glow: true });
    } else {
      figure(key === 'L2' ? 380 : 640, 540, 1.9, { glow: true });
    }
  }

  /* ------------------------------------------------------------------ */
  /* the jumpscare                                                       */
  /* ------------------------------------------------------------------ */

  function drawScare(p) {
    if (!sctx || !sw || !sh) return;
    const c = sctx;

    c.save();
    c.setTransform(sdpr, 0, 0, sdpr, 0, 0);
    c.fillStyle = '#000';
    c.fillRect(0, 0, sw, sh);

    c.save();
    c.translate(sw / 2, sh / 2);
    const bg = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(sw, sh) * 0.8);
    bg.addColorStop(0, 'rgba(110,0,0,0.5)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = bg;
    c.fillRect(-sw, -sh, sw * 2, sh * 2);
    c.restore();

    const amp = 16;
    c.save();
    c.translate((Math.random() * 2 - 1) * amp, (Math.random() * 2 - 1) * amp);
    c.translate(sw / 2, sh / 2 + Math.min(sw, sh) * 0.04);
    const R = Math.min(sw, sh) * 0.32;
    const zoom = 0.88 + Math.min(1, p * 2.5) * 0.2;
    c.scale(zoom, zoom);
    drawFace(c, R);
    c.restore();

    if (p < 0.1) {
      c.fillStyle = 'rgba(255,255,255,' + (0.9 - p / 0.1 * 0.9) + ')';
      c.fillRect(0, 0, sw, sh);
    }

    const tile = noise[(Math.random() * noise.length) | 0];
    c.globalAlpha = 0.18;
    c.imageSmoothingEnabled = false;
    c.drawImage(tile, 0, 0, sw, sh);
    c.globalAlpha = 1;

    const vg = c.createRadialGradient(sw / 2, sh / 2, Math.min(sw, sh) * 0.18, sw / 2, sh / 2, Math.max(sw, sh) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.92)');
    c.fillStyle = vg;
    c.fillRect(0, 0, sw, sh);

    if (p > 2.55) {
      c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (p - 2.55) / 0.6) + ')';
      c.fillRect(0, 0, sw, sh);
    }
    c.restore();
  }

  function bloodDrip(c, x, y, len, wid) {
    c.fillStyle = '#a5110c';
    c.beginPath();
    c.moveTo(x - wid, y);
    c.quadraticCurveTo(x - wid * 0.8, y + len * 0.75, x, y + len);
    c.quadraticCurveTo(x + wid * 0.8, y + len * 0.75, x + wid, y);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(230,40,30,0.7)';
    c.beginPath();
    c.arc(x - wid * 0.2, y + len * 0.35, wid * 0.4, 0, Math.PI * 2);
    c.fill();
  }

  function drawFace(c, R) {
    /* head */
    const hg = c.createRadialGradient(-R * 0.25, -R * 0.4, R * 0.12, 0, 0, R * 1.3);
    hg.addColorStop(0, '#6d684f');
    hg.addColorStop(0.5, '#46412f');
    hg.addColorStop(1, '#17140d');
    c.fillStyle = hg;
    c.beginPath();
    c.ellipse(0, 0, R * 1.04, R * 1.14, 0, 0, Math.PI * 2);
    c.fill();

    /* ears */
    for (let i = -1; i <= 1; i += 2) {
      c.fillStyle = '#3a3628';
      c.beginPath();
      c.ellipse(i * R * 0.86, -R * 0.84, R * 0.33, R * 0.36, i * 0.35, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#241f15';
      c.beginPath();
      c.ellipse(i * R * 0.86, -R * 0.84, R * 0.17, R * 0.19, i * 0.35, 0, Math.PI * 2);
      c.fill();
    }

    /* angry brows */
    for (let i = -1; i <= 1; i += 2) {
      c.fillStyle = 'rgba(10,8,5,0.72)';
      c.beginPath();
      c.moveTo(i * R * 0.78, -R * 0.46);
      c.quadraticCurveTo(i * R * 0.4, -R * 0.62, i * R * 0.1, -R * 0.34);
      c.quadraticCurveTo(i * R * 0.42, -R * 0.44, i * R * 0.78, -R * 0.3);
      c.closePath();
      c.fill();
    }

    /* eyes */
    for (let i = -1; i <= 1; i += 2) {
      c.fillStyle = '#070506';
      c.beginPath();
      c.ellipse(i * R * 0.42, -R * 0.13, R * 0.28, R * 0.25, i * -0.08, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.shadowColor = '#ff2a18';
      c.shadowBlur = R * 0.34;
      const eg = c.createRadialGradient(i * R * 0.4, -R * 0.11, R * 0.02, i * R * 0.4, -R * 0.11, R * 0.13);
      eg.addColorStop(0, '#fffdf5');
      eg.addColorStop(0.6, '#f5d9c0');
      eg.addColorStop(1, '#d8a882');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(i * R * 0.4, -R * 0.11, R * 0.115, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#100404';
      c.beginPath();
      c.arc(i * R * 0.41, -R * 0.11, R * 0.05, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    /* muzzle */
    const mg = c.createRadialGradient(0, R * 0.3, R * 0.1, 0, R * 0.45, R * 0.72);
    mg.addColorStop(0, '#746e56');
    mg.addColorStop(1, '#494432');
    c.fillStyle = mg;
    c.beginPath();
    c.ellipse(0, R * 0.44, R * 0.72, R * 0.5, 0, 0, Math.PI * 2);
    c.fill();

    /* nose */
    c.fillStyle = '#191510';
    c.beginPath();
    c.moveTo(0, R * 0.14);
    c.quadraticCurveTo(-R * 0.13, R * 0.26, 0, R * 0.29);
    c.quadraticCurveTo(R * 0.13, R * 0.26, 0, R * 0.14);
    c.fill();

    /* the open maw */
    c.beginPath();
    c.moveTo(-R * 0.54, R * 0.42);
    c.quadraticCurveTo(0, R * 0.28, R * 0.54, R * 0.42);
    c.quadraticCurveTo(R * 0.46, R * 1.12, 0, R * 1.18);
    c.quadraticCurveTo(-R * 0.46, R * 1.12, -R * 0.54, R * 0.42);
    c.closePath();
    c.fillStyle = '#130307';
    c.fill();

    const tg = c.createRadialGradient(0, R * 0.85, R * 0.02, 0, R * 0.9, R * 0.4);
    tg.addColorStop(0, 'rgba(120,10,20,0.55)');
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = tg;
    c.beginPath();
    c.ellipse(0, R * 0.85, R * 0.36, R * 0.26, 0, 0, Math.PI * 2);
    c.fill();

    /* upper teeth and fangs */
    const upper = [-0.44, -0.26, -0.08, 0.08, 0.26, 0.44];
    for (let i = 0; i < upper.length; i++) {
      const x = upper[i] * R;
      const y = R * 0.42 + Math.abs(x) * 0.1;
      const len = R * ((i === 0 || i === 5) ? 0.44 : 0.26);
      c.fillStyle = '#e5dcc4';
      c.beginPath();
      c.moveTo(x - R * 0.075, y);
      c.lineTo(x + R * 0.075, y);
      c.lineTo(x, y + len);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(90,80,60,0.35)';
      c.beginPath();
      c.moveTo(x, y + len * 0.55);
      c.lineTo(x + R * 0.075, y);
      c.lineTo(x, y + len);
      c.closePath();
      c.fill();
    }

    /* lower teeth */
    const lower = [-0.34, -0.17, 0, 0.17, 0.34];
    for (let i = 0; i < lower.length; i++) {
      const x = lower[i] * R;
      const y = R * 1.04;
      c.fillStyle = '#d9cfb6';
      c.beginPath();
      c.moveTo(x - R * 0.065, y);
      c.lineTo(x + R * 0.065, y);
      c.lineTo(x, y - R * 0.2);
      c.closePath();
      c.fill();
    }

    /* blood smears */
    c.fillStyle = 'rgba(120,8,6,0.55)';
    c.beginPath();
    c.ellipse(-R * 0.62, R * 0.62, R * 0.2, R * 0.12, 0.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(R * 0.6, R * 0.56, R * 0.22, R * 0.13, -0.4, 0, Math.PI * 2);
    c.fill();

    /* blood from the fangs */
    for (let i = -1; i <= 1; i += 2) {
      const x = i * R * 0.44;
      const y = R * 0.42 + Math.abs(x) * 0.1 + R * 0.44;
      bloodDrip(c, x, y, R * 0.5 + (i > 0 ? R * 0.12 : 0), R * 0.06);
    }
    /* blood down the muzzle */
    bloodDrip(c, -R * 0.16, R * 1.16, R * 0.38, R * 0.05);
    bloodDrip(c, R * 0.02, R * 1.18, R * 0.52, R * 0.06);
    bloodDrip(c, R * 0.22, R * 1.16, R * 0.3, R * 0.045);

    /* cracks */
    c.strokeStyle = 'rgba(12,9,6,0.6)';
    c.lineWidth = R * 0.02;
    c.beginPath();
    c.moveTo(-R * 0.7, -R * 0.6);
    c.lineTo(-R * 0.55, -R * 0.38);
    c.lineTo(-R * 0.62, -R * 0.22);
    c.stroke();
    c.beginPath();
    c.moveTo(R * 0.66, -R * 0.7);
    c.lineTo(R * 0.58, -R * 0.5);
    c.stroke();

    /* rim light */
    c.save();
    c.globalCompositeOperation = 'lighter';
    const rim = c.createLinearGradient(-R, 0, R, 0);
    rim.addColorStop(0, 'rgba(200,20,10,0.12)');
    rim.addColorStop(0.5, 'rgba(0,0,0,0)');
    rim.addColorStop(1, 'rgba(200,20,10,0.1)');
    c.fillStyle = rim;
    c.fillRect(-R * 1.1, -R * 1.2, R * 2.2, R * 2.4);
    c.restore();
  }

  return { init, draw, drawScare };
})();
