
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AppState } from './types';
import { generateAnimationAssets, AnimationAssets } from './services/geminiService';
import { buildCreativeInstruction, promptSuggestions, loadingPhrases } from './prompts';
import CameraView, { CameraViewHandles } from './components/CameraView';
import AnimationPlayer from './components/AnimationPlayer';
import LoadingOverlay from './components/LoadingOverlay';
import { UploadIcon, SwitchCameraIcon, XCircleIcon, CameraIcon, SparklesIcon } from './components/icons';
import BanamimatorButton from './components/BanamimatorButton';

const resizeImage = (dataUrl: string, targetSize: number): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context failed'));
      canvas.width = targetSize;
      canvas.height = targetSize;
      const { width, height } = img;
      let sx = 0, sy = 0, sw = width, sh = height;
      if (width > height) {
        sw = height;
        sx = (width - height) / 2;
      } else {
        sh = width;
        sy = (height - width) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetSize, targetSize);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = dataUrl;
  });
};

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.Capturing);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [animationAssets, setAnimationAssets] = useState<AnimationAssets | null>(null);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [storyPrompt, setStoryPrompt] = useState<string>('');
  const [isPromptFocused, setIsPromptFocused] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraViewRef = useRef<CameraViewHandles>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const loadingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices().then(devices => {
      setHasMultipleCameras(devices.filter(d => d.kind === 'videoinput').length > 1);
    });
  }, []);

  const startLoadingSequence = () => {
    let index = 0;
    setLoadingMessage(loadingPhrases[0]);
    loadingIntervalRef.current = window.setInterval(() => {
      index = (index + 1) % loadingPhrases.length;
      setLoadingMessage(loadingPhrases[index]);
    }, 2500);
  };

  const stopLoadingSequence = () => {
    if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current);
      loadingIntervalRef.current = null;
    }
  };

  const handleCreateAnimation = useCallback(async () => {
    const finalPrompt = storyPrompt.trim();
    if (!originalImage && !finalPrompt) return;

    setAppState(AppState.Processing);
    startLoadingSequence();
    setError(null);
    
    try {
      let base64 = null;
      let mime = null;

      if (originalImage) {
        const resized = await resizeImage(originalImage, 1024);
        const match = resized.match(/^data:(image\/\w+);base64,(.*)$/);
        if (match) {
          mime = match[1];
          base64 = match[2];
        }
      }
      
      const creativeInstruction = buildCreativeInstruction(finalPrompt, originalImage, 9);
      const prompt = `
        TASK: GENERATE ANIMATION SPRITE SHEET (3x3 grid).
        ${creativeInstruction}
      `;

      const asset = await generateAnimationAssets(base64, mime, prompt, () => {});
      if (!asset) throw new Error("Generation failed");

      setAnimationAssets(asset);
      setAppState(AppState.Animating);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setAppState(AppState.Capturing);
    } finally {
      stopLoadingSequence();
    }
  }, [storyPrompt, originalImage]);

  const handleSurpriseMe = () => {
    const random = promptSuggestions[Math.floor(Math.random() * promptSuggestions.length)];
    setStoryPrompt(random.prompt);
  };

  const renderContent = () => {
    switch (appState) {
      case AppState.Capturing:
        return (
          <div className="flex flex-col items-center w-full max-w-lg mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Suggestions Header */}
            <div className="w-full space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Inspiration</span>
                <button 
                  onClick={handleSurpriseMe}
                  className="text-xs font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 transition-colors"
                >
                  <SparklesIcon className="w-3 h-3" />
                  Surprise Me
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 px-1">
                {promptSuggestions.map((s) => (
                  <button
                    key={s.emoji}
                    onClick={() => setStoryPrompt(s.prompt)}
                    className={`flex-shrink-0 flex flex-col items-center gap-1 p-3 rounded-2xl transition-all duration-200 border-2 ${
                      storyPrompt === s.prompt 
                      ? 'bg-indigo-50 border-indigo-200 scale-105' 
                      : 'bg-white border-transparent hover:border-gray-100 shadow-sm'
                    }`}
                  >
                    <span className="text-2xl">{s.emoji}</span>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{s.emoji === '🤖' ? 'Dance' : s.emoji === '💫' ? 'Spin' : 'Style'}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Input */}
            <div className="w-full relative group">
              <textarea
                ref={textareaRef}
                placeholder="What should happen?"
                className={`w-full bg-white text-gray-900 border-2 rounded-2xl px-5 py-4 text-lg shadow-sm transition-all duration-300 resize-none min-h-[100px] focus:min-h-[140px] ${
                  isPromptFocused ? 'border-indigo-400 ring-4 ring-indigo-50 shadow-lg' : 'border-gray-100'
                }`}
                value={storyPrompt}
                onChange={e => setStoryPrompt(e.target.value)}
                onFocus={() => setIsPromptFocused(true)}
                onBlur={() => setIsPromptFocused(false)}
              />
              {storyPrompt && (
                <button 
                  onClick={() => setStoryPrompt('')}
                  className="absolute top-4 right-4 text-gray-300 hover:text-gray-500 transition-colors"
                >
                  <XCircleIcon className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="w-full bg-red-50 text-red-700 px-4 py-3 rounded-xl border border-red-100 flex items-center gap-3 animate-shake">
                <XCircleIcon className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm font-medium">{error}</span>
              </div>
            )}

            {/* Viewfinder Area */}
            <div className="relative w-full aspect-square bg-white rounded-3xl overflow-hidden shadow-2xl border-8 border-white group">
              {originalImage ? (
                <>
                  <img src={originalImage} alt="Preview" className="w-full h-full object-cover rounded-2xl" />
                  <button
                    onClick={() => setOriginalImage(null)}
                    className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-2 rounded-full text-gray-900 shadow-lg hover:bg-white transition-all scale-100 active:scale-90"
                  >
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                </>
              ) : isCameraOpen ? (
                <>
                  <CameraView ref={cameraViewRef} onCapture={setOriginalImage} onError={setError} />
                  <button
                    onClick={() => setIsCameraOpen(false)}
                    className="absolute top-4 left-4 bg-white/90 p-2 rounded-full text-gray-900 shadow-lg"
                  >
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                  {hasMultipleCameras && (
                    <button
                      onClick={() => cameraViewRef.current?.flipCamera()}
                      className="absolute top-4 right-4 bg-white/90 p-2 rounded-full text-gray-900 shadow-lg"
                    >
                      <SwitchCameraIcon className="w-6 h-6" />
                    </button>
                  )}
                </>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6 bg-gradient-to-b from-gray-50 to-white">
                  <div className="p-6 bg-indigo-50 rounded-full">
                    <CameraIcon className="w-12 h-12 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-gray-800">Start with a Photo</h3>
                    <p className="text-gray-500 text-sm mt-1">Capture something to bring it to life</p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <button
                      onClick={() => setIsCameraOpen(true)}
                      className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-indigo-100 shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                    >
                      <CameraIcon className="w-5 h-5" />
                      Take Photo
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-4 bg-gray-100 text-gray-700 rounded-2xl font-bold hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                    >
                      <UploadIcon className="w-5 h-5" />
                      Upload
                    </button>
                  </div>
                </div>
              )}

              {/* Action Button */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
                <BanamimatorButton
                  onClick={isCameraOpen ? () => cameraViewRef.current?.capture() : handleCreateAnimation}
                  disabled={!isCameraOpen && !originalImage && !storyPrompt.trim()}
                  aria-label={isCameraOpen ? 'Capture' : 'Bananimate'}
                />
              </div>
            </div>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) {
                  const r = new FileReader();
                  r.onload = () => setOriginalImage(r.result as string);
                  r.readAsDataURL(file);
                }
              }}
              className="hidden"
              accept="image/*"
            />
          </div>
        );
      case AppState.Processing:
        return <LoadingOverlay message={loadingMessage} />;
      case AppState.Animating:
        return animationAssets ? (
          <AnimationPlayer 
            assets={animationAssets} 
            onRegenerate={handleCreateAnimation} 
            onBack={() => {
              setAppState(AppState.Capturing);
              setAnimationAssets(null);
            }} 
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-gray-900 flex flex-col p-4">
      <header className="py-6 flex items-center justify-center gap-2">
        <span className="text-2xl">🍌</span>
        <h1 className="text-2xl font-black tracking-tighter text-gray-900">BANANIMATE</h1>
      </header>
      <main className="flex-1 flex items-center justify-center max-w-4xl mx-auto w-full">
        {renderContent()}
      </main>
      <footer className="py-6 text-center text-gray-400 text-[10px] font-bold uppercase tracking-widest">
        Powered by Gemini 2.5 &bull; Built for Creativity
      </footer>
    </div>
  );
};

export default App;
