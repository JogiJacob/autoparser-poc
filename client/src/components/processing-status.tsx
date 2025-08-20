import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, AlertCircle, Loader2, Settings } from 'lucide-react';
import { type ProcessingStep } from '@shared/schema';

interface ProcessingStatusProps {
  steps: ProcessingStep[];
  overallProgress: number;
  currentStep?: string;
}

export function ProcessingStatus({ steps, overallProgress, currentStep }: ProcessingStatusProps) {
  const getStepIcon = (status: ProcessingStep['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-science-green" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-lab-blue animate-spin" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-destructive" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStepBorderColor = (status: ProcessingStep['status']) => {
    switch (status) {
      case 'completed':
        return 'border-science-green/20 bg-science-green/5';
      case 'processing':
        return 'border-lab-blue/20 bg-lab-blue/5';
      case 'error':
        return 'border-destructive/20 bg-destructive/5';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const getStepTextColor = (status: ProcessingStep['status']) => {
    switch (status) {
      case 'completed':
        return 'text-science-green';
      case 'processing':
        return 'text-lab-blue';
      case 'error':
        return 'text-destructive';
      default:
        return 'text-gray-500';
    }
  };

  const completedSteps = steps.filter(step => step.status === 'completed').length;
  const totalSteps = steps.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Settings className="w-5 h-5 text-analysis-purple" />
          <span>Processing Status</span>
        </CardTitle>
        
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Overall Progress</span>
            <span className="font-medium">{Math.round(overallProgress)}%</span>
          </div>
          <Progress value={overallProgress} className="h-2" />
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{completedSteps} of {totalSteps} steps completed</span>
            {currentStep && (
              <span className="text-lab-blue font-medium">Current: {currentStep}</span>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`
              flex items-center space-x-3 p-3 rounded-lg border transition-all duration-300
              ${getStepBorderColor(step.status)}
            `}
          >
            <div className="flex-shrink-0">
              {getStepIcon(step.status)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className={`font-medium ${getStepTextColor(step.status)}`}>
                  {step.name}
                </p>
                
                {step.status === 'processing' && step.progress !== undefined && (
                  <Badge variant="outline" className="text-xs">
                    {Math.round(step.progress)}%
                  </Badge>
                )}
              </div>
              
              <p className="text-sm text-gray-600 mt-1">
                {step.description}
              </p>
              
              {step.status === 'processing' && step.progress !== undefined && (
                <Progress value={step.progress} className="h-1 mt-2" />
              )}
            </div>
            
            <div className="flex-shrink-0 text-xs text-gray-400 font-mono">
              {index + 1}
            </div>
          </div>
        ))}
        
        {steps.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p>No processing jobs yet</p>
            <p className="text-xs">Upload a file to start processing</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
