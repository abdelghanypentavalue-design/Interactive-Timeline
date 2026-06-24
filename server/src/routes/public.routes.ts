import { Router } from 'express';
import { validateParams, validateQuery, validateBody, asyncHandler } from '../middleware/validate.js';
import { slugParamSchema, searchSchema, analyticsTrackSchema } from '../validators/schemas.js';
import * as projectService from '../services/project.service.js';
import * as analyticsService from '../services/analytics.service.js';
import { paramId } from '../utils/params.js';

const router = Router();

router.get(
  '/:slug',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.getProjectBySlug(paramId(req.params.slug));
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json(project);
  })
);

router.get(
  '/:slug/search',
  validateParams(slugParamSchema),
  validateQuery(searchSchema),
  asyncHandler(async (req, res) => {
    const results = await projectService.searchProject(
      paramId(req.params.slug),
      req.query.q as string,
      req.query.lang as 'en' | 'ar'
    );
    res.json(results);
  })
);

router.post(
  '/:slug/track',
  validateParams(slugParamSchema),
  validateBody(analyticsTrackSchema),
  asyncHandler(async (req, res) => {
    const projectId = await analyticsService.getProjectIdBySlug(paramId(req.params.slug));
    if (!projectId) {
      res.status(404).json({ error: 'Timeline not found' });
      return;
    }
    await analyticsService.trackAnalytics(projectId, req.body.type, {
      event_id: req.body.event_id,
      language: req.body.language,
    });
    res.json({ ok: true });
  })
);

export default router;
