import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileProcessor, type FileValidationResult } from '@/lib/file-processing';
import { Upload, FileText, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FileUploadProps {
  onFileUploaded: (result: any) => void;
  onUploadStart: (file: File) => void;
  onUploadError: (error: string) => void;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  result?: any;
  error?: string;
  validation?: FileValidationResult;
}

export function FileUpload({ onFileUploaded, onUploadStart, onUploadError }: FileUploadProps) {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      const validation = FileProcessor.validateFile(file);
      
      if (!validation.isValid) {
        onUploadError(validation.errors.join(', '));
        continue;
      }

      const uploadingFile: UploadingFile = {
        file,
        progress: 0,
        status: 'uploading',
        validation
      };

      setUploadingFiles(prev => [...prev, uploadingFile]);
      onUploadStart(file);

      try {
        const result = await FileProcessor.uploadFile(file, (progress) => {
          setUploadingFiles(prev => prev.map(f => 
            f.file === file ? { ...f, progress } : f
          ));
        });

        setUploadingFiles(prev => prev.map(f => 
          f.file === file ? { ...f, status: 'completed', result } : f
        ));

        onFileUploaded(result);

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Upload failed';
        
        setUploadingFiles(prev => prev.map(f => 
          f.file === file ? { ...f, status: 'error', error: errorMessage } : f
        ));

        onUploadError(errorMessage);
      }
    }
  }, [onFileUploaded, onUploadStart, onUploadError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.csv']
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    multiple: true
  });

  const removeFile = (fileToRemove: File) => {
    setUploadingFiles(prev => prev.filter(f => f.file !== fileToRemove));
  };

  const retryUpload = async (uploadingFile: UploadingFile) => {
    setUploadingFiles(prev => prev.map(f => 
      f.file === uploadingFile.file ? { ...f, status: 'uploading', progress: 0, error: undefined } : f
    ));

    try {
      const result = await FileProcessor.uploadFile(uploadingFile.file, (progress) => {
        setUploadingFiles(prev => prev.map(f => 
          f.file === uploadingFile.file ? { ...f, progress } : f
        ));
      });

      setUploadingFiles(prev => prev.map(f => 
        f.file === uploadingFile.file ? { ...f, status: 'completed', result } : f
      ));

      onFileUploaded(result);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      
      setUploadingFiles(prev => prev.map(f => 
        f.file === uploadingFile.file ? { ...f, status: 'error', error: errorMessage } : f
      ));

      onUploadError(errorMessage);
    }
  };

  return (
    <Card className="border-2 border-dashed border-gray-300 hover:border-lab-blue/50 transition-colors">
      <CardContent className="p-6">
        <div
          {...getRootProps()}
          className={`
            cursor-pointer p-8 text-center rounded-lg transition-colors
            ${isDragActive ? 'bg-lab-blue/5 border-lab-blue' : 'hover:bg-gray-50'}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="space-y-4">
            <div className="w-16 h-16 bg-lab-blue/10 rounded-full flex items-center justify-center mx-auto">
              <Upload className="w-8 h-8 text-lab-blue" />
            </div>
            
            <div>
              <p className="text-lg font-medium text-dark-slate">
                {isDragActive ? 'Drop files here' : 'Drop files here or click to upload'}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Supports PDF and CSV files from HPLC/LC instruments
              </p>
            </div>
            
            <div className="flex justify-center space-x-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                PDF
              </span>
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                CSV
              </span>
              <span className="text-gray-300">|</span>
              <span>Max 50MB per file</span>
            </div>
          </div>
        </div>

        {/* Upload Progress */}
        {uploadingFiles.length > 0 && (
          <div className="mt-6 space-y-3">
            <h3 className="font-medium text-dark-slate">Upload Progress</h3>
            {uploadingFiles.map((uploadingFile) => (
              <div key={uploadingFile.file.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="font-medium text-dark-slate truncate">
                      {uploadingFile.file.name}
                    </span>
                    <span className="text-gray-500 flex-shrink-0">
                      ({FileProcessor.formatFileSize(uploadingFile.file.size)})
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {uploadingFile.status === 'uploading' && (
                      <span className="text-lab-blue font-medium">
                        {Math.round(uploadingFile.progress)}%
                      </span>
                    )}
                    
                    {uploadingFile.status === 'completed' && (
                      <CheckCircle className="w-4 h-4 text-science-green" />
                    )}
                    
                    {uploadingFile.status === 'error' && (
                      <div className="flex items-center space-x-1">
                        <AlertCircle className="w-4 h-4 text-destructive" />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => retryUpload(uploadingFile)}
                          className="h-6 px-2 text-xs"
                        >
                          Retry
                        </Button>
                      </div>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(uploadingFile.file)}
                      className="h-6 w-6 p-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                
                {uploadingFile.status === 'uploading' && (
                  <Progress value={uploadingFile.progress} className="h-2" />
                )}
                
                {uploadingFile.status === 'error' && uploadingFile.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {uploadingFile.error}
                    </AlertDescription>
                  </Alert>
                )}
                
                {uploadingFile.validation?.warnings && uploadingFile.validation.warnings.length > 0 && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {uploadingFile.validation.warnings.join(', ')}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
