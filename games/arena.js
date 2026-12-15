"use strict";

Arcade.rooms.push({
  id: "arene", title: "Duel contre la princesse", color: "#ff9fbb", genre: "Duel d’arcade",
  briefing: "La princesse Élyre a enfermé Mica dans une bulle. Saute au-dessus de ses rubans magiques ou pare-les, puis riposte avec ta lampe pour gagner deux manches.",
  controls: "← → Se déplacer · ↑ Sauter · ↓ Se protéger · Espace Éclair de la lampe",
  success: "La bulle a éclaté. Sacha et Mica sont réunis !",
  create(api) {
    const { box, circle, polygon, label, clamp } = Arcade;
    const floor = 410, maxHealth = 100;
    let won = 0, lost = 0, between = 0, roundMessage = "", elapsed = 0;
    let player, rival;
    function newRound() {
      player = { x: 220, y: floor, vy: 0, hp: maxHealth, flash: 0, attack: 0, guard: false, facing: 1 };
      rival = { x: 720, y: floor, hp: maxHealth, flash: 0, attack: 0, guard: false, facing: -1, windup: 0, rest: .45, pattern: 0 };
    }
    function damage(target, amount) {
      target.hp = Math.max(0, target.hp - amount);
      target.flash = .22;
      api.sound(target.guard ? 285 : 164);
    }
    function fighter(ctx, character, palette, robe) {
      const {x, y, facing, guard, flash, attack} = character;
      circle(ctx, x, floor + 4, 44, 10, "#15233caa");
      const fabric = flash > 0 && Math.floor(flash * 24) % 2 ? "#fff3d1" : palette;
      box(ctx, x - 26, y - 81, 52, 62, fabric, 12);
      if (robe) polygon(ctx, [[x-19,y-80],[x+19,y-80],[x+38,y],[x-38,y]], fabric);
      else {
        box(ctx, x - 28, y - 24, 24, 24, "#344362");
        box(ctx, x + 4, y - 24, 24, 24, "#344362");
      }
      circle(ctx, x, y - 91, 24, 25, "#ffdab0");
      box(ctx, x-25, y-116, 50, 16, robe ? "#f0bf6f" : "#edab5e");
      if (robe) {
        polygon(ctx, [[x-23,y-109],[x-24,y-133],[x-11,y-124],[x,y-138],[x+11,y-124],[x+24,y-133],[x+23,y-109]], "#ffdc78");
      } else {
        box(ctx, x + facing * 13 - 10, y - 107, 28, 8, "#edab5e");
      }
      circle(ctx, x + facing * 8, y - 91, 3, 4, "#3d2c49");
      if (guard) {
        circle(ctx, x + facing * 29, y - 63, 23, 35, "#92d6ef88");
        circle(ctx, x + facing * 29, y - 63, 13, 24, "#b8ecfc66");
      }
      if (robe && attack > 0) {
        const reach = character.pattern % 3 === 0 ? 160 : 111;
        const height = y - 54;
        ctx.strokeStyle = "#ffacd9";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x + facing * 18, height);
        ctx.bezierCurveTo(x + facing * reach * .4, height - 33, x + facing * reach * .7, height + 24, x + facing * reach, height - 2);
        ctx.stroke();
        Arcade.star(ctx, x + facing * reach, height - 2, 9, "#ffe4ab");
      } else if (!robe && attack > .12) {
        Arcade.star(ctx, x + facing * 62, y - 66, 27, "#ffdc87");
      }
    }
    newRound();
    return {
      update(dt, input) {
        elapsed += dt;
        if (between > 0) {
          between -= dt;
          if (between <= 0) newRound();
          return;
        }
        player.flash = Math.max(0, player.flash - dt);
        rival.flash = Math.max(0, rival.flash - dt);
        player.attack = Math.max(0, player.attack - dt);
        rival.attack = Math.max(0, rival.attack - dt);
        const delta = rival.x - player.x;
        const gap = Math.abs(delta);
        player.facing = Math.sign(delta) || 1;
        rival.facing = -player.facing;
        player.guard = input.down("down") && player.y === floor;
        if (input.pressed("up") && player.y === floor && !player.guard) player.vy = -425;
        player.vy += 1040 * dt;
        player.y = Math.min(floor, player.y + player.vy * dt);
        if (player.y === floor) player.vy = 0;
        const step = input.x * dt * (player.guard ? 85 : 237);
        const nextX = clamp(player.x + step, 55, 905);
        const nextGap = Math.abs(rival.x - nextX);
        if (nextGap > 49 || nextGap > gap || player.y < floor - 56) player.x = nextX;
        if (rival.windup > 0) {
          rival.windup -= dt;
          if (rival.windup <= 0) {
            rival.attack = .34;
            rival.rest = api.easy ? .95 : .7;
            const range = rival.pattern % 3 === 0 ? 160 : 111;
            if (Math.abs(player.x - rival.x) < range && player.y > floor - 62) {
              damage(player, player.guard ? 0 : api.easy ? 9 : rival.pattern % 3 === 0 ? 25 : 17);
            }
          }
        } else {
          rival.rest = Math.max(0, rival.rest - dt);
          rival.guard = !api.easy && rival.rest < .29 && rival.rest > 0 && gap < 120;
          if (gap > 93) rival.x = clamp(rival.x + rival.facing * dt * (api.easy ? 82 : 123), 55, 905);
          if (rival.rest === 0 && gap < 116) {
            rival.windup = api.easy ? .83 : .58;
            rival.pattern += 1;
          }
        }
        if (input.pressed("action") && !player.attack && !player.guard) {
          player.attack = api.easy ? .28 : .36;
          if (Math.abs(rival.x - player.x) < (api.easy ? 130 : 114) && player.y > floor - 78) {
            damage(rival, rival.guard ? 4 : api.easy ? 25 : 18);
          } else api.sound(370);
        }
        if (!rival.hp) {
          won += 1;
          if (won >= 2) api.win();
          else {
            between = 1.65;
            roundMessage = "Manche gagnée !";
          }
        } else if (!player.hp) {
          lost += 1;
          if (lost >= 2) api.lose("La princesse a gagné deux manches. Pare quand elle prépare son ruban, puis riposte.");
          else {
            between = 1.65;
            roundMessage = "La princesse prend cette manche.";
          }
        }
      },
      hud() {
        return ["Sacha · " + player.hp + " PV", won + " – " + lost + " manches", "Élyre · " + rival.hp + " PV"];
      },
      draw(ctx) {
        ctx.save();
        ctx.scale(1, 1.36);
        Arcade.scenery.landscape(ctx);
        ctx.restore();
        box(ctx, 0, 337, 960, 73, "#bc7953", 0);
        for (let row = 0; row < 3; row++) {
          for (let x = -17 + row % 2 * 20; x < 960; x += 40) {
            box(ctx, x, 342 + row * 23, 36, 18, row === 1 ? "#d59267" : "#e4a77b", 3);
          }
        }
        box(ctx, 0, 331, 960, 12, "#588e4d", 3);
        box(ctx, 0, 327, 960, 9, "#a7d668", 3);

        for (const x of [25, 201, 358, 602, 759, 935]) {
          box(ctx, x - 15, 70, 30, 339, "#ae6b53", 5);
          box(ctx, x - 11, 77, 20, 320, "#e0a57b", 4);
          for (let y = 92; y < 337; y += 23) box(ctx, x - 12, y, 24, 3, "#915e4f", 0);
          box(ctx, x - 23, 62, 46, 27, "#d4936d", 5);
          box(ctx, x - 23, 62, 46, 8, "#85b461", 5);
          box(ctx, x - 20, 393, 40, 17, "#9b614d", 4);
        }
        for (const x of [108, 854]) {
          Arcade.scenery.terrace(ctx, x, 369, 51);
          Arcade.mushroom(ctx, x - 26, 324, 1.38, "#c479a6");
          Arcade.mushroom(ctx, x + 26, 324, 1.15, "#e39773");
        }
        Arcade.scenery.conduit(ctx, 285, 332, 26);
        Arcade.scenery.conduit(ctx, 674, 332, 26);
        polygon(ctx, [[430,40],[530,40],[574,342],[386,342]], "#ffeb942b");
        const bob = Math.sin(elapsed * 2.4) * 5;
        box(ctx, 392, 322, 176, 21, "#aa6557");
        box(ctx, 392, 317, 176, 10, "#ffe0a2");
        box(ctx, 400, 332, 160, 5, "#dc9a71");
        if (won < 2) {
          circle(ctx, 480, 262 + bob, 43, 49, "#e5f4edab");
          circle(ctx, 480, 262 + bob, 40, 46, "#579bc153");
          circle(ctx, 458, 242 + bob, 6, 9, "#fffce7c9");
        } else {
          Arcade.star(ctx, 433, 251, 13, "#ffdf89");
          Arcade.star(ctx, 524, 237, 17, "#ffdf89");
          Arcade.star(ctx, 536, 291, 9, "#a9f0e2");
        }
        const micaY = won >= 2 ? 286 : 250 + bob;
        circle(ctx, 480, micaY + 14, 17, 22, "#92d9d4");
        circle(ctx, 480, micaY, 13, 14, "#ffdbb2");
        box(ctx, 464, micaY - 16, 32, 9, "#83d4c7");
        circle(ctx, 485, micaY, 2, 3, "#3f3c59");
        box(ctx, 0, 410, 960, 90, "#955f62", 0);
        box(ctx, 0, 408, 960, 5, "#eeb07e", 0);
        for (let i = 0; i < 17; i++) polygon(ctx, [[i*59,415],[i*59+2,415],[(i-8)*87+480,500],[(i-8)*87+476,500]], "#735361");
        fighter(ctx, player, "#f1b35e", false);
        fighter(ctx, rival, "#796cb7", true);
        if (rival.windup > 0) {
          const x = rival.x + rival.facing * 38;
          Arcade.star(ctx, x, rival.y - 71, 13 + Math.sin(elapsed * 24) * 5, "#ffc78a");
          label(ctx, "PARE !", clamp(rival.x, 70, 890), rival.y - 162, 23, "#fff0b0");
        }
        box(ctx, 24, 59, 255, 8, "#201f35");
        box(ctx, 24, 59, 255 * player.hp / 100, 8, "#ffd07a");
        box(ctx, 681, 59, 255, 8, "#201f35");
        box(ctx, 936 - 255 * rival.hp / 100, 59, 255 * rival.hp / 100, 8, "#f3a5cc");
        if (between > 0) {
          box(ctx, 245, 180, 470, 78, "#1d2340ed");
          label(ctx, roundMessage, 480, 218, 27);
        }
      }
    };
  }
});
