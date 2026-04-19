import { Router } from 'express';
import { getSummary, getHeatmap, getBySubject, getOverTime, getDifficultyTrend } from '../controllers/metrics.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/summary', getSummary);
router.get('/heatmap', getHeatmap);
router.get('/by-subject', getBySubject);
router.get('/over-time', getOverTime);
router.get('/difficulty-trend', getDifficultyTrend);

export default router;
