/* ฟิล์มโชว์ทุกฉาก × พาเลตต์ (ไว้เลือกหน้าตาตอนวางแผนคลิป) — ข้อความเป็นข้อความทดสอบ */
SLL.start({
  slug: 'sacred-lotus-light_showcase', title: 'Sacred Lotus Light — showcase', dur: 24, fps: 30, requireSource: false,
  shots: [
    { t: 0,  d: 3, scene: 'lotusPond',    palette: 'amber-night', seed: 0, cam: { y: [40, -10], dolly: [0, .2] }, light: { y: 120, r: 600 }, halo: .8, fadeIn: .8 },
    { t: 3,  d: 3, scene: 'lotusPond',    palette: 'dawn-gold',   seed: 1, cam: { y: [40, -10], dolly: [0, .2] }, light: { y: 120, r: 600 }, halo: .8 },
    { t: 6,  d: 3, scene: 'chediDawn',    palette: 'dawn-gold',   seed: 0, cam: { x: [-30, 30], dolly: [0, .22] }, light: { y: 200, r: 700 }, halo: .8 },
    { t: 9,  d: 3, scene: 'chediDawn',    palette: 'jade-moon',   seed: 2, cam: { x: [30, -30], dolly: [0, .22] }, light: { y: 200, r: 700 }, halo: .8 },
    { t: 12, d: 3, scene: 'riverLamps',   palette: 'amber-night', seed: 0, cam: { x: [-40, 40], dolly: [.05, .2] }, light: { y: 400, r: 760 }, halo: .8 },
    { t: 15, d: 3, scene: 'riverLamps',   palette: 'jade-moon',   seed: 1, cam: { x: [40, -40], dolly: [.05, .2] }, light: { y: 400, r: 760 }, halo: .8 },
    { t: 18, d: 3, scene: 'lotusMandala', palette: 'dawn-gold',   seed: 0, cam: { dolly: [.1, .3] }, light: { y: -80, r: 700 }, accent: 1, wave: [0, 1], halo: .9 },
    { t: 21, d: 3, scene: 'lotusMandala', palette: 'jade-moon',   seed: 1, cam: { dolly: [.1, .3] }, light: { y: -80, r: 700 }, accent: 1, wave: [0, 1], halo: .9, fadeOut: 1 },
  ],
  cues: [{ t0: 1, t1: 2.9, text: 'ทดสอบพาเลตต์และฉาก' }],
  audio: { seed: 3, drone: [98, 146.83] },
});
