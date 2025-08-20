export interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export class FileProcessor {
  static validateFile(file: File): FileValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check file size (50MB limit)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      errors.push(`File size (${this.formatFileSize(file.size)}) exceeds 50MB limit`);
    }

    // Check file type
    const allowedTypes = ['application/pdf', 'text/csv', 'application/vnd.ms-excel'];
    const allowedExtensions = ['.pdf', '.csv'];
    
    const hasValidType = allowedTypes.includes(file.type);
    const hasValidExtension = allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    
    if (!hasValidType && !hasValidExtension) {
      errors.push('Only PDF and CSV files are supported');
    }

    // Check filename
    if (file.name.length > 255) {
      errors.push('Filename is too long (maximum 255 characters)');
    }

    if (!/^[a-zA-Z0-9._-]+$/.test(file.name)) {
      warnings.push('Filename contains special characters that may cause issues');
    }

    // Additional checks for specific file types
    if (file.type === 'application/pdf' && file.size < 1024) {
      warnings.push('PDF file seems very small, please verify it contains valid data');
    }

    if (file.name.toLowerCase().endsWith('.csv') && file.size < 100) {
      warnings.push('CSV file seems very small, please verify it contains valid data');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  static formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  static getFileIcon(file: File): string {
    if (file.type === 'application/pdf') {
      return 'fas fa-file-pdf';
    } else if (file.type === 'text/csv' || file.name.toLowerCase().endsWith('.csv')) {
      return 'fas fa-file-csv';
    } else {
      return 'fas fa-file';
    }
  }

  static async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<any> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = (event.loaded / event.total) * 100;
          onProgress?.(progress);
        }
      });

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (error) {
            reject(new Error('Invalid response format'));
          }
        } else {
          try {
            const error = JSON.parse(xhr.responseText);
            reject(new Error(error.error || `Upload failed with status ${xhr.status}`));
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error during file upload'));
      };

      xhr.ontimeout = () => {
        reject(new Error('File upload timed out'));
      };

      xhr.timeout = 300000; // 5 minute timeout
      xhr.open('POST', '/api/upload');
      xhr.send(formData);
    });
  }

  static createFilePreview(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      if (file.type === 'application/pdf') {
        // For PDF files, we can't easily create a preview without additional libraries
        resolve(null);
        return;
      }

      if (file.type === 'text/csv' || file.name.toLowerCase().endsWith('.csv')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target?.result as string;
          const lines = text.split('\n').slice(0, 5); // First 5 lines
          resolve(lines.join('\n'));
        };
        reader.onerror = () => resolve(null);
        reader.readAsText(file);
        return;
      }

      resolve(null);
    });
  }

  static detectInstrumentType(filename: string): string {
    const name = filename.toLowerCase();
    
    if (name.includes('agilent') || name.includes('1260') || name.includes('1290')) {
      return 'Agilent HPLC';
    } else if (name.includes('waters') || name.includes('acquity')) {
      return 'Waters UPLC';
    } else if (name.includes('shimadzu') || name.includes('nexera')) {
      return 'Shimadzu LC';
    } else if (name.includes('thermo') || name.includes('vanquish')) {
      return 'Thermo Fisher LC';
    } else if (name.includes('hplc')) {
      return 'HPLC System';
    } else if (name.includes('lc') || name.includes('uplc')) {
      return 'LC System';
    } else {
      return 'Unknown Instrument';
    }
  }
}
