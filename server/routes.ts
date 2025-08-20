import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { fileParser } from "./services/file-parser";
import { initializeWebSocket, wsService } from "./services/websocket";
import multer from "multer";
import { insertInstrumentDataSchema, insertProcessingJobSchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedTypes = ['application/pdf', 'text/csv', 'application/vnd.ms-excel'];
    const allowedExtensions = ['.pdf', '.csv'];
    
    const hasValidType = allowedTypes.includes(file.mimetype);
    const hasValidExtension = allowedExtensions.some(ext => file.originalname.toLowerCase().endsWith(ext));
    
    if (hasValidType || hasValidExtension) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and CSV files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Initialize WebSocket service
  initializeWebSocket(httpServer);

  // Get all instrument data
  app.get("/api/instrument-data", async (req, res) => {
    try {
      const data = await storage.getAllInstrumentData();
      res.json(data);
    } catch (error) {
      console.error("Error fetching instrument data:", error);
      res.status(500).json({ error: "Failed to fetch instrument data" });
    }
  });

  // Get specific instrument data
  app.get("/api/instrument-data/:id", async (req, res) => {
    try {
      const data = await storage.getInstrumentData(req.params.id);
      if (!data) {
        return res.status(404).json({ error: "Instrument data not found" });
      }
      res.json(data);
    } catch (error) {
      console.error("Error fetching instrument data:", error);
      res.status(500).json({ error: "Failed to fetch instrument data" });
    }
  });

  // Get chromatography data for an instrument
  app.get("/api/instrument-data/:id/chromatography", async (req, res) => {
    try {
      const data = await storage.getChromatographyData(req.params.id);
      res.json(data);
    } catch (error) {
      console.error("Error fetching chromatography data:", error);
      res.status(500).json({ error: "Failed to fetch chromatography data" });
    }
  });

  // Upload and process file
  app.post("/api/upload", upload.single('file'), async (req: Request & { file?: Express.Multer.File }, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { originalname, buffer, mimetype } = req.file;

      // Validate input
      const validatedData = insertInstrumentDataSchema.parse({
        filename: originalname,
        fileType: mimetype,
        metadata: null,
        rawData: null,
        peaks: null,
      });

      // Create instrument data record
      const instrumentData = await storage.createInstrumentData(validatedData);

      // Create processing job
      const processingJob = await storage.createProcessingJob({
        instrumentDataId: instrumentData.id,
        status: "pending",
        progress: 0,
      });

      // Send initial status
      wsService.sendProcessingUpdate(instrumentData.id, "pending", 0, "File uploaded, starting processing");

      // Process file asynchronously
      processFileAsync(instrumentData.id, buffer, originalname, mimetype);

      res.json({
        id: instrumentData.id,
        filename: originalname,
        processingJobId: processingJob.id,
        status: "uploaded"
      });

    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Get processing job status
  app.get("/api/processing/:jobId", async (req, res) => {
    try {
      const job = await storage.getProcessingJob(req.params.jobId);
      if (!job) {
        return res.status(404).json({ error: "Processing job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching processing job:", error);
      res.status(500).json({ error: "Failed to fetch processing job" });
    }
  });

  // Export data
  app.get("/api/instrument-data/:id/export", async (req, res) => {
    try {
      const { format = 'csv', type = 'raw' } = req.query;
      const instrumentData = await storage.getInstrumentData(req.params.id);
      
      if (!instrumentData) {
        return res.status(404).json({ error: "Instrument data not found" });
      }

      const chromatographyData = await storage.getChromatographyData(req.params.id);

      if (type === 'peaks') {
        // Export peak data
        const peaks = instrumentData.peaks as any[] || [];
        if (format === 'csv') {
          const csvData = convertPeaksToCSV(peaks);
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="${instrumentData.filename}_peaks.csv"`);
          res.send(csvData);
        } else {
          res.json(peaks);
        }
      } else {
        // Export raw chromatography data
        if (format === 'csv') {
          const csvData = convertChromatographyToCSV(chromatographyData);
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="${instrumentData.filename}_data.csv"`);
          res.send(csvData);
        } else {
          res.json(chromatographyData);
        }
      }

    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ error: "Failed to export data" });
    }
  });

  // Delete instrument data
  app.delete("/api/instrument-data/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteInstrumentData(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Instrument data not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting instrument data:", error);
      res.status(500).json({ error: "Failed to delete instrument data" });
    }
  });

  return httpServer;
}

// Async file processing function
async function processFileAsync(instrumentDataId: string, buffer: Buffer, filename: string, mimetype: string) {
  try {
    // Update status to processing
    await storage.updateInstrumentData(instrumentDataId, { processingStatus: "processing" });
    await storage.updateProcessingJob(instrumentDataId, { status: "processing", progress: 10 });
    wsService.sendProcessingUpdate(instrumentDataId, "processing", 10, "Validating file structure");

    // Small delay to simulate processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Parse the file
    wsService.sendProcessingUpdate(instrumentDataId, "processing", 30, "Parsing instrument metadata");
    const parsedData = await fileParser.parseFile(buffer, filename, mimetype);

    await storage.updateProcessingJob(instrumentDataId, { progress: 60 });
    wsService.sendProcessingUpdate(instrumentDataId, "processing", 60, "Extracting chromatography data");

    // Store chromatography data
    const chromatographyDataWithIds = parsedData.chromatographyData.map(data => ({
      ...data,
      instrumentDataId
    }));

    await storage.createBulkChromatographyData(chromatographyDataWithIds);

    await storage.updateProcessingJob(instrumentDataId, { progress: 80 });
    wsService.sendProcessingUpdate(instrumentDataId, "processing", 80, "Processing peaks and integration");

    // Update instrument data with metadata and peaks
    await storage.updateInstrumentData(instrumentDataId, {
      processingStatus: "completed",
      metadata: parsedData.metadata,
      peaks: parsedData.peaks,
      rawData: { dataPoints: parsedData.chromatographyData.length }
    });

    // Complete processing job
    await storage.updateProcessingJob(instrumentDataId, { 
      status: "completed", 
      progress: 100 
    });

    // Send completion updates
    wsService.sendProcessingUpdate(instrumentDataId, "completed", 100, "Processing completed successfully");
    wsService.sendDataUpdate(instrumentDataId, {
      metadata: parsedData.metadata,
      peaks: parsedData.peaks,
      chromatographyData: parsedData.chromatographyData.slice(0, 100) // Send first 100 points for preview
    });

  } catch (error) {
    console.error("Error processing file:", error);
    
    await storage.updateInstrumentData(instrumentDataId, { processingStatus: "error" });
    await storage.updateProcessingJob(instrumentDataId, { 
      status: "error",
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });

    wsService.sendError(instrumentDataId, error instanceof Error ? error.message : "Unknown error");
  }
}

// Helper function to convert peaks to CSV
function convertPeaksToCSV(peaks: any[]): string {
  if (!peaks || peaks.length === 0) return "No peak data available";
  
  const headers = ["Peak Number", "Retention Time (min)", "Area", "Height", "% Area"];
  const rows = peaks.map(peak => [
    peak.peakNumber,
    peak.retentionTime,
    peak.area,
    peak.height,
    peak.percentArea
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
}

// Helper function to convert chromatography data to CSV
function convertChromatographyToCSV(data: any[]): string {
  if (!data || data.length === 0) return "No chromatography data available";
  
  const headers = ["Time (min)", "Signal", "Peak ID", "Peak Area", "Height", "% Area"];
  const rows = data.map(point => [
    point.time,
    point.signal,
    point.peakId || "",
    point.peakArea || "",
    point.height || "",
    point.percentArea || ""
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
}
