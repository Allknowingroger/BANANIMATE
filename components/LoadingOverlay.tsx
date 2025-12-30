
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import BananaLoader from './BananaLoader';

interface LoadingOverlayProps {
  message?: string;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ message = "Working on it..." }) => {
  return (
    <div className="fixed inset-0 bg-white/90 backdrop-blur-xl flex items-center justify-center z-50 animate-in fade-in duration-300">
      <div className="flex flex-col items-center space-y-8 p-12">
        <div className="relative">
          <div className="absolute inset-0 bg-indigo-200 blur-3xl rounded-full opacity-30 animate-pulse"></div>
          <BananaLoader className="w-64 h-64 relative z-10" />
        </div>
        <div className="text-center space-y-2">
          <p className="text-2xl font-black text-gray-900 tracking-tight transition-all duration-500">
            {message}
          </p>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-[0.2em]">
            Bananimate is thinking
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingOverlay;
