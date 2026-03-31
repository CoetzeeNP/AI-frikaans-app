import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const chatMessagesTable = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  sessionId: text("session_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessagesTable.$inferSelect;

export const chatInteractionsTable = pgTable("chat_interactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  sessionId: text("session_id").notNull(),
  messageId: text("message_id").notNull(),
  interactionType: text("interaction_type").notNull(),
  clarificationNeeded: text("clarification_needed"),
  tutorReason: text("tutor_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatInteractionSchema = createInsertSchema(chatInteractionsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertChatInteraction = z.infer<typeof insertChatInteractionSchema>;
export type ChatInteraction = typeof chatInteractionsTable.$inferSelect;
