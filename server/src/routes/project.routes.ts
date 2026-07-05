import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateParams, asyncHandler } from '../middleware/validate.js';
import {
  createProjectSchema,
  updateProjectSchema,
  projectSettingsSchema,
  themeSchema,
  uuidParamSchema,
  slugParamSchema,
  searchSchema,
} from '../validators/schemas.js';
import * as projectService from '../services/project.service.js';
import * as analyticsService from '../services/analytics.service.js';
import * as feedbackService from '../services/feedback.service.js';
import * as visitorPhotoService from '../services/visitor-photo.service.js';
import { paramId } from '../utils/params.js';

const router = Router();

router.get(
  '/templates/list',
  authenticate,
  asyncHandler(async (_req, res) => {
    const templates = await projectService.listProjectTemplates();
    res.json(templates);
  })
);

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const search = req.query.search as string | undefined;
    const projects = await projectService.getProjects(search);
    res.json(projects);
  })
);

router.get(
  '/preview/slug/:slug',
  authenticate,
  validateParams(slugParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.getProjectBySlug(paramId(req.params.slug), false);
    res.json(project);
  })
);

router.post(
  '/import',
  authenticate,
  asyncHandler(async (req, res) => {
    const project = await projectService.importProjectBundle(req.body);
    res.status(201).json(project);
  })
);

router.get(
  '/:id/export',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const bundle = await projectService.exportProjectBundle(paramId(req.params.id));
    res.json(bundle);
  })
);

router.get(
  '/:id',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.getProjectById(paramId(req.params.id));
    res.json(project);
  })
);

router.post(
  '/',
  authenticate,
  validateBody(createProjectSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.createProject(req.body);
    res.status(201).json(project);
  })
);

router.put(
  '/:id',
  authenticate,
  validateParams(uuidParamSchema),
  validateBody(updateProjectSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.updateProject(paramId(req.params.id), req.body);
    res.json(project);
  })
);

router.delete(
  '/:id',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    await projectService.deleteProject(paramId(req.params.id));
    res.json({ success: true });
  })
);

router.post(
  '/:id/duplicate',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.duplicateProject(paramId(req.params.id));
    res.status(201).json(project);
  })
);

router.put(
  '/:id/settings',
  authenticate,
  validateParams(uuidParamSchema),
  validateBody(projectSettingsSchema),
  asyncHandler(async (req, res) => {
    const settings = await projectService.updateProjectSettings(paramId(req.params.id), req.body);
    res.json(settings);
  })
);

router.put(
  '/:id/theme',
  authenticate,
  validateParams(uuidParamSchema),
  validateBody(themeSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.getProjectById(paramId(req.params.id));
    if (!project.theme_id) {
      res.status(404).json({ error: 'Theme not found' });
      return;
    }
    const theme = await projectService.updateTheme(project.theme_id, req.body);
    res.json(theme);
  })
);

router.post(
  '/:id/regenerate-preview-token',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const token = await projectService.regeneratePreviewToken(paramId(req.params.id));
    res.json({ preview_token: token });
  })
);

router.post(
  '/:id/publish',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.updateProject(paramId(req.params.id), { status: 'published' });
    res.json(project);
  })
);

router.post(
  '/:id/unpublish',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const project = await projectService.updateProject(paramId(req.params.id), { status: 'draft' });
    res.json(project);
  })
);

router.get(
  '/:id/analytics',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const analytics = await analyticsService.getAnalytics(paramId(req.params.id));
    res.json(analytics);
  })
);

router.get(
  '/:id/feedback',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const feedback = await feedbackService.getProjectFeedback(paramId(req.params.id));
    res.json(feedback);
  })
);

router.delete(
  '/:id/feedback/:feedbackId',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    await feedbackService.deleteClientFeedback(paramId(req.params.feedbackId), paramId(req.params.id));
    res.status(204).send();
  })
);

router.get(
  '/:id/visitor-photos',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const photos = await visitorPhotoService.getProjectVisitorPhotos(paramId(req.params.id));
    res.json(photos);
  })
);

router.patch(
  '/:id/visitor-photos/:photoId',
  authenticate,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const status = req.body.status as 'approved' | 'rejected';
    if (status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ error: 'status must be approved or rejected' });
      return;
    }
    await visitorPhotoService.updateVisitorPhotoStatus(
      paramId(req.params.photoId),
      paramId(req.params.id),
      status
    );
    res.json({ ok: true });
  })
);

export default router;
