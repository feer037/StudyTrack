import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { containsProfanity, sanitize } from '../lib/moderation.js';

export async function sendMessage(req, res, next) {
  try {
    const { receiverId, content } = z.object({
      receiverId: z.string().uuid(),
      content: z.string().min(1).max(3000),
    }).parse(req.body);

    const clean = sanitize(content);
    if (containsProfanity(clean)) {
      return res.status(400).json({ error: 'Message contains inappropriate language' });
    }

    const msg = await prisma.directMessage.create({
      data: { content: clean, senderId: req.userId, receiverId },
      include: {
        sender: { select: { id: true, name: true, avatarColor: true, role: true } },
        receiver: { select: { id: true, name: true, avatarColor: true } },
      },
    });
    res.status(201).json({ message: msg });
  } catch (err) { next(err); }
}

export async function getConversation(req, res, next) {
  try {
    const { userId } = req.params;
    const messages = await prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: req.userId, receiverId: userId },
          { senderId: userId, receiverId: req.userId },
        ],
      },
      include: { sender: { select: { id: true, name: true, avatarColor: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    });
    // Mark received messages as read
    await prisma.directMessage.updateMany({
      where: { senderId: userId, receiverId: req.userId, isRead: false },
      data: { isRead: true },
    });
    res.json({ messages });
  } catch (err) { next(err); }
}

export async function getConversations(req, res, next) {
  try {
    const [sent, received] = await Promise.all([
      prisma.directMessage.findMany({
        where: { senderId: req.userId },
        include: { receiver: { select: { id: true, name: true, avatarColor: true, role: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.directMessage.findMany({
        where: { receiverId: req.userId },
        include: { sender: { select: { id: true, name: true, avatarColor: true, role: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const userMap = {};
    for (const m of sent) {
      const id = m.receiver.id;
      if (!userMap[id] || m.createdAt > userMap[id].lastAt) {
        userMap[id] = { user: m.receiver, lastAt: m.createdAt, lastMsg: m.content, unread: 0 };
      }
    }
    for (const m of received) {
      const id = m.sender.id;
      if (!userMap[id]) userMap[id] = { user: m.sender, lastAt: m.createdAt, lastMsg: m.content, unread: 0 };
      if (m.createdAt > userMap[id].lastAt) {
        userMap[id].lastAt = m.createdAt;
        userMap[id].lastMsg = m.content;
      }
      if (!m.isRead) userMap[id].unread++;
    }

    const conversations = Object.values(userMap).sort((a, b) => b.lastAt - a.lastAt);
    res.json({ conversations });
  } catch (err) { next(err); }
}

export async function getUnreadCount(req, res, next) {
  try {
    const count = await prisma.directMessage.count({
      where: { receiverId: req.userId, isRead: false },
    });
    res.json({ unread: count });
  } catch (err) { next(err); }
}
