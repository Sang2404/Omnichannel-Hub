import { Router } from 'express';
import { ChatController } from './chat.controller';
import { sendMessageSchema, queryConversationSchema } from './chat.validation';
import { validateRequest } from '../../shared/middlewares/validate.middleware';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';

const router = Router();
const controller = new ChatController();

// Public simulation route for defense / presentation live testing
router.post('/simulator/send', controller.simulateMessage);

// Auth required for all internal staff chat routes
router.use(authMiddleware);

router.get('/conversations', validateRequest(queryConversationSchema, 'query'), controller.listConversations);
router.get('/conversations/:conversationId/messages', controller.getMessages);
router.patch('/conversations/:conversationId/read', controller.markRead);
router.post('/messages', validateRequest(sendMessageSchema, 'body'), controller.send);
router.patch('/messages/:messageId/hide', controller.toggleHideMessage);
router.post('/ai-parse', controller.aiParseOrder);
router.get('/auto-order-setting', controller.getAutoOrderSetting);
router.put('/auto-order-setting', controller.updateAutoOrderSetting);

export default router;
