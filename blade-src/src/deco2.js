function drawBossDeco2(c, o) {
  if (!c || !o) return;
  const { x, y, sc = 1, face = 1, bk, t = 0, p2 = false, st = '' } = o;

  c.save();
  // 将坐标系移到角色脚底，按 face 水平翻转，后续所有正向 X 均为面朝方向，负向 X 为背后
  c.translate(x, y);
  c.scale(face * sc, sc);

  const headX = 2;
  const headY = -85;
  const chestX = 0;
  const chestY = -60;
  const atkPulse = st && st !== 'idle' && st !== 'walk' ? 1 : 0;

  if (bk === 'kagero') {
    // 1. 身后 2~3 个淡淡残影（随时间周期错位浮动）
    const ghostCount = p2 ? 3 : 2;
    for (let i = ghostCount; i >= 1; i--) {
      const lag = i * 0.24;
      const gx = -i * (16 + Math.sin(t * 5 - lag) * 5);
      const gy = Math.sin(t * 4.2 - lag * 2) * 3;
      const alpha = (p2 ? 0.26 : 0.18) / i;

      c.fillStyle = p2
        ? `rgba(255, 110, 45, ${alpha})`
        : `rgba(235, 165, 75, ${alpha})`;
      c.beginPath();
      // 简化的武士残影轮廓
      c.moveTo(gx - 12, gy);
      c.lineTo(gx - 15, gy - 58);
      c.quadraticCurveTo(gx - 8, gy - 72, gx, gy - 74);
      c.arc(gx + 2, gy - 85, 9, Math.PI, 0, false);
      c.quadraticCurveTo(gx + 14, gy - 70, gx + 12, gy - 45);
      c.lineTo(gx + 10, gy);
      c.closePath();
      c.fill();
    }

    // 2. 半透明热浪扭曲光环（多层波动圆环，无渐变对象开销）
    const ringCount = p2 ? 3 : 2;
    c.lineWidth = p2 ? 2.4 : 1.6;
    for (let r = 0; r < ringCount; r++) {
      const baseR = 34 + r * 11 + Math.sin(t * 4.5 + r) * 3;
      const alpha = (p2 ? 0.36 : 0.22) - r * 0.06;
      c.strokeStyle = p2
        ? `rgba(255, 120, 40, ${alpha})`
        : `rgba(255, 200, 110, ${alpha})`;
      c.beginPath();
      const segs = 24;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const wobble =
          Math.sin(a * 5 + t * 8 + r * 2) * (p2 ? 3.2 : 2.0) +
          Math.cos(a * 3 - t * 6) * 1.4;
        const rad = baseR + wobble;
        const px = chestX + Math.cos(a) * rad * 0.85;
        const py = chestY + Math.sin(a) * rad * 1.15;
        if (s === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }

    // 3. 面部的金色面纱（随动作与微风轻摆）
    const sway = Math.sin(t * 6.5) * 2.5 + atkPulse * 3;
    c.fillStyle = p2 ? 'rgba(255, 215, 70, 0.88)' : 'rgba(242, 196, 84, 0.82)';
    c.beginPath();
    c.moveTo(headX + 2, headY - 1);
    c.lineTo(headX + 11, headY - 2);
    c.quadraticCurveTo(headX + 12 - sway * 0.4, headY + 9, headX + 7 - sway, headY + 15);
    c.lineTo(headX - 1 - sway * 0.7, headY + 13);
    c.closePath();
    c.fill();

    // 面纱金边与额饰
    c.strokeStyle = '#fff3b0';
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = '#ffe066';
    c.beginPath();
    c.arc(headX + 8, headY - 5, 2.2, 0, Math.PI * 2);
    c.fill();
  } else if (bk === 'tsuchigumo') {
    // 1. 背后 6 条弯曲的蜘蛛腿（分上下三对从背甲伸出，缓慢蠕动）
    const legSpecs = [
      { by: -68, len1: 30, len2: 34, a1: -2.45, a2: 1.15, phase: 0.0 },
      { by: -64, len1: 34, len2: 38, a1: -2.75, a2: 1.25, phase: 1.1 },
      { by: -60, len1: 36, len2: 40, a1: -3.05, a2: 1.35, phase: 2.2 },
      { by: -66, len1: 26, len2: 30, a1: -2.15, a2: 1.05, phase: 3.3 },
      { by: -62, len1: 30, len2: 34, a1: -2.55, a2: 1.18, phase: 4.4 },
      { by: -58, len1: 32, len2: 36, a1: -2.88, a2: 1.28, phase: 5.5 },
    ];

    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let i = 0; i < legSpecs.length; i++) {
      const L = legSpecs[i];
      const isBackLayer = i >= 3;
      const speed = p2 ? 3.4 : 2.1;
      const wave1 = Math.sin(t * speed + L.phase) * 0.16;
      const wave2 = Math.cos(t * speed * 1.2 + L.phase) * 0.22;

      const bx = -6;
      const by = L.by;
      const ang1 = L.a1 + wave1;
      const jx = bx + Math.cos(ang1) * L.len1;
      const jy = by + Math.sin(ang1) * L.len1;
      const ang2 = ang1 + L.a2 + wave2;
      const tx = jx + Math.cos(ang2) * L.len2;
      const ty = jy + Math.sin(ang2) * L.len2;

      c.strokeStyle = isBackLayer ? '#241b2e' : '#382947';
      c.lineWidth = isBackLayer ? 4.2 : 5.2;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(jx, jy);
      c.lineTo(tx, ty);
      c.stroke();

      // 关节骨刺与二阶段妖气红纹
      c.strokeStyle = p2 ? '#e63946' : '#7a5278';
      c.lineWidth = isBackLayer ? 1.2 : 1.7;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(jx, jy);
      c.lineTo(tx, ty);
      c.stroke();
    }

    // 2. 头上 8 个红色小眼睛（两排交错分布，带微弱呼吸闪烁）
    const eyes = [
      { ex: 6, ey: -88, r: 1.8 },
      { ex: 10, ey: -87, r: 2.0 },
      { ex: 8, ey: -84, r: 1.7 },
      { ex: 11, ey: -83, r: 1.6 },
      { ex: 4, ey: -90, r: 1.4 },
      { ex: 8, ey: -91, r: 1.5 },
      { ex: 5, ey: -85, r: 1.4 },
      { ex: 9, ey: -80, r: 1.3 },
    ];
    const blink = 0.78 + Math.sin(t * 5) * 0.22;
    for (let i = 0; i < eyes.length; i++) {
      const e = eyes[i];
      c.fillStyle = p2
        ? `rgba(255, 45, 65, ${blink})`
        : `rgba(220, 38, 56, ${blink})`;
      c.beginPath();
      c.arc(headX + e.ex - 4, headY + (e.ey + 85), e.r * (p2 ? 1.2 : 1), 0, Math.PI * 2);
      c.fill();
    }
  } else if (bk === 'raijin') {
    // 1. 背后半圆形排列的 6 面太鼓（随呼吸/战鼓节奏微震）
    const drumCount = 6;
    const ringR = 34;
    const cx = -6;
    const cy = chestY - 6;
    const beat = Math.sin(t * (p2 ? 12 : 6)) * (p2 ? 1.6 : 0.8);

    // 连接木环
    c.strokeStyle = '#4a3525';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, ringR, Math.PI * 0.62, Math.PI * 1.58, false);
    c.stroke();

    for (let i = 0; i < drumCount; i++) {
      const frac = i / (drumCount - 1);
      const ang = Math.PI * (0.65 + frac * 0.9);
      const dx = cx + Math.cos(ang) * (ringR + beat);
      const dy = cy + Math.sin(ang) * (ringR + beat);

      // 鼓身外圈
      c.fillStyle = '#5c2c1d';
      c.beginPath();
      c.arc(dx, dy, 7.2, 0, Math.PI * 2);
      c.fill();

      // 鼓面（二阶段泛雷光金白）
      c.fillStyle = p2 ? '#fff3b0' : '#f2e6c9';
      c.beginPath();
      c.arc(dx, dy, 5.2, 0, Math.PI * 2);
      c.fill();

      // 鼓面巴纹符号（三勾玉简化旋转）
      const rot = t * (p2 ? 4 : 1.5) + i;
      c.fillStyle = p2 ? '#3b82f6' : '#b91c1c';
      for (let g = 0; g < 3; g++) {
        const ga = rot + (g * Math.PI * 2) / 3;
        c.beginPath();
        c.arc(dx + Math.cos(ga) * 2.2, dy + Math.sin(ga) * 2.2, 1.1, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 2. 头上两只短角
    c.fillStyle = '#f4d35e';
    c.strokeStyle = '#3d2c1e';
    c.lineWidth = 1.2;
    // 前角
    c.beginPath();
    c.moveTo(headX + 4, headY - 8);
    c.quadraticCurveTo(headX + 10, headY - 16, headX + 7, headY - 21);
    c.quadraticCurveTo(headX + 3, headY - 15, headX + 1, headY - 9);
    c.closePath();
    c.fill();
    c.stroke();
    // 后角
    c.beginPath();
    c.moveTo(headX - 2, headY - 8);
    c.quadraticCurveTo(headX - 4, headY - 16, headX - 8, headY - 19);
    c.quadraticCurveTo(headX - 7, headY - 13, headX - 5, headY - 8);
    c.closePath();
    c.fill();
    c.stroke();

    // 3. 二阶段全身电弧（使用确定性三角函数折线）
    if (p2) {
      c.strokeStyle = '#7dd3fc';
      c.lineWidth = 1.8;
      for (let b = 0; b < 4; b++) {
        const phase = Math.floor(t * 18) * 1.7 + b * 2.3;
        let px = chestX + Math.sin(phase) * 14;
        let py = chestY - 22 + b * 14;
        c.beginPath();
        c.moveTo(px, py);
        for (let s = 1; s <= 4; s++) {
          px += Math.cos(phase + s * 3.1) * 9;
          py += Math.sin(phase * 1.3 + s * 2.4) * 7;
          c.lineTo(px, py);
        }
        c.stroke();
      }
    }
  } else if (bk === 'yukihime') {
    // 1. 长长的白色和服袖子随风飘（振袖摆动）
    const wind = Math.sin(t * 3.4) * 6 + Math.cos(t * 5.1) * 2.5;
    c.fillStyle = p2 ? 'rgba(235, 248, 255, 0.92)' : 'rgba(245, 248, 252, 0.86)';
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 1.4;

    c.beginPath();
    c.moveTo(chestX - 2, chestY - 4);
    c.lineTo(chestX + 8, chestY + 2);
    c.quadraticCurveTo(
      chestX + 4 - wind * 0.6,
      chestY + 24,
      chestX - 18 - wind * 1.3,
      chestY + 38
    );
    c.quadraticCurveTo(
      chestX - 24 - wind,
      chestY + 20,
      chestX - 10,
      chestY + 2
    );
    c.closePath();
    c.fill();
    c.stroke();

    // 袖口冰纹边
    c.strokeStyle = p2 ? '#38bdf8' : '#bae6fd';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(chestX - 14 - wind * 1.1, chestY + 34);
    c.lineTo(chestX - 18 - wind * 1.3, chestY + 38);
    c.stroke();

    // 2. 发髻上的冰晶簪（六角冰晶 + 垂坠）
    const pinX = headX - 5;
    const pinY = headY - 9;
    c.strokeStyle = '#e0f2fe';
    c.lineWidth = 1.6;
    // 簪杆
    c.beginPath();
    c.moveTo(pinX - 8, pinY + 4);
    c.lineTo(pinX + 6, pinY - 6);
    c.stroke();
    // 冰晶花头
    c.fillStyle = p2 ? '#7dd3fc' : '#bae6fd';
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + t * 0.8;
      const r = k % 2 === 0 ? 5.2 : 2.5;
      const vx = pinX - 6 + Math.cos(a) * r;
      const vy = pinY + 3 + Math.sin(a) * r;
      if (k === 0) c.moveTo(vx, vy);
      else c.lineTo(vx, vy);
    }
    c.closePath();
    c.fill();

    // 3. 身边飘落雪花（确定性周期循环下落）
    const flakeCount = p2 ? 14 : 8;
    for (let i = 0; i < flakeCount; i++) {
      const seed = i * 1.6180339;
      const life = (t * (0.35 + (i % 3) * 0.12) + seed) % 1;
      const fx = Math.sin(seed * 7.3 + t * 2.2) * (26 + (i % 4) * 6);
      const fy = -98 + life * 96;
      const alpha = Math.sin(life * Math.PI) * (p2 ? 0.9 : 0.65);
      const rad = p2 && i % 3 === 0 ? 2.4 : 1.6;

      c.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
      c.beginPath();
      c.arc(fx, fy, rad, 0, Math.PI * 2);
      c.fill();
    }
  } else if (bk === 'tengu') {
    // 1. 背后一对大黑翼（随时间扇动，二阶段幅度与翼展更大）
    const flapSpeed = p2 ? 9.5 : 5.5;
    const flap = Math.sin(t * flapSpeed) * (p2 ? 0.34 : 0.22);
    const wingScale = p2 ? 1.15 : 1.0;

    for (let w = 0; w < 2; w++) {
      c.save();
      const isBackWing = w === 1;
      c.translate(chestX - (isBackWing ? 3 : 6), chestY - 8);
      c.rotate((isBackWing ? -0.25 : 0.1) + flap * (isBackWing ? -0.8 : 1));
      c.scale(wingScale, wingScale);

      c.fillStyle = isBackWing ? '#151821' : '#222632';
      c.strokeStyle = p2 ? '#ef4444' : '#475569';
      c.lineWidth = 1.3;

      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-24, -28, -54, -18);
      // 锯齿状飞羽轮廓
      c.lineTo(-46, -6);
      c.lineTo(-52, 2);
      c.lineTo(-40, 10);
      c.lineTo(-44, 18);
      c.lineTo(-28, 22);
      c.quadraticCurveTo(-12, 16, 0, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    // 2. 红色长鼻面具
    c.fillStyle = '#dc2626';
    c.strokeStyle = '#7f1d1d';
    c.lineWidth = 1.1;
    c.beginPath();
    // 面具脸颊与标志性长鼻
    c.moveTo(headX + 3, headY - 5);
    c.lineTo(headX + 9, headY - 3);
    c.lineTo(headX + 20, headY - 1);
    c.lineTo(headX + 19, headY + 3);
    c.lineTo(headX + 9, headY + 3);
    c.lineTo(headX + 7, headY + 7);
    c.lineTo(headX + 2, headY + 6);
    c.closePath();
    c.fill();
    c.stroke();

    // 金色怒目
    c.fillStyle = '#fde047';
    c.beginPath();
    c.arc(headX + 6, headY - 2, 1.5, 0, Math.PI * 2);
    c.fill();

    // 3. 手里的羽毛扇（八角团扇随动作轻挥）
    const fanWave = Math.sin(t * 4.5) * 0.25 + atkPulse * 0.45;
    c.save();
    c.translate(chestX + 14, chestY + 6);
    c.rotate(-0.35 + fanWave);

    // 扇柄
    c.strokeStyle = '#78350f';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-4, 4);
    c.lineTo(12, -10);
    c.stroke();

    // 羽扇主体
    c.fillStyle = p2 ? '#b91c1c' : '#991b1b';
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(13, -11, 11, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // 扇面羽纹
    c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    c.lineWidth = 1;
    for (let r = -1; r <= 1; r++) {
      c.beginPath();
      c.moveTo(8, -6);
      c.lineTo(18 + r * 3, -16 - r * 3);
      c.stroke();
    }
    c.restore();
  }

  c.restore();
}
