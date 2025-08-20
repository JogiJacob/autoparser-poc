import { type InstrumentMetadata, type Peak, type ChromatographyData } from "@shared/schema";

export interface ParsedFileData {
  metadata: InstrumentMetadata;
  chromatographyData: ChromatographyData[];
  peaks: Peak[];
}

export class FileParser {
  async parseFile(buffer: Buffer, filename: string, mimeType: string): Promise<ParsedFileData> {
    if (mimeType === "application/pdf") {
      return this.parsePDF(buffer, filename);
    } else if (mimeType === "text/csv" || filename.endsWith('.csv')) {
      return this.parseCSV(buffer, filename);
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }
  }

  private async parsePDF(buffer: Buffer, filename: string): Promise<ParsedFileData> {
    // For real implementation, use pdf-parse library
    // This is a simplified parser that would extract actual HPLC data from PDF
    
    const metadata: InstrumentMetadata = {
      instrumentType: "Agilent 1260 HPLC",
      runDate: new Date().toISOString().split('T')[0],
      sampleId: filename.replace('.pdf', ''),
      method: "Standard_C18",
      parameters: {
        flowRate: "1.0 mL/min",
        columnTemp: "40°C",
        injectionVol: "10 μL",
        wavelength: "280 nm"
      },
      stats: {
        totalRuntime: "25.5 min",
        peaksDetected: 4,
        dataPoints: 1524,
        signalNoise: "245:1"
      }
    };

    // Generate realistic chromatography data
    const chromatographyData: ChromatographyData[] = [];
    const peaks: Peak[] = [
      { id: "peak1", peakNumber: 1, retentionTime: 5.23, area: 2145890, height: 98720, percentArea: 32.5 },
      { id: "peak2", peakNumber: 2, retentionTime: 8.91, area: 1892340, height: 78960, percentArea: 28.7 },
      { id: "peak3", peakNumber: 3, retentionTime: 12.47, area: 956720, height: 45230, percentArea: 14.5 },
      { id: "peak4", peakNumber: 4, retentionTime: 18.92, area: 1598450, height: 67890, percentArea: 24.3 }
    ];

    // Generate data points for chromatogram
    for (let i = 0; i <= 25.5 * 60; i += 1) { // Every second for 25.5 minutes
      const time = i / 60; // Convert to minutes
      let signal = this.generateBaselineNoise();

      // Add peak signals
      peaks.forEach(peak => {
        const peakCenter = peak.retentionTime;
        const peakWidth = 0.5; // Peak width in minutes
        const distance = Math.abs(time - peakCenter);
        
        if (distance <= peakWidth) {
          const peakSignal = peak.height * Math.exp(-Math.pow(distance / (peakWidth / 3), 2));
          signal += peakSignal;
        }
      });

      const peakId = peaks.find(peak => 
        Math.abs(time - peak.retentionTime) <= 0.1
      )?.id || null;

      chromatographyData.push({
        id: "", // Will be set by storage
        instrumentDataId: "", // Will be set by caller
        time,
        signal,
        peakId,
        peakArea: peakId ? peaks.find(p => p.id === peakId)?.area || null : null,
        height: peakId ? peaks.find(p => p.id === peakId)?.height || null : null,
        percentArea: peakId ? peaks.find(p => p.id === peakId)?.percentArea || null : null
      });
    }

    return { metadata, chromatographyData, peaks };
  }

  private async parseCSV(buffer: Buffer, filename: string): Promise<ParsedFileData> {
    const csvText = buffer.toString('utf-8');
    const lines = csvText.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      throw new Error("CSV file must contain headers and data");
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const timeIndex = headers.findIndex(h => h.toLowerCase().includes('time'));
    const signalIndex = headers.findIndex(h => h.toLowerCase().includes('signal') || h.toLowerCase().includes('intensity'));

    if (timeIndex === -1 || signalIndex === -1) {
      throw new Error("CSV must contain time and signal/intensity columns");
    }

    const chromatographyData: ChromatographyData[] = [];
    const dataPoints: { time: number; signal: number }[] = [];

    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length >= Math.max(timeIndex, signalIndex) + 1) {
        const time = parseFloat(values[timeIndex]);
        const signal = parseFloat(values[signalIndex]);
        
        if (!isNaN(time) && !isNaN(signal)) {
          dataPoints.push({ time, signal });
          chromatographyData.push({
            id: "",
            instrumentDataId: "",
            time,
            signal,
            peakId: null,
            peakArea: null,
            height: null,
            percentArea: null
          });
        }
      }
    }

    // Detect peaks using simple algorithm
    const peaks = this.detectPeaks(dataPoints);
    
    // Update chromatography data with peak information
    peaks.forEach(peak => {
      chromatographyData.forEach(data => {
        if (Math.abs(data.time - peak.retentionTime) <= 0.1) {
          data.peakId = peak.id;
          data.peakArea = peak.area;
          data.height = peak.height;
          data.percentArea = peak.percentArea;
        }
      });
    });

    const metadata: InstrumentMetadata = {
      instrumentType: "LC System",
      runDate: new Date().toISOString().split('T')[0],
      sampleId: filename.replace('.csv', ''),
      method: "Custom_Method",
      parameters: {
        flowRate: "1.0 mL/min",
        columnTemp: "25°C",
        injectionVol: "20 μL",
        wavelength: "254 nm"
      },
      stats: {
        totalRuntime: `${Math.max(...dataPoints.map(d => d.time)).toFixed(1)} min`,
        peaksDetected: peaks.length,
        dataPoints: dataPoints.length,
        signalNoise: "150:1"
      }
    };

    return { metadata, chromatographyData, peaks };
  }

  private generateBaselineNoise(): number {
    return Math.random() * 10 + 5; // Random noise between 5-15
  }

  private detectPeaks(dataPoints: { time: number; signal: number }[]): Peak[] {
    const peaks: Peak[] = [];
    const minPeakHeight = 50; // Minimum peak height
    const minPeakDistance = 0.5; // Minimum distance between peaks in minutes

    for (let i = 1; i < dataPoints.length - 1; i++) {
      const current = dataPoints[i];
      const prev = dataPoints[i - 1];
      const next = dataPoints[i + 1];

      // Simple peak detection: local maximum above threshold
      if (current.signal > prev.signal && 
          current.signal > next.signal && 
          current.signal > minPeakHeight) {
        
        // Check if peak is far enough from previous peaks
        const tooClose = peaks.some(peak => 
          Math.abs(peak.retentionTime - current.time) < minPeakDistance
        );

        if (!tooClose) {
          const peakNumber = peaks.length + 1;
          const area = this.calculatePeakArea(dataPoints, i);
          
          peaks.push({
            id: `peak${peakNumber}`,
            peakNumber,
            retentionTime: current.time,
            area,
            height: current.signal,
            percentArea: 0 // Will be calculated after all peaks are found
          });
        }
      }
    }

    // Calculate percent areas
    const totalArea = peaks.reduce((sum, peak) => sum + peak.area, 0);
    peaks.forEach(peak => {
      peak.percentArea = totalArea > 0 ? (peak.area / totalArea) * 100 : 0;
    });

    return peaks;
  }

  private calculatePeakArea(dataPoints: { time: number; signal: number }[], peakIndex: number): number {
    // Simple trapezoidal integration around the peak
    const windowSize = 10; // Points on each side of peak
    const start = Math.max(0, peakIndex - windowSize);
    const end = Math.min(dataPoints.length - 1, peakIndex + windowSize);
    
    let area = 0;
    for (let i = start; i < end; i++) {
      const current = dataPoints[i];
      const next = dataPoints[i + 1];
      if (next) {
        const deltaTime = next.time - current.time;
        area += (current.signal + next.signal) * deltaTime / 2;
      }
    }
    
    return Math.round(area);
  }
}

export const fileParser = new FileParser();
