import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { notificationsRouter } from "./routers-notifications";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  getAgentActivities,
  getDepositsByLocation,
  getSamplesByDeposit,
  getLaboratoryResultsBySample,
  getTreatmentsByDeposit,
  getSupervisorReportsByDate,
  getAgentsByRole,
  getDb,
} from "./db";
import {
  dailyActivities,
  deposits,
  samples,
  laboratoryResults,
  treatments,
  supervisorReports,
  locations,
  collections,
  notifications,
} from "../drizzle/schema";
import { eq, and, gte, lte } from "drizzle-orm";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  notifications: notificationsRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      // Also clear test user cookie
      ctx.res.clearCookie('testUser', { path: '/', maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Agent procedures
  agent: router({
    // Get agent's daily activities
    getActivities: protectedProcedure
      .input(
        z.object({
          startDate: z.date(),
          endDate: z.date(),
        })
      )
      .query(({ ctx, input }) => {
        return getAgentActivities(ctx.user.id, input.startDate, input.endDate);
      }),

    // Create daily activity
    createActivity: protectedProcedure
      .input(
        z.object({
          activityDate: z.date(),
          propertiesInspected: z.number().int().min(0),
          depositsFound: z.number().int().min(0),
          samplesCollected: z.number().int().min(0),
          treatmentsApplied: z.number().int().min(0),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const db = await getDb();
          if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });

          const result = await db.insert(dailyActivities).values({
            agentId: ctx.user.id,
            activityDate: input.activityDate,
            propertiesInspected: input.propertiesInspected,
            depositsFound: input.depositsFound,
            samplesCollected: input.samplesCollected,
            treatmentsApplied: input.treatmentsApplied,
            notes: input.notes || null,
          });

          console.log("[Activity Created]", { agentId: ctx.user.id, ...input });
          return { success: true, id: (result as any)[0]?.insertId || 0 };
        } catch (error) {
          console.error("[Activity Error]", error);
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: String(error) });
        }
      }),

    // Create deposit record
    createDeposit: protectedProcedure
      .input(
        z.object({
          locationId: z.number().int(),
          type: z.string(),
          inspectionDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(deposits).values({
          ...input,
          agentId: ctx.user.id,
        });

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Create sample
    createSample: protectedProcedure
      .input(
        z.object({
          depositId: z.number().int(),
          collectionDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(samples).values({
          ...input,
          agentId: ctx.user.id,
        });

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Get collections by agent
    getCollections: protectedProcedure.query(({ ctx }) => {
      return getDb().then(db => {
        if (!db) return [];
        return db.select()
          .from(collections)
          .where(eq(collections.agentId, ctx.user.id));
      });
    }),

    // Create collection with etiqueta
    createCollection: protectedProcedure
      .input(
        z.object({
          depositId: z.number().int(),
          collectionDate: z.date(),
          municipality: z.string(),
          neighborhood: z.string(),
          street: z.string(),
          houseNumber: z.string(),
          depositType: z.string(),
          depositCode: z.string(),
          larvaCount: z.number().int().min(0),
          pupaCount: z.number().int().min(0),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const collectionNumber = `COL-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

        const result = await db.insert(collections).values({
          collectionNumber,
          depositId: input.depositId,
          agentId: ctx.user.id,
          collectionDate: input.collectionDate,
          municipality: input.municipality,
          neighborhood: input.neighborhood,
          street: input.street,
          houseNumber: input.houseNumber,
          depositType: input.depositType,
          depositCode: input.depositCode,
          larvaCount: input.larvaCount,
          pupaCount: input.pupaCount,
          notes: input.notes,
          status: "collected",
        });

        return { success: true, id: (result as any)[0]?.insertId || 0, collectionNumber };
      }),

    // Send collection to laboratory
    sendToLaboratory: protectedProcedure
      .input(z.object({ collectionId: z.number().int() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        await db
          .update(collections)
          .set({ 
            status: "sent",
            sentToLaboratoryDate: new Date()
          })
          .where(eq(collections.id, input.collectionId));

        return { success: true };
      }),

    // Send collection to laboratory
    sendCollectionToLaboratory: protectedProcedure
      .input(z.object({ collectionId: z.number().int() }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const collResult = await db.select()
          .from(collections)
          .where(eq(collections.id, input.collectionId))
          .limit(1);

        if (collResult.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        await db
          .update(collections)
          .set({
            status: "sent",
            sentToLaboratoryDate: new Date()
          })
          .where(eq(collections.id, input.collectionId));

        return { success: true };
      }),

    // Create treatment
    createTreatment: protectedProcedure
      .input(
        z.object({
          depositId: z.number().int(),
          treatmentDate: z.date(),
          pesticide: z.string(),
          dosage: z.string().optional(),
          effectiveness: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(treatments).values({
          ...input,
          agentId: ctx.user.id,
        });

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),
  }),

  // Laboratory procedures
  laboratory: router({
    // Get pending collections sent to laboratory
    getPendingCollections: protectedProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];

      return db
        .select()
        .from(collections)
        .where(eq(collections.status, "sent"));
    }),

    // Receive collection at laboratory
    receiveCollection: protectedProcedure
      .input(z.object({ collectionId: z.number().int() }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const collResult = await db.select()
          .from(collections)
          .where(eq(collections.id, input.collectionId))
          .limit(1);

        if (collResult.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        const coll = collResult[0];

        await db
          .update(collections)
          .set({ 
            status: "received",
            receivedByLaboratoryDate: new Date(),
            laboratoristId: ctx.user.id
          })
          .where(eq(collections.id, input.collectionId));

        await db.insert(notifications).values({
          agentId: coll.agentId,
          collectionId: input.collectionId,
          type: "received",
          title: "Amostra Recebida no Laboratorio",
          message: `Sua coleta ${coll.collectionNumber} foi recebida no laboratorio.`,
          isRead: false,
        });

        return { success: true };
      }),

    // Get pending samples
    getPendingSamples: protectedProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];

      return db
        .select()
        .from(samples)
        .where(eq(samples.status, "sent"));
    }),

    // Create analysis result for collection
    createAnalysisResult: protectedProcedure
      .input(
        z.object({
          collectionId: z.number().int(),
          aegyptiEggs: z.number().int().min(0).default(0),
          aegyptiLarvae: z.number().int().min(0).default(0),
          aegyptiPupae: z.number().int().min(0).default(0),
          albopictusEggs: z.number().int().min(0).default(0),
          albopictusLarvae: z.number().int().min(0).default(0),
          albopictusPupae: z.number().int().min(0).default(0),
          otherSpecies: z.string().optional(),
          analysisDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const collResult = await db.select()
          .from(collections)
          .where(eq(collections.id, input.collectionId))
          .limit(1);

        if (collResult.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        const coll = collResult[0];

        // Create laboratory result
        const result = await db.insert(laboratoryResults).values({
          sampleId: input.collectionId,
          laboratoristId: ctx.user.id,
          aegyptiEggs: input.aegyptiEggs,
          aegyptiLarvae: input.aegyptiLarvae,
          aegyptiPupae: input.aegyptiPupae,
          albopictusEggs: input.albopictusEggs,
          albopictusLarvae: input.albopictusLarvae,
          albopictusPupae: input.albopictusPupae,
          otherSpecies: input.otherSpecies,
          analysisDate: input.analysisDate,
        });

        // Update collection status
        await db
          .update(collections)
          .set({ status: "analyzed" })
          .where(eq(collections.id, input.collectionId));

        // Notify agent that analysis is complete
        await db.insert(notifications).values({
          agentId: coll.agentId,
          collectionId: input.collectionId,
          type: "analyzed",
          title: "Análise Concluída",
          message: `Sua coleta ${coll.collectionNumber} foi analisada. Resultado disponível no sistema.`,
          isRead: false,
        });

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Create laboratory result
    createResult: protectedProcedure
      .input(
        z.object({
          sampleId: z.number().int(),
          aegyptiEggs: z.number().int().min(0),
          aegyptiLarvae: z.number().int().min(0),
          aegyptiPupae: z.number().int().min(0),
          albopictusEggs: z.number().int().min(0),
          albopictusLarvae: z.number().int().min(0),
          albopictusPupae: z.number().int().min(0),
          otherSpecies: z.string().optional(),
          analysisDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(laboratoryResults).values({
          ...input,
          laboratoristId: ctx.user.id,
        });

        // Update sample status
        await db
          .update(samples)
          .set({ status: "analyzed" })
          .where(eq(samples.id, input.sampleId));

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Get laboratory results
    getResults: protectedProcedure
      .input(
        z.object({
          startDate: z.date(),
          endDate: z.date(),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];

        return db
          .select()
          .from(laboratoryResults)
          .where(
            and(
              gte(laboratoryResults.analysisDate, input.startDate),
              lte(laboratoryResults.analysisDate, input.endDate)
            )
          );
      }),
  }),

  // Supervisor procedures
  supervisor: router({
    // Get all agents
    getAgents: adminProcedure.query(() => {
      return getAgentsByRole();
    }),

    // Get dashboard statistics
    getDashboardStats: adminProcedure
      .input(
        z.object({
          startDate: z.date(),
          endDate: z.date(),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db)
          return {
            totalDeposits: 0,
            totalSamples: 0,
            totalAegypti: 0,
            totalAlbopictus: 0,
          };

        const depositsResult = await db
          .select()
          .from(deposits)
          .where(
            and(
              gte(deposits.inspectionDate, input.startDate),
              lte(deposits.inspectionDate, input.endDate)
            )
          );

        const samplesResult = await db
          .select()
          .from(samples)
          .where(
            and(
              gte(samples.collectionDate, input.startDate),
              lte(samples.collectionDate, input.endDate)
            )
          );

        const resultsResult = await db
          .select()
          .from(laboratoryResults)
          .where(
            and(
              gte(laboratoryResults.analysisDate, input.startDate),
              lte(laboratoryResults.analysisDate, input.endDate)
            )
          );

        const totalAegypti = resultsResult.reduce(
          (sum, r) => sum + ((r.aegyptiEggs ?? 0) + (r.aegyptiLarvae ?? 0) + (r.aegyptiPupae ?? 0)),
          0
        );
        const totalAlbopictus = resultsResult.reduce(
          (sum, r) =>
            sum + ((r.albopictusEggs ?? 0) + (r.albopictusLarvae ?? 0) + (r.albopictusPupae ?? 0)),
          0
        );

        return {
          totalDeposits: depositsResult.length,
          totalSamples: samplesResult.length,
          totalAegypti,
          totalAlbopictus,
        };
      }),

    // Create supervisor report
    createReport: adminProcedure
      .input(
        z.object({
          reportDate: z.date(),
          period: z.string(),
          totalPropertiesInspected: z.number().int().min(0),
          totalDepositsFound: z.number().int().min(0),
          totalSamplesCollected: z.number().int().min(0),
          totalTreatmentsApplied: z.number().int().min(0),
          aegyptiCount: z.number().int().min(0),
          albopictusCount: z.number().int().min(0),
          summary: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(supervisorReports).values({
          ...input,
          supervisorId: ctx.user.id,
        });

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Get reports
    getReports: adminProcedure
      .input(
        z.object({
          startDate: z.date(),
          endDate: z.date(),
        })
      )
      .query(({ ctx, input }) => {
        return getSupervisorReportsByDate(
          ctx.user.id,
          input.startDate,
          input.endDate
        );
      }),
  }),

  // Location procedures
  location: router({
    // Get all locations
    getAll: protectedProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];

      return db.select().from(locations);
    }),

    // Create location
    create: protectedProcedure
      .input(
        z.object({
          municipality: z.string(),
          locality: z.string(),
          category: z.string().optional(),
          zone: z.string().optional(),
          address: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const result = await db.insert(locations).values(input);

        return { success: true, id: (result as any)[0]?.insertId || 0 };
      }),

    // Get deposits by location
    getDeposits: protectedProcedure
      .input(z.object({ locationId: z.number().int() }))
      .query(({ input }) => {
        return getDepositsByLocation(input.locationId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
