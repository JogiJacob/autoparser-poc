import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowUpDown, Search, Download, ChevronLeft, ChevronRight, TableIcon } from 'lucide-react';
import { type ChromatographyData, type Peak } from '@shared/schema';

interface DataTableProps {
  chromatographyData: ChromatographyData[];
  peaks: Peak[];
  isLoading?: boolean;
  onExport?: (format: string, type: string) => void;
}

type SortField = 'time' | 'signal' | 'peakArea' | 'height' | 'percentArea';
type SortDirection = 'asc' | 'desc';
type ViewType = 'all' | 'peaks' | 'integration';

export function DataTable({ chromatographyData, peaks, isLoading = false, onExport }: DataTableProps) {
  const [viewType, setViewType] = useState<ViewType>('all');
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('time');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Filter and sort data
  const filteredData = useMemo(() => {
    let data = chromatographyData;

    // Filter by view type
    if (viewType === 'peaks') {
      data = data.filter(point => point.peakId);
    } else if (viewType === 'integration') {
      data = data.filter(point => point.peakArea !== null);
    }

    // Filter by search term
    if (searchTerm) {
      data = data.filter(point => 
        point.time.toString().includes(searchTerm) ||
        point.signal.toString().includes(searchTerm) ||
        (point.peakId && point.peakId.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Sort data
    data.sort((a, b) => {
      let aVal: number;
      let bVal: number;

      switch (sortField) {
        case 'time':
          aVal = a.time;
          bVal = b.time;
          break;
        case 'signal':
          aVal = a.signal;
          bVal = b.signal;
          break;
        case 'peakArea':
          aVal = a.peakArea || 0;
          bVal = b.peakArea || 0;
          break;
        case 'height':
          aVal = a.height || 0;
          bVal = b.height || 0;
          break;
        case 'percentArea':
          aVal = a.percentArea || 0;
          bVal = b.percentArea || 0;
          break;
        default:
          aVal = a.time;
          bVal = b.time;
      }

      if (sortDirection === 'asc') {
        return aVal - bVal;
      } else {
        return bVal - aVal;
      }
    });

    return data;
  }, [chromatographyData, viewType, searchTerm, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleExport = () => {
    onExport?.(viewType === 'peaks' ? 'csv' : 'csv', viewType === 'peaks' ? 'peaks' : 'raw');
  };

  const getPeakBadgeColor = (peakId: string | null) => {
    if (!peakId) return '';
    
    const peak = peaks.find(p => p.id === peakId);
    if (!peak) return '';

    const colors = [
      'bg-science-green/10 text-science-green',
      'bg-lab-blue/10 text-lab-blue',
      'bg-analysis-purple/10 text-analysis-purple',
      'bg-lab-amber/10 text-lab-amber',
      'bg-red-100 text-red-700',
      'bg-purple-100 text-purple-700',
    ];
    
    return colors[(peak.peakNumber - 1) % colors.length];
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-4 w-4 opacity-50" />;
    }
    return (
      <ArrowUpDown 
        className={`ml-1 h-4 w-4 transition-transform ${
          sortDirection === 'desc' ? 'rotate-180' : ''
        }`}
      />
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TableIcon className="w-5 h-5 text-lab-blue" />
            <span>Chromatography Data Table</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 bg-gray-100 rounded animate-pulse"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <TableIcon className="w-5 h-5 text-lab-blue" />
            <span>Chromatography Data Table</span>
          </CardTitle>
          <div className="flex items-center space-x-3">
            <Select value={viewType} onValueChange={(value: ViewType) => setViewType(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Data Points</SelectItem>
                <SelectItem value="peaks">Peak Table Only</SelectItem>
                <SelectItem value="integration">Integration Results</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={handleExport}
              className="bg-lab-blue hover:bg-lab-blue/90"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Table Controls */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Show:</label>
              <Select 
                value={rowsPerPage.toString()} 
                onValueChange={(value) => {
                  setRowsPerPage(parseInt(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                  <SelectItem value={filteredData.length.toString()}>All</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-gray-500">
              Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} entries
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search data..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 pl-10"
              />
            </div>
          </div>
        </div>
        
        {/* Data Table */}
        <div className="data-table-scroll overflow-x-auto border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort('time')}
                    className="h-auto p-0 font-semibold text-dark-slate hover:text-lab-blue"
                  >
                    Time (min)
                    {getSortIcon('time')}
                  </Button>
                </TableHead>
                <TableHead className="font-semibold">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort('signal')}
                    className="h-auto p-0 font-semibold text-dark-slate hover:text-lab-blue"
                  >
                    Signal (mAU)
                    {getSortIcon('signal')}
                  </Button>
                </TableHead>
                <TableHead className="font-semibold">Peak ID</TableHead>
                <TableHead className="font-semibold">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort('peakArea')}
                    className="h-auto p-0 font-semibold text-dark-slate hover:text-lab-blue"
                  >
                    Peak Area
                    {getSortIcon('peakArea')}
                  </Button>
                </TableHead>
                <TableHead className="font-semibold">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort('height')}
                    className="h-auto p-0 font-semibold text-dark-slate hover:text-lab-blue"
                  >
                    Height
                    {getSortIcon('height')}
                  </Button>
                </TableHead>
                <TableHead className="font-semibold">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort('percentArea')}
                    className="h-auto p-0 font-semibold text-dark-slate hover:text-lab-blue"
                  >
                    % Area
                    {getSortIcon('percentArea')}
                  </Button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((point, index) => {
                const peak = point.peakId ? peaks.find(p => p.id === point.peakId) : null;
                
                return (
                  <TableRow key={`${point.time}-${index}`} className="hover:bg-gray-50">
                    <TableCell className="font-medium font-mono">
                      {point.time.toFixed(2)}
                    </TableCell>
                    <TableCell className="font-mono">
                      {point.signal.toFixed(1)}
                    </TableCell>
                    <TableCell>
                      {point.peakId && peak ? (
                        <Badge
                          variant="outline"
                          className={getPeakBadgeColor(point.peakId)}
                        >
                          Peak {peak.peakNumber}
                        </Badge>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono">
                      {point.peakArea ? point.peakArea.toLocaleString() : '—'}
                    </TableCell>
                    <TableCell className="font-mono">
                      {point.height ? Math.round(point.height).toLocaleString() : '—'}
                    </TableCell>
                    <TableCell>
                      {point.percentArea ? (
                        <span className={`font-medium ${
                          peak ? (peak.peakNumber <= 2 ? 'text-science-green' : 
                                peak.peakNumber <= 4 ? 'text-lab-blue' : 'text-analysis-purple') 
                               : 'text-gray-600'
                        }`}>
                          {point.percentArea.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        
        {/* Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
            <span className="font-medium">{Math.min(endIndex, filteredData.length)}</span> of{' '}
            <span className="font-medium">{filteredData.length}</span> results
          </div>
          <nav className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            
            <div className="flex items-center space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    className={currentPage === pageNum ? "bg-lab-blue hover:bg-lab-blue/90" : ""}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              
              {totalPages > 5 && currentPage < totalPages - 2 && (
                <>
                  <span className="px-2 text-gray-400">...</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(totalPages)}
                  >
                    {totalPages}
                  </Button>
                </>
              )}
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </nav>
        </div>
      </CardContent>
    </Card>
  );
}
