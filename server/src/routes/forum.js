import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { getPosts, createPost, getPost, moderatePost, deletePost, addReply } from '../controllers/forum.js';

const r = Router();
r.use(authenticate);
r.get('/', getPosts);
r.post('/', createPost);
r.get('/:id', getPost);
r.put('/:id/moderate', requireRole('teacher'), moderatePost);
r.delete('/:id', deletePost);
r.post('/:id/replies', addReply);
export default r;
