import { Router } from 'express';
import type { PageStore } from '../../../core/adapters/PageStore';
import { requireAuth } from '../../../auth/devLogin';

export function pagesRouter(store: PageStore): Router {
  const router = Router();

  router.post('/', requireAuth(), async (req, res) => {
    try {
      const { slug, title, typeId } = req.body as { slug?: string; title?: string; typeId?: string };
      if (!slug || !title || !typeId) {
        res.status(400).json({ error: 'slug, title, and typeId are required' });
        return;
      }
      const page = await store.createPage({ slug, title, typeId, status: 'draft', ownerId: req.user!.id });
      res.status(201).json({ page });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/', requireAuth(), async (_req, res) => {
    try {
      const pages = await store.listPages();
      res.json({ pages });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/types', requireAuth(), async (_req, res) => {
    try {
      const types = await store.listPageTypes();
      res.json({ types });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/:id', requireAuth(), async (req, res) => {
    try {
      const page = await store.getPage(req.params.id);
      if (!page) { res.status(404).json({ error: 'Not found' }); return; }
      res.json({ page });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Content blocks

  router.get('/:pageId/blocks', requireAuth(), async (req, res) => {
    try {
      const page = await store.getPage(req.params.pageId);
      if (!page) { res.status(404).json({ error: 'Page not found' }); return; }
      const blocks = await store.listBlocks(req.params.pageId);
      res.json({ blocks });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/:pageId/blocks/:blockId', requireAuth(), async (req, res) => {
    try {
      const block = await store.getBlock(req.params.blockId);
      if (!block || block.pageId !== req.params.pageId) {
        res.status(404).json({ error: 'Not found' }); return;
      }
      res.json({ block });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/:pageId/blocks/:blockId/versions', requireAuth(), async (req, res) => {
    try {
      const block = await store.getBlock(req.params.blockId);
      if (!block || block.pageId !== req.params.pageId) {
        res.status(404).json({ error: 'Not found' }); return;
      }
      const versions = await store.listBlockVersions(req.params.blockId);
      res.json({ versions });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
