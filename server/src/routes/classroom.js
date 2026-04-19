import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { createClassroom, joinClassroom, getClassrooms, deleteClassroom, getClassroomMembers } from '../controllers/classroom.js';

const r = Router();
r.use(authenticate);
r.get('/', getClassrooms);
r.post('/', requireRole('teacher'), createClassroom);
r.post('/join', requireRole('student'), joinClassroom);
r.get('/:id/members', requireRole('teacher'), getClassroomMembers);
r.delete('/:id', requireRole('teacher'), deleteClassroom);
export default r;
