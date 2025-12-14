import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Camera, X, RefreshCw, Upload, Sparkles } from 'lucide-react';

interface CameraLoggerProps {
  onCapture: (imageSrc: string) => void;
  onCancel: () => void;
}

export const CameraLogger: React.FC<CameraLoggerProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Unable to access camera. Please check permissions.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageSrc = canvas.toDataURL('image/jpeg', 0.8);
        stopCamera();
        onCapture(imageSrc);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        onCapture(result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-bg">
        <div className="bg-pink-100 p-6 rounded-full mb-4 text-primary">
          <Camera size={48} />
        </div>
        <p className="text-gray-600 mb-6 font-medium">{error}</p>
        <div className="flex gap-4">
           <label className="bg-white hover:bg-gray-50 text-primary-dark font-bold px-6 py-3 rounded-2xl cursor-pointer flex items-center gap-2 shadow-lg shadow-pink-100">
              <Upload size={20} />
              <span>Upload Instead</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
           </label>
           <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 px-6 py-3 font-medium">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-gray-900 flex flex-col">
      <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center rounded-b-3xl">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          className="w-full h-full object-cover opacity-90"
        />
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Overlay Guides */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-72 h-72 border-2 border-white/50 rounded-3xl relative">
             <div className="absolute -top-3 -right-3 bg-primary text-white p-2 rounded-full animate-bounce">
                <Sparkles size={20} fill="currentColor" />
             </div>
          </div>
        </div>

        <button 
          onClick={onCancel}
          className="absolute top-8 right-6 p-3 bg-white/20 rounded-full text-white backdrop-blur-md hover:bg-white/30 transition-all"
        >
          <X size={24} />
        </button>
      </div>

      <div className="h-40 bg-white flex items-center justify-around pb-6 px-6 pt-4 rounded-t-3xl -mt-6 relative z-10">
        <label className="p-4 text-gray-400 flex flex-col items-center gap-1 cursor-pointer hover:text-primary transition-colors">
          <Upload size={24} />
          <span className="text-xs font-bold">Upload</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </label>

        <button 
          onClick={capturePhoto}
          className="w-20 h-20 rounded-full border-4 border-pink-100 flex items-center justify-center bg-primary hover:bg-primary-dark shadow-xl shadow-pink-200 transition-all transform active:scale-95"
        >
          <Camera size={32} className="text-white" />
        </button>

        <button 
          onClick={() => { stopCamera(); startCamera(); }}
          className="p-4 text-gray-400 flex flex-col items-center gap-1 hover:text-primary transition-colors"
        >
          <RefreshCw size={24} />
          <span className="text-xs font-bold">Flip</span>
        </button>
      </div>
    </div>
  );
};