import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateParams, asyncHandler } from '../middleware/validate.js';
import {
  createEventSchema,
  updateEventSchema,
  createCategorySchema,
  updateCategorySchema,
  createTagSchema,
  reorderSchema,
  eventIdParamSchema,
} from '../validators/schemas.js';
import * as eventService from '../services/event.service.js';
import { paramId } from '../utils/params.js';

const router = Router({ mergeParams: true });

router.post(
  '/',
  authenticate,
  validateBody(createEventSchema),
  asyncHandler(async (req, res) => {
    const event = await eventService.createEvent(paramId(req.params.projectId), req.body);
    res.status(201).json(event);
  })
);

router.post(
  '/:eventId/duplicate',
  authenticate,
  validateParams(eventIdParamSchema),
  asyncHandler(async (req, res) => {
    const event = await eventService.duplicateEvent(
      paramId(req.params.projectId),
      paramId(req.params.eventId)
    );
    res.status(201).json(event);
  })
);

router.put(
  '/reorder',
  authenticate,
  validateBody(reorderSchema),
  asyncHandler(async (req, res) => {
    await eventService.reorderEvents(req.body.items);
    res.json({ success: true });
  })
);

router.put(
  '/:eventId',
  authenticate,
  validateParams(eventIdParamSchema),
  validateBody(updateEventSchema),
  asyncHandler(async (req, res) => {
    const event = await eventService.updateEvent(paramId(req.params.eventId), req.body);
    res.json(event);
  })
);

router.delete(
  '/:eventId',
  authenticate,
  asyncHandler(async (req, res) => {
    await eventService.deleteEvent(paramId(req.params.eventId));
    res.json({ success: true });
  })
);

const categoryRouter = Router({ mergeParams: true });

categoryRouter.post(
  '/',
  authenticate,
  validateBody(createCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await eventService.createCategory(paramId(req.params.projectId), req.body);
    res.status(201).json(category);
  })
);

categoryRouter.put(
  '/:categoryId',
  authenticate,
  validateBody(updateCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await eventService.updateCategory(paramId(req.params.categoryId), req.body);
    res.json(category);
  })
);

categoryRouter.delete(
  '/:categoryId',
  authenticate,
  asyncHandler(async (req, res) => {
    await eventService.deleteCategory(paramId(req.params.categoryId));
    res.json({ success: true });
  })
);

const tagRouter = Router({ mergeParams: true });

tagRouter.post(
  '/',
  authenticate,
  validateBody(createTagSchema),
  asyncHandler(async (req, res) => {
    const tag = await eventService.createTag(paramId(req.params.projectId), req.body);
    res.status(201).json(tag);
  })
);

tagRouter.delete(
  '/:tagId',
  authenticate,
  asyncHandler(async (req, res) => {
    await eventService.deleteTag(paramId(req.params.tagId));
    res.json({ success: true });
  })
);

export { router as eventRouter, categoryRouter, tagRouter };
