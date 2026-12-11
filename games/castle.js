"use strict";

Arcade.rooms.push({
  id: "chateau", title: "Château des ombres", color: "#cdb4ff", genre: "Labyrinthe à la lampe",
  briefing: "Descends dans les souterrains du château. Les champignons phosphorescents éclairent les couloirs. Cherche la clé dorée et garde ta lampe pour repousser les ombres.",
  controls: "↑ ↓ Avancer et reculer · ← → Tourner · Espace Repousser les ombres avec la lampe",
  success: "Derrière la porte violette, Sacha trouve un plan du bourg. Quelqu’un y a indiqué le chemin du palais.",
  create(api) {
    const { circle, box, label, distance } = Arcade;
    const map = [
      "###############",
      "#...#.....#..D#",
      "#.#.#.###.#.#.#",
      "#.#...#...#.#.#",
      "#.#####.###.#.#",
      "#.....#.....#.#",
      "###.#.#####.#.#",
      "#...#...#...#.#",
      "#.#####.#.###.#",
      "#.....#.#...#.#",
      "#.###.#.###.#.#",
      "#...#.....#...#",
      "#.#.#####.###.#",
      "#K#.........#.#",
      "###############"
    ];
    const start = { x: 1.5, y: 1.5 };
    const player = { ...start, angle: .13 };
    const key = { x: 1.5, y: 13.5, type: "key" };
    const door = { x: 13.5, y: 1.5 };
    const ghosts = [
      { x: 7.5, y: 5.5, type: "ghost", direction: 1 },
      { x: 9.5, y: 11.5, type: "ghost", direction: -1 }
    ];
    const fungi = [
      { x: 2.6, y: 1.22, type: "fungus" },
      { x: 1.2, y: 4.55, type: "fungus" },
      { x: 2.3, y: 7.24, type: "fungus" },
      { x: 1.25, y: 10.1, type: "fungus" },
      { x: 5.7, y: 1.2, type: "fungus" },
      { x: 9.3, y: 5.26, type: "fungus" },
      { x: 11.28, y: 2.4, type: "fungus" },
      { x: 9.35, y: 11.26, type: "fungus" }
    ];
    let gotKey = false, hint = "", hintTime = 0, lamp = 0, cooldown = 0, time = 0, safety = 0;
    const seen = new Set();
    const rayWidth = 4;
    const rayCount = 960 / rayWidth;
    const depths = new Float32Array(rayCount);
    function cell(x, y) {
      return map[Math.floor(y)]?.[Math.floor(x)] ?? "#";
    }
    function solid(x, y) {
      return "#D".includes(cell(x, y));
    }
    function ray(angle) {
      const vx = Math.cos(angle), vy = Math.sin(angle);
      const dx = Math.abs(1 / vx), dy = Math.abs(1 / vy);
      let x = Math.floor(player.x), y = Math.floor(player.y);
      let sx = (vx < 0 ? player.x - x : x + 1 - player.x) * dx;
      let sy = (vy < 0 ? player.y - y : y + 1 - player.y) * dy;
      let length = 0, column = false;
      while (!solid(x, y)) {
        column = sx < sy;
        if (column) {
          x += Math.sign(vx);
          length = sx;
          sx += dx;
        } else {
          y += Math.sign(vy);
          length = sy;
          sy += dy;
        }
      }
      return { x, y, length, column, edge: column ? player.y + length * vy : player.x + length * vx };
    }
    function message(text) {
      hint = text;
      hintTime = 3.8;
    }
    function move(person, dx, dy) {
      const margin = .17;
      if (dx && !solid(person.x + dx + Math.sign(dx) * margin, person.y - margin)
             && !solid(person.x + dx + Math.sign(dx) * margin, person.y + margin)) person.x += dx;
      if (dy && !solid(person.x - margin, person.y + dy + Math.sign(dy) * margin)
             && !solid(person.x + margin, person.y + dy + Math.sign(dy) * margin)) person.y += dy;
    }
    return {
      update(dt, input) {
        time += dt;
        lamp = Math.max(0, lamp - dt);
        cooldown = Math.max(0, cooldown - dt);
        safety = Math.max(0, safety - dt);
        hintTime = Math.max(0, hintTime - dt);
        player.angle += input.x * dt * 2.42;
        const pace = -input.y * dt * 2.72;
        move(player, Math.cos(player.angle) * pace, Math.sin(player.angle) * pace);
        seen.add(Math.floor(player.x) + ":" + Math.floor(player.y));
        if (input.pressed("action") && !cooldown) {
          lamp = api.easy ? 2.3 : 1.55;
          cooldown = api.easy ? 3 : 4;
          api.sound(620);
        }
        for (const ghost of ghosts) {
          const close = distance(ghost, player) < 3.1;
          if (close) {
            const angle = Math.atan2(player.y - ghost.y, player.x - ghost.x);
            const retreat = lamp > 0 || safety > 0;
            const walk = dt * (retreat ? -1.65 : api.easy ? .42 : .86);
            move(ghost, Math.cos(angle) * walk, Math.sin(angle) * walk);
          } else {
            const previous = ghost.x;
            move(ghost, dt * .43 * ghost.direction, 0);
            if (previous === ghost.x) ghost.direction *= -1;
          }
          if (distance(ghost, player) < .57 && !lamp && !safety) {
            safety = 5;
            if (!api.easy) Object.assign(player, gotKey ? { x: key.x, y: key.y, angle: -Math.PI / 2 } : { ...start, angle: .13 });
            message(api.easy ? "L’ombre s’éloigne. Continue !" : "L’ombre t’a fait reculer. Essaie la lampe !");
            api.sound(140);
          }
        }
        if (!gotKey && distance(key, player) < .62) {
          gotKey = true;
          message("Clé trouvée ! Rejoins la porte violette.");
          api.sound(820);
        }
        if (distance(door, player) < 1) {
          if (gotKey) api.win();
          else message("La porte réclame la clé dorée.");
        }
      },
      hud() {
        return [gotKey ? "Clé récupérée" : "Trouver la clé", hintTime > 0 ? hint : "Porte violette", cooldown ? "Lampe · " + Math.ceil(cooldown) + " s" : "Lampe prête"];
      },
      draw(ctx, preview = false) {
        const floor = ctx.createLinearGradient(0, 0, 0, 500);
        floor.addColorStop(0, "#27203e");
        floor.addColorStop(.5, "#101527");
        floor.addColorStop(1, "#3d3053");
        ctx.fillStyle = floor;
        ctx.fillRect(0, 0, 960, 500);
        for (let i = 0; i < rayCount; i++) {
          const offset = Math.atan((i * rayWidth + rayWidth / 2 - 480) / 610);
          const hit = ray(player.angle + offset);
          const depth = Math.max(.12, hit.length * Math.cos(offset));
          depths[i] = depth;
          const wallHeight = Math.min(1920, 380 / depth);
          const doorWall = cell(hit.x, hit.y) === "D";
          const base = doorWall ? 49 : 29;
          const tile = Math.floor(hit.edge * 6) % 6;
          const brightness = Math.max(10, base - depth * 4.1 + (lamp ? 9 : 0) - (hit.column ? 6 : 0) + (tile === 0 ? -6 : (hit.x + hit.y) % 3 * 3));
          ctx.fillStyle = "hsl(" + (doorWall ? 278 : 234) + " " + (doorWall ? 68 : 24) + "% " + brightness + "%)";
          ctx.fillRect(i * rayWidth, 250 - wallHeight / 2, rayWidth, wallHeight);
          ctx.fillStyle = "#10112455";
          for (let course = 1; course < 5; course++) {
            ctx.fillRect(i * rayWidth, 250 - wallHeight / 2 + wallHeight * course / 5, rayWidth, Math.max(1, wallHeight / 89));
          }
        }
        const items = gotKey ? [...ghosts, ...fungi] : [...ghosts, ...fungi, key];
        for (const item of [...items].sort((a, b) => distance(b, player) - distance(a, player))) {
          const angle = Math.atan2(item.y - player.y, item.x - player.x) - player.angle;
          const depth = distance(item, player) * Math.cos(angle);
          if (depth < .13) continue;
          const cx = 480 + Math.tan(angle) * 610;
          const size = Math.min(245, 204 / depth);
          if (cx + size < 0 || cx - size >= 960) continue;
          const cy = item.type === "key" ? 250 + size * .5 : 252 + Math.sin(time * 4) * 6;
          ctx.save();
          ctx.beginPath();
          for (let i = Math.max(0, Math.floor((cx - size) / rayWidth)); i < Math.min(rayCount, Math.ceil((cx + size) / rayWidth)); i++) {
            if (depth < depths[i]) ctx.rect(i * rayWidth, 0, rayWidth, 500);
          }
          ctx.clip();
          if (item.type === "fungus") {
            const base = 250 + size * .85;
            circle(ctx, cx, base - size * .26, size * .52, size * .43, "#8de1c62b");
            Arcade.mushroom(ctx, cx, base, size / 52, "#7cd3ae");
          } else if (item.type === "key") {
            circle(ctx, cx - size * .23, cy, size * .24, size * .24, "#ffd071");
            circle(ctx, cx - size * .23, cy, size * .1, size * .1, "#5e4d59");
            box(ctx, cx - size * .04, cy - size * .06, size * .53, size * .13, "#ffd071");
            box(ctx, cx + size * .32, cy, size * .11, size * .19, "#ffd071");
          } else {
            circle(ctx, cx, cy, size * .48, size * .58, lamp ? "#a99dc6" : "#2b233d");
            circle(ctx, cx - size * .15, cy - size * .08, size * .065, size * .085, "#ffdcad");
            circle(ctx, cx + size * .15, cy - size * .08, size * .065, size * .085, "#ffdcad");
          }
          ctx.restore();
        }
        const shade = ctx.createRadialGradient(480, 246, 78, 480, 246, 545);
        shade.addColorStop(0, lamp ? "#ffe5a125" : "#ffd49812");
        shade.addColorStop(1, "#080813bf");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 960, 500);
        if (preview) {
          circle(ctx, 778, 226, 58, 76, "#272039");
          circle(ctx, 756, 218, 9, 12, "#ffe2a8");
          circle(ctx, 800, 218, 9, 12, "#ffe2a8");
          circle(ctx, 388, 371, 98, 70, "#8de1c63b");
          Arcade.mushroom(ctx, 366, 417, 2.8, "#7cd3ae");
          Arcade.mushroom(ctx, 428, 416, 1.6, "#a18fcb");
          return;
        }
        const s = 9, mx = 803, my = 346;
        box(ctx, mx - 6, my - 6, 147, 147, "#0b1322ed");
        map.forEach((row, y) => [...row].forEach((value, x) => {
          if (value === "#" || (!api.easy && !seen.has(x + ":" + y))) return;
          box(ctx, mx + x * s, my + y * s, s - 1, s - 1, value === "K" && !gotKey ? "#ffd16f" : value === "D" ? "#bf99ec" : "#566783", 1);
        }));
        circle(ctx, mx + door.x*s, my + door.y*s, 3.5, 3.5, "#bd92ec");
        circle(ctx, mx + player.x*s, my + player.y*s, 3.5, 3.5, "#8ae8df");
        circle(ctx, mx + (player.x + Math.cos(player.angle)*.57)*s, my + (player.y + Math.sin(player.angle)*.57)*s, 2, 2, "#8ae8df");
        label(ctx, "✦", 480, 250, 12, "#fff0bd");
      }
    };
  }
});
