import { Router } from 'express';
import {
  getAiStatus,
  testAiConnection,
  chatWithGemini,
  getChats,
  getChat,
  deleteChat,
  simulateFinancialChanges,
  prepareAiAction,
  confirmAiAction,
  cancelAiAction,
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/status', getAiStatus);
router.post('/test', authenticate, testAiConnection);
router.post('/simulate', authenticate, simulateFinancialChanges);
router.post('/actions/prepare', authenticate, prepareAiAction);
router.post('/actions/:id/confirm', authenticate, confirmAiAction);
router.post('/actions/:id/cancel', authenticate, cancelAiAction);
router.post('/chat', authenticate, chatWithGemini);
router.get('/chats', authenticate, getChats);
router.get('/chats/:id', authenticate, getChat);
router.delete('/chats/:id', authenticate, deleteChat);

export default router;
