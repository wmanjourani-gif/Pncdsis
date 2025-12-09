import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { notifications } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

export const notificationsRouter = router({
  // Get all notifications for agent
  getNotifications: protectedProcedure.query(({ ctx }) => {
    return getDb().then(db => {
      if (!db) return [];
      return db.select()
        .from(notifications)
        .where(eq(notifications.agentId, ctx.user.id));
    });
  }),

  // Get unread notifications count
  getUnreadCount: protectedProcedure.query(({ ctx }) => {
    return getDb().then(async db => {
      if (!db) return 0;
      const result = await db.select()
        .from(notifications)
        .where(and(eq(notifications.agentId, ctx.user.id), eq(notifications.isRead, false)));
      return result.length;
    });
  }),

  // Mark notification as read
  markAsRead: protectedProcedure
    .input(z.object({ notificationId: z.number().int() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(notifications)
        .set({ 
          isRead: true,
          readAt: new Date()
        })
        .where(eq(notifications.id, input.notificationId));

      return { success: true };
    }),

  // Mark all notifications as read
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    await db
      .update(notifications)
      .set({ 
        isRead: true,
        readAt: new Date()
      })
      .where(and(eq(notifications.agentId, ctx.user.id), eq(notifications.isRead, false)));

    return { success: true };
  }),
});
