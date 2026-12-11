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
