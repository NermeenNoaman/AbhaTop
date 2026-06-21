import React from 'react';
import { RouterProvider } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { router } from './routes';
import { LanguageProvider } from './context/LanguageContext';
import { ChatProvider } from './context/ChatContext';
import { AlertProvider } from './context/AlertContext';
import { CartProvider } from './context/CartContext';

export default function App() {
  return (
    <LanguageProvider>
      <HelmetProvider>
        <AlertProvider>
          <CartProvider>
            <ChatProvider>
              <React.Suspense fallback={<div className="flex h-screen w-full items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#d4af37]"></div></div>}>
                <RouterProvider router={router} />
              </React.Suspense>
            </ChatProvider>
          </CartProvider>
        </AlertProvider>
      </HelmetProvider>
    </LanguageProvider>
  );
}
