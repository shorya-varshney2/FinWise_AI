import { Router } from 'express';
import {
  contributeToGoal,
  createGoal,
  deleteGoal,
  getGoal,
  getGoals,
  updateGoal,
} from '../controllers/goalController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);
router.post('/', createGoal);
router.get('/', getGoals);
router.post('/:id/contribute', contributeToGoal);
router.get('/:id', getGoal);
router.put('/:id', updateGoal);
router.delete('/:id', deleteGoal);

export default router;
