import { Router } from 'express';
import { createHash } from 'node:crypto';
import type { PageStore } from '../../../core/adapters/PageStore';
import type { FileStore } from '../../../core/adapters/FileStore';
import { requireAuth } from '../../../auth/devLogin';
import type { Manifest } from '../../../core/types';

export function versionsRouter(pageStore: PageStore, fileStore: FileStore): Router {
  const router = Router({ mergeParams: true });

  router.get('/', requireAuth(), async (req, res) => {
    try {
      const page = await pageStore.getPage(req.params.pageId);
      if (!page) { res.status(404).json({ error: 'Page not found' }); return; }
      const versions = await pageStore.listVersions(req.params.pageId);
      res.json({ versions });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.post('/', requireAuth(), async (req, res) => {
    try {
      const { html, label } = req.body as { html?: string; label?: string };
      if (!html || typeof html !== 'string' || !html.trim()) {
        res.status(400).json({ error: 'html is required' });
        return;
      }

      const page = await pageStore.getPage(req.params.pageId);
      if (!page) { res.status(404).json({ error: 'Page not found' }); return; }

      const content = Buffer.from(html, 'utf-8');
      const hash = createHash('sha256').update(content).digest('hex');
      const storageKey = `bundles/${hash}.html`;

      if (!(await fileStore.exists(storageKey))) {
        await fileStore.put(storageKey, content);
      }

      const existing = await pageStore.listVersions(page.id);
      const versionNumber = existing.length + 1;

      const manifest: Manifest = {
        name: page.slug,
        type: 'hand-authored',
        contractVersion: '1',
        renderer: 'iframe',
        props: {},
        events: {},
        capabilities: [],
        libraries: [],
      };

      const version = await pageStore.createVersion({
        pageId: page.id,
        versionNumber,
        parentVersionId: existing[0]?.id ?? null,
        authorKind: 'person',
        authorId: req.user!.id,
        label: label ?? null,
        storageKey,
        contentHash: hash,
        manifest,
        renderer: 'iframe',
        checkStatus: 'imported',
        checkReport: null,
        configSnapshot: null,
      });

      await pageStore.updatePageCurrentVersion(page.id, version.id);

      res.status(201).json({ version });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
