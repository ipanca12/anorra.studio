// Scene Phaser: latar toko = gambar pixel-art (public/game/toko-v29.png, 1847x851). Karakter digambar dari lembar animasi.
// bridge = { input, paused, onNear(near|null), onAction(), setBubble(x,y) } dipakai bersama React.

const W = 1847;
const H = 851;
const WALL_Y = 415; // garis dinding / lantai pada gambar (x >= 150)

// Rak yang bisa dihubungkan ke produk (urut sesuai produk di admin; kalau produk lebih sedikit, diulang).
// hit = seluruh bentuk rak di gambar (tidak bisa diinjak maupun dilewati dari belakang); top = tempat gelembung muncul
const SPOTS = [
  { hit: [820, 300, 305, 155], top: 290 }, // rak gantung kiri (kaos Anorra)
  { hit: [1145, 300, 285, 155], top: 290 }, // rak gantung kanan
  { hit: [150, 440, 100, 278], top: 430 }, // rak tegak kiri
  { hit: [400, 490, 155, 245], top: 480 }, // rak bulat kiri
  { hit: [700, 490, 170, 252], top: 480 }, // rak bulat kanan
  { hit: [920, 530, 275, 235], top: 520 }, // meja tengah (tas, topi, kaos lipat)
];
// meja DJ kiri bawah: dekati lalu tekan E untuk memutar / mengganti musik
const DJ = { hit: [245, 700, 225, 151], top: 680, tx: 245, ty: 684 }; // meja turntable (dj-table.png)
const COUNTER = { hit: [1485, 300, 330, 210], top: 240 };
// Dekor yang menghalangi jalan
const BLOCKS = [
  [0, 0, 150, 545], // dinding kaca kiri
  [185, 360, 90, 70], // pot besar kiri
  [722, 360, 75, 72], // pot dekat pintu
  [45, 605, 80, 65], // tanaman kiri
  [0, 690, 190, 161], // tanaman kiri bawah
  [1765, 285, 82, 175], // tanaman kanan
  [1630, 575, 217, 200], // sofa & meja kecil
  [672, 436, 36, 16], // pelayan (berdiri diam)
];
const CHAR_H = 235; // tinggi karakter di dunia (px gambar toko)
// Lembar animasi (public/game/chars/<nama>-sheet.png): frame idle dulu, lalu frame jalan (menghadap kanan)
const SHEETS = {"pemain": {"w": 120, "h": 244, "idle": 5, "walk": 7, "stand": 240, "look": 5}, "npc2": {"w": 122, "h": 245, "idle": 5, "walk": 7, "stand": 240, "look": 3}, "npc1": {"w": 147, "h": 243, "idle": 5, "walk": 7, "stand": 240, "look": 5}, "npc3": {"w": 121, "h": 244, "idle": 5, "walk": 7, "stand": 240, "look": 5}, "pelayan": {"w": 132, "h": 244, "idle": 5, "walk": 6, "stand": 240, "look": 3}, "kasir": {"w": 140, "h": 245, "idle": 5, "walk": 6, "stand": 240}, "akial": {"w": 128, "h": 244, "idle": 5, "walk": 7, "stand": 240, "look": 5}};
// Pelanggan berjalan menyusuri titik-titik ini berurutan (posisi kaki; tidak menembus rak); titik ke-3 = arah pandang (melihat-lihat display). Pelayan berdiri diam dengan animasi idle.
const WALKERS = [
  { key: "pelayan", still: true, route: [[690, 448]] }, // pelayan dekat speaker & pot pintu, tidak menutupi rak
  { key: "npc1", speed: 80, route: [[325, 470], [290, 560, -1], [325, 650], [360, 680, 1], [325, 665], [360, 640, 1], [325, 560]] },
  { key: "npc2", speed: 74, route: [[630, 480], [620, 560, -1], [650, 640, 1], [630, 720], [650, 640, 1]] },
  { key: "akial", speed: 70, route: [[895, 497], [1000, 497, -1], [1100, 497], [1250, 497, 1], [1400, 497], [1250, 497], [1100, 497, -1], [1000, 497]] },
  { key: "npc3", speed: 87, route: [[1300, 700], [1235, 640, -1], [1235, 560, -1], [1300, 500], [1500, 560], [1550, 700], [1400, 780]] },
];
// Kasir di balik meja: badan dipotong tepat di tepi atas meja depan (y~398) supaya menyatu
const CASHIER = { x: 1700, y: 487, crop: 0.62 };

// Karakter: animasi idle/jalan dari lembar gambar
class Walker {
  constructor(scene, key, x, y, timeScale = 1) {
    this.key = key;
    this.m = SHEETS[key];
    this.img = (this.m ? scene.add.sprite(0, 0, key) : scene.add.image(0, 0, key)).setOrigin(0.5, 1);
    this.scale = CHAR_H / (this.m ? this.m.stand : this.img.height);
    this.box = scene.add.container(x, y, [this.img]).setScale(this.scale);
    if (this.m) {
      this.img.anims.timeScale = timeScale;
      this.cur = "idle";
      this.img.play(`${key}-idle`);
    }
  }

  at(x, y) {
    this.box.setPosition(x, y).setDepth(y);
  }

  face(dx) {
    if (dx) this.box.scaleX = (dx < 0 ? -1 : 1) * this.scale;
  }

  animate(time, moving, phase = 0, look = false) {
    if (this.m) {
      const a = look && this.m.look !== undefined ? "look" : moving ? "walk" : "idle";
      if (a !== this.cur) {
        this.cur = a;
        if (a === "look") {
          this.img.anims.stop();
          this.img.setFrame(this.m.idle + this.m.look); // berdiri menyamping menghadap display
        } else this.img.play(`${this.key}-${a}`);
      }
    } else {
      this.box.scaleY = this.scale * (1 + Math.sin(time / 500 + phase) * 0.008); // napas pelan
    }
  }
}

export async function createGame(parent, products, bridge) {
  const mod = await import("phaser");
  const Phaser = mod.default ?? mod;
  const ios = typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer:coarse)").matches;
  // Ketajaman: kanvas digambar sebesar piksel asli layar (maks 2x). Tambahkan ?q=low di alamat untuk mematikan (fallback).
  const low = new URLSearchParams(window.location.search).get("q") === "low";
  const R = low ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const m = touch ? { x: -1, y: 12, w: 112, h: 52 } : { x: -1, y: -1, w: 190, h: 88 }; // x/y:-1 = rapat kanan / bawah (HP: kanan atas)
  const MINI = { x: m.x < 0 ? -1 : m.x * R, y: m.y < 0 ? -1 : m.y * R, w: m.w * R, h: m.h * R, gap: 12 * R };

  // titik kaki (x,y) kosong dari rak/dekor/dinding? (badan 44x26)
  const freeAt = (x, y) => {
    if (x < 30 || x > W - 30 || y < 30 || y > H) return false;
    const rects = [...SPOTS.map((s) => s.hit), COUNTER.hit, DJ.hit, [150, 0, W - 150, WALL_Y], ...BLOCKS];
    return !rects.some(([rx, ry, rw, rh]) => x - 22 < rx + rw + 6 && x + 22 > rx - 6 && y - 26 < ry + rh + 6 && y > ry - 6);
  };

  // jarak titik (px,py) ke persegi [x,y,w,h]
  const distToRect = (px, py, [x, y, w, h]) => Math.hypot(Math.max(x - px, 0, px - (x + w)), Math.max(y - py, 0, py - (y + h)));

  class ShopScene extends Phaser.Scene {
    constructor() {
      super("shop");
    }

    preload() {
      this.load.on("progress", (v) => bridge.onProgress?.(v));
      this.load.image("shop-bg", "/game/toko-v29.png");
      this.load.image("dj-table", "/game/dj-table.png?v=28");
      Object.entries(SHEETS).forEach(([k, m]) => this.load.spritesheet(k, `/game/chars/${k}-sheet.png?v=24`, { frameWidth: m.w, frameHeight: m.h }));
    }

    tex(key, w, h, draw) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    }

    create() {
      this.cameras.main.setBackgroundColor(0x1d1a17);
      this.add.image(0, 0, "shop-bg").setOrigin(0, 0).setDepth(0);

      // area tabrakan
      this.solids = this.physics.add.staticGroup();
      const solid = (x, y, w, h) => {
        const z = this.add.zone(x + w / 2, y + h / 2, w, h);
        this.physics.add.existing(z, true);
        this.solids.add(z);
      };
      solid(150, 0, W - 150, WALL_Y);
      BLOCKS.forEach((b) => solid(...b));
      solid(...COUNTER.hit);
      solid(...DJ.hit);

      // rak <-> produk
      this.spots = [];
      SPOTS.forEach((s, i) => {
        solid(...s.hit);
        // Setiap rak bisa memilih semua produk; produk "milik" rak ini muncul pertama
        const n = products.length;
        if (n) this.spots.push({ type: "shelf", product: products[i % n], start: i % n, hit: s.hit, ax: s.hit[0] + s.hit[2] / 2, top: s.top });
      });
      this.spots.push({ type: "dj", hit: DJ.hit, ax: DJ.hit[0] + DJ.hit[2] / 2, top: DJ.top - (ios ? 35 : 0) }); // label dinaikkan hanya di iPhone
      this.spots.push({ type: "cashier", hit: COUNTER.hit, ax: CASHIER.x, top: COUNTER.top - (ios ? 28 : 0) });
      this.spots.push({ type: "pelayan", hit: [650, 420, 80, 50], ax: 690, top: ios ? 140 : 205 });

      // animasi idle & jalan tiap karakter
      Object.entries(SHEETS).forEach(([k, m]) => {
        this.anims.create({ key: `${k}-idle`, frames: this.anims.generateFrameNumbers(k, { start: 0, end: m.idle - 1 }), frameRate: 5, repeat: -1 });
        this.anims.create({ key: `${k}-walk`, frames: this.anims.generateFrameNumbers(k, { start: m.idle, end: m.idle + m.walk - 1 }), frameRate: 12, repeat: -1 });
      });

      // meja DJ (gambar terpisah supaya urutan tumpukannya benar)
      this.add.image(DJ.tx, DJ.ty, "dj-table").setOrigin(0, 0).setDepth(851);

      // kasir: animasi idle di balik meja
      const kw = new Walker(this, "kasir", CASHIER.x, CASHIER.y);
      kw.at(CASHIER.x, CASHIER.y);
      kw.img.setCrop(0, 0, SHEETS.kasir.w, SHEETS.kasir.h * CASHIER.crop);

      // pelayan & pelanggan berjalan sendiri
      this.walkers = WALKERS.map((c, i) => {
        const wk = new Walker(this, c.key, c.route[0][0], c.route[0][1], c.still ? 1 : c.speed / 255);
        wk.at(...c.route[0]);
        return { wk, c, x: c.route[0][0], y: c.route[0][1], target: 0, wait: 500 + i * 700, phase: i * 1.7 };
      });

      // pemain: badan fisik tak terlihat (zona) + gambar karakter yang mengikutinya
      this.pw = 44;
      this.ph = 26;
      this.pz = this.add.zone(1300, 620 - this.ph / 2, this.pw, this.ph);
      this.physics.add.existing(this.pz);
      this.pz.body.setCollideWorldBounds(true);
      this.physics.world.setBounds(0, 0, W, H);
      this.physics.add.collider(this.pz, this.solids);
      this.hero = new Walker(this, "pemain", 1300, 620);
      this.player = this.hero.box; // kamera & penanda mengikuti gambar karakter

      this.marker = this.add.triangle(0, 0, 0, 0, 94, 0, 47, 112, 0xe03131).setDepth(5000);
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = this.input.keyboard.addKeys("W,A,S,D,E,SPACE,ENTER");
      this.input.keyboard.disableGlobalCapture(); // jangan blokir ketikan (huruf A, S, D, W, E, spasi) di kolom isian
      this.nearId = undefined;

      // kamera utama mengikuti pemain; minimap = kamera kedua
      const main = this.cameras.main;
      main.setBounds(0, 0, W, H);
      main.startFollow(this.player, true, 0.12, 0.12);
      main.ignore(this.marker);
      this.mini = this.cameras.add(0, 0, MINI.w, MINI.h).setBackgroundColor(0x2a2a2a);
      this.mini.setZoom(Math.min(MINI.w / W, MINI.h / H)).centerOn(W / 2, H / 2);
      if (touch) this.mini.setVisible(false); // minimap hanya di PC

      const fit = () => {
        const w = this.scale.width, h = this.scale.height;
        main.setSize(w, h);
        const z = ios ? Math.max((w / W) * 0.82, h / H) : Math.max(w / W, h / H, 0.5 * R); // iPhone: zoom out sedikit; lainnya menutupi layar penuh
        main.setZoom(z);
        // Kalau dunia lebih kecil dari layar, perlebar batas kamera simetris supaya toko tepat di tengah (sisa gelap di kiri & kanan)
        const ex = Math.max(0, w / z - W), ey = Math.max(0, h / z - H);
        main.setBounds(-ex / 2, -ey / 2, W + ex, H + ey);
        this.mini.setPosition(MINI.x < 0 ? w - MINI.w - MINI.gap : MINI.x, MINI.y < 0 ? h - MINI.h - MINI.gap : MINI.y);
        this.nearId = undefined; // kirim ulang posisi gelembung
      };
      fit();
      this.scale.on("resize", fit);
      this.events.once("shutdown", () => this.scale.off("resize", fit));
      bridge.onReady?.(); // toko siap: layar muat boleh ditutup
    }

    update(time, delta) {
      const body = this.pz.body;
      const fx = this.pz.x;
      const fy = this.pz.y + this.ph / 2; // posisi kaki pemain
      this.input.keyboard.enabled = !bridge.paused;
      if (bridge.paused !== this.wasPaused) {
        this.wasPaused = bridge.paused;
        this.input.keyboard.resetKeys(); // tombol yang dilepas saat dialog terbuka tidak boleh tersangkut (karakter jalan sendiri)
      }
      this.hero.at(fx, fy);
      this.marker.setPosition(fx, fy - CHAR_H - 27);

      // pelayan & pelanggan: jalan ke titik berikutnya, berhenti sebentar, lanjut
      for (const n of this.walkers) {
        let moving = false;
        if (bridge.talkTo !== n.c.key) n.tgt = null;
        else {
          // diajak ngobrol: pelanggan melangkah ke samping pemain (sejajar, jarak 90px) lalu keduanya saling berhadapan
          if (!n.c.still && !n.tgt) {
            n.tgt = { x: n.x, y: n.y };
            const side = n.x >= fx ? 1 : -1;
            for (const sd of [side, -side]) {
              const tx = fx + sd * 90, ty = fy;
              if (freeAt(tx, ty)) { n.tgt = { x: tx, y: ty }; break; }
            }
          }
          if (n.c.still) {
            // pelayan tetap diam di tempatnya (pose idle biasa)
            n.wk.at(n.x, n.y);
            n.wk.animate(time, false, n.phase, false);
            continue;
          }
          let mv = false;
          if (n.tgt) {
            const dx = n.tgt.x - n.x, dy = n.tgt.y - n.y, d = Math.hypot(dx, dy), st = (150 * delta) / 1000;
            if (d > 2) {
              const k = Math.min(1, st / d);
              n.x += dx * k; n.y += dy * k;
              n.wk.face(dx);
              mv = d > st;
            }
          }
          if (!mv) n.wk.face(fx - n.x);
          n.wk.at(n.x, n.y);
          n.wk.animate(time, mv, n.phase, !mv); // sudah sampai: berdiri menghadap pemain
          continue;
        }
        if (n.c.still) n.wait = 1e9;
        if (n.wait > 0) n.wait -= delta;
        else {
          const [tx, ty] = n.c.route[n.target];
          const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);
          const step = (n.c.speed * delta) / 1000;
          if (d <= step) {
            n.x = tx; n.y = ty;
            const look = n.c.route[n.target][2]; // titik ke-3 = arah pandang: berdiri melihat-lihat baju di display
            n.target = (n.target + 1) % n.c.route.length; // urut, supaya jalurnya selalu lewat lantai kosong
            if (look) n.wk.face(look);
            n.look = !!look;
            n.wait = look ? 4000 + Math.random() * 3000 : 800 + Math.random() * 2200;
          } else {
            n.x += (dx / d) * step; n.y += (dy / d) * step;
            n.wk.face(dx);
            n.look = false;
            moving = true;
          }
        }
        n.wk.at(n.x, n.y);
        n.wk.animate(time, moving, n.phase, n.look && n.wait > 0);
      }

      const { up, down, left, right, ax = 0, ay = 0 } = bridge.paused ? {} : bridge.input;
      const go = !bridge.paused; // saat dialog/pop-up terbuka, pemain diam
      let vx = go ? (this.cursors.right.isDown || this.keys.D.isDown || right ? 1 : 0) - (this.cursors.left.isDown || this.keys.A.isDown || left ? 1 : 0) : 0;
      let vy = go ? (this.cursors.down.isDown || this.keys.S.isDown || down ? 1 : 0) - (this.cursors.up.isDown || this.keys.W.isDown || up ? 1 : 0) : 0;
      if (go && Math.hypot(ax, ay) > 0.05) { vx = ax; vy = ay; } // joystick analog (HP/tablet): kecepatan mengikuti seberapa jauh digeser
      const mag = Math.min(1, Math.hypot(vx, vy));
      const len = Math.hypot(vx, vy) || 1;
      body.setVelocity((vx / len) * 268 * mag, (vy / len) * 268 * mag);
      const tn = bridge.talkTo && this.walkers.find((n) => n.c.key === bridge.talkTo);
      if (tn) {
        // ngobrol: pemain menghadap lawan bicara (dan sebaliknya), keduanya berdiri menyamping
        this.hero.face(tn.x - fx);
        this.hero.animate(time, false, 0, true);
      } else {
        this.hero.face(vx);
        this.hero.animate(time, mag > 0.05);
      }

      // rak / kasir terdekat (jarak dari kaki pemain ke area rak)
      let near = null;
      let best = 94;
      for (const s of this.spots) {
        const d = distToRect(fx, fy, s.hit);
        if (d < best) {
          best = d;
          near = s;
        }
      }
      // pelanggan (NPC) yang berdekatan bisa diajak ngobrol
      let lim = near ? best : 110;
      for (const n of this.walkers) {
        if (n.c.still) continue;
        const d = Math.hypot(fx - n.x, fy - n.y);
        if (d < lim) {
          lim = d;
          near = { type: "npc", key: n.c.key, ax: n.x, top: n.y - CHAR_H - 8 };
        }
      }
      const id = near ? `${near.type}${near.product?.id ?? near.key ?? ""}` : "";
      if (id !== this.nearId) {
        this.nearId = id;
        bridge.onNear?.(near ? { type: near.type, start: near.start, key: near.key } : null);
      }
      // label "Tanya kasir/pelayan" selalu tampil di atas kepala mereka
      const cm = this.cameras.main;
      bridge.setLabels?.(this.spots.filter((p) => p.type !== "shelf").map((p) => [p.type, ((p.ax - cm.worldView.x) * cm.zoom) / R, ((p.top - cm.worldView.y) * cm.zoom) / R]));
      if (near) {
        const cam = this.cameras.main;
        bridge.setBubble?.(((near.ax - cam.worldView.x) * cam.zoom) / R, ((near.top - cam.worldView.y) * cam.zoom) / R);
      }

      if ([this.keys.E, this.keys.SPACE, this.keys.ENTER].some((k) => Phaser.Input.Keyboard.JustDown(k)) && near) bridge.onAction?.();
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#1a1a1a",
    pixelArt: low, // gambar toko berupa lukisan piksel: tampil lebih halus dengan filter linear
    antialias: !low,
    roundPixels: low,
    scale: { mode: Phaser.Scale.NONE, width: (parent.clientWidth || 800) * R, height: (parent.clientHeight || 450) * R, zoom: 1 / R },
    physics: { default: "arcade", arcade: { debug: false } },
    scene: ShopScene,
    audio: { noAudio: true },
  });
  game.R = R; // GameClient memakai ini saat menyamakan ukuran kanvas
  return game;
}
