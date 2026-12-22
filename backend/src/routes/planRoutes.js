import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  createPlan,
  deletePlan,
  duplicatePlan,
  getPlan,
  getPlans,
  resetPlan,
  resetPlanField,
  savePlanBaseline,
  setActivePlan,
  updatePlan,
} from '../controllers/planController.js';

const router = Router();

router.use(authenticate);
router.post('/', createPlan);
router.get('/', getPlans);
router.get('/:id', getPlan);
router.put('/:id', updatePlan);
router.delete('/:id', deletePlan);
router.post('/:id/duplicate', duplicatePlan);
router.post('/:id/reset', resetPlan);
router.post('/:id/reset-field', resetPlanField);
router.post('/:id/set-active', setActivePlan);
router.post('/:id/save-baseline', savePlanBaseline);

export default router;
