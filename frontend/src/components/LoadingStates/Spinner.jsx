import { Loader2 } from 'lucide-react';

const Spinner = ({ size = 'md', className = '', fullScreen = false }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const spinner = (
    <Loader2 className={`animate-spin text-primary-600 ${sizes[size]} ${className}`} />
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="text-center">
          {spinner}
          <p className="mt-4 text-gray-600 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return spinner;
};

export const PageSpinner = ({ message = 'Carregando...' }) => {
  return (
    <div className="flex flex-col items-center justify-center h-96">
      <Spinner size="lg" />
      <p className="mt-4 text-gray-600 font-medium">{message}</p>
    </div>
  );
};

export const ButtonSpinner = () => {
  return (
    <Loader2 className="animate-spin w-4 h-4" />
  );
};

export const InlineSpinner = () => {
  return (
    <Spinner size="sm" className="inline-block" />
  );
};

export default Spinner;


