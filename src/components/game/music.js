// Musik toko: 4 lagu yang dibuat langsung di browser (tanpa file) + lagu mp3 (file mp3 di public/game/music/).
const FILES = [
  { name: "Techno Slow", file: "/game/music/minimal-techno.mp3" },
  { name: "Techno Sedang", file: "/game/music/monume-techno.mp3" },
  { name: "DJ Background", file: "/game/music/dj-background.mp3" },
  { name: "Hard Techno", file: "/game/music/hard-techno.mp3" },
];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const TRACKS = [
  { name: "Lo-fi Santai", bpm: 76, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]], pad: "triangle", lead: [69, 72, 74, 76, 79, 81], leadP: 0.45, kick: [0, 4], snare: [2, 6], hat: true, bass: [0, 4] },
  { name: "Chill Pop", bpm: 100, chords: [[60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 64]], pad: "sawtooth", lead: [72, 74, 76, 79, 81, 84], leadP: 0.6, kick: [0, 3, 4], snare: [2, 6], hat: true, bass: [0, 3, 4, 7] },
  { name: "Funk Malam", bpm: 108, chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 61, 64, 67]], pad: "square", lead: [74, 77, 79, 81, 84], leadP: 0.3, kick: [0, 3, 4], snare: [2, 6], hat: true, bass: [0, 1, 3, 4, 6] },
  { name: "Piano Tenang", bpm: 64, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], pad: "sine", arp: true, lead: [72, 76, 79, 83], leadP: 0.2, kick: [], snare: [], hat: false, bass: [0] },
];

export function createMusic() {
  let ctx, master, timer, audio, next = 0, step = 0, cur = -1, vol = 0.5;
  const names = () => [...TRACKS, ...FILES].map((t) => ({ name: t.name }));

  function tone(t, f, dur, type, gain, lp = 1800) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = "lowpass"; fl.frequency.value = lp;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, gain, hp) {
    const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = b; f.type = "highpass"; f.frequency.value = hp;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  function schedule(T) {
    const beat = 60 / T.bpm;
    while (next < ctx.currentTime + 0.4) {
      const c = T.chords[Math.floor(step / 8) % T.chords.length], i = step % 8, t = next;
      if (i === 0) c.forEach((m) => tone(t, hz(m), beat * 4, T.pad, 0.06, 1100));
      if (T.bass.includes(i)) tone(t, hz(c[0] - 12), beat * 1.2, T.pad === "sine" ? "sine" : "triangle", 0.16, 450);
      if (T.arp) tone(t, hz(c[i % 4] + 12), beat * 1.6, "triangle", 0.07, 2200);
      if (T.kick.includes(i)) tone(t, 55, 0.25, "sine", 0.22, 200);
      if (T.snare.includes(i)) noise(t, 0.18, 0.05, 1500);
      if (T.hat) noise(t, 0.04, 0.025, 7000);
      if (Math.random() < T.leadP) tone(t, hz(T.lead[Math.floor(Math.random() * T.lead.length)]), beat * 1.2, "sine", 0.06, 2500);
      next += beat / 2; step++;
    }
  }
  function halt() { clearInterval(timer); audio?.pause(); ctx?.suspend(); }
  function playSynth(T) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (!master) { master = ctx.createGain(); master.connect(ctx.destination); }
    master.gain.value = vol;
    ctx.resume(); step = 0; next = ctx.currentTime + 0.1;
    timer = setInterval(() => schedule(T), 120);
  }
  return {
    get tracks() { return names(); },
    get current() { return cur; },
    play(i) {
      halt();
      if (i < 0 || i >= TRACKS.length + FILES.length) i = 0;
      cur = i;
      if (i < TRACKS.length) return playSynth(TRACKS[i]);
      audio = Object.assign(new Audio(FILES[i - TRACKS.length].file), { loop: true, volume: vol });
      audio.play().catch(() => {});
    },
    stop() { halt(); cur = -1; },
    get volume() { return vol; },
    setVolume(v) { vol = v; if (master) master.gain.value = v; if (audio) audio.volume = v; },
  };
}
