
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimationAssets } from '../services/geminiService';
import { Frame } from '../types';
import BananaLoader from './BananaLoader';
import { InfoIcon, XCircleIcon, SettingsIcon, ArrowLeftIcon, DownloadIcon, ShareIcon, RefreshCwIcon } from './icons';

declare var gifshot: any;

interface AnimationPlayerProps {
  assets: AnimationAssets;
  onRegenerate: () => void;
  onBack: () => void;
}

const AnimationPlayer: React.FC<AnimationPlayerProps> = ({ assets, onRegenerate, onBack }) => {
  const [frames, setFrames] = useState<HTMLImageElement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [speed, setSpeed] = useState(assets.frameDuration || 120);
  const [viewMode, setViewMode] = useState<'animation' | 'info'>('animation');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const [spriteSheetUrl, setSpriteSheetUrl] = useState<string>('');

  useEffect(() => {
    if (!assets.imageData.data) return;
    setIsLoading(true);
    const img = new Image();
    img.onload = () => {
      setSpriteSheetUrl(img.src);
      const fw = Math.floor(img.width / 3);
      const fh = Math.floor(img.height / 3);
      const crop = 8;
      const framePromises = Array.from({ length: 9 }).map((_, i) => {
        return new Promise<HTMLImageElement>((resolve) => {
          const c = document.createElement('canvas');
          c.width = fw - crop * 2;
          c.height = fh - crop * 2;
          const ctx = c.getContext('2d');
          ctx?.drawImage(img, (i % 3) * fw + crop, Math.floor(i / 3) * fh + crop, fw - crop * 2, fh - crop * 2, 0, 0, c.width, c.height);
          const fi = new Image();
          fi.onload = () => resolve(fi);
          fi.src = c.toDataURL();
        });
      });
      Promise.all(framePromises).then(setFrames).finally(() => setIsLoading(false));
    };
    img.src = `data:${assets.imageData.mimeType};base64,${assets.imageData.data}`;
  }, [assets]);

  useEffect(() => {
    if (frames.length === 0 || viewMode !== 'animation' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 1024;
    canvas.height = 1024;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const frameIndex = Math.floor((timestamp - startTimeRef.current) / speed) % frames.length;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(frames[frameIndex], 0, 0, canvas.width, canvas.height);
      animationFrameId.current = requestAnimationFrame(animate);
    };
    animationFrameId.current = requestAnimationFrame(animate);
    return () => { if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current); };
  }, [frames, speed, viewMode]);

  const handleExport = () => {
    setIsExporting(true);
    gifshot.createGIF({
      images: frames.map(f => f.src),
      interval: speed / 1000,
      gifWidth: 512,
      gifHeight: 512,
    }, (obj: any) => {
      setIsExporting(false);
      if (!obj.error) {
        const a = document.createElement('a');
        a.href = obj.image;
        a.download = 'bananimation.gif';
        a.click();
      }
    });
  };

  return (
    <div className="flex flex-col items-center w-full max-w-xl animate-in zoom-in-95 duration-500">
      {/* Playback Container */}
      <div className="relative w-full aspect-square bg-neutral-900 rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center p-12 bg-white">
            <BananaLoader className="w-48 h-48" />
            <p className="mt-4 font-bold text-gray-400 animate-pulse">Slicing Frames...</p>
          </div>
        ) : (
          <>
            <div className="absolute top-6 right-6 z-20 flex gap-3">
              <button 
                onClick={() => setShowControls(!showControls)}
                className={`p-3 rounded-full shadow-lg backdrop-blur-md transition-all ${showControls ? 'bg-indigo-600 text-white' : 'bg-white/90 text-gray-900'}`}
              >
                <SettingsIcon className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setViewMode(viewMode === 'animation' ? 'info' : 'animation')}
                className="p-3 rounded-full bg-white/90 text-gray-900 shadow-lg backdrop-blur-md"
              >
                {viewMode === 'animation' ? <InfoIcon className="w-5 h-5" /> : <XCircleIcon className="w-5 h-5" />}
              </button>
            </div>

            {viewMode === 'animation' ? (
              <canvas ref={canvasRef} className="w-full h-full object-contain" />
            ) : (
              <div className="h-full flex flex-col bg-white">
                <img src={spriteSheetUrl} className="flex-1 object-contain p-4" alt="Sheet" />
                <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Original Sprite Sheet</p>
                  <p className="text-sm text-gray-600 mt-2">Generated in a single pass by Gemini</p>
                </div>
              </div>
            )}

            {showControls && (
              <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md p-6 border-t border-gray-100 animate-in slide-in-from-bottom duration-300">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-900">Animation Speed</span>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{speed}ms</span>
                  </div>
                  <input 
                    type="range" min="50" max="1000" step="10" 
                    value={speed} onChange={e => setSpeed(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Action Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mt-8">
        <button onClick={onBack} className="py-4 bg-white text-gray-700 font-bold rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 flex items-center justify-center gap-2">
          <ArrowLeftIcon className="w-4 h-4" /> Edit
        </button>
        <button onClick={onRegenerate} className="py-4 bg-white text-indigo-600 font-bold rounded-2xl shadow-sm border border-indigo-50 hover:bg-indigo-50 flex items-center justify-center gap-2">
          <RefreshCwIcon className="w-4 h-4" /> Redo
        </button>
        <button 
          onClick={handleExport} 
          disabled={isExporting}
          className="py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <DownloadIcon className="w-4 h-4" /> {isExporting ? '...' : 'GIF'}
        </button>
        <button 
          onClick={async () => {
             const blob = await fetch(spriteSheetUrl).then(r => r.blob());
             if (navigator.share) navigator.share({ files: [new File([blob], 'sheet.png', { type: 'image/png' })] });
          }}
          className="py-4 bg-neutral-900 text-white font-bold rounded-2xl shadow-lg hover:bg-black flex items-center justify-center gap-2"
        >
          <ShareIcon className="w-4 h-4" /> Share
        </button>
      </div>
    </div>
  );
};

export default AnimationPlayer;
