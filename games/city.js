"use strict";

Arcade.rooms.push({
  id: "ville", title: "Le bourg des lucioles", color: "#85e0d0", genre: "Missions en ville",
  briefing: "Explore le bourg à pied ou en kart. Parle aux habitants, rallume la tour radio, livre un colis et reproduis le signal du poste pour accéder au palais.",
  controls: "Flèches Se déplacer · Espace Utiliser, monter ou descendre · Au poste, ← ↑ → pour le signal",
  success: "Le laissez-passer ouvre le palais. Du balcon, Mica appelle Sacha. La princesse Élyre l’a enfermé dans une bulle.",
  create(api) {
    const { box, circle, label, distance, clamp } = Arcade;
    const player = { x: 122, y: 242, dx: 1, dy: 0 };
    const cars = [
      { x: 209, y: 243, color: "#96cbf6" },
      { x: 434, y: 405, color: "#f4a16d" },
      { x: 834, y: 328, color: "#d0affd" }
    ];
    const sites = [
      { id: "atelier", name: "Atelier", x: 115, y: 96, color: "#ffc166", icon: "⚡" },
      { id: "tour", name: "Tour radio", x: 799, y: 96, color: "#ffc166", icon: "⌁" },
      { id: "marche", name: "Marché", x: 143, y: 399, color: "#fa9cbb", icon: "▣" },
      { id: "quai", name: "Quai", x: 795, y: 400, color: "#fa9cbb", icon: "▣" },
      { id: "poste", name: "Poste", x: 498, y: 94, color: "#86dfd0", icon: "✦" }
    ];
    const blocks = [
      { x: 173, y: 63, w: 122, h: 116, color: "#576995" },
      { x: 313, y: 115, w: 95, h: 61, color: "#826378" },
      { x: 558, y: 55, w: 163, h: 119, color: "#5c7499" },
      { x: 240, y: 313, w: 125, h: 135, color: "#75628e" },
      { x: 518, y: 327, w: 175, h: 103, color: "#566e88" },
      { x: 803, y: 173, w: 119, h: 76, color: "#627d88" }
    ];
    const residents = [
      { x: 69, y: 191, name: "Nomi", tip: "Nomi : la batterie de la tour est à l’atelier.", color: "#bca4e5" },
      { x: 734, y: 94, name: "Pollen", tip: "Pollen : retiens les flèches du poste avant de les reproduire.", color: "#e5aa80" }
    ];
    const ladder = { x: 384, y: 193, name: "Toit-terrasse" };
    const planters = [327, 353, 381].map(x => ({ x, y: 134 }));
    let onRoof = false;
    const orders = ["left", "up", "right", "up"];
    const glyphs = { left: "←", up: "↑", right: "→" };
    const completion = new Set();
    let car = null, battery = false, packageHeld = false, delivery = 0;
    let message = "", timeLeft = 0, signalTime = -1, signalIndex = 0;
    function near(range, items) {
      return items.filter(item => distance(player, item) <= range).sort((a, b) => distance(a, player) - distance(b, player))[0];
    }
    function covered(x, y) {
      const margin = car ? 13 : 9;
      return blocks.some(b => x + margin > b.x && x - margin < b.x + b.w && y + margin > b.y && y - margin < b.y + b.h);
    }
    function say(text) {
      message = text;
      timeLeft = 4;
    }
    function finish(id, text) {
      completion.add(id);
      say(text);
      api.sound(800);
      if (completion.size === 3) api.win();
    }
    function vehicle(ctx, item, occupied) {
      const {x, y, color} = item;
      box(ctx, x - 24, y - 9, 48, 23, "#101c2c75");
      for (const wheel of [-17, 12]) {
        box(ctx, x + wheel, y - 13, 7, 26, "#1a243a");
      }
      box(ctx, x - 22, y - 10, 44, 20, color);
      box(ctx, x - 8, y - 8, 15, 16, "#364858");
      box(ctx, x + 17, y - 7, 4, 5, "#fff0bc");
      box(ctx, x + 17, y + 2, 4, 5, "#fff0bc");
      if (occupied) Arcade.star(ctx, x, y - 21, 7, "#fff0bc");
    }
    return {
      update(dt, input) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (delivery > 0) {
          delivery = Math.max(0, delivery - dt);
          if (!delivery && packageHeld) {
            packageHeld = false;
            say("Le colis est retourné au marché. Tu peux refaire la livraison.");
          }
        }
        if (signalTime >= 0) {
          signalTime += dt;
          if (input.pressed("action") && signalTime > .25) {
            signalTime = -1;
            return;
          }
          if (signalTime < (api.easy ? 1 : 3.5)) return;
          const pressed = ["left", "up", "right", "down"].find(key => input.pressed(key));
          if (!pressed) return;
          if (pressed !== orders[signalIndex]) {
            signalIndex = 0;
            signalTime = 0;
            api.sound(175);
            return;
          }
          signalIndex += 1;
          api.sound(380 + signalIndex * 98);
          if (signalIndex === orders.length) {
            signalTime = -1;
            finish("signal", "Signal reçu. Le poste transmet ta position.");
          }
          return;
        }
        const magnitude = Math.max(1, Math.hypot(input.x, input.y));
        if (onRoof) {
          player.x = clamp(player.x + input.x / magnitude * dt * 150, 320, 400);
          player.y = clamp(player.y + input.y / magnitude * dt * 150, 122, 169);
          if (input.pressed("action")) {
            onRoof = false;
            Object.assign(player, {x: ladder.x, y: ladder.y});
            say("De retour dans la rue");
          }
          return;
        }
        const maxSpeed = car ? 251 : 150;
        const dx = input.x / magnitude * dt * maxSpeed, dy = input.y / magnitude * dt * maxSpeed;
        const x = clamp(player.x + dx, 27, 933);
        const y = clamp(player.y + dy, 43, 474);
        if (!covered(x, player.y)) player.x = x;
        if (!covered(player.x, y)) player.y = y;
        if (dx || dy) {
          player.dx = input.x;
          player.dy = input.y;
        }
        if (car) Object.assign(car, {x: player.x, y: player.y});
        if (!input.pressed("action")) return;
        const site = near(43, sites);
        const resident = !car && near(34, residents);
        if (resident) {
          say(resident.tip);
        } else if (!car && distance(player, ladder) < 28) {
          onRoof = true;
          Object.assign(player, {x: 384, y: 163});
          say("Sur le toit-terrasse");
        } else if (site?.id === "atelier" && !completion.has("radio") && !battery) {
          battery = true;
          say("Batterie récupérée. Apporte-la à la tour radio.");
        } else if (site?.id === "tour" && battery && !completion.has("radio")) {
          finish("radio", "La tour radio est rallumée.");
        } else if (site?.id === "tour" && !completion.has("radio")) {
          say("La batterie est à l’atelier.");
        } else if (site?.id === "marche" && !completion.has("delivery") && !packageHeld) {
          packageHeld = true;
          delivery = api.easy ? 45 : 24;
          say("Livre le colis au quai à bord d’un véhicule.");
        } else if (site?.id === "quai" && packageHeld && car) {
          packageHeld = false;
          delivery = 0;
          finish("delivery", "Colis livré au quai.");
        } else if (site?.id === "quai" && packageHeld) {
          say("La livraison se fait en véhicule. Cherche un véhicule garé.");
        } else if (site?.id === "poste" && !completion.has("signal")) {
          signalTime = 0;
          signalIndex = 0;
        } else if (car) {
          car = null;
          say("À pied");
        } else {
          car = near(37, cars);
          if (car) say("En véhicule");
          else if (site?.id === "quai" && !completion.has("delivery")) say("Les colis sont au marché.");
        }
      },
      hud() {
        return [completion.size + " / 3 missions", timeLeft > 0 && signalTime < 0 ? message : car ? "En véhicule" : "À pied",
          packageHeld ? "Livraison · " + Math.ceil(delivery) + " s" : battery && !completion.has("radio") ? "Batterie à livrer" : "District des lucioles"];
      },
      draw(ctx) {
        const lawn = ctx.createLinearGradient(0, 0, 960, 500);
        lawn.addColorStop(0, "#a9e967");
        lawn.addColorStop(.52, "#7dcc60");
        lawn.addColorStop(1, "#62af62");
        ctx.fillStyle = lawn;
        ctx.fillRect(0, 0, 960, 500);
        for (const [x, y, w, h] of [[15,88,102,60],[420,51,121,63],[939,97,135,90],[42,421,120,87],[416,464,139,72],[908,374,130,86]]) {
          circle(ctx, x, y, w, h, "#d4f87a4d");
        }
        ctx.fillStyle = "#f5d795";
        ctx.fillRect(0, 187, 960, 112);
        ctx.fillRect(436, 0, 106, 500);
        ctx.fillStyle = "#596982";
        ctx.fillRect(0, 195, 960, 96);
        ctx.fillRect(444, 0, 90, 500);
        ctx.fillStyle = "#f7e6bc";
        for (let x = 9; x < 960; x += 57) if (x < 421 || x > 537) ctx.fillRect(x, 242, 25, 3);
        for (let y = 12; y < 500; y += 52) if (y < 178 || y > 297) ctx.fillRect(486, y, 3, 21);
        for (let stripe = 0; stripe < 6; stripe++) {
          const y = 203 + stripe * 12;
          box(ctx, 420, y, 12, 6, "#fff3c9", 1);
          box(ctx, 547, y, 12, 6, "#fff3c9", 1);
        }

        for (const b of blocks) {
          box(ctx, b.x - 7, b.y - 7, b.w + 14, b.h + 14, "#d3b57e");
          box(ctx, b.x + 5, b.y + 8, b.w, b.h, "#32684e");
          box(ctx, b.x, b.y, b.w, b.h, "#9d5940");
          box(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 18, "#bf744d");
          for (let row = 0; row < Math.floor((b.h - 17) / 12); row++) {
            for (let xx = b.x + 8 + row % 2 * 11; xx <= b.x + b.w - 12; xx += 23) {
              box(ctx, xx, b.y + 8 + row * 12, Math.min(20, b.x + b.w - xx - 7), 8, (row + xx) % 3 ? "#d48b5e" : "#df9c69", 2);
            }
          }
          box(ctx, b.x + 10, b.y + 10, b.w - 20, b.h - 34, "#3d825a", 9);
          box(ctx, b.x + 14, b.y + 13, b.w - 28, b.h - 41, "#71af64", 7);
          box(ctx, b.x + 15, b.y + 17, b.w - 30, 5, "#a7d978", 2);
          for (let xx = b.x + 15; xx < b.x + b.w - 15; xx += 23) {
            box(ctx, xx, b.y + b.h - 18, 12, 8, xx % 3 ? "#ffdfa0" : "#b7d6e0", 2);
          }
        }
        for (const [x, y, shade] of [[37,139,"#d279a4"],[56,149,"#9472ad"],[371,67,"#e68c75"],[389,58,"#ecae75"],[80,358,"#d782ad"],[198,342,"#886eb9"],[733,438,"#e89b70"],[717,462,"#bd7baa"],[905,382,"#bb72a0"],[888,405,"#e99b79"]]) {
          circle(ctx, x + 2, y + 3, 12, 6, "#39694e");
          Arcade.mushroom(ctx, x, y, .72, shade);
        }
        Arcade.scenery.conduit(ctx, 94, 332, 20);
        Arcade.scenery.conduit(ctx, 902, 134, 20);
        Arcade.scenery.terrace(ctx, 389, 346, 21);
        Arcade.scenery.terrace(ctx, 809, 459, 21);
        for (const planter of planters) {
          box(ctx, planter.x - 7, planter.y - 7, 14, 14, "#345b62");
          Arcade.mushroom(ctx, planter.x, planter.y, .46, "#deb0a7");
        }
        for (const x of [ladder.x - 5, ladder.x + 5]) {
          box(ctx, x, ladder.y - 17, 3, 27, "#f1c57b", 1);
        }
        for (const dy of [-13, -7, -1, 5]) {
          box(ctx, ladder.x - 5, ladder.y + dy, 13, 2, "#f1c57b", 1);
        }
        for (const npc of residents) {
          circle(ctx, npc.x, npc.y + 2, 10, 5, "#273f54");
          Arcade.mushroom(ctx, npc.x, npc.y, .83, npc.color);
          label(ctx, npc.name, npc.x, npc.y + 11, 12);
        }
        for (const site of sites) {
          const done = (site.id === "atelier" && battery) || (site.id === "tour" && completion.has("radio"))
            || (["marche", "quai"].includes(site.id) && completion.has("delivery")) || (site.id === "poste" && completion.has("signal"));
          circle(ctx, site.x, site.y, 23, 23, "#1b2b40");
          circle(ctx, site.x, site.y, 18, 18, done ? "#46596e" : site.color);
          label(ctx, done ? "✓" : site.icon, site.x, site.y, 20, done ? "#fff2d6" : "#1e2942");
          box(ctx, site.x - 42, site.y + 25, 84, 23, "#19283d");
          label(ctx, site.name, site.x, site.y + 36, 13);
        }
        cars.forEach(item => vehicle(ctx, item, item === car));
        if (!car) {
          circle(ctx, player.x, player.y + 8, 12, 6, "#19283d");
          circle(ctx, player.x, player.y, 11, 11, "#ffd071");
          circle(ctx, player.x + player.dx * 4, player.y + player.dy * 4, 3, 3, "#2a2a3d");
        }
        if (signalTime >= 0) {
          box(ctx, 210, 144, 540, 216, "#182539");
          label(ctx, signalTime < (api.easy ? 1 : 3.5) ? "Mémorise le signal" : "Reproduis le signal", 480, 187, 29);
          for (let i = 0; i < orders.length; i++) {
            const x = 384 + i * 64;
            box(ctx, x - 24, 226, 48, 49, i < signalIndex ? "#91e0c8" : "#4e6382");
            const show = api.easy || signalTime < 3.5 || i < signalIndex;
            label(ctx, show ? glyphs[orders[i]] : "·", x, 249, 30, i < signalIndex ? "#19303a" : "#fff3d4");
          }
          label(ctx, "Espace pour revenir à la ville", 480, 315, 17, "#d0d9eb");
        } else {
          const target = near(43, sites) ?? (car ? undefined : near(34, [...residents, ladder])) ?? near(37, cars);
          if (target || onRoof) {
            box(ctx, 323, 453, 314, 29, "#182539e8");
            const name = onRoof ? "Redescendre" : target.name ?? "Véhicule";
            label(ctx, "Espace · " + name, 480, 467, 17);
          }
        }
      }
    };
  }
});
