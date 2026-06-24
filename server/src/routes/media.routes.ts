import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { validateParams, asyncHandler } from '../middleware/validate.js';
import { projectIdParamSchema, mediaIdParamSchema } from '../validators/schemas.js';
import { uploadMediaFile, deleteMediaFile } from '../services/media.service.js';
import { linkMediaToEvent, linkMediaToCategory } from '../services/event.service.js';
import { getMediaTypeFromFile } from '../middleware/upload.js';
import { paramId } from '../utils/params.js';

const router = Router();

router.post(
  '/upload/:projectId',
  authenticate,
  validateParams(projectIdParamSchema),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }
    const result = await uploadMediaFile(req.file, paramId(req.params.projectId));
    res.status(201).json(result);
  })
);

router.post(
  '/upload/:projectId/category/:categoryId',
  authenticate,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }
    const projectId = paramId(req.params.projectId);
    const categoryId = paramId(req.params.categoryId);
    const result = await uploadMediaFile(req.file, projectId, { categoryId });
    await linkMediaToCategory(categoryId, result.id);
    res.status(201).json(result);
  })
);

router.post(
  '/upload/:projectId/:eventId',
  authenticate,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }
    const projectId = paramId(req.params.projectId);
    const eventId = paramId(req.params.eventId);
    const result = await uploadMediaFile(req.file, projectId, { eventId });
    const mediaType = getMediaTypeFromFile(req.file);
    await linkMediaToEvent(eventId, result.id, mediaType);
    res.status(201).json(result);
  })
);

router.delete(
  '/:mediaId',
  authenticate,
  validateParams(mediaIdParamSchema),
  asyncHandler(async (req, res) => {
    await deleteMediaFile(paramId(req.params.mediaId));
    res.json({ success: true });
  })
);

export default router;
