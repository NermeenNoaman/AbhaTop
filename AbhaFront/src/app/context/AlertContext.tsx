import React, { createContext, useContext, useState, ReactNode } from 'react';
import { 
  AlertDialog, 
  AlertDialogContent, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogAction, 
  AlertDialogCancel 
} from '../components/ui/alert-dialog';
import { useLanguage } from './LanguageContext';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';

interface AlertOptions {
  titleAr?: string;
  titleEn?: string;
  messageAr: string;
  messageEn: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmTextAr?: string;
  confirmTextEn?: string;
  cancelTextAr?: string;
  cancelTextEn?: string;
  showCancel?: boolean;
}

interface AlertContextType {
  showAlert: (options: AlertOptions) => void;
  hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isRTL } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<AlertOptions | null>(null);

  const showAlert = (newOptions: AlertOptions) => {
    setOptions(newOptions);
    setIsOpen(true);
  };

  const hideAlert = () => {
    setIsOpen(false);
    // Delay clearing options to allow exit animation
    setTimeout(() => setOptions(null), 200);
  };

  const handleConfirm = () => {
    if (options?.onConfirm) options.onConfirm();
    hideAlert();
  };

  const handleCancel = () => {
    if (options?.onCancel) options.onCancel();
    hideAlert();
  };

  const getIcon = () => {
    switch (options?.type) {
      case 'success': return <CheckCircle2 className="w-12 h-12 text-green-500" />;
      case 'error': return <XCircle className="w-12 h-12 text-red-500" />;
      case 'warning': return <AlertCircle className="w-12 h-12 text-amber-500" />;
      default: return <Info className="w-12 h-12 text-[var(--heritage-gold)]" />;
    }
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent className="rounded-3xl border-2 border-[var(--heritage-gold)] bg-white/95 backdrop-blur-md shadow-2xl max-w-sm mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
          <AlertDialogHeader className="flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-gray-50 rounded-full">
              {getIcon()}
            </div>
            <AlertDialogTitle className="text-2xl font-black text-[var(--nature-green)] font-serif">
              {isRTL ? (options?.titleAr || 'تنبيه') : (options?.titleEn || 'Alert')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600 font-medium text-lg leading-relaxed">
              {isRTL ? options?.messageAr : options?.messageEn}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-3 mt-6 sm:justify-center">
            {options?.showCancel && (
              <AlertDialogCancel 
                onClick={handleCancel}
                className="flex-1 py-6 rounded-2xl font-bold border-2 border-gray-100 hover:bg-gray-50 text-gray-500 transition-all"
              >
                {isRTL ? (options?.cancelTextAr || 'إلغاء') : (options?.cancelTextEn || 'Cancel')}
              </AlertDialogCancel>
            )}
            <AlertDialogAction 
              onClick={handleConfirm}
              className="flex-1 py-6 rounded-2xl font-black bg-[var(--nature-green)] hover:bg-[#1a4d2e] text-white transition-all shadow-lg hover:shadow-[var(--nature-green)]/20 hover:scale-105"
            >
              {isRTL ? (options?.confirmTextAr || 'موافق') : (options?.confirmTextEn || 'Confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};
