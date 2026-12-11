"use strict";

Arcade.createStartPath = function createStartPath(api, onFinish) {
  const { box, circle, clamp, mushroom, polygon } = Arcade;
  const ground = 411;
  const gate = 1700;
  const pipeX = 790;
  const player = { x: 85, y: ground, vy: 0, facing: 1, grounded: true, running: false, stride: 0 };
  const platforms = [
    { x: 281, y: 337, w: 138 },
    { x: 483, y: 288, w: 120 },
    { x: 653, y: 333, w: 112 },
    { x: 1066, y: 342, w: 132 },
    { x: 1240, y: 291, w: 120 },
    { x: 1420, y: 335, w: 123 }
  ];
  const coins = [
    [205, 369], [322, 304], [380, 304], [550, 255], [702, 300],
    [960, 371], [1133, 309], [1295, 258], [1482, 302]
  ].map(([x, y]) => ({ x, y, found: false }));
  const bonus = [180, 254, 328, 402, 476, 550, 624, 698].map(x => ({ x, found: false }));
  const monsters = [
    { center: 416, base: ground, range: 37, pace: 2.45, phase: .8, width: 20, height: 33, species: "spore", coat: "#e19268" },
    { center: 961, base: ground, range: 55, pace: 2.4, phase: 0, width: 23, height: 37, species: "mote", coat: "#be78a2" },
    { center: 1130, base: platforms[3].y, range: 31, pace: 3.2, phase: 2.1, width: 16, height: 28, species: "spore", coat: "#7cc9a5" },
    { center: 1310, base: 258, range: 48, pace: 2.1, phase: 1.5, width: 20, height: 27, species: "glider", coat: "#e5ba69" },
    { center: 1495, base: ground, range: 54, pace: 1.83, phase: 1.7, width: 26, height: 41, species: "beetle", coat: "#738cc9" }
  ].map(monster => ({ ...monster, x: monster.center, y: monster.base, active: true, poof: 0 }));
  let elapsed = 0, stun = 0, secret = false, savedX = 0, count = 0;

  function collect(coin) {
    coin.found = true;
    count += 1;
    api.sound(570 + count % 5 * 95);
  }

  function drawCoin(ctx, x, y) {
    circle(ctx, x, y, 13, 16, "#bd6f34");
    circle(ctx, x, y - 2, 11, 14, "#ffd367");
    box(ctx, x - 2, y - 10, 4, 17, "#fff0a5", 2);
  }

  function drawHero(ctx) {
    const { x, y, facing, grounded, running, stride } = player;
    const gait = grounded && running ? Math.sin(stride) : 0;
    const lift = grounded ? Math.abs(gait) * 2 : 2;
    const jacket = stun > 0 && Math.floor(stun * 12) % 2 ? "#ffd78d" : "#ef9857";

    circle(ctx, x, grounded ? y + 1 : Math.min(ground, y + 7), grounded ? 20 : 13, 4, "#23495160");
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.rotate(grounded && running ? .11 : 0);

    const backLeg = grounded ? -gait * 8 : -9;
    const frontLeg = grounded ? gait * 8 : 9;
    box(ctx, -8 + backLeg, -17 - lift, 8, 15, "#3b4566", 3);
    box(ctx, 1 + frontLeg, -16 + (grounded ? -lift : 2), 8, 14, "#586180", 3);
    box(ctx, -9 + backLeg, -6 - lift, 11, 6, "#252f49", 3);
    box(ctx, 1 + frontLeg, -6 - lift, 12, 6, "#343c56", 3);
    box(ctx, -19, -36 - lift, 10, 20, "#5c4d83", 4);
    box(ctx, -18, -33 - lift, 4, 10, "#9a84bd", 2);
    box(ctx, -11, -34 - lift, 23, 21, jacket, 7);
    box(ctx, -9, -18 - lift, 19, 5, "#76546b", 2);
    const wrist = grounded ? -gait * 5 : 6;
    box(ctx, 5 + wrist, -30 - lift, 8, 14, "#db794c", 4);
    circle(ctx, 9 + wrist, -18 - lift, 4, 4, "#ffdaac");

    const scarf = grounded && running ? 5 + Math.sin(stride) * 3 : 1;
    polygon(ctx, [[-7,-39-lift],[-18,-38-lift],[-24-scarf,-33-lift],[-16,-30-lift],[-5,-34-lift]], "#8b64ab");
    box(ctx, -10, -38 - lift, 23, 6, "#aa77c1", 3);
    circle(ctx, 1, -45 - lift, 13, 12, "#ffd8a6");
    circle(ctx, 12, -43 - lift, 4, 3.3, "#eeb885");
    circle(ctx, -8, -43 - lift, 4, 4, "#ebb686");
    box(ctx, -14, -58 - lift, 27, 16, "#4c3a70", 8);
    box(ctx, -13, -52 - lift, 32, 6, "#664d88", 3);
    box(ctx, 1, -52 - lift, 14, 8, "#3f3c5a", 3);
    box(ctx, 4, -51 - lift, 8, 5, "#ffcc7b", 2);
    circle(ctx, 7, -43 - lift, 1.7, 2, "#343049");
    ctx.restore();
  }

  function drawMonster(ctx, monster) {
    const { x, width, height, species, coat, active, poof } = monster;
    const base = monster.y;
    if (!active) {
      if (poof > 0) {
        const rise = (1 - poof / .36) * 17;
        for (const [dx, dy] of [[-12, 3], [0, -7], [12, 2]]) {
          Arcade.star(ctx, x + dx, base - height + dy - rise, 3 + poof * 10, "#fff09a");
        }
      }
      return;
    }
    const step = Math.sin(elapsed * 13 + monster.phase) * 4;
    const bounce = Math.abs(step) * .55;
    const centerY = base - height * .48 - bounce;
    const ink = "#31405a";
    if (species === "glider") {
      const flap = Math.sin(elapsed * 17) * 7;
      circle(ctx, x - 16, centerY - 5 + flap, 13, 9, "#a2e3da");
      circle(ctx, x + 16, centerY - 5 + flap, 13, 9, "#a2e3da");
      circle(ctx, x, centerY, width * .77, height * .44, ink);
      circle(ctx, x, centerY - 2, width * .69, height * .4, coat);
    } else {
      circle(ctx, x, base, width * 1.19, 5, "#25563e60");
      box(ctx, x - width * .83 + step, base - 10, width * .62, 10, ink, 4);
      box(ctx, x + width * .17 - step, base - 10, width * .62, 10, ink, 4);
    }

    if (species === "beetle") {
      circle(ctx, x - 4, centerY - 5, width, height * .48, ink);
      circle(ctx, x - 6, centerY - 7, width * .91, height * .42, coat);
      circle(ctx, x + width * .51, centerY + 1, width * .5, height * .30, "#bdd6e8");
      box(ctx, x - width * .6, centerY - height * .44, width * .66, 3, "#b2cbf4", 2);
    } else if (species !== "glider") {
      circle(ctx, x, centerY, width, height * .47, ink);
      circle(ctx, x, centerY - 2, width - 2, height * .44, coat);
      if (species === "mote") {
        polygon(ctx, [[x-width*.78,centerY-9],[x-width*.62,centerY-height*.63],[x-width*.17,centerY-12]], coat);
        polygon(ctx, [[x+width*.78,centerY-9],[x+width*.62,centerY-height*.63],[x+width*.17,centerY-12]], coat);
      } else {
        circle(ctx, x - width * .24, centerY - height * .35, width * .41, 5, "#fff0bc");
        circle(ctx, x + width * .49, centerY - height * .22, width * .17, 3.5, "#fff0bc");
      }
    }

    const eyeShift = species === "beetle" ? 11 : 2;
    for (const dx of [-5, 6]) {
      circle(ctx, x + eyeShift + dx, centerY - 1, 3.6, 4.7, "#fff6d8");
      circle(ctx, x + eyeShift + dx + 1, centerY, 1.7, 2.7, ink);
    }
  }

  function updateMonsters(dt, previousY) {
    for (const monster of monsters) {
      monster.poof = Math.max(0, monster.poof - dt);
      if (!monster.active) continue;
      monster.x = monster.center + Math.sin(elapsed * monster.pace + monster.phase) * monster.range;
      monster.y = monster.base + (monster.species === "glider" ? Math.sin(elapsed * 3.4) * 12 : 0);
      const top = monster.y - monster.height;
      if (Math.abs(player.x - monster.x) >= monster.width + 9 || player.y < top || player.y - 36 >= monster.y) continue;
      if (previousY <= top && player.vy > 0) {
        monster.active = false;
        monster.poof = .36;
        player.y = top;
        player.vy = -320;
        player.grounded = false;
        api.sound(570);
      } else if (player.y > top + 8 && stun === 0) {
        const away = Math.sign(player.x - monster.x) || -player.facing;
        player.x = clamp(player.x + away * (api.easy ? 10 : 42), 18, gate + 60);
        stun = .7;
        api.sound(155);
      }
    }
  }

  function drawLandscape(ctx, camera) {
    const sky = ctx.createLinearGradient(0, 0, 0, 336);
    sky.addColorStop(0, "#2073d6");
    sky.addColorStop(.68, "#42c5ed");
    sky.addColorStop(1, "#a3f1e5");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 500);

    for (const [worldX, y, size] of [[115, 87, 67], [416, 59, 48], [761, 89, 84], [1088, 63, 54], [1220, 96, 43]]) {
      const x = worldX - camera * .27;
      const tint = ctx.createLinearGradient(0, y - size * .5, 0, y + size * .5);
      tint.addColorStop(0, "#fffef3");
      tint.addColorStop(.62, "#f5feff");
      tint.addColorStop(1, "#a4e0ef");
      circle(ctx, x + 5, y + size * .27, size * 1.02, size * .25, "#62bbe65e");
      ctx.fillStyle = tint;
      ctx.beginPath();
      for (const [dx, dy, rx, ry] of [[-.58,.12,.43,.27],[-.3,-.06,.40,.37],[.09,-.19,.43,.43],[.47,-.02,.37,.36],[.7,.16,.34,.25]]) {
        const cy = y + size * dy;
        ctx.moveTo(x + size * (dx + rx), cy);
        ctx.ellipse(x + size * dx, cy, size * rx, size * ry, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    for (const [worldX, width, height, crest, shade] of [
      [75,146,153,"#8edbca","#52afaf"], [291,139,200,"#85d5bf","#46a69f"],
      [586,171,234,"#a3e4ad","#55b987"], [849,151,206,"#91ddc1","#50b2a1"],
      [1040,176,248,"#a6e5a5","#60c18c"], [1237,169,207,"#81d6bc","#52afaa"]
    ]) {
      const x = worldX - camera * .33;
      const y = 393;
      const tint = ctx.createLinearGradient(x - width * .62, y - height, x + width * .5, y);
      tint.addColorStop(0, crest);
      tint.addColorStop(1, shade);
      circle(ctx, x, y, width, height, tint);
      circle(ctx, x - width * .27, y - height * .73, width * .075, height * .03, "#d5fac254");
      circle(ctx, x - width * .10, y - height * .64, width * .045, height * .025, "#d5fac24a");
    }

    const banks = [
      {depth: .4, y: 312, reach: 461, phase: 205, color: "#78d46b"},
      {depth: .58, y: 351, reach: 376, phase: 37, color: "#a5eb65"},
      {depth: .75, y: 398, reach: 306, phase: 200, color: "#72c75e"}
    ];
    for (const bank of banks) {
      const offset = (camera * bank.depth + bank.phase) % bank.reach;
      ctx.beginPath();
      ctx.moveTo(-offset - bank.reach, bank.y);
      for (let x = -offset - bank.reach; x < 960; x += bank.reach) {
        ctx.bezierCurveTo(x + bank.reach * .2, bank.y - 64, x + bank.reach * .76, bank.y - 80, x + bank.reach, bank.y);
      }
      ctx.lineTo(960 + bank.reach, 500);
      ctx.lineTo(-2 * bank.reach, 500);
      ctx.closePath();
      ctx.fillStyle = bank.color;
      ctx.fill();
    }

    const bushes = [[25,379,28],[123,394,20],[248,366,24],[322,405,32],[443,377,23],[534,399,27],[674,370,32],[795,394,29],[894,360,29],[1007,399,26],[1119,375,33],[1254,389,38],[1397,373,22],[1535,393,31]];
    for (const [worldX, y, size] of bushes) {
      const x = worldX - camera * .77;
      circle(ctx, x, y + 6, size * 1.43, size * .73, "#308d5d");
      circle(ctx, x - size * .57, y, size * .61, size * .56, "#51aa65");
      circle(ctx, x + size * .10, y - size * .31, size * .84, size * .65, "#56b566");
      circle(ctx, x - size * .12, y - size * .63, size * .35, size * .14, "#b1ec7b64");
    }
  }

  function drawGround(ctx, left, width, cave = false) {
    const dirt = ctx.createLinearGradient(0, ground, 0, Arcade.height);
    dirt.addColorStop(0, cave ? "#695064" : "#b06a40");
    dirt.addColorStop(1, cave ? "#3d344e" : "#8a4734");
    box(ctx, left, ground, width, Arcade.height - ground, dirt, 0);
    for (let band = 0; band < 4; band++) {
      const y = ground + 19 + band * 19;
      const first = Math.floor(left / 84) * 84;
      ctx.beginPath();
      ctx.moveTo(first, y);
      for (let x = first; x < left + width; x += 84) {
        ctx.bezierCurveTo(x + 18, y - 10, x + 27, y + 9, x + 48, y + 4);
        ctx.bezierCurveTo(x + 65, y, x + 70, y - 7, x + 84, y);
      }
      ctx.lineWidth = band % 2 ? 5 : 6;
      ctx.strokeStyle = cave ? (band % 2 ? "#99728b" : "#543c57") : (band % 2 ? "#d28a53" : "#824a35");
      ctx.stroke();
    }
    const edge = cave ? "#3f8578" : "#3e9b4c";
    const tip = cave ? "#79c39f" : "#a8eb57";
    box(ctx, left, ground, width, 14, edge, 0);
    box(ctx, left, ground, width, 5, tip, 0);
    for (let x = Math.floor(left / 22) * 22; x < left + width + 15; x += 22) {
      circle(ctx, x, ground + 9, 12, 9 + Math.round(2 * Math.sin(x)), edge);
      circle(ctx, x - 1, ground + 5, 10, 4, tip);
    }
  }

  function drawPlatform(ctx, platform) {
    const {x, y, w} = platform;
    box(ctx, x, y + 1, w, 26, "#894d38", 5);
    for (let row = 0; row < 2; row++) {
      const shift = row * 11;
      for (let bx = x + shift; bx < x + w - 3; bx += 24) {
        box(ctx, bx + 2, y + 9 + row * 8, Math.min(20, x + w - bx - 3), 6, row ? "#bb7448" : "#df9a61", 1.5);
      }
    }
    box(ctx, x, y, w, 9, "#52ad4b", 4);
    for (let sx = x + 8; sx < x + w - 4; sx += 15) {
      circle(ctx, sx, y + 5, 7, 4, "#90dc51");
    }
    box(ctx, x + 4, y, w - 8, 3, "#c8f76d", 2);
  }

  function drawConduit(ctx, x, base, size) {
    const shade = ctx.createLinearGradient(x - size / 2, 0, x + size / 2, 0);
    shade.addColorStop(0, "#2c7853");
    shade.addColorStop(.31, "#8bdc47");
    shade.addColorStop(.47, "#c7f47b");
    shade.addColorStop(.61, "#72bd47");
    shade.addColorStop(1, "#2b6748");
    circle(ctx, x, base + 1, size * .66, size * .13, "#27674186");
    box(ctx, x - size * .45, base - size * .93, size * .9, size * .95, "#1c6346", 4);
    box(ctx, x - size * .37, base - size * .9, size * .74, size * .89, shade, 3);
    box(ctx, x - size * .58, base - size * 1.05, size * 1.16, size * .36, "#1c6346", 5);
    box(ctx, x - size * .51, base - size, size * 1.02, size * .23, shade, 3);
    circle(ctx, x, base - size * 1.02, size * .52, size * .14, "#9be863");
    circle(ctx, x, base - size * 1.02, size * .43, size * .083, "#265947");
  }

  function drawSign(ctx, text, x, y, width, size) {
    box(ctx, x - width / 2, y - size * .82, width, size * 1.64, "#214c49", 9);
    ctx.font = "bold " + size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff9e2";
    ctx.fillText(text, x, y);
  }

  return {
    update(dt, input) {
      elapsed += dt;
      const travel = input.x * dt * 244;
      player.running = travel !== 0;
      if (player.running) {
        player.facing = Math.sign(travel);
        player.stride += dt * (stun ? 9 : 18);
      }
      if (secret) {
        player.x = clamp(player.x + travel, 42, 920);
        for (const coin of bonus) if (!coin.found && Math.abs(coin.x - player.x) < 22) collect(coin);
        if (input.pressed("action") || input.pressed("down")) {
          player.x = savedX;
          secret = false;
          api.sound(420);
        }
        return;
      }
      stun = Math.max(0, stun - dt);
      player.x = clamp(player.x + travel * (stun ? .62 : 1), 18, gate + 60);
      if (player.grounded && (input.pressed("up") || input.pressed("action"))) {
        player.vy = -446;
        player.grounded = false;
        api.sound(360);
      }
      const previousY = player.y;
      player.vy += 1030 * dt;
      player.y += player.vy * dt;
      player.grounded = false;
      for (const platform of platforms) {
        if (player.x >= platform.x && player.x <= platform.x + platform.w && previousY <= platform.y && player.y >= platform.y) {
          player.y = platform.y;
          player.vy = 0;
          player.grounded = true;
        }
      }
      if (player.y >= ground) {
        player.y = ground;
        player.vy = 0;
        player.grounded = true;
      }
      for (const coin of coins) {
        if (!coin.found && Math.hypot(coin.x - player.x, coin.y - player.y + 24) < 28) collect(coin);
      }
      updateMonsters(dt, previousY);
      if (Math.abs(player.x - pipeX) < 38 && player.grounded && input.pressed("down")) {
        savedX = pipeX + 46;
        player.x = 90;
        secret = true;
        api.sound(260);
      }
      if (player.x >= gate + 10) onFinish();
    },
    hud() {
      if (secret) return ["Salle secrète", "Pièces · " + count, "↓ ou Espace · Sortir"];
      return ["À pied · Rejoins la grille", "Pièces · " + count, "← → Courir · ↑ Sauter"];
    },
    draw(ctx) {
      if (secret) {
        const underground = ctx.createLinearGradient(0, 0, 0, 500);
        underground.addColorStop(0, "#203451");
        underground.addColorStop(1, "#47675d");
        ctx.fillStyle = underground;
        ctx.fillRect(0, 0, 960, 500);
        for (const [x, w, h] of [[205,195,270],[480,227,308],[772,195,250]]) {
          circle(ctx, x, 415, w, h, "#42736c");
          circle(ctx, x, 416, w * .89, h * .90, "#315d62");
        }
        for (let x = 56; x <= 890; x += 116) {
          const tint = x % 3 ? "#78c397" : "#a596ce";
          circle(ctx, x, ground - 58, 46, 37, "#a9fda220");
          mushroom(ctx, x, ground + 4, 2.2, tint);
        }
        drawSign(ctx, "Galerie des pièces", 480, 152, 306, 27);
        drawGround(ctx, 0, Arcade.width, true);
        for (const coin of bonus) if (!coin.found) drawCoin(ctx, coin.x, 376);
        drawHero(ctx);
        return;
      }
      const camera = clamp(player.x - 267, 0, gate - 855);
      drawLandscape(ctx, camera);
      ctx.save();
      ctx.translate(-camera, 0);
      drawGround(ctx, camera - 24, Arcade.width + 48);
      for (const platform of platforms) drawPlatform(ctx, platform);
      for (const coin of coins) if (!coin.found) drawCoin(ctx, coin.x, coin.y);
      drawConduit(ctx, pipeX, ground, 48);
      if (Math.abs(player.x - pipeX) < 74) drawSign(ctx, "↓ Passage secret", pipeX, ground - 81, 168, 16);
      monsters.forEach(monster => drawMonster(ctx, monster));
      for (const x of [gate - 57, gate + 35]) box(ctx, x, 268, 8, 143, "#43536b");
      drawSign(ctx, "DÉPART", gate - 9, 287, 130, 23);
      for (let tile = 0; tile < 8; tile++) {
        const x = gate - 59 + tile * 12;
        box(ctx, x, 315, 12, 10, tile % 2 ? "#283849" : "#fff3cb", 0);
        box(ctx, x, 325, 12, 10, tile % 2 ? "#fff3cb" : "#283849", 0);
      }
      drawHero(ctx);
      ctx.restore();
    }
  };
};
