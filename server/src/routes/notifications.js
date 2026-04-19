import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { sendNotification, getNotifications, markRead, markAllRead } from '../controllers/notifications.js';

const r = Router();
r.use(authenticate);
r.get('/', getNotifications);
r.post('/', requireRole('teacher'), sendNotification);
r.put('/read-all', markAllRead);
r.put('/:id/read', markRead);
export default r;
