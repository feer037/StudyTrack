import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { containsProfanity, sanitize } from '../lib/moderation.js';

const postSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(10).max(5000),
  topic: z.string().max(100).default('General'),
  classroomId: z.string().uuid(),
});

const replySchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function getPosts(req, res, next) {
  try {
    const { classroomId, status, topic } = req.query;
    const isTeacher = req.userRole === 'teacher';

    const where = { classroomId };
    if (topic) where.topic = topic;
    if (!isTeacher) where.status = 'approved';
    else if (status) where.status = status;

    const posts = await prisma.forumPost.findMany({
      where,
      include: {
        author: { select: { id: true, name: true, avatarColor: true, role: true } },
        _count: { select: { replies: true } },
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ posts });
  } catch (err) { next(err); }
}

export async function createPost(req, res, next) {
  try {
    const data = postSchema.parse(req.body);
    const clean = { ...data, title: sanitize(data.title), content: sanitize(data.content) };

    if (containsProfanity(clean.title) || containsProfanity(clean.content)) {
      return res.status(400).json({ error: 'Content contains inappropriate language' });
    }

    // Check user is in classroom
    const member = await prisma.classroomMember.findFirst({
      where: { classroomId: data.classroomId, userId: req.userId },
    });
    const classroom = await prisma.classroom.findUnique({ where: { id: data.classroomId } });
    const isTeacher = classroom?.teacherId === req.userId;
    if (!member && !isTeacher) return res.status(403).json({ error: 'Not a classroom member' });

    const post = await prisma.forumPost.create({
      data: {
        title: clean.title,
        content: clean.content,
        topic: clean.topic,
        classroomId: clean.classroomId,
        authorId: req.userId,
        status: isTeacher ? 'approved' : 'pending',
      },
      include: { author: { select: { id: true, name: true, avatarColor: true, role: true } } },
    });
    res.status(201).json({ post });
  } catch (err) { next(err); }
}

export async function getPost(req, res, next) {
  try {
    const post = await prisma.forumPost.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true, avatarColor: true, role: true } },
        replies: {
          include: { author: { select: { id: true, name: true, avatarColor: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.status !== 'approved' && req.userRole !== 'teacher' && post.authorId !== req.userId) {
      return res.status(403).json({ error: 'Not accessible' });
    }
    res.json({ post });
  } catch (err) { next(err); }
}

export async function moderatePost(req, res, next) {
  try {
    const { action, reason } = z.object({
      action: z.enum(['approve', 'reject', 'pin', 'unpin']),
      reason: z.string().max(500).optional(),
    }).parse(req.body);

    const update = {};
    if (action === 'approve') update.status = 'approved';
    if (action === 'reject') { update.status = 'rejected'; update.rejectionReason = reason; }
    if (action === 'pin') update.pinned = true;
    if (action === 'unpin') update.pinned = false;

    const post = await prisma.forumPost.update({ where: { id: req.params.id }, data: update });
    res.json({ post });
  } catch (err) { next(err); }
}

export async function deletePost(req, res, next) {
  try {
    const post = await prisma.forumPost.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ error: 'Not found' });
    if (post.authorId !== req.userId && req.userRole !== 'teacher') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await prisma.forumPost.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function addReply(req, res, next) {
  try {
    const { content } = replySchema.parse(req.body);
    const clean = sanitize(content);
    if (containsProfanity(clean)) {
      return res.status(400).json({ error: 'Content contains inappropriate language' });
    }
    const reply = await prisma.forumReply.create({
      data: { content: clean, postId: req.params.id, authorId: req.userId },
      include: { author: { select: { id: true, name: true, avatarColor: true, role: true } } },
    });
    res.status(201).json({ reply });
  } catch (err) { next(err); }
}
