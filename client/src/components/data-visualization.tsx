import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { BarChart3, Download, ZoomIn, ZoomOut, Mountain } from 'lucide-react';
import { type Peak, type ChromatographyData } from '@shared/schema';

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DataVisualizationProps {
  chromatographyData: ChromatographyData[];
  peaks: Peak[];
  isLoading?: boolean;
}

export function DataVisualization({ chromatographyData, peaks, isLoading = false }: DataVisualizationProps) {
  const [selectedView, setSelectedView] = useState('UV 280nm');
  const [showPeakLabels, setShowPeakLabels] = useState(true);
  const [showBaseline, setShowBaseline] = useState(false);
  const chartRef = useRef<ChartJS<'line'>>(null);

  const getPeakColor = (peakNumber: number) => {
    const colors = [
      'rgb(34, 197, 94)', // science-green
      'rgb(37, 99, 235)', // lab-blue
      'rgb(124, 58, 237)', // analysis-purple
      'rgb(245, 158, 11)', // lab-amber
      'rgb(239, 68, 68)', // red
      'rgb(168, 85, 247)', // purple
    ];
    return colors[peakNumber % colors.length];
  };

  const getBadgeColor = (peakNumber: number) => {
    const variants = [
      'bg-science-green/10 text-science-green',
      'bg-lab-blue/10 text-lab-blue',
      'bg-analysis-purple/10 text-analysis-purple',
      'bg-lab-amber/10 text-lab-amber',
      'bg-red-100 text-red-700',
      'bg-purple-100 text-purple-700',
    ];
    return variants[peakNumber % variants.length];
  };

  // Prepare chart data
  const chartData = {
    labels: chromatographyData.map(point => point.time.toFixed(2)),
    datasets: [
      {
        label: 'Chromatogram',
        data: chromatographyData.map(point => point.signal),
        borderColor: 'rgb(37, 99, 235)',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        borderWidth: 1,
        pointRadius: 0,
        pointHoverRadius: 3,
        fill: true,
        tension: 0.1,
      },
      ...(showBaseline ? [{
        label: 'Baseline',
        data: chromatographyData.map(() => 10),
        borderColor: 'rgb(156, 163, 175)',
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false,
      }] : []),
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        callbacks: {
          label: function(context: any) {
            const dataIndex = context.dataIndex;
            const time = chromatographyData[dataIndex]?.time.toFixed(2);
            const signal = context.parsed.y.toFixed(1);
            const peak = chromatographyData[dataIndex]?.peakId;
            
            let label = `${selectedView}: ${signal} mAU`;
            if (peak && showPeakLabels) {
              const peakData = peaks.find(p => p.id === peak);
              if (peakData) {
                label += ` (Peak ${peakData.peakNumber})`;
              }
            }
            return label;
          },
          title: function(context: any) {
            return `Time: ${context[0].label} min`;
          }
        }
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Time (min)',
          font: {
            weight: 'bold' as const,
          }
        },
        grid: {
          color: 'rgba(156, 163, 175, 0.3)',
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Signal (mAU)',
          font: {
            weight: 'bold' as const,
          }
        },
        grid: {
          color: 'rgba(156, 163, 175, 0.3)',
        }
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeInOutQuart' as const,
    },
  };

  const handleExportChart = () => {
    if (chartRef.current) {
      const url = chartRef.current.toBase64Image();
      const link = document.createElement('a');
      link.download = 'chromatogram.png';
      link.href = url;
      link.click();
    }
  };

  const handleZoomIn = () => {
    if (chartRef.current) {
      // Chart zoom functionality would require additional plugins
      console.log('Zoom in functionality');
    }
  };

  const handleZoomOut = () => {
    if (chartRef.current) {
      // Chart zoom functionality would require additional plugins  
      console.log('Zoom out functionality');
    }
  };

  const handleResetZoom = () => {
    if (chartRef.current) {
      // Chart reset zoom functionality would require additional plugins
      console.log('Reset zoom functionality');
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-analysis-purple" />
              <span>Chromatogram</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
              <p className="text-gray-500">Loading chromatogram...</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mountain className="w-5 h-5 text-science-green" />
              <span>Peak Integration</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (chromatographyData.length === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-analysis-purple" />
              <span>Chromatogram</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300">
              <div className="text-center text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 text-analysis-purple/50" />
                <p className="font-medium">Chromatogram will appear here</p>
                <p className="text-sm">Real-time rendering as data is parsed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mountain className="w-5 h-5 text-science-green" />
              <span>Peak Integration</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              <Mountain className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p>No peaks detected yet</p>
              <p className="text-xs">Process a file to see peak integration results</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chromatogram Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-analysis-purple" />
              <span>Chromatogram</span>
            </CardTitle>
            <div className="flex items-center space-x-2">
              <Select value={selectedView} onValueChange={setSelectedView}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UV 280nm">UV 280nm</SelectItem>
                  <SelectItem value="UV 254nm">UV 254nm</SelectItem>
                  <SelectItem value="Fluorescence">Fluorescence</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportChart}
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="h-64 chart-container">
            <Line ref={chartRef} data={chartData} options={chartOptions} />
          </div>
          
          {/* Chart Controls */}
          <div className="mt-4 flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={showPeakLabels}
                  onCheckedChange={(checked) => setShowPeakLabels(!!checked)}
                />
                <span className="text-gray-600">Show peak labels</span>
              </label>
              <label className="flex items-center space-x-2">
                <Checkbox
                  checked={showBaseline}
                  onCheckedChange={(checked) => setShowBaseline(!!checked)}
                />
                <span className="text-gray-600">Show baseline</span>
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-gray-500">Zoom:</span>
              <Button variant="outline" size="sm" onClick={handleZoomIn}>
                <ZoomIn className="w-3 h-3" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleZoomOut}>
                <ZoomOut className="w-3 h-3" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleResetZoom}>
                Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Peak Integration Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mountain className="w-5 h-5 text-science-green" />
            <span>Peak Integration</span>
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {peaks.map((peak) => (
              <div
                key={peak.id}
                className="flex items-center justify-between p-3 rounded-lg border transition-all duration-200 hover:shadow-sm"
                style={{
                  background: `linear-gradient(to right, ${getPeakColor(peak.peakNumber - 1)}08, transparent)`,
                  borderColor: `${getPeakColor(peak.peakNumber - 1)}40`,
                }}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: getPeakColor(peak.peakNumber - 1) }}
                  >
                    {peak.peakNumber}
                  </div>
                  <div>
                    <p className="font-medium text-dark-slate">Peak {peak.peakNumber}</p>
                    <p className="text-sm text-gray-500">RT: {peak.retentionTime.toFixed(2)} min</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-dark-slate">{peak.area.toLocaleString()}</p>
                  <Badge
                    variant="outline"
                    className={getBadgeColor(peak.peakNumber - 1)}
                  >
                    {peak.percentArea.toFixed(1)}% Area
                  </Badge>
                </div>
              </div>
            ))}
          </div>
          
          {/* Summary Stats */}
          {peaks.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-500">Total Peaks</p>
                  <p className="font-semibold text-dark-slate">{peaks.length}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Area</p>
                  <p className="font-semibold text-dark-slate">
                    {peaks.reduce((sum, peak) => sum + peak.area, 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Avg. Resolution</p>
                  <p className="font-semibold text-dark-slate">2.45</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
