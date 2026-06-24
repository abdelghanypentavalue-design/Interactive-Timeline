import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { validateBody, asyncHandler } from '../middleware/validate.js';
import { loginSchema } from '../validators/schemas.js';
import * as authService from '../services/auth.service.js';

const router = Router();

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.loginAdmin(req.body.email, req.body.password);
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json(result);
  })
);

router.post('/logout', (_req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const admin = await authService.getAdminProfile(req.admin!.adminId);
    res.json(admin);
  })
);

export default router;
