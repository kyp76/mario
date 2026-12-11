"use strict";

Arcade.rooms.push({
  id: "course", title: "Circuit des comètes", color: "#ffd176", genre: "Course-poursuite",
  briefing: "Rejoins la grille, puis affronte sept pilotes. Attrape les étoiles pour accélérer. Les bananes, les bombes et les carambolages te ralentissent.",
  controls: "← → Courir ou diriger · ↑ Sauter ou accélérer · ↓ Passage secret ou frein · Espace Sauter ou turbo · L Lancer une carapace",
  success: "Au bout du circuit, Sacha reconnaît le fanion de Mica. Il flotte à l’entrée du château.",
  create(api) {
    const { circle, box, polygon, label, clamp } = Arcade;
    const finish = 3500;
    const lookahead = 340;
    const horizon = 168;
    const lanes = [-.78, -.39, 0, .39, .78];
    const player = { number: 1, paint: "#ef8b45", trim: "#ffe6ae", gear: "#59458d", shape: "visor" };
    const field = [
      { paint: "#bf62b2", trim: "#ffe087", gear: "#71448f", shape: "ears", x: -.65, z: 108, pace: 79 },
      { paint: "#41bfa4", trim: "#e9ffd5", gear: "#357a72", shape: "fin", x: .6, z: 112, pace: 82 },
      { paint: "#f7bd4e", trim: "#ee865f", gear: "#a3536d", shape: "visor", x: -.28, z: 166, pace: 84 },
      { paint: "#678cdd", trim: "#e6f4ff", gear: "#42657f", shape: "ears", x: .30, z: 168, pace: 88 },
      { paint: "#ee766f", trim: "#ffe6a5", gear: "#7e5266", shape: "fin", x: -.71, z: 227, pace: 91 },
      { paint: "#a8cc5a", trim: "#edffd3", gear: "#72629a", shape: "ears", x: .68, z: 229, pace: 94 },
      { paint: "#9870d2", trim: "#ffd3df", gear: "#6d549c", shape: "visor", x: .0, z: 270, pace: 96 }
    ].map((racer, index) => ({...racer, number: index + 2, baseLane: racer.x, slow: 0}));
    const impacts = {
      banana: { label: "Banane", speed: 43, duration: 1.15, sound: 225 },
      bomb: { label: "Bombe", speed: 30, duration: 1.6, sound: 140 },
      pileup: { label: "Carambolage", speed: 26, duration: 1.8, sound: 107 },
      kart: { label: "Accrochage", speed: 47, duration: .9, sound: 170 }
    };
    const items = [
      { kind: "star", x: 0, z: 70 },
      { kind: "banana", x: .39, z: 192 },
      { kind: "bomb", x: -.78, z: 240 },
      { kind: "banana", x: -.39, z: 283 }
    ];
    for (let row = 0, z = 325; z < finish - 120; row++, z += api.easy ? 149 : 119) {
      const first = (row * 2 + 2) % lanes.length;
      const second = (first + 2 + row % 2) % lanes.length;
      const third = (first + 1) % lanes.length;
      items.push({kind: "star", x: lanes[first], z});
      items.push({kind: row % 3 === 1 ? "bomb" : "banana", x: lanes[second], z: z + 18});
      if (row % 4 === 3) {
        items.push({kind: "pileup", x: lanes[third] * .76, z: z + 64});
      } else if (!api.easy) {
        items.push({kind: row % 2 ? "banana" : "bomb", x: lanes[third], z: z + 58});
      }
    }

    let distance = 0, speed = 0, lane = 0, elapsed = 0;
    let turboCharge = 1, turboTime = 0, starTime = 0, slowTime = 0, impact;
    const shells = [];
    let shellCooldown = 0, shellHitTime = 0;
    let atGrid = false;
    const startPath = Arcade.createStartPath(api, () => {
      atGrid = true;
      api.sound(640);
    });

    function curve(z) {
      return Math.sin(z / 233) * 112 + Math.sin(z / 440) * 65;
    }

    function project(x, z) {
      const t = 1 - (z - distance) / lookahead;
      const scale = t * t;
      const half = 54 + scale * 365;
      return { x: 480 + (curve(z) - curve(distance)) * t * 1.8 + x * half, y: horizon + scale * 319, scale, half };
    }

    function drawLandscape(ctx) {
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

    function drawConduit(ctx, x, base, size) {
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

    function drawTerrace(ctx, x, base, size) {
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

    function drawRoadside(ctx) {
      const firstPatch = Math.ceil(distance / 47) * 47;
      for (let z = firstPatch + 282; z >= firstPatch; z -= 47) {
        const index = Math.floor(z / 47);
        for (const side of [-1, 1]) {
          const verge = project(side * (1.22 + index % 4 * .12), z);
          const s = .48 + verge.scale * 3;
          for (let clump = 0; clump < 3; clump++) {
            const x = verge.x + side * clump * s * 5;
            circle(ctx, x, verge.y - s * (clump % 2), s * 2.9, s * 1.1, "#3d9b4a85");
            circle(ctx, x + s, verge.y - s * 1.5, s * 1.4, s * .77, "#d5f780aa");
          }
        }
        const side = index % 2 === 0 ? 1 : -1;
        const distanceFromRoad = index % 3 === 1 ? 1.63 : 1.49;
        const prop = project(side * distanceFromRoad, z);
        const size = 9 + prop.scale * 35;
        if (index % 3 === 0) drawConduit(ctx, prop.x, prop.y, size);
        else if (index % 3 === 1) drawTerrace(ctx, prop.x, prop.y, size);
        else Arcade.mushroom(ctx, prop.x, prop.y, size / 16, side === 1 ? "#be7bad" : "#e99b79");

        const flag = project(-side * 1.20, z);
        const height = 13 + flag.scale * 49;
        box(ctx, flag.x - 1, flag.y - height, 2 + flag.scale * 3, height, "#446052", 1);
        polygon(ctx, [[flag.x,flag.y-height],[flag.x+height*.48,flag.y-height*.85],[flag.x,flag.y-height*.66]], "#ffdf86");
      }
    }

    function drawKart(ctx, x, y, width, pilot, steering = 0, flash = false) {
      ctx.save();
      ctx.translate(x, y);
      const scale = width / 100;
      ctx.scale(scale, scale);
      ctx.rotate(steering);
      circle(ctx, 0, 15, 56, 13, "#24345078");
      for (const side of [-1, 1]) {
        box(ctx, side * 33 - 9, -38, 18, 30, "#273042", 7);
        box(ctx, side * 43 - 12, -9, 24, 34, "#1c2639", 8);
        box(ctx, side * 47 - 4, -1, 8, 15, "#8995ab", 4);
        box(ctx, side * 31 - 6, -30, 12, 24, "#3c4760", 5);
      }
      polygon(ctx, [[-19,-41],[19,-41],[41,5],[36,19],[-36,19],[-41,5]], "#384763");
      box(ctx, -42, -15, 84, 23, pilot.paint, 10);
      box(ctx, -28, -35, 56, 33, "#303951", 10);
      box(ctx, -20, -30, 40, 35, "#4a5775", 9);
      circle(ctx, 0, -31, 23, 16, pilot.gear);
      const helmet = flash ? "#fff4d2" : pilot.trim;
      if (pilot.shape === "ears") {
        circle(ctx, -14, -58, 6, 12, helmet);
        circle(ctx, 14, -58, 6, 12, helmet);
      } else if (pilot.shape === "fin") {
        polygon(ctx, [[-10,-50],[9,-70],[13,-50]], helmet);
      }
      circle(ctx, 0, -48, 18, 15, helmet);
      box(ctx, -15, -45, 30, 9, pilot.gear, 4);
      box(ctx, -26, -19, 52, 33, flash ? "#fff4d2" : pilot.paint, 10);
      box(ctx, -40, 4, 80, 14, pilot.trim, 6);
      box(ctx, -37, 6, 14, 7, "#b64f72", 3);
      box(ctx, 23, 6, 14, 7, "#b64f72", 3);
      circle(ctx, 0, 5, 10, 10, "#26364e");
      ctx.restore();
      if (width >= 29) {
        ctx.font = "bold " + Math.round(13 * scale) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#fff5db";
        ctx.fillText(String(pilot.number), x - Math.sin(steering) * 5 * scale, y + Math.cos(steering) * 5 * scale);
      }
    }

    function drawItem(ctx, item, point) {
      const {x, y, scale} = point;
      const size = 8 + 25 * scale;
      circle(ctx, x, y + size * .15, size * 1.1, size * .29, "#2a324f86");
      if (item.kind === "shell") {
        const spin = Math.sin(elapsed * 20);
        box(ctx, x - size * 1.35, y - size * .21, size * 1.52, size * .14, "#a9f6b6a0", 3);
        circle(ctx, x, y - size * .48, size * .61, size * .45, "#263e51");
        circle(ctx, x, y - size * .57, size * .52, size * .36, "#91e1a3");
        circle(ctx, x + spin * size * .24, y - size * .62, size * .16, size * .16, "#4e8688");
        return;
      }
      if (item.kind === "star") {
        const height = y - size * (.83 + Math.sin(elapsed * 6 + item.z) * .09);
        circle(ctx, x, height, size * 1.05, size * 1.05, "#ffe18d49");
        Arcade.star(ctx, x, height, size, "#ffaf48");
        Arcade.star(ctx, x, height - 1, size * .79, "#fff07c");
        return;
      }
      if (item.kind === "banana") {
        polygon(ctx, [[x-size,y],[x-size*.57,y+size*.12],[x-size*.18,y-size*.19],
          [x-size*.11,y-size*.86],[x+size*.12,y-size],[x+size*.30,y-size*.21],
          [x+size*.94,y-size*.08],[x+size*.54,y+size*.27],[x-size*.48,y+size*.31]], "#b96e3e");
        polygon(ctx, [[x-size*.91,y-size*.07],[x-size*.45,y],[x-size*.25,y-size*.26],
          [x-size*.08,y-size*.89],[x+size*.09,y-size*.9],[x+size*.23,y-size*.26],
          [x+size*.84,y-size*.13],[x+size*.53,y+size*.14],[x-size*.43,y+size*.20]], "#ffe46a");
        return;
      }
      if (item.kind === "bomb") {
        circle(ctx, x, y - size * .48, size * .65, size * .58, "#554a79");
        circle(ctx, x - size * .15, y - size * .64, size * .15, size * .13, "#c8aeeb");
        box(ctx, x-size*.16, y-size*1.13, size*.31, size*.32, "#e29c88", 2);
        Arcade.star(ctx, x + size * .15, y - size * 1.23, size * (.24 + Math.sin(elapsed * 8) * .09), "#ffdf80");
        return;
      }
      drawKart(ctx, x - size * .44, y, size * 1.24, field[0], -.27);
      drawKart(ctx, x + size * .45, y + size * .13, size * 1.3, field[2], .33);
      Arcade.star(ctx, x, y - size * .75, size * .31, "#ffeb89");
    }

    function slow(kind) {
      if (slowTime > (impact?.duration ?? 0) * .62) return;
      impact = impacts[kind];
      slowTime = impact.duration * (api.easy ? .72 : 1);
      const reduction = api.easy ? .66 : .48;
      speed = Math.min(speed, Math.max(impact.speed, speed * reduction));
      api.sound(impact.sound);
    }

    function updateRivals(dt, previousDistance, previousLane) {
      field.forEach((racer, index) => {
        racer.slow = Math.max(0, racer.slow - dt);
        if (racer.shellHit) racer.shellHit = Math.max(0, racer.shellHit - dt);
        const previousGap = racer.z - previousDistance;
        const previousX = racer.x;
        racer.z += dt * (racer.slow ? racer.pace * .52 : racer.pace);
        const change = Math.sin(elapsed * (.72 + index * .062) + index * 1.48) * .26;
        racer.x = clamp(racer.baseLane + change, -.86, .86);
        const gap = racer.z - distance;
        const passed = gap * previousGap <= 0;
        const sideDistance = Math.min(Math.abs(racer.x - lane), Math.abs(previousX - previousLane));
        if ((passed || Math.abs(gap) < 11) && sideDistance < (api.easy ? .105 : .16)) {
          slow(racer.slow ? "pileup" : "kart");
          racer.slow = 1.15;
        }
      });
      field.forEach((racer, index) => {
        if (racer.slow) return;
        for (let otherIndex = index + 1; otherIndex < field.length; otherIndex++) {
          const other = field[otherIndex];
          if (other.slow || Math.abs(racer.z - other.z) > 10 || Math.abs(racer.x - other.x) > .15) continue;
          racer.slow = 1.15;
          other.slow = 1.25;
          break;
        }
      });
    }

    function updateShells(dt, input) {
      shellCooldown = Math.max(0, shellCooldown - dt);
      shellHitTime = Math.max(0, shellHitTime - dt);
      if (input.pressed("throw") && !shellCooldown) {
        shells.push({kind: "shell", x: lane, z: distance + 16, remaining: 1.7});
        shellCooldown = 1.15;
        api.sound(390);
      }
      for (let i = shells.length - 1; i >= 0; i--) {
        const shell = shells[i];
        const from = shell.z;
        shell.z += dt * 268;
        shell.remaining -= dt;
        let target;
        for (const racer of field) {
          if (racer.z < from - 8 || racer.z > shell.z + 8 || Math.abs(racer.x - shell.x) >= .16) continue;
          if (!target || racer.z < target.z) target = racer;
        }
        if (target) {
          target.slow = Math.max(target.slow, 1.65);
          target.shellHit = .38;
          shellHitTime = 1.05;
          api.sound(195);
        }
        if (target || shell.remaining <= 0 || shell.z > finish || shell.z < distance) shells.splice(i, 1);
      }
    }

    return {
      update(dt, input) {
        if (!atGrid) {
          startPath.update(dt, input);
          return;
        }
        elapsed += dt;
        turboTime = Math.max(0, turboTime - dt);
        starTime = Math.max(0, starTime - dt);
        slowTime = Math.max(0, slowTime - dt);
        if (input.pressed("action") && turboCharge >= 1 && !slowTime) {
          turboCharge = 0;
          turboTime = 2.5;
          api.sound(570);
        }
        turboCharge = Math.min(1, turboCharge + dt / 9);
        let target = input.down("up") ? 104 : input.down("down") ? 30 : 73;
        if (slowTime) target = api.easy ? Math.min(target, impact.speed + 14) : Math.min(target, impact.speed);
        else if (starTime) target = Math.max(target, 166);
        else if (turboTime) target = Math.max(target, 148);
        speed += (target - speed) * Math.min(1, dt * 4);
        const previousLane = lane, previousDistance = distance;
        lane = clamp(lane + input.x * dt * 1.58, -.93, .93);
        distance += speed * dt;
        updateRivals(dt, previousDistance, previousLane);
        updateShells(dt, input);

        for (const item of items) {
          if (item.used || item.z < previousDistance - 11 || item.z > distance + 11) continue;
          const radius = item.kind === "star" ? .2 : item.kind === "pileup" ? .28 : item.kind === "bomb" ? .19 : .15;
          const lateral = api.easy && item.kind !== "star" ? radius * .7 : radius;
          if (Math.abs(item.x - lane) >= lateral) continue;
          item.used = true;
          if (item.kind === "star") {
            slowTime = 0;
            starTime = 2.8;
            speed = Math.max(speed, 127);
            api.sound(820);
          } else {
            slow(item.kind);
          }
        }
        if (distance >= finish) api.win();
      },
      hud() {
        if (!atGrid) return startPath.hud();
        const rank = field.filter(racer => racer.z > distance).length + 1;
        let status = "Position " + rank + " / " + (field.length + 1);
        if (slowTime) status = impact.label + " · Ralenti";
        else if (starTime) status = "Étoile · Accélération";
        else if (shellHitTime) status = "Concurrent ralenti !";
        const turbo = turboCharge >= 1 ? "Turbo prêt" : "Turbo " + Math.floor(turboCharge * 100) + " %";
        const shell = shellCooldown ? "Carapace…" : "L · Carapace prête";
        return [Math.min(100, Math.floor(distance / finish * 100)) + " % du parcours", status, turbo + " · " + shell];
      },
      draw(ctx, preview = false) {
        if (!atGrid && !preview) {
          startPath.draw(ctx);
          return;
        }
        drawLandscape(ctx);
        const edges = [];
        for (let z = distance + lookahead; z > distance; z -= 5) edges.push(project(0, z));
        edges.push(project(0, distance));
        for (const [width, color] of [[1.14, "#5b9d77"], [1.09, "#fff0cb"], [1, "#586582"]]) {
          const left = edges.map(({x,y,half}) => [x - half * width, y]);
          const right = edges.map(({x,y,half}) => [x + half * width, y]).reverse();
          polygon(ctx, [...left, ...right], color);
        }
        const firstStripe = Math.floor(distance / 40) * 40;
        for (let z = firstStripe; z < distance + lookahead; z += 40) {
          const a = project(0, Math.min(distance + lookahead, z + 20));
          const b = project(0, Math.max(z, distance));
          if (a.y > b.y) continue;
          for (const [left, right, color] of [
            [-1.09, -1, "#e7728a"], [1, 1.09, "#e7728a"],
            [-.61, -.59, "#d5d9de"], [-.21, -.19, "#d5d9de"],
            [.19, .21, "#d5d9de"], [.59, .61, "#d5d9de"]
          ]) {
            polygon(ctx, [[a.x + a.half * left, a.y], [a.x + a.half * right, a.y],
              [b.x + b.half * right, b.y], [b.x + b.half * left, b.y]], color);
          }
        }
        drawRoadside(ctx);
        const gate = distance < 35 ? 38 : finish;
        if (gate - distance < lookahead) {
          const p = project(0, gate);
          const cell = p.half / 6;
          const height = Math.max(2, 14 * p.scale);
          for (let i = 0; i < 12; i++) {
            ctx.fillStyle = i % 2 ? "#354463" : "#fff3c9";
            ctx.fillRect(p.x - p.half + i * cell, p.y, cell, height);
            ctx.fillStyle = i % 2 ? "#fff3c9" : "#354463";
            ctx.fillRect(p.x - p.half + i * cell, p.y - height, cell, height);
          }
          if (gate === finish) label(ctx, "ARRIVÉE", p.x, p.y - 27, Math.max(12, 30 * p.scale));
        }

        [...field, ...items, ...shells].filter(item => !item.used && item.z > distance && item.z < distance + lookahead)
          .sort((a, b) => b.z - a.z).forEach(item => {
            const point = project(item.x, item.z);
            if (item.kind) drawItem(ctx, item, point);
            else drawKart(ctx, point.x, point.y, 13 + 80 * point.scale, item, item.slow ? .17 : 0, Boolean(item.shellHit));
          });
        const point = project(lane, distance + 17);
        if (starTime || turboTime) {
          circle(ctx, point.x, point.y - 16, 54, 51, starTime ? "#ffe88f58" : "#b3fff254");
          for (const [x,y] of [[-45, -32], [43, -15], [-28, 12], [30, 15]]) {
            Arcade.star(ctx, point.x + x, point.y + y, 5 + Math.sin(elapsed * 15 + x) * 2, starTime ? "#fff2a1" : "#a8fff3");
          }
        }
        if (slowTime) {
          circle(ctx, point.x - 38, point.y - 10, 12, 7, "#ffd99f80");
          circle(ctx, point.x + 35, point.y + 13, 14, 8, "#ffd99f80");
        }
        drawKart(ctx, point.x, point.y, 93, player, slowTime ? Math.sin(elapsed * 16) * .11 : 0, Boolean(starTime));
      }
    };
  }
});
