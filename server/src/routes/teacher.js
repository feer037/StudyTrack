import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { getClassroomStudents, getStudentDetail, getClassroomStats } from '../controllers/teacher.js';

const r = Router();
r.use(authenticate, requireRole('teacher'));
r.get('/classrooms/:classroomId/students', getClassroomStudents);
r.get('/classrooms/:classroomId/stats', getClassroomStats);
r.get('/students/:studentId', getStudentDetail);
export default r;
