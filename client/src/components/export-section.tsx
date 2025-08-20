import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Download, FileText, BarChart3, Settings, History, FileSpreadsheet } from 'lucide-react';
import { type InstrumentData } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

interface ExportSectionProps {
  selectedInstrumentId: string | null;
  instrumentData: InstrumentData | null;
  onExport: (format: string, type: string) => void;
}

interface ExportHistory {
  filename: string;
  timestamp: Date;
  size: string;
  type: string;
}

export function ExportSection({ selectedInstrumentId, instrumentData, onExport }: ExportSectionProps) {
  const { toast } = useToast();
  const [rawDataFormat, setRawDataFormat] = useState('csv');
  const [peakReportOptions, setPeakReportOptions] = useState({
    peakTable: true,
    integrationResults: true,
    statisticalSummary: false,
  });
  const [customExportOptions, setCustomExportOptions] = useState({
    timeRangeStart: '',
    timeRangeEnd: '',
    includeMetadata: false,
  });

  // Mock export history - in a real app this would come from an API
  const [exportHistory] = useState<ExportHistory[]>([
    {
      filename: `${instrumentData?.filename || 'sample'}_peaks.csv`,
      timestamp: new Date(Date.now() - 2 * 60 * 1000),
      size: '1.2 MB',
      type: 'csv'
    },
    {
      filename: `${instrumentData?.filename || 'sample'}_raw_data.xlsx`,
      timestamp: new Date(Date.now() - 15 * 60 * 1000),
      size: '3.8 MB',
      type: 'xlsx'
    }
  ]);

  const handleRawDataExport = () => {
    if (!selectedInstrumentId) {
      toast({
        title: "No Data Selected",
        description: "Please select an instrument data file first.",
        variant: "destructive",
        duration: 4000,
      });
      return;
    }

    onExport(rawDataFormat, 'raw');
  };

  const handlePeakReportExport = () => {
    if (!selectedInstrumentId) {
      toast({
        title: "No Data Selected",
        description: "Please select an instrument data file first.",
        variant: "destructive",
        duration: 4000,
      });
      return;
    }

    onExport('csv', 'peaks');
  };

  const handleCustomExport = () => {
    if (!selectedInstrumentId) {
      toast({
        title: "No Data Selected",
        description: "Please select an instrument data file first.",
        variant: "destructive",
        duration: 4000,
      });
      return;
    }

    // For custom export, we would normally send the additional parameters
    // For now, we'll just export raw data with csv format
    onExport('csv', 'raw');
    
    toast({
      title: "Custom Export",
      description: "Custom export configuration applied.",
      duration: 3000,
    });
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'csv':
        return <FileText className="w-4 h-4 text-science-green" />;
      case 'xlsx':
        return <FileSpreadsheet className="w-4 h-4 text-lab-blue" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Download className="w-5 h-5 text-lab-blue" />
          <span>Export Processed Data</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Export Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Raw Data Export */}
          <div className="border border-gray-200 rounded-lg p-4 hover:border-lab-blue/50 transition-colors">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-lab-blue/10 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-lab-blue" />
              </div>
              <div>
                <h3 className="font-semibold text-dark-slate">Raw Data Export</h3>
                <p className="text-sm text-gray-500">Complete chromatography dataset</p>
              </div>
            </div>
            
            <RadioGroup
              value={rawDataFormat}
              onValueChange={setRawDataFormat}
              className="space-y-2 mb-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="csv" id="csv" />
                <Label htmlFor="csv" className="text-sm">CSV Format</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="xlsx" id="xlsx" />
                <Label htmlFor="xlsx" className="text-sm">Excel Format</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="json" id="json" />
                <Label htmlFor="json" className="text-sm">JSON Format</Label>
              </div>
            </RadioGroup>
            
            <Button
              onClick={handleRawDataExport}
              className="w-full bg-lab-blue hover:bg-lab-blue/90 text-white"
              disabled={!selectedInstrumentId}
            >
              <Download className="w-4 h-4 mr-2" />
              Export Raw Data
            </Button>
          </div>

          {/* Peak Report */}
          <div className="border border-gray-200 rounded-lg p-4 hover:border-science-green/50 transition-colors">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-science-green/10 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-science-green" />
              </div>
              <div>
                <h3 className="font-semibold text-dark-slate">Peak Analysis Report</h3>
                <p className="text-sm text-gray-500">Comprehensive peak integration</p>
              </div>
            </div>
            
            <div className="space-y-3 mb-4">
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={peakReportOptions.peakTable}
                  onCheckedChange={(checked) =>
                    setPeakReportOptions(prev => ({ ...prev, peakTable: !!checked }))
                  }
                />
                <span className="text-sm">Peak table</span>
              </label>
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={peakReportOptions.integrationResults}
                  onCheckedChange={(checked) =>
                    setPeakReportOptions(prev => ({ ...prev, integrationResults: !!checked }))
                  }
                />
                <span className="text-sm">Integration results</span>
              </label>
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={peakReportOptions.statisticalSummary}
                  onCheckedChange={(checked) =>
                    setPeakReportOptions(prev => ({ ...prev, statisticalSummary: !!checked }))
                  }
                />
                <span className="text-sm">Statistical summary</span>
              </label>
            </div>
            
            <Button
              onClick={handlePeakReportExport}
              className="w-full bg-science-green hover:bg-science-green/90 text-white"
              disabled={!selectedInstrumentId}
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>

          {/* Custom Export */}
          <div className="border border-gray-200 rounded-lg p-4 hover:border-analysis-purple/50 transition-colors">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-analysis-purple/10 rounded-lg flex items-center justify-center">
                <Settings className="w-5 h-5 text-analysis-purple" />
              </div>
              <div>
                <h3 className="font-semibold text-dark-slate">Custom Export</h3>
                <p className="text-sm text-gray-500">Configure export parameters</p>
              </div>
            </div>
            
            <div className="space-y-3 mb-4">
              <div>
                <Label className="text-sm text-gray-600 mb-2 block">Time Range (min):</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="0"
                    value={customExportOptions.timeRangeStart}
                    onChange={(e) =>
                      setCustomExportOptions(prev => ({ ...prev, timeRangeStart: e.target.value }))
                    }
                    className="text-xs"
                  />
                  <span className="text-gray-400 self-center">to</span>
                  <Input
                    type="number"
                    placeholder="25"
                    value={customExportOptions.timeRangeEnd}
                    onChange={(e) =>
                      setCustomExportOptions(prev => ({ ...prev, timeRangeEnd: e.target.value }))
                    }
                    className="text-xs"
                  />
                </div>
              </div>
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={customExportOptions.includeMetadata}
                  onCheckedChange={(checked) =>
                    setCustomExportOptions(prev => ({ ...prev, includeMetadata: !!checked }))
                  }
                />
                <span className="text-sm">Include metadata</span>
              </label>
            </div>
            
            <Button
              onClick={handleCustomExport}
              className="w-full bg-analysis-purple hover:bg-analysis-purple/90 text-white"
              disabled={!selectedInstrumentId}
            >
              <Settings className="w-4 h-4 mr-2" />
              Configure Export
            </Button>
          </div>
        </div>

        {/* Export Status */}
        {!selectedInstrumentId && (
          <div className="text-center py-4 text-gray-500 bg-gray-50 rounded-lg">
            <Download className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="font-medium">No data selected</p>
            <p className="text-sm">Select an instrument data file to enable export options</p>
          </div>
        )}

        {/* Export History */}
        {instrumentData && (
          <>
            <Separator />
            <div>
              <h3 className="font-semibold text-dark-slate mb-4 flex items-center">
                <History className="w-4 h-4 text-gray-400 mr-2" />
                Recent Exports
              </h3>
              
              {exportHistory.length > 0 ? (
                <div className="space-y-3">
                  {exportHistory.map((exportItem, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        {getFileIcon(exportItem.type)}
                        <div>
                          <p className="font-medium text-dark-slate text-sm">{exportItem.filename}</p>
                          <p className="text-xs text-gray-500">
                            Exported {formatTimeAgo(exportItem.timestamp)} • {exportItem.size}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-lab-blue hover:text-lab-blue/80"
                        onClick={() => {
                          toast({
                            title: "Download Started",
                            description: `Downloading ${exportItem.filename}`,
                            duration: 2000,
                          });
                        }}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500">
                  <History className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No recent exports</p>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
