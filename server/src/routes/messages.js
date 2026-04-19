import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { sendMessage, getConversation, getConversations, getUnreadCount } from '../controllers/messages.js';

const r = Router();
r.use(authenticate);
r.get('/conversations', getConversations);
r.get('/unread', getUnreadCount);
r.get('/:userId', getConversation);
r.post('/', sendMessage);
export default r;
