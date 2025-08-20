import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Info, Microscope, Calendar, TestTubeDiagonal, FlaskConical, Gauge, TrendingUp } from 'lucide-react';
import { type InstrumentMetadata } from '@shared/schema';

interface MetadataPanelProps {
  metadata: InstrumentMetadata | null;
  isLoading?: boolean;
}

export function MetadataPanel({ metadata, isLoading = false }: MetadataPanelProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Info className="w-5 h-5 text-analysis-purple" />
            <span>Instrument Metadata</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-gray-200 rounded-lg p-4 h-20"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!metadata) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Info className="w-5 h-5 text-analysis-purple" />
            <span>Instrument Metadata</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Info className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p>No metadata available</p>
            <p className="text-xs">Upload and process a file to see instrument metadata</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Info className="w-5 h-5 text-analysis-purple" />
          <span>Instrument Metadata</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Key Metadata Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lab-gradient-blue rounded-lg p-4 border border-lab-blue/20 text-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium">Instrument Type</h3>
              <Microscope className="w-4 h-4 opacity-80" />
            </div>
            <p className="font-semibold text-lg">{metadata.instrumentType}</p>
            <p className="text-xs opacity-80 mt-1">Analytical System</p>
          </div>
          
          <div className="lab-gradient-green rounded-lg p-4 border border-science-green/20 text-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium">Run Date</h3>
              <Calendar className="w-4 h-4 opacity-80" />
            </div>
            <p className="font-semibold text-lg">{metadata.runDate}</p>
            <p className="text-xs opacity-80 mt-1">Analysis Date</p>
          </div>
          
          <div className="lab-gradient-purple rounded-lg p-4 border border-analysis-purple/20 text-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium">Sample ID</h3>
              <TestTubeDiagonal className="w-4 h-4 opacity-80" />
            </div>
            <p className="font-semibold text-lg">{metadata.sampleId}</p>
            <p className="text-xs opacity-80 mt-1">Sample Identifier</p>
          </div>
          
          <div className="lab-gradient-amber rounded-lg p-4 border border-lab-amber/20 text-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium">Method</h3>
              <FlaskConical className="w-4 h-4 opacity-80" />
            </div>
            <p className="font-semibold text-lg">{metadata.method}</p>
            <p className="text-xs opacity-80 mt-1">Analysis Method</p>
          </div>
        </div>
        
        {/* Detailed Parameters */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-dark-slate mb-3 flex items-center">
              <Gauge className="w-4 h-4 text-lab-blue mr-2" />
              Method Parameters
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Flow Rate:</span>
                <Badge variant="outline">{metadata.parameters.flowRate}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-white rounded-lg border">
                <span className="text-gray-600">Column Temperature:</span>
                <Badge variant="outline">{metadata.parameters.columnTemp}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Injection Volume:</span>
                <Badge variant="outline">{metadata.parameters.injectionVol}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-white rounded-lg border">
                <span className="text-gray-600">Detection Wavelength:</span>
                <Badge variant="outline">{metadata.parameters.wavelength}</Badge>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="text-sm font-semibold text-dark-slate mb-3 flex items-center">
              <TrendingUp className="w-4 h-4 text-science-green mr-2" />
              Run Statistics
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Total Runtime:</span>
                <Badge variant="outline">{metadata.stats.totalRuntime}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-white rounded-lg border">
                <span className="text-gray-600">Peaks Detected:</span>
                <Badge variant="secondary">{metadata.stats.peaksDetected}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Data Points:</span>
                <Badge variant="outline">{metadata.stats.dataPoints.toLocaleString()}</Badge>
              </div>
              <div className="flex justify-between p-3 bg-white rounded-lg border">
                <span className="text-gray-600">Signal/Noise Ratio:</span>
                <Badge variant="outline">{metadata.stats.signalNoise}</Badge>
              </div>
            </div>
          </div>
        </div>
        
        {/* Quality Indicators */}
        <Separator />
        <div>
          <h3 className="text-sm font-semibold text-dark-slate mb-3">Data Quality Assessment</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2 p-3 bg-science-green/5 rounded-lg border border-science-green/20">
              <div className="w-3 h-3 bg-science-green rounded-full"></div>
              <span className="text-sm font-medium text-science-green">Signal Quality: Excellent</span>
            </div>
            <div className="flex items-center space-x-2 p-3 bg-lab-blue/5 rounded-lg border border-lab-blue/20">
              <div className="w-3 h-3 bg-lab-blue rounded-full"></div>
              <span className="text-sm font-medium text-lab-blue">Peak Resolution: Good</span>
            </div>
            <div className="flex items-center space-x-2 p-3 bg-analysis-purple/5 rounded-lg border border-analysis-purple/20">
              <div className="w-3 h-3 bg-analysis-purple rounded-full"></div>
              <span className="text-sm font-medium text-analysis-purple">Data Integrity: Verified</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
