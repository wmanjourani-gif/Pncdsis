import { eq, and, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, dailyActivities, laboratoryResults, supervisorReports, collections, notifications, inspectedProperties, InsertInspectedProperty } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Feature queries for Aedes monitoring system

export async function getAgentActivities(agentId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(dailyActivities)
    .where(
      and(
        eq(dailyActivities.agentId, agentId),
        gte(dailyActivities.activityDate, startDate),
        lte(dailyActivities.activityDate, endDate)
      )
    );
}

export async function getDepositsByLocation(locationId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(deposits)
    .where(eq(deposits.locationId, locationId));
}

export async function getSamplesByDeposit(depositId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(samples)
    .where(eq(samples.depositId, depositId));
}

export async function getLaboratoryResultsBySample(sampleId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(laboratoryResults)
    .where(eq(laboratoryResults.sampleId, sampleId));
}

export async function getTreatmentsByDeposit(depositId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(treatments)
    .where(eq(treatments.depositId, depositId));
}

export async function getSupervisorReportsByDate(supervisorId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(supervisorReports)
    .where(
      and(
        eq(supervisorReports.supervisorId, supervisorId),
        gte(supervisorReports.reportDate, startDate),
        lte(supervisorReports.reportDate, endDate)
      )
    );
}

export async function getAgentsByRole() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(users)
    .where(eq(users.role, 'user'));
}

// Collection queries
export async function getCollectionsByAgent(agentId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(collections)
    .where(eq(collections.agentId, agentId));
}

export async function getCollectionsByStatus(status: string) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(collections)
    .where(eq(collections.status, status));
}

export async function getCollectionById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select()
    .from(collections)
    .where(eq(collections.id, id))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function generateCollectionNumber() {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `COL-${timestamp}-${random}`;
}

// Notification queries
export async function getNotificationsByAgent(agentId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(notifications)
    .where(eq(notifications.agentId, agentId));
}

export async function getUnreadNotificationsByAgent(agentId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(notifications)
    .where(and(eq(notifications.agentId, agentId), eq(notifications.isRead, "N")));
}

export async function createNotification(agentId: number, collectionId: number, type: string, title: string, message: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.insert(notifications).values({
    agentId,
    collectionId,
    type,
    title,
    message,
    isRead: "N",
  });
  
  return result;
}

export async function markNotificationAsRead(notificationId: number) {
  const db = await getDb();
  if (!db) return null;
  
  return db.update(notifications)
    .set({ 
      isRead: "S",
      readAt: new Date()
    })
    .where(eq(notifications.id, notificationId));
}


// Inspected Properties queries
export async function createInspectedProperty(property: InsertInspectedProperty) {
  const db = await getDb();
  if (!db) return null;
  
  return db.insert(inspectedProperties).values(property);
}

export async function getInspectedPropertiesByAgent(agentId: number, startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return [];
  
  let query = db.select()
    .from(inspectedProperties)
    .where(eq(inspectedProperties.agentId, agentId));
  
  if (startDate && endDate) {
    query = db.select()
      .from(inspectedProperties)
      .where(
        and(
          eq(inspectedProperties.agentId, agentId),
          gte(inspectedProperties.inspectionDate, startDate),
          lte(inspectedProperties.inspectionDate, endDate)
        )
      );
  }
  
  return query;
}

export async function getInspectedPropertiesByDateRange(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(inspectedProperties)
    .where(
      and(
        gte(inspectedProperties.inspectionDate, startDate),
        lte(inspectedProperties.inspectionDate, endDate)
      )
    );
}

export async function getAgentProductionStats(agentId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return null;
  
  const properties = await db.select()
    .from(inspectedProperties)
    .where(
      and(
        eq(inspectedProperties.agentId, agentId),
        gte(inspectedProperties.inspectionDate, startDate),
        lte(inspectedProperties.inspectionDate, endDate)
      )
    );
  
  const totalDeposits = properties.reduce((sum, prop) => {
    return sum + (prop.depositA1 || 0) + (prop.depositA2 || 0) + (prop.depositB || 0) + 
           (prop.depositC || 0) + (prop.depositD1 || 0) + (prop.depositD2 || 0) + (prop.depositE || 0);
  }, 0);
  
  return {
    totalProperties: properties.length,
    totalDeposits,
    samplesCollected: 0,
    treatmentsApplied: properties.filter(p => p.treatmentApplied === "S").length,
  };
}
