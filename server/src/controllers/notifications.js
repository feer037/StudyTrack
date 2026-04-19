import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const notifSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(2000),
  type: z.enum(['info', 'warning', 'success', 'urgent']).default('info'),
  recipientIds: z.array(z.string()).min(1),
});

export async function sendNotification(req, res, next) {
  try {
    const data = notifSchema.parse(req.body);
    const notif = await prisma.notification.create({
      data: {
        title: data.title,
        message: data.message,
        type: data.type,
        senderId: req.userId,
        recipients: {
          create: data.recipientIds.map((id) => ({ userId: id })),
        },
      },
      include: { recipients: true },
    });
    res.status(201).json({ notification: notif });
  } catch (err) { next(err); }
}

export async function getNotifications(req, res, next) {
  try {
    const items = await prisma.notificationRecipient.findMany({
      where: { userId: req.userId },
      include: {
        notification: {
          include: { sender: { select: { id: true, name: true, avatarColor: true } } },
        },
      },
      orderBy: { notification: { createdAt: 'desc' } },
    });
    res.json({
      notifications: items.map((i) => ({ ...i.notification, readAt: i.readAt, recipientId: i.id })),
      unread: items.filter((i) => !i.readAt).length,
    });
  } catch (err) { next(err); }
}

export async function markRead(req, res, next) {
  try {
    await prisma.notificationRecipient.updateMany({
      where: { userId: req.userId, notificationId: req.params.id },
      data: { readAt: new Date() },
    });
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function markAllRead(req, res, next) {
  try {
    await prisma.notificationRecipient.updateMany({
      where: { userId: req.userId, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ ok: true });
  } catch (err) { next(err); }
}
