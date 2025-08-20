import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const instrumentData = pgTable("instrument_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  fileType: text("file_type").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  processingStatus: text("processing_status").notNull().default("pending"),
  metadata: jsonb("metadata"),
  rawData: jsonb("raw_data"),
  peaks: jsonb("peaks"),
  userId: varchar("user_id"),
});

export const chromatographyData = pgTable("chromatography_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  instrumentDataId: varchar("instrument_data_id").notNull(),
  time: real("time").notNull(),
  signal: real("signal").notNull(),
  peakId: varchar("peak_id"),
  peakArea: real("peak_area"),
  height: real("height"),
  percentArea: real("percent_area"),
});

export const processingJobs = pgTable("processing_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  instrumentDataId: varchar("instrument_data_id").notNull(),
  status: text("status").notNull().default("pending"),
  progress: integer("progress").default(0),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertInstrumentDataSchema = createInsertSchema(instrumentData).omit({
  id: true,
  uploadedAt: true,
  processingStatus: true,
  userId: true,
});

export const insertChromatographyDataSchema = createInsertSchema(chromatographyData).omit({
  id: true,
});

export const insertProcessingJobSchema = createInsertSchema(processingJobs).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertInstrumentData = z.infer<typeof insertInstrumentDataSchema>;
export type InstrumentData = typeof instrumentData.$inferSelect;

export type InsertChromatographyData = z.infer<typeof insertChromatographyDataSchema>;
export type ChromatographyData = typeof chromatographyData.$inferSelect;

export type InsertProcessingJob = z.infer<typeof insertProcessingJobSchema>;
export type ProcessingJob = typeof processingJobs.$inferSelect;

// Additional types for API responses
export type InstrumentMetadata = {
  instrumentType: string;
  runDate: string;
  sampleId: string;
  method: string;
  parameters: {
    flowRate: string;
    columnTemp: string;
    injectionVol: string;
    wavelength: string;
  };
  stats: {
    totalRuntime: string;
    peaksDetected: number;
    dataPoints: number;
    signalNoise: string;
  };
};

export type Peak = {
  id: string;
  peakNumber: number;
  retentionTime: number;
  area: number;
  height: number;
  percentArea: number;
};

export type ProcessingStep = {
  id: string;
  name: string;
  status: "pending" | "processing" | "completed" | "error";
  description: string;
  progress?: number;
};
