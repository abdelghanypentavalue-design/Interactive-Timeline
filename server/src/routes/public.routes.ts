import { Router } from 'express';
import { validateParams, validateQuery, validateBody, asyncHandler } from '../middleware/validate.js';
import { slugParamSchema, searchSchema, analyticsTrackSchema, clientFeedbackSchema, favoritesRecapSchema } from '../validators/schemas.js';
import * as projectService from '../services/project.service.js';
import * as analyticsService from '../services/analytics.service.js';
import * as feedbackService from '../services/feedback.service.js';
import * as visitorPhotoService from '../services/visitor-photo.service.js';
import * as favoritesRecapService from '../services/favorites-recap.service.js';
import { upload } from '../middleware/upload.js';
import { paramId } from '../utils/params.js';

const router = Router();

router.post(
  '/:slug/feedback',
  validateParams(slugParamSchema),
  validateBody(clientFeedbackSchema),
  asyncHandler(async (req, res) => {
    const token = req.query.token as string | undefined;
    if (!token) {
      res.status(400).json({ error: 'Preview token required' });
      return;
    }
    const feedback = await feedbackService.submitClientFeedback(
      paramId(req.params.slug),
      token,
      req.body
    );
    res.status(201).json(feedback);
  })
);

router.get(
  '/:slug/preview',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const token = req.query.token as string | undefined;
    if (!token) {
      res.status(400).json({ error: 'Preview token required' });
      return;
    }
    const project = await projectService.getProjectPreviewByToken(paramId(req.params.slug), token);
    res.set('Cache-Control', 'private, no-store');
    res.json(project);
  })
);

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

router.get(
  '/:slug/visitors',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const stats = await analyticsService.getPublicVisitorCount(paramId(req.params.slug));
    if (!stats) {
      res.status(404).json({ error: 'Timeline not found' });
      return;
    }
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
    res.json(stats);
  })
);

router.get(
  '/:slug/feedback-quotes',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const quotes = await feedbackService.getPublicFeedbackQuotes(paramId(req.params.slug));
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.json(quotes);
  })
);

router.get(
  '/:slug/photos',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const photos = await visitorPhotoService.getApprovedPhotos(paramId(req.params.slug));
    res.set('Cache-Control', 'public, max-age=30');
    res.json(photos);
  })
);

router.post(
  '/:slug/photos',
  validateParams(slugParamSchema),
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Photo file required' });
      return;
    }
    const caption = typeof req.body.caption === 'string' ? req.body.caption : undefined;
    const photo = await visitorPhotoService.submitVisitorPhoto(
      paramId(req.params.slug),
      req.file,
      caption
    );
    res.status(201).json(photo);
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
      dwell_seconds: req.body.dwell_seconds,
    });
    res.json({ ok: true });
  })
);

router.post(
  '/:slug/favorites-recap',
  validateParams(slugParamSchema),
  validateBody(favoritesRecapSchema),
  asyncHandler(async (req, res) => {
    const result = await favoritesRecapService.submitFavoriteRecap(
      paramId(req.params.slug),
      req.body.email,
      req.body.event_ids
    );
    if (!result) {
      res.status(404).json({ error: 'Timeline not found or invalid data' });
      return;
    }
    res.status(201).json(result);
  })
);

router.get(
  '/:slug/favorites-recap/:token',
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const recap = await favoritesRecapService.getRecapByToken(
      paramId(req.params.slug),
      paramId(req.params.token)
    );
    if (!recap) {
      res.status(404).json({ error: 'Recap not found' });
      return;
    }
    res.json(recap);
  })
);

export default router;
