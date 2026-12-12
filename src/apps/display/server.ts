import 'dotenv/config';
import path from 'path';
import express from 'express';
import { config } from '../../core/config';
import { LocalFileStore } from '../../adapters/local/LocalFileStore';

const app = express();
const fileStore = new LocalFileStore(config.fileStore.path);

app.use('/sample', express.static(path.join(process.cwd(), 'sample')));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/bundle/:hash', async (req, res) => {
  const { hash } = req.params;
  if (!/^[0-9a-f]{64}$/.test(hash)) {
    res.status(400).send('Bad request');
    return;
  }
  try {
    const content = await fileStore.get(`bundles/${hash}.html`);
    if (!content) {
      res.status(404).send('Bundle not found');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
      "img-src data: 'self'; font-src data:; connect-src 'none'; " +
      "frame-src 'none'; object-src 'none'; base-uri 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(content);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error');
  }
});

app.listen(config.displayPort, () => {
  console.log(`Display app: http://localhost:${config.displayPort}`);
});
