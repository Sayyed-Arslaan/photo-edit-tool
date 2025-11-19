import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Adjustments } from '../types';

interface EditorCanvasProps {
  imageSrc: string | null;
  adjustments: Adjustments;
  onDimensionsLoad?: (w: number, h: number) => void;
}

export interface EditorCanvasHandle {
  downloadImage: () => void;
}

const EditorCanvas = forwardRef<EditorCanvasHandle, EditorCanvasProps>(({ imageSrc, adjustments, onDimensionsLoad }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const lutImageRef = useRef<HTMLImageElement | null>(null);
  const grainPatternRef = useRef<HTMLCanvasElement | null>(null);

  // Pre-generate grain pattern for performance
  useEffect(() => {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 200;
    patternCanvas.height = 200;
    const ctx = patternCanvas.getContext('2d');
    if (ctx) {
      const imageData = ctx.createImageData(200, 200);
      const buffer = new Uint32Array(imageData.data.buffer);
      for (let i = 0; i < buffer.length; i++) {
        if (Math.random() < 0.5) {
            // Grayscale noise
            const val = Math.random() * 255;
            buffer[i] = (255 << 24) | (val << 16) | (val << 8) | val; 
        }
      }
      ctx.putImageData(imageData, 0, 0);
      grainPatternRef.current = patternCanvas;
    }
  }, []);

  // Load LUT Image when source changes
  useEffect(() => {
    if (adjustments.lutSrc) {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.src = adjustments.lutSrc;
      img.onload = () => {
        lutImageRef.current = img;
        renderCanvas();
      };
    } else {
      lutImageRef.current = null;
      renderCanvas();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustments.lutSrc]);

  const applyFiltersToContext = (ctx: CanvasRenderingContext2D, width: number, height: number, adj: Adjustments) => {
    ctx.clearRect(0, 0, width, height);

    if (!imageRef.current) return;

    // 1. Base Filter String
    const brightnessMult = 1 + (adj.brightness / 100); 
    const contrastMult = 1 + (adj.contrast / 100);
    const saturateMult = 1 + (adj.saturation / 100);
    const sepiaVal = adj.sepia / 100;
    const blurVal = adj.blur + 'px';
    const exposureVal = 1 + (adj.exposure / 100);

    const filterString = [
      `brightness(${brightnessMult * exposureVal})`,
      `contrast(${contrastMult})`,
      `saturate(${saturateMult})`,
      `sepia(${sepiaVal})`,
      `blur(${blurVal})`
    ].join(' ');

    ctx.filter = filterString;
    ctx.drawImage(imageRef.current, 0, 0, width, height);
    ctx.filter = 'none';

    // 2. Temperature & Tint (Manual Blend)
    if (adj.temperature !== 0 || adj.tint !== 0) {
      ctx.globalCompositeOperation = 'overlay'; // Soft tint
      
      if (adj.temperature > 0) {
        ctx.fillStyle = `rgba(255, 160, 0, ${Math.abs(adj.temperature) / 200})`;
        ctx.fillRect(0, 0, width, height);
      } else if (adj.temperature < 0) {
        ctx.fillStyle = `rgba(0, 100, 255, ${Math.abs(adj.temperature) / 200})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (adj.tint > 0) {
        ctx.fillStyle = `rgba(255, 0, 255, ${Math.abs(adj.tint) / 200})`;
        ctx.fillRect(0, 0, width, height);
      } else if (adj.tint < 0) {
        ctx.fillStyle = `rgba(0, 255, 0, ${Math.abs(adj.tint) / 200})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // 3. LUT / Color Grading Overlay
    if (lutImageRef.current && adj.lutOpacity > 0) {
      ctx.globalCompositeOperation = 'overlay'; // The magic "LUT" blend mode
      ctx.globalAlpha = adj.lutOpacity / 100;
      ctx.drawImage(lutImageRef.current, 0, 0, width, height);
      ctx.globalAlpha = 1.0;
      ctx.globalCompositeOperation = 'source-over';
    }

    // 4. Grain
    if (adj.grain > 0 && grainPatternRef.current) {
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = (adj.grain / 100) * 0.3; // Scale down intensity
        const pattern = ctx.createPattern(grainPatternRef.current, 'repeat');
        if (pattern) {
            ctx.fillStyle = pattern;
            ctx.fillRect(0, 0, width, height);
        }
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
    }

    // 5. Vignette
    if (adj.vignette > 0) {
       const gradient = ctx.createRadialGradient(
         width / 2, height / 2, width * 0.3,
         width / 2, height / 2, width * 0.95
       );
       gradient.addColorStop(0, 'rgba(0,0,0,0)');
       gradient.addColorStop(1, `rgba(0,0,0,${(adj.vignette / 100) * 0.8})`);
       
       ctx.fillStyle = gradient;
       ctx.fillRect(0, 0, width, height);
    }
  };

  useImperativeHandle(ref, () => ({
    downloadImage: () => {
      if (!imageRef.current) return;
      
      const natW = imageRef.current.naturalWidth;
      const natH = imageRef.current.naturalHeight;
      
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = natW;
      exportCanvas.height = natH;
      
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) return;

      // Ensure smoothing is high quality
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      applyFiltersToContext(ctx, natW, natH, adjustments);

      const link = document.createElement('a');
      link.download = `lumina-edit-${Date.now()}.jpg`;
      // Max quality 1.0
      link.href = exportCanvas.toDataURL('image/jpeg', 1.0); 
      link.click();
    }
  }));

  useEffect(() => {
    if (imageSrc) {
      const img = new Image();
      img.src = imageSrc;
      img.onload = () => {
        imageRef.current = img;
        if (onDimensionsLoad) {
          onDimensionsLoad(img.naturalWidth, img.naturalHeight);
        }
        renderCanvas();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  useEffect(() => {
    renderCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustments]);

  const renderCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Limit preview resolution to prevent UI lag, but download preserves full res
    const MAX_PREVIEW_WIDTH = 1920;
    let w = img.naturalWidth;
    let h = img.naturalHeight;

    if (w > MAX_PREVIEW_WIDTH) {
      const ratio = MAX_PREVIEW_WIDTH / w;
      w = MAX_PREVIEW_WIDTH;
      h = h * ratio;
    }

    canvas.width = w;
    canvas.height = h;

    applyFiltersToContext(ctx, w, h, adjustments);
  };

  return (
    <canvas 
      ref={canvasRef} 
      className="max-w-full max-h-[85vh] object-contain shadow-2xl"
    />
  );
});

EditorCanvas.displayName = 'EditorCanvas';
export default EditorCanvas;