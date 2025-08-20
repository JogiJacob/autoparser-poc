import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/hooks/use-websocket';
import { useToast } from '@/hooks/use-toast';
import { FileUpload } from '@/components/file-upload';
import { ProcessingStatus } from '@/components/processing-status';
import { MetadataPanel } from '@/components/metadata-panel';
import { DataVisualization } from '@/components/data-visualization';
import { DataTable } from '@/components/data-table';
import { ExportSection } from '@/components/export-section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FlaskConical, Microscope, Activity, Settings } from 'lucide-react';
import { type InstrumentData, type ChromatographyData, type Peak, type ProcessingStep, type InstrumentMetadata } from '@shared/schema';

export default function Home() {
  const { toast } = useToast();
  const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<string | null>(null);
  const [processingCount, setProcessingCount] = useState(0);

  // WebSocket connection for real-time updates
  const { isConnected, lastMessage, connectionStatus } = useWebSocket({
    onMessage: (message) => {
      console.log('WebSocket message received:', message);
      
      switch (message.type) {
        case 'connection':
          // Silent connection acknowledgment, don't show toast for this
          break;
          
        case 'processing_update':
          const { instrumentDataId, status, progress, message: updateMessage } = message.data;
          
          setOverallProgress(progress);
          setCurrentStep(updateMessage);
          
          if (status === 'completed') {
            toast({
              title: "Processing Complete",
              description: "File has been successfully processed and data extracted.",
              duration: 5000,
            });
            setProcessingCount(prev => Math.max(0, prev - 1));
            // Refetch data
            refetchInstrumentData();
          } else if (status === 'error') {
            toast({
              title: "Processing Error",
              description: updateMessage || "An error occurred during file processing.",
              variant: "destructive",
              duration: 8000,
            });
            setProcessingCount(prev => Math.max(0, prev - 1));
          }
          
          // Update processing steps
          setProcessingSteps(prev => {
            const stepNames = [
              'File validation',
              'Parsing instrument metadata', 
              'Chromatography data extraction',
              'Data visualization'
            ];
            
            return stepNames.map((name, index) => {
              const stepProgress = Math.max(0, Math.min(100, (progress - (index * 25)) * 4));
              let stepStatus: ProcessingStep['status'] = 'pending';
              
              if (progress > (index + 1) * 25) {
                stepStatus = 'completed';
              } else if (progress > index * 25) {
                stepStatus = 'processing';
              }
              
              if (status === 'error' && progress <= (index + 1) * 25) {
                stepStatus = 'error';
              }
              
              return {
                id: `step-${index}`,
                name,
                status: stepStatus,
                description: getStepDescription(name, stepStatus),
                progress: stepStatus === 'processing' ? stepProgress : undefined
              };
            });
          });
          break;
          
        case 'data_update':
          toast({
            title: "Data Updated",
            description: "New data is available for visualization.",
            duration: 3000,
          });
          refetchInstrumentData();
          break;
          
        case 'error':
          toast({
            title: "Processing Error",
            description: message.data.error,
            variant: "destructive",
            duration: 8000,
          });
          setProcessingCount(prev => Math.max(0, prev - 1));
          break;
      }
    },
    onConnect: () => {
      // Only show connection toast if we were previously disconnected
      if (connectionStatus === 'disconnected' || connectionStatus === 'error') {
        toast({
          title: "Connected",
          description: "Real-time updates are now active.",
          duration: 2000,
        });
      }
    },
    onDisconnect: () => {
      // Only show disconnect toast if we were previously connected
      if (connectionStatus === 'connected') {
        toast({
          title: "Connection Lost",
          description: "Attempting to reconnect...",
          variant: "destructive",
          duration: 3000,
        });
      }
    },
    reconnectAttempts: 3,
    reconnectDelay: 2000,
  });

  // Fetch instrument data
  const { data: instrumentData = [], refetch: refetchInstrumentData, isLoading: isLoadingInstrumentData } = useQuery<InstrumentData[]>({
    queryKey: ['/api/instrument-data'],
    refetchInterval: 5000, // Refetch every 5 seconds for updates
  });

  // Fetch chromatography data for selected instrument
  const { data: chromatographyData = [], isLoading: isLoadingChromatography } = useQuery<ChromatographyData[]>({
    queryKey: ['/api/instrument-data', selectedInstrumentId, 'chromatography'],
    enabled: !!selectedInstrumentId,
  });

  // Get the selected instrument's metadata and peaks
  const selectedInstrument = instrumentData.find((item) => item.id === selectedInstrumentId);
  const metadata = selectedInstrument?.metadata as InstrumentMetadata | null;
  const peaks = selectedInstrument?.peaks as Peak[] || [];

  const getStepDescription = (stepName: string, status: ProcessingStep['status']) => {
    const descriptions: Record<string, Record<string, string>> = {
      'File validation': {
        pending: 'Waiting to validate file',
        processing: 'Checking file structure and format',
        completed: 'File structure verified successfully',
        error: 'File validation failed'
      },
      'Parsing instrument metadata': {
        pending: 'Waiting to parse metadata',
        processing: 'Extracting run parameters and sample information',
        completed: 'Metadata extracted successfully',
        error: 'Failed to extract metadata'
      },
      'Chromatography data extraction': {
        pending: 'Waiting to extract data',
        processing: 'Processing chromatography data points',
        completed: 'Data extraction completed',
        error: 'Data extraction failed'
      },
      'Data visualization': {
        pending: 'Waiting for visualization',
        processing: 'Preparing charts and tables',
        completed: 'Visualization ready',
        error: 'Visualization failed'
      }
    };
    
    return descriptions[stepName]?.[status] || 'Processing step';
  };

  const handleFileUploaded = (result: any) => {
    toast({
      title: "File Uploaded",
      description: `${result.filename} has been uploaded and processing has started.`,
      duration: 4000,
    });
    
    setSelectedInstrumentId(result.id);
    setProcessingCount(prev => prev + 1);
    
    // Initialize processing steps
    setProcessingSteps([
      { id: 'step-0', name: 'File validation', status: 'processing', description: 'Checking file structure and format' },
      { id: 'step-1', name: 'Parsing instrument metadata', status: 'pending', description: 'Waiting to parse metadata' },
      { id: 'step-2', name: 'Chromatography data extraction', status: 'pending', description: 'Waiting to extract data' },
      { id: 'step-3', name: 'Data visualization', status: 'pending', description: 'Waiting for visualization' }
    ]);
    
    // Refetch data to get the new instrument
    refetchInstrumentData();
  };

  const handleUploadStart = (file: File) => {
    toast({
      title: "Upload Started",
      description: `Starting upload of ${file.name}`,
      duration: 2000,
    });
  };

  const handleUploadError = (error: string) => {
    toast({
      title: "Upload Failed",
      description: error,
      variant: "destructive",
      duration: 6000,
    });
  };

  const handleExport = async (format: string, type: string) => {
    if (!selectedInstrumentId) {
      toast({
        title: "No Data Selected",
        description: "Please select an instrument data file first.",
        variant: "destructive",
        duration: 4000,
      });
      return;
    }

    try {
      const response = await fetch(`/api/instrument-data/${selectedInstrumentId}/export?format=${format}&type=${type}`);
      
      if (!response.ok) {
        throw new Error('Export failed');
      }

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${selectedInstrument?.filename}_${type}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || `export.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      }

      toast({
        title: "Export Successful",
        description: "Data has been exported successfully.",
        duration: 3000,
      });

    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
        duration: 4000,
      });
    }
  };

  const getProcessingStatus = () => {
    if (processingCount > 0) {
      return { text: `Processing ${processingCount} file${processingCount > 1 ? 's' : ''}`, color: 'text-lab-blue' };
    } else if (connectionStatus === 'connected') {
      return { text: 'Ready', color: 'text-science-green' };
    } else if (connectionStatus === 'connecting') {
      return { text: 'Connecting...', color: 'text-lab-amber' };
    } else {
      return { text: 'Offline', color: 'text-gray-500' };
    }
  };

  const processingStatus = getProcessingStatus();

  return (
    <div className="min-h-screen bg-clean-bg">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <FlaskConical className="w-8 h-8 text-lab-blue" />
                <h1 className="text-xl font-semibold text-dark-slate font-inter">HPLC/LC Data Analyzer</h1>
              </div>
              <div className="hidden md:flex items-center space-x-1 text-sm text-gray-500">
                <Microscope className="w-4 h-4" />
                <span>Laboratory Data Processing Platform</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 px-3 py-1 bg-science-green/10 rounded-full">
                <div className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'connected' 
                    ? 'bg-science-green animate-pulse' 
                    : connectionStatus === 'connecting'
                    ? 'bg-lab-amber animate-pulse'
                    : 'bg-gray-400'
                }`}></div>
                <span className={`text-sm font-medium ${processingStatus.color}`}>
                  {processingStatus.text}
                </span>
              </div>
              <Button variant="ghost" size="sm">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* File Upload and Processing Status */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FileUpload
            onFileUploaded={handleFileUploaded}
            onUploadStart={handleUploadStart}
            onUploadError={handleUploadError}
          />
          
          <ProcessingStatus
            steps={processingSteps}
            overallProgress={overallProgress}
            currentStep={currentStep}
          />
        </section>

        {/* Instrument Data Selector */}
        {instrumentData.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-dark-slate mb-4 flex items-center">
              <Activity className="w-5 h-5 text-analysis-purple mr-2" />
              Available Data Files
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {instrumentData.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    selectedInstrumentId === item.id
                      ? 'border-lab-blue/50 bg-lab-blue/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedInstrumentId(item.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-dark-slate truncate">{item.filename}</h3>
                    <Badge
                      variant={
                        item.processingStatus === 'completed'
                          ? 'default'
                          : item.processingStatus === 'processing'
                          ? 'secondary'
                          : item.processingStatus === 'error'
                          ? 'destructive'
                          : 'outline'
                      }
                      className={
                        item.processingStatus === 'completed'
                          ? 'bg-science-green hover:bg-science-green/80'
                          : item.processingStatus === 'processing'
                          ? 'bg-lab-blue hover:bg-lab-blue/80 text-white'
                          : ''
                      }
                    >
                      {item.processingStatus}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-500">
                    {item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString() : 'Unknown date'}
                  </p>
                  {item.metadata && (
                    <p className="text-xs text-gray-400 mt-1">
                      {String((item.metadata as InstrumentMetadata)?.instrumentType || 'Unknown instrument')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Metadata Panel */}
        <MetadataPanel
          metadata={metadata}
          isLoading={selectedInstrumentId ? isLoadingInstrumentData : false}
        />

        {/* Data Visualization */}
        <DataVisualization
          chromatographyData={chromatographyData}
          peaks={peaks}
          isLoading={isLoadingChromatography}
        />

        {/* Data Table */}
        <DataTable
          chromatographyData={chromatographyData}
          peaks={peaks}
          isLoading={isLoadingChromatography}
          onExport={handleExport}
        />

        {/* Export Section */}
        <ExportSection
          selectedInstrumentId={selectedInstrumentId}
          instrumentData={selectedInstrument || null}
          onExport={handleExport}
        />
      </main>
    </div>
  );
}
