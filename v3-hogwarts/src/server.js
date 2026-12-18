import { loadConfig } from './config.js';
import { createHogwartsApp } from './app.js';

const config = loadConfig();
const instance = createHogwartsApp({ config });

await instance.start();

instance.server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\nPort ${config.port} sudah dipakai proses lain. Ubah PORT di file .env lalu jalankan ulang.\n`);
  } else {
    console.error('Server gagal berjalan:', error.message);
  }
  process.exit(1);
});

instance.server.listen(config.port, config.host, () => {
  const displayHost = config.host === '0.0.0.0' || config.host === '::' ? 'localhost' : config.host;
  const base = `http://${displayHost}:${config.port}`;
  const ai = instance.judge.getInfo();
  const aiLabel = ai.engine === 'claude' ? `Claude (${ai.model})` : 'Aturan lokal + Sorting Hat (tanpa API key)';
  const tts = instance.tts.getInfo();
  const ttsLabel = tts.engine === 'edge' ? `Edge TTS (${tts.voice}) + fallback browser` : 'Suara browser (TTS_ENGINE=browser)';

  console.log('');
  console.log('  HOGWARTS 3D — Control Room');
  console.log('  ─────────────────────────────────────────────');
  console.log(`  Control room : ${base}/`);
  console.log(`  Overlay OBS  : ${base}/overlay`);
  console.log(`  Otak AI      : ${aiLabel}`);
  console.log(`  Suara        : ${ttsLabel}`);
  console.log(
    `  TikTok Live  : ${config.tiktokUsername ? `@${config.tiktokUsername} (menghubungkan…)` : 'nonaktif — isi TIKTOK_USERNAME di .env'}`,
  );
  console.log(`  Jeda live    : ${config.aiIntervalMs} ms`);
  console.log('  Tim          : Gryffindor • Hufflepuff • Slytherin • Ravenclaw • Royal Champion • Death Eaters');
  console.log('');
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nMenerima ${signal}, mematikan server…`);
  await instance.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
