"use strict";

const Arcade = {
  width: 960,
  height: 500,
  rooms: [],
  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  },
  circle(ctx, x, y, rx, ry, color) {
    if (rx <= 0 || ry <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  polygon(ctx, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fill();
  },
  label(ctx, value, x, y, size, color = "#fff4dc", align = "center") {
    ctx.font = "850 " + size + "px system-ui, sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  },
  box(ctx, x, y, w, h, color, radius = 6) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
    ctx.fill();
  },
  star(ctx, x, y, radius, color) {
    const points = Array.from({length: 10}, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? radius * .4 : radius;
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    });
    this.polygon(ctx, points, color);
  },
  mushroom(ctx, x, base, scale, color) {
    const capY = base - 18 * scale;
    Arcade.box(ctx, x - 3 * scale, capY, 6 * scale, 18 * scale, "#ffdeb1", 3 * scale);
    Arcade.polygon(ctx, [[x - 16 * scale, capY], [x - 10 * scale, capY - 7 * scale],
      [x - 2 * scale, capY - 15 * scale], [x + 3 * scale, capY - 15 * scale],
      [x + 11 * scale, capY - 8 * scale], [x + 16 * scale, capY]], color);
    Arcade.box(ctx, x - 14 * scale, capY - 2 * scale, 28 * scale, 3 * scale, "#e9c5eb");
  },
  distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
};

Arcade.scenery = (() => {
  const { circle, box } = Arcade;

  function landscape(ctx, distance = 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, 211);
    sky.addColorStop(0, "#2376d9");
    sky.addColorStop(.63, "#37b6ed");
    sky.addColorStop(1, "#8deaf0");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 500);

    const cloudFill = ctx.createLinearGradient(0, 21, 0, 115);
    cloudFill.addColorStop(0, "#fffefa");
    cloudFill.addColorStop(.6, "#f5feff");
    cloudFill.addColorStop(1, "#9edff0");
    const drift = Math.sin(distance / 570) * 29;
    for (const [x, y, width] of [[97, 60, 66], [412, 77, 41], [771, 46, 70], [955, 81, 31]]) {
      const cx = x + drift;
      circle(ctx, cx, y + 18, width, width * .23, "#64bde377");
      ctx.beginPath();
      for (const [dx, dy, rx, ry] of [[-.61,.19,.39,.24],[-.29,.06,.36,.33],[.1,-.03,.41,.42],[.46,.11,.38,.30],[.68,.22,.35,.23]]) {
        const px = cx + width * (dx + rx);
        const py = y + width * dy;
        ctx.moveTo(px, py);
        ctx.ellipse(cx + width * dx, py, width * rx, width * ry, 0, 0, Math.PI * 2);
      }
      ctx.fillStyle = cloudFill;
      ctx.fill();
    }

    const shift = Math.sin(distance / 430) * 44;
    const hills = [
      [49, 201, 111, 79, "#66d0ca", "#4eb4b6"],
      [251, 204, 132, 105, "#75d9cf", "#4baeb0"],
      [547, 211, 165, 126, "#8fdda6", "#50b78f"],
      [811, 204, 139, 103, "#74d2ac", "#51b6a3"],
      [996, 206, 145, 137, "#92e39d", "#55bd88"]
    ];
    for (const [x, y, w, h, light, shade] of hills) {
      const tint = ctx.createLinearGradient(x - w * .5, y - h, x + w * .45, y + 24);
      tint.addColorStop(0, light);
      tint.addColorStop(1, shade);
      circle(ctx, x + shift, y, w, h, tint);
      circle(ctx, x + shift - w * .2, y - h * .58, w * .062, h * .045, "#e5ffbd42");
      circle(ctx, x + shift - w * .06, y - h * .46, w * .035, h * .032, "#e5ffbd33");
    }

    const meadow = ctx.createLinearGradient(0, 130, 0, 500);
    meadow.addColorStop(0, "#adf16b");
    meadow.addColorStop(.42, "#77cd52");
    meadow.addColorStop(1, "#4aa457");
    ctx.fillStyle = meadow;
    ctx.beginPath();
    ctx.moveTo(0, 132);
    ctx.bezierCurveTo(195, 115, 260, 183, 471, 185);
    ctx.bezierCurveTo(646, 200, 768, 117, 960, 137);
    ctx.lineTo(960, 500);
    ctx.lineTo(0, 500);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 36; i++) {
      const x = i * 31 + Math.floor(shift * .33);
      const y = 172 + Math.sin(i * .21) * 20 + i % 4 * 3;
      const radius = 11 + i % 5 * 2.3;
      circle(ctx, x, y, radius, radius * .77, i % 3 ? "#389d69" : "#62bb67");
      circle(ctx, x - radius * .3, y - radius * .42, radius * .53, radius * .34, "#96e080");
    }
    const verge = ctx.createLinearGradient(0, 160, 0, 500);
    verge.addColorStop(0, "#9fe660");
    verge.addColorStop(.74, "#65bd52");
    verge.addColorStop(1, "#4aa557");
    ctx.fillStyle = verge;
    ctx.beginPath();
    ctx.moveTo(0, 196);
    ctx.bezierCurveTo(179, 160, 328, 203, 481, 191);
    ctx.bezierCurveTo(700, 191, 726, 158, 960, 199);
    ctx.lineTo(960, 500);
    ctx.lineTo(0, 500);
    ctx.closePath();
    ctx.fill();
  }

  function conduit(ctx, x, base, size) {
    const shell = ctx.createLinearGradient(x - size * .5, 0, x + size * .5, 0);
    shell.addColorStop(0, "#2c7556");
    shell.addColorStop(.25, "#93e650");
    shell.addColorStop(.44, "#c8f17b");
    shell.addColorStop(.65, "#64b54c");
    shell.addColorStop(1, "#245745");
    circle(ctx, x, base, size * .76, size * .16, "#2c713c75");
    box(ctx, x - size * .5, base - size * 1.15, size, size * 1.2, "#20563f", size * .11);
    box(ctx, x - size * .43, base - size * 1.10, size * .86, size * 1.08, shell, size * .07);
    box(ctx, x - size * .61, base - size * 1.26, size * 1.22, size * .37, "#20563f", size * .11);
    box(ctx, x - size * .55, base - size * 1.21, size * 1.10, size * .26, shell, size * .06);
    circle(ctx, x, base - size * 1.23, size * .55, size * .16, "#a7e667");
    circle(ctx, x, base - size * 1.225, size * .43, size * .10, "#22564c");
  }

  function terrace(ctx, x, base, size) {
    const width = size * 2.48, height = size * .88;
    const left = x - width / 2, top = base - height;
    circle(ctx, x, base, width * .59, height * .21, "#2c713c72");
    box(ctx, left, top, width, height, "#8d513c", height * .20);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const rowOffset = row % 2 ? width * .09 : 0;
        const start = left + rowOffset + col * width / 4;
        const brick = Math.min(left + width - start - 1, width * .235);
        box(ctx, start, top + height * (.20 + row * .255), brick, height * .19, row % 2 ? "#bd7549" : "#d88b53", height * .055);
      }
    }
    box(ctx, left - size * .06, top - size * .13, width + size * .12, size * .31, "#398b4b", size * .11);
    for (let clump = 0; clump < 7; clump++) {
      const cx = left + width * (.065 + clump * .144);
      const cy = top + size * .025 + (clump % 3) * size * .042;
      circle(ctx, cx, cy, size * .195, size * .167, "#62bf48");
      circle(ctx, cx - size * .025, cy - size * .064, size * .15, size * .097, "#a5ec61");
    }
  }

  return { landscape, conduit, terrace };
})();
