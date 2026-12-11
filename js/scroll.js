'use strict';
/*
 * The proclamation scroll: a parchment announcing one pick from the graveyard, saved as a PNG.
 * It is drawn smoothly at 1200x1600 on a transparent background; the illustration reuses the
 * game's pixel sprites, scaled up with crisp pixels.
 */
const Scroll = (() => {
  const W = 1200, H = 1600, CX = W / 2;
  const SHEET = { left: 130, right: 1070, top: 110, bottom: 1490 };
  const ROLL = { left: 90, right: 1110, r: 48 };
  const BORDER = { left: 170, right: 1030, top: 190, bottom: 1410 };
  const GOTHIC = '"Pirata One", Georgia, serif'; // falls back to the serif when the web font is unavailable
  const SERIF = 'Georgia, "Times New Roman", serif';
  const INK = '#3b2412';
  const RED = '#7d1020';
  const GOLD = '#a8822a';
  const TEXT_WIDTH = 760;
  const SPRITE_SCALE = 3;

  // ---------------------------------------------------------------- dates and names

  function validDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? null : d;
  }

  // The standup week starts on the first Monday after the day of the pick.
  function weekOf(picked) {
    const ahead = (8 - picked.getDay()) % 7 || 7;
    return new Date(picked.getFullYear(), picked.getMonth(), picked.getDate() + ahead);
  }

  const longDate = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function fileName(name, week) {
    const slug = String(name)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'winner';
    return `scrum-monster-${slug}${week ? `-week-of-${isoDay(week)}` : ''}.png`;
  }

  // ---------------------------------------------------------------- parchment

  // The sheet's outline, with slightly ragged sides. Seeded, so the fill and the clip match.
  function sheetPath(g) {
    const rand = Art.rng(1337);
    const { left, right, top, bottom } = SHEET;
    g.beginPath();
    g.moveTo(left, top);
    g.lineTo(right, top);
    for (let y = top + 30; y < bottom; y += 30) g.lineTo(right + (rand() - 0.5) * 6, y);
    g.lineTo(right, bottom);
    g.lineTo(left, bottom);
    for (let y = bottom - 30; y > top; y -= 30) g.lineTo(left + (rand() - 0.5) * 6, y);
    g.closePath();
  }

  function drawSheet(g) {
    const { left, right, top, bottom } = SHEET;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 8;
    sheetPath(g);
    const across = g.createLinearGradient(left, 0, right, 0);
    across.addColorStop(0, '#d6b981');
    across.addColorStop(0.12, '#ecd7a6');
    across.addColorStop(0.5, '#f6e7c1');
    across.addColorStop(0.88, '#ecd7a6');
    across.addColorStop(1, '#d6b981');
    g.fillStyle = across;
    g.fill();
    g.restore();

    g.save();
    sheetPath(g);
    g.clip();
    // Age: darker towards the edges, a few stains and a speckle of fibres.
    const age = g.createRadialGradient(CX, H / 2, 300, CX, H / 2, 900);
    age.addColorStop(0, 'rgba(120,70,20,0)');
    age.addColorStop(1, 'rgba(120,70,20,0.28)');
    g.fillStyle = age;
    g.fillRect(0, 0, W, H);
    const rand = Art.rng(42);
    for (let i = 0; i < 9; i++) {
      const x = left + rand() * (right - left), y = top + rand() * (bottom - top), r = 40 + rand() * 110;
      const stain = g.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, 'rgba(150,100,40,0.10)');
      stain.addColorStop(0.7, 'rgba(150,100,40,0.05)');
      stain.addColorStop(1, 'rgba(150,100,40,0)');
      g.fillStyle = stain;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(90,55,20,${(0.04 + rand() * 0.08).toFixed(3)})`;
      g.fillRect(left + rand() * (right - left), top + rand() * (bottom - top), 1 + rand() * 2, 1);
    }
    // The rolls cast a shadow onto the sheet.
    for (const [y, dir] of [[top + ROLL.r, 1], [bottom - ROLL.r, -1]]) {
      const shade = g.createLinearGradient(0, y, 0, y + dir * 40);
      shade.addColorStop(0, 'rgba(70,35,10,0.35)');
      shade.addColorStop(1, 'rgba(70,35,10,0)');
      g.fillStyle = shade;
      g.fillRect(left, Math.min(y, y + dir * 40), right - left, 40);
    }
    g.restore();
  }

  // A red rule and a gold rule with square corners, like the verdict box in the game.
  function drawBorder(g) {
    const { left, right, top, bottom } = BORDER;
    g.strokeStyle = RED;
    g.lineWidth = 5;
    g.strokeRect(left, top, right - left, bottom - top);
    g.strokeStyle = GOLD;
    g.lineWidth = 2;
    g.strokeRect(left + 12, top + 12, right - left - 24, bottom - top - 24);
    g.fillStyle = GOLD;
    for (const [x, y] of [[left, top], [right, top], [left, bottom], [right, bottom]]) g.fillRect(x - 8, y - 8, 16, 16);
  }

  // A rolled end of the scroll, with a wooden handle poking out of each side.
  function drawRoll(g, cy) {
    const { left, right, r } = ROLL;
    const capRx = 16;

    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    const body = g.createLinearGradient(0, cy - r, 0, cy + r);
    body.addColorStop(0, '#a5814c');
    body.addColorStop(0.3, '#ead4a2');
    body.addColorStop(0.45, '#f7e9c6');
    body.addColorStop(0.75, '#c9a66c');
    body.addColorStop(1, '#7a5a30');
    g.fillStyle = body;
    g.fillRect(left, cy - r, right - left, r * 2);
    g.restore();

    for (const end of [left, right]) {
      // The end of the roll, showing the paper's spiral.
      const cap = g.createRadialGradient(end, cy, 2, end, cy, r);
      cap.addColorStop(0, '#c9a66c');
      cap.addColorStop(1, '#e6cf9c');
      g.fillStyle = cap;
      g.beginPath();
      g.ellipse(end, cy, capRx, r, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(110,80,40,0.7)';
      g.lineWidth = 2;
      g.stroke();
      g.lineWidth = 1.5;
      for (const k of [0.75, 0.5, 0.28]) {
        g.beginPath();
        g.ellipse(end, cy + (1 - k) * 4, capRx * k, r * k, 0, 0, Math.PI * 2);
        g.stroke();
      }

      // The handle.
      const dir = end === left ? -1 : 1;
      const knobX = end + dir * 46;
      const rod = g.createLinearGradient(0, cy - 13, 0, cy + 13);
      rod.addColorStop(0, '#6b4224');
      rod.addColorStop(0.4, '#9a6a3c');
      rod.addColorStop(1, '#3a2010');
      g.fillStyle = rod;
      g.fillRect(Math.min(end, knobX), cy - 13, 46, 26);
      const knob = g.createRadialGradient(knobX - 8, cy - 10, 2, knobX, cy, 26);
      knob.addColorStop(0, '#b78550');
      knob.addColorStop(0.5, '#7a4a26');
      knob.addColorStop(1, '#3a2010');
      g.fillStyle = knob;
      g.beginPath();
      g.arc(knobX, cy, 26, 0, Math.PI * 2);
      g.fill();
    }

    // A highlight along the roll.
    g.fillStyle = 'rgba(255,250,235,0.35)';
    g.fillRect(left + capRx, cy - r * 0.45, right - left - capRx * 2, 3);
  }

  // ---------------------------------------------------------------- decoration

  function divider(g, y) {
    g.strokeStyle = 'rgba(59,36,18,0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(CX - 230, y);
    g.lineTo(CX - 22, y);
    g.moveTo(CX + 22, y);
    g.lineTo(CX + 230, y);
    g.stroke();
    g.fillStyle = RED;
    g.beginPath();
    g.moveTo(CX, y - 9);
    g.lineTo(CX + 12, y);
    g.lineTo(CX, y + 9);
    g.lineTo(CX - 12, y);
    g.closePath();
    g.fill();
  }

  // Centred text, shrunk until it fits the width.
  function text(g, str, y, { size, family = SERIF, style = '', color = INK, max = TEXT_WIDTH, min = 18 }) {
    let px = size;
    for (;;) {
      g.font = `${style} ${px}px ${family}`.trim();
      if (px <= min || g.measureText(str).width <= max) break;
      px -= 2;
    }
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(str, CX, y);
  }

  // The monster holding the winner aloft, as in the verdict scene. The game draws the catch at half the
  // monster's scale; here both are at double size, so the winner is easy to see.
  function drawIllustration(g, style, xmas, top) {
    const triumph = Art.monster(xmas).triumph;
    const held = Art.villager(style, xmas).held[0];
    const lift = held.height * 2 - 4; // the catch overlaps the top of the fist
    const [scene, sg] = Art.canvas(triumph.width * 2, triumph.height * 2 + lift);
    sg.drawImage(triumph, 0, lift, triumph.width * 2, triumph.height * 2);
    sg.drawImage(held, 5, 0, held.width * 2, held.height * 2); // body centred over the fist

    const w = scene.width * SPRITE_SCALE, h = scene.height * SPRITE_SCALE;
    const x = Math.round(CX - w / 2);
    const feet = x + 27 * SPRITE_SCALE; // the middle of the monster's stance
    g.fillStyle = 'rgba(70,35,10,0.22)';
    g.beginPath();
    g.ellipse(feet, top + h - 4, 80, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.imageSmoothingEnabled = false;
    g.drawImage(scene, x, top, w, h);
    g.imageSmoothingEnabled = true;
  }

  // A smooth, slightly lumpy closed curve through points around a centre.
  function blob(g, cx, cy, radius, wobble, seed) {
    const rand = Art.rng(seed);
    const pts = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2, r = radius + (rand() - 0.5) * wobble;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    g.beginPath();
    g.moveTo(...mid(pts[pts.length - 1], pts[0]));
    pts.forEach((p, i) => g.quadraticCurveTo(p[0], p[1], ...mid(p, pts[(i + 1) % pts.length])));
    g.closePath();
  }

  function hollyLeaf(g, x, y, angle, len) {
    const w = len * 0.3, spikes = 4, step = len / (spikes + 1);
    const profile = u => Math.pow(Math.sin(Math.PI * u), 0.8);
    const edge = [];
    for (let i = 1; i <= spikes; i++) {
      const xs = i * step, xv = xs - step / 2;
      edge.push([xv, w * profile(xv / len) * 0.7], [xs, w * profile(xs / len) * 1.1]);
    }
    edge.push([len - step / 2, w * profile(1 - step / 2 / len) * 0.7]);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 0);
    for (const [px, py] of edge) g.lineTo(px, -py);
    g.lineTo(len, 0);
    for (const [px, py] of [...edge].reverse()) g.lineTo(px, py);
    g.closePath();
    const leaf = g.createLinearGradient(0, -w, 0, w);
    leaf.addColorStop(0, '#2f8a44');
    leaf.addColorStop(1, '#155226');
    g.fillStyle = leaf;
    g.fill();
    g.strokeStyle = '#0e3a1a';
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(4, 0);
    g.lineTo(len - 8, 0);
    g.strokeStyle = 'rgba(190,230,170,0.5)';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
  }

  function berry(g, x, y) {
    const shine = g.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
    shine.addColorStop(0, '#ff6a6a');
    shine.addColorStop(0.5, '#c8202c');
    shine.addColorStop(1, '#7a0c14');
    g.fillStyle = shine;
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.fill();
  }

  // A red wax seal with ribbon tails, and a sprig of holly either side at Christmas.
  function drawSeal(g, cx, cy, xmas) {
    for (const angle of [0.32, -0.32]) {
      g.save();
      g.translate(cx, cy);
      g.rotate(angle);
      const band = g.createLinearGradient(-20, 0, 20, 0);
      band.addColorStop(0, '#5e0c18');
      band.addColorStop(0.5, '#a01c2e');
      band.addColorStop(1, '#5e0c18');
      g.fillStyle = band;
      g.shadowColor = 'rgba(40,10,10,0.35)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 3;
      g.beginPath();
      g.moveTo(-20, 0);
      g.lineTo(20, 0);
      g.lineTo(20, 150);
      g.lineTo(0, 128);
      g.lineTo(-20, 150);
      g.closePath();
      g.fill();
      g.restore();
    }

    if (xmas) {
      // Two leaves fanning up and out from under each side of the seal (angles for the left; the right mirrors them).
      for (const dir of [-1, 1]) {
        for (const angle of [-2.85, -2.25]) hollyLeaf(g, cx + dir * 36, cy - 36, dir < 0 ? angle : Math.PI - angle, 80);
      }
    }

    const R = 66;
    g.save();
    g.shadowColor = 'rgba(40,10,10,0.45)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    const wax = g.createRadialGradient(cx - 18, cy - 20, 6, cx, cy, R + 6);
    wax.addColorStop(0, '#d8404e');
    wax.addColorStop(0.5, '#a51a2c');
    wax.addColorStop(1, '#6a0a16');
    g.fillStyle = wax;
    blob(g, cx, cy, R, 12, 9);
    g.fill();
    g.restore();

    g.strokeStyle = 'rgba(70,5,12,0.7)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, R * 0.7, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(255,170,170,0.3)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, R * 0.7 + 3, Math.PI * 1.05, Math.PI * 1.6);
    g.stroke();
    g.font = `56px ${GOTHIC}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,170,170,0.3)';
    g.fillText('SM', cx - 1, cy - 1);
    g.fillStyle = '#4e0610';
    g.fillText('SM', cx + 1, cy + 3);

    if (xmas) {
      for (const dir of [-1, 1]) {
        const bx = cx + dir * 50, by = cy - 50;
        berry(g, bx, by);
        berry(g, bx + dir * 16, by + 6);
        berry(g, bx + dir * 4, by - 16);
      }
    }
  }

  // ---------------------------------------------------------------- the scroll

  async function fontsReady() {
    if (!document.fonts) return;
    const giveUp = new Promise(resolve => setTimeout(resolve, 2500));
    try {
      await Promise.race([document.fonts.load(`96px ${GOTHIC}`), giveUp]);
    } catch { /* draw with the fallback serif */ }
  }

  // `pick` is { name, at, round, number, style, xmas }. Resolves to a canvas.
  async function draw(pick) {
    await fontsReady();
    const picked = validDate(pick.at);
    const week = picked && weekOf(picked);
    const [c, g] = Art.canvas(W, H);
    g.imageSmoothingEnabled = true;

    drawSheet(g);
    drawBorder(g);
    drawRoll(g, SHEET.top);
    drawRoll(g, SHEET.bottom);

    text(g, 'Hear ye! Hear ye!', 286, { size: 96, family: GOTHIC, color: RED });
    divider(g, 322);
    text(g, 'By decree of the Scrum Monster,', 378, { size: 40, style: 'italic' });
    text(g, 'let it be known that', 424, { size: 40, style: 'italic' });
    drawIllustration(g, pick.style, pick.xmas, 448);

    g.save();
    g.shadowColor = 'rgba(80,10,10,0.3)';
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 3;
    text(g, pick.name, 938, { size: 150, family: GOTHIC, color: RED });
    g.restore();

    text(g, 'shall lead the standup', 1012, { size: 44 });
    if (week) {
      text(g, 'for the week of', 1060, { size: 38, style: 'italic' });
      text(g, longDate(week), 1134, { size: 68, family: GOTHIC });
    } else {
      text(g, 'for the week to come', 1060, { size: 38, style: 'italic' });
    }
    divider(g, 1172);
    const details = [picked && `Taken on ${longDate(picked)}`, `Round ${pick.round}`, `Soul #${pick.number}`];
    text(g, details.filter(Boolean).join('  ·  '), 1222, { size: 30, style: 'italic', color: 'rgba(59,36,18,0.85)' });

    drawSeal(g, CX, 1362, pick.xmas);
    return c;
  }

  async function download(pick) {
    const c = await draw(pick);
    const blob = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('The scroll could not be saved as an image.');
    const picked = validDate(pick.at);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(pick.name, picked && weekOf(picked));
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  return { draw, download, fileName, weekOf };
})();
