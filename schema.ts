  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  activityDate: timestamp("activityDate").notNull(),
  propertiesInspected: int("propertiesInspected").default(0),
  depositsFound: int("depositsFound").default(0),
  samplesCollected: int("samplesCollected").default(0),
  treatmentsApplied: int("treatmentsApplied").default(0),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyActivity = typeof dailyActivities.$inferSelect;
export type InsertDailyActivity = typeof dailyActivities.$inferInsert;
