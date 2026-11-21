import { Router } from 'express';
import { NotificationController } from './notification.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';

const router = Router();
const controller = new NotificationController();

// Yêu cầu xác thực JWT để nhận diện vai trò người dùng (SUPER_ADMIN vs ADMIN/STAFF)
router.use(authMiddleware);

router.get('/', controller.list);
router.patch('/:id/read', controller.markAsRead);
router.post('/read-all', controller.markAllAsRead);
router.post('/', controller.create);

export default router;
