import { type User, type InsertUser, type InstrumentData, type InsertInstrumentData, type ChromatographyData, type InsertChromatographyData, type ProcessingJob, type InsertProcessingJob } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Instrument data methods
  getInstrumentData(id: string): Promise<InstrumentData | undefined>;
  getAllInstrumentData(): Promise<InstrumentData[]>;
  createInstrumentData(data: InsertInstrumentData): Promise<InstrumentData>;
  updateInstrumentData(id: string, data: Partial<InstrumentData>): Promise<InstrumentData | undefined>;
  deleteInstrumentData(id: string): Promise<boolean>;

  // Chromatography data methods
  getChromatographyData(instrumentDataId: string): Promise<ChromatographyData[]>;
  createChromatographyData(data: InsertChromatographyData): Promise<ChromatographyData>;
  createBulkChromatographyData(data: InsertChromatographyData[]): Promise<ChromatographyData[]>;

  // Processing job methods
  getProcessingJob(id: string): Promise<ProcessingJob | undefined>;
  getProcessingJobByInstrumentDataId(instrumentDataId: string): Promise<ProcessingJob | undefined>;
  createProcessingJob(job: InsertProcessingJob): Promise<ProcessingJob>;
  updateProcessingJob(id: string, job: Partial<ProcessingJob>): Promise<ProcessingJob | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private instrumentData: Map<string, InstrumentData>;
  private chromatographyData: Map<string, ChromatographyData[]>;
  private processingJobs: Map<string, ProcessingJob>;

  constructor() {
    this.users = new Map();
    this.instrumentData = new Map();
    this.chromatographyData = new Map();
    this.processingJobs = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getInstrumentData(id: string): Promise<InstrumentData | undefined> {
    return this.instrumentData.get(id);
  }

  async getAllInstrumentData(): Promise<InstrumentData[]> {
    return Array.from(this.instrumentData.values());
  }

  async createInstrumentData(data: InsertInstrumentData): Promise<InstrumentData> {
    const id = randomUUID();
    const instrumentData: InstrumentData = {
      ...data,
      id,
      uploadedAt: new Date(),
      processingStatus: "pending",
      userId: null,
      metadata: data.metadata || null,
      rawData: data.rawData || null,
      peaks: data.peaks || null,
    };
    this.instrumentData.set(id, instrumentData);
    return instrumentData;
  }

  async updateInstrumentData(id: string, data: Partial<InstrumentData>): Promise<InstrumentData | undefined> {
    const existing = this.instrumentData.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...data };
    this.instrumentData.set(id, updated);
    return updated;
  }

  async deleteInstrumentData(id: string): Promise<boolean> {
    const deleted = this.instrumentData.delete(id);
    if (deleted) {
      this.chromatographyData.delete(id);
    }
    return deleted;
  }

  async getChromatographyData(instrumentDataId: string): Promise<ChromatographyData[]> {
    return this.chromatographyData.get(instrumentDataId) || [];
  }

  async createChromatographyData(data: InsertChromatographyData): Promise<ChromatographyData> {
    const id = randomUUID();
    const chromatographyData: ChromatographyData = { 
      ...data, 
      id,
      peakId: data.peakId || null,
      peakArea: data.peakArea || null,
      height: data.height || null,
      percentArea: data.percentArea || null,
    };
    
    const existing = this.chromatographyData.get(data.instrumentDataId) || [];
    existing.push(chromatographyData);
    this.chromatographyData.set(data.instrumentDataId, existing);
    
    return chromatographyData;
  }

  async createBulkChromatographyData(data: InsertChromatographyData[]): Promise<ChromatographyData[]> {
    const results: ChromatographyData[] = [];
    
    for (const item of data) {
      const result = await this.createChromatographyData(item);
      results.push(result);
    }
    
    return results;
  }

  async getProcessingJob(id: string): Promise<ProcessingJob | undefined> {
    return this.processingJobs.get(id);
  }

  async getProcessingJobByInstrumentDataId(instrumentDataId: string): Promise<ProcessingJob | undefined> {
    return Array.from(this.processingJobs.values()).find(
      (job) => job.instrumentDataId === instrumentDataId
    );
  }

  async createProcessingJob(job: InsertProcessingJob): Promise<ProcessingJob> {
    const id = randomUUID();
    const processingJob: ProcessingJob = {
      ...job,
      id,
      startedAt: new Date(),
      completedAt: null,
      progress: job.progress || 0,
      status: job.status || "pending",
      errorMessage: job.errorMessage || null,
    };
    this.processingJobs.set(id, processingJob);
    return processingJob;
  }

  async updateProcessingJob(id: string, job: Partial<ProcessingJob>): Promise<ProcessingJob | undefined> {
    const existing = this.processingJobs.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...job };
    if (job.status === "completed" || job.status === "error") {
      updated.completedAt = new Date();
    }
    
    this.processingJobs.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
