import React, { useState, useRef } from 'react';
import { Upload, Sliders, Image as ImageIcon, Sparkles, Download, RotateCcw, Aperture, Palette, Plus } from 'lucide-react';
import { Adjustments, Preset, AIAnalysisResult, Tab } from './types';
import { DEFAULT_ADJUSTMENTS, PRESETS, BUILT_IN_LUTS } from './constants';
import { Slider } from './components/Slider';
import EditorCanvas, { EditorCanvasHandle } from './components/EditorCanvas';
import { analyzeImage } from './services/geminiService';

const App: React.FC = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.ADJUST);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dimensions, setDimensions] = useState<{ w: number, h: number } | null>(null);
  
  const canvasRef = useRef<EditorCanvasHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lutInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImageSrc(url);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setAiResult(null);
      setDimensions(null);
    }
  };

  const handleLutUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) {
                setAdjustments(prev => ({
                    ...prev,
                    lutSrc: ev.target!.result as string,
                    lutOpacity: 75 // Default starting opacity
                }));
            }
        };
        reader.readAsDataURL(file);
    }
  };

  const applyGradientLut = (colors: string[]) => {
      // Generate a gradient image on the fly
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 100, 100);
        colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 100, 100);
        setAdjustments(prev => ({
            ...prev,
            lutSrc: canvas.toDataURL(),
            lutOpacity: 60
        }));
      }
  };

  const updateAdjustment = (key: keyof Adjustments, value: number) => {
    setAdjustments(prev => ({ ...prev, [key]: value }));
  };

  const applyPreset = (preset: Preset) => {
    setAdjustments(prev => ({
      ...DEFAULT_ADJUSTMENTS,
      ...preset.filter,
      // Keep the current image source if not overridden, actually presets should probably reset standard tools
      // but what about LUTs? Let's reset everything to the preset definition.
    }));
  };

  const handleDownload = () => {
    canvasRef.current?.downloadImage();
  };

  const handleAnalyze = async () => {
    if (!imageFile) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeImage(imageFile);
      setAiResult(result);
    } catch (err) {
      console.error(err);
      alert("Failed to analyze image. Check API Key or internet connection.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col overflow-hidden font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="h-14 border-b border-gray-800 bg-gray-900/80 backdrop-blur-md flex items-center justify-between px-6 z-20 shrink-0">
        <div className="flex items-center space-x-2">
          <Aperture className="w-6 h-6 text-blue-500" />
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Lumina</span>
        </div>
        
        <div className="flex items-center space-x-4">
           <button 
             onClick={() => fileInputRef.current?.click()}
             className="flex items-center space-x-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
           >
             <Upload className="w-4 h-4" />
             <span>Open Image</span>
           </button>
           <input 
             type="file" 
             ref={fileInputRef} 
             className="hidden" 
             accept="image/*"
             onChange={handleFileChange}
           />
           
           {imageSrc && (
             <button 
               onClick={handleDownload}
               className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-full text-sm font-medium transition-all hover:shadow-[0_0_15px_rgba(37,99,235,0.5)]"
             >
               <Download className="w-4 h-4" />
               <span>Export HD</span>
             </button>
           )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        
        {/* Left: Image Area */}
        <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden p-8"
             style={{backgroundImage: 'radial-gradient(circle at center, #1f2937 1px, transparent 1px)', backgroundSize: '24px 24px'}}>
          {!imageSrc ? (
            <div className="text-center text-gray-500 animate-fade-in">
              <div className="border-2 border-dashed border-gray-800 rounded-2xl p-16 flex flex-col items-center cursor-pointer hover:border-gray-600 hover:bg-gray-900/50 transition-all group" onClick={() => fileInputRef.current?.click()}>
                 <div className="p-4 bg-gray-900 rounded-full mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Upload className="w-12 h-12 opacity-50 text-blue-400" />
                 </div>
                 <p className="text-xl font-medium text-gray-300">Drop your high-res image here</p>
                 <p className="text-sm mt-3 opacity-60">Supports JPG, PNG, WEBP</p>
              </div>
            </div>
          ) : (
            <>
              <EditorCanvas 
                ref={canvasRef}
                imageSrc={imageSrc}
                adjustments={adjustments}
                onDimensionsLoad={(w, h) => setDimensions({w, h})}
              />
              {dimensions && (
                 <div className="absolute bottom-4 left-4 text-[10px] text-gray-400 bg-gray-900/80 px-3 py-1.5 rounded-full backdrop-blur-sm font-mono border border-gray-800">
                    {dimensions.w} x {dimensions.h}px
                 </div>
              )}
            </>
          )}
        </div>

        {/* Right: Tools Panel */}
        <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col shrink-0 z-10 shadow-xl">
          {/* Tabs */}
          <div className="flex border-b border-gray-800">
            <button 
              onClick={() => setActiveTab(Tab.ADJUST)}
              className={`flex-1 py-3.5 text-xs font-medium flex flex-col justify-center items-center gap-1 transition-colors ${activeTab === Tab.ADJUST ? 'text-blue-400 bg-gray-800/50' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Sliders className="w-4 h-4" />
              <span>Adjust</span>
            </button>
            <button 
              onClick={() => setActiveTab(Tab.GRADING)}
              className={`flex-1 py-3.5 text-xs font-medium flex flex-col justify-center items-center gap-1 transition-colors ${activeTab === Tab.GRADING ? 'text-blue-400 bg-gray-800/50' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Palette className="w-4 h-4" />
              <span>Grading</span>
            </button>
            <button 
              onClick={() => setActiveTab(Tab.PRESETS)}
              className={`flex-1 py-3.5 text-xs font-medium flex flex-col justify-center items-center gap-1 transition-colors ${activeTab === Tab.PRESETS ? 'text-blue-400 bg-gray-800/50' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Presets</span>
            </button>
             <button 
              onClick={() => setActiveTab(Tab.AI)}
              className={`flex-1 py-3.5 text-xs font-medium flex flex-col justify-center items-center gap-1 transition-colors ${activeTab === Tab.AI ? 'text-purple-400 bg-gray-800/50' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Sparkles className="w-4 h-4" />
              <span>AI</span>
            </button>
          </div>

          {/* Tool Content */}
          <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
            {!imageSrc && <p className="text-center text-gray-600 mt-10 text-sm">No image selected</p>}
            
            {imageSrc && activeTab === Tab.ADJUST && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center pb-2 border-b border-gray-800/50">
                    <h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider">Light & Color</h3>
                    <button onClick={() => setAdjustments(DEFAULT_ADJUSTMENTS)} className="text-[10px] text-gray-500 hover:text-white flex items-center gap-1 uppercase tracking-wide">
                        <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                </div>
                <div className="space-y-1">
                  <Slider label="Exposure" min={-100} max={100} value={adjustments.exposure} onChange={(v) => updateAdjustment('exposure', v)} />
                  <Slider label="Contrast" min={-100} max={100} value={adjustments.contrast} onChange={(v) => updateAdjustment('contrast', v)} />
                  <Slider label="Brightness" min={-100} max={100} value={adjustments.brightness} onChange={(v) => updateAdjustment('brightness', v)} />
                  <Slider label="Saturation" min={-100} max={100} value={adjustments.saturation} onChange={(v) => updateAdjustment('saturation', v)} />
                </div>

                <div className="pb-2 border-b border-gray-800/50 mt-8"><h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider">Tone</h3></div>
                <div className="space-y-1">
                  <Slider label="Temperature" min={-100} max={100} value={adjustments.temperature} onChange={(v) => updateAdjustment('temperature', v)} />
                  <Slider label="Tint" min={-100} max={100} value={adjustments.tint} onChange={(v) => updateAdjustment('tint', v)} />
                  <Slider label="Sepia" min={0} max={100} value={adjustments.sepia} onChange={(v) => updateAdjustment('sepia', v)} />
                </div>

                <div className="pb-2 border-b border-gray-800/50 mt-8"><h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider">Effects</h3></div>
                <div className="space-y-1">
                  <Slider label="Vignette" min={0} max={100} value={adjustments.vignette} onChange={(v) => updateAdjustment('vignette', v)} />
                  <Slider label="Grain" min={0} max={100} value={adjustments.grain} onChange={(v) => updateAdjustment('grain', v)} />
                  <Slider label="Blur" min={0} max={20} value={adjustments.blur} onChange={(v) => updateAdjustment('blur', v)} />
                </div>
              </div>
            )}

            {imageSrc && activeTab === Tab.GRADING && (
                <div className="space-y-6 animate-fade-in">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-800/50">
                        <h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider">LUTs & Overlays</h3>
                    </div>
                    
                    {adjustments.lutSrc && (
                        <div className="mb-6 bg-gray-800 p-3 rounded-lg">
                             <div className="flex justify-between mb-2">
                                <span className="text-xs text-gray-300">LUT Intensity</span>
                                <button onClick={() => setAdjustments(prev => ({...prev, lutSrc: null}))} className="text-[10px] text-red-400 hover:text-red-300">Remove</button>
                             </div>
                             <Slider label="" min={0} max={100} value={adjustments.lutOpacity} onChange={(v) => updateAdjustment('lutOpacity', v)} />
                        </div>
                    )}

                    <div>
                        <div className="grid grid-cols-3 gap-2">
                            {/* Upload Button */}
                            <button 
                                onClick={() => lutInputRef.current?.click()}
                                className="aspect-square rounded border border-dashed border-gray-700 flex flex-col items-center justify-center hover:bg-gray-800 hover:border-gray-500 transition-all group"
                            >
                                <Plus className="w-5 h-5 text-gray-500 group-hover:text-white mb-1" />
                                <span className="text-[10px] text-gray-500 group-hover:text-gray-300">Custom</span>
                            </button>
                            <input type="file" accept="image/*" ref={lutInputRef} className="hidden" onChange={handleLutUpload} />

                            {/* Built-in LUTs */}
                            {BUILT_IN_LUTS.map((lut, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => applyGradientLut(lut.colors)}
                                    className="relative aspect-square rounded overflow-hidden group focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <div 
                                        className="w-full h-full"
                                        style={{
                                            background: `linear-gradient(to bottom right, ${lut.colors[0]}, ${lut.colors[1]})`
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-[10px] font-medium text-white">{lut.name}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2">Tip: You can upload any image to use as a color grading overlay.</p>
                    </div>
                </div>
            )}

            {imageSrc && activeTab === Tab.PRESETS && (
                <div className="grid grid-cols-2 gap-3 animate-fade-in">
                    {PRESETS.map(preset => (
                        <button
                            key={preset.id}
                            onClick={() => applyPreset(preset)}
                            className="flex flex-col items-center p-2 rounded bg-gray-800 hover:bg-gray-700 border border-transparent hover:border-gray-600 transition-all group relative overflow-hidden"
                        >
                            <div className="w-full aspect-square bg-gray-900 rounded mb-2 overflow-hidden relative">
                                <div className={`w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110`}
                                     style={{
                                         backgroundImage: imageSrc ? `url(${imageSrc})` : 'none',
                                         filter: `contrast(${1 + (preset.filter.contrast || 0)/100}) saturate(${1 + (preset.filter.saturation || 0)/100}) sepia(${(preset.filter.sepia || 0)/100})`
                                     }}
                                />
                                {/* Simulate LUT tint on preview roughly */}
                                {(preset.filter.temperature || 0) !== 0 && (
                                    <div className="absolute inset-0 mix-blend-overlay" style={{backgroundColor: preset.filter.temperature! > 0 ? 'orange' : 'blue', opacity: 0.2}} />
                                )}
                            </div>
                            <span className="text-xs text-gray-300 font-medium">{preset.name}</span>
                        </button>
                    ))}
                </div>
            )}

            {imageSrc && activeTab === Tab.AI && (
                <div className="animate-fade-in flex flex-col h-full">
                    {!aiResult ? (
                        <div className="flex flex-col items-center justify-center flex-1 text-center space-y-4">
                            <div className="p-4 bg-purple-500/10 rounded-full relative group">
                                <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <Sparkles className="w-8 h-8 text-purple-400 relative z-10" />
                            </div>
                            <div>
                                <h3 className="text-gray-200 font-medium">Gemini Vision Analysis</h3>
                                <p className="text-xs text-gray-500 mt-1 max-w-[200px]">Get professional insights, captions, and tags for your photo.</p>
                            </div>
                            <button 
                                onClick={handleAnalyze}
                                disabled={isAnalyzing}
                                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-6 py-2 rounded-full text-sm font-medium transition-all shadow-lg shadow-purple-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isAnalyzing ? 'Analyzing...' : 'Analyze Photo'}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6 pb-6">
                            <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700/50 backdrop-blur-sm">
                                <h4 className="text-[10px] font-bold text-purple-400 uppercase mb-3 tracking-widest">Caption</h4>
                                <p className="text-sm text-gray-200 leading-relaxed font-serif italic">"{aiResult.caption}"</p>
                            </div>
                            
                            <div>
                                <h4 className="text-[10px] font-bold text-blue-400 uppercase mb-3 tracking-widest">Keywords</h4>
                                <div className="flex flex-wrap gap-2">
                                    {aiResult.tags.map((tag, i) => (
                                        <span key={i} className="text-[10px] bg-gray-800 text-gray-300 px-2.5 py-1 rounded-md border border-gray-700 hover:border-gray-500 transition-colors">#{tag}</span>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700/50 backdrop-blur-sm">
                                <h4 className="text-[10px] font-bold text-green-400 uppercase mb-3 tracking-widest">Technical Review</h4>
                                <p className="text-xs text-gray-400 leading-relaxed">{aiResult.technicalAssessment}</p>
                            </div>

                            <button 
                                onClick={handleAnalyze} 
                                className="w-full py-2.5 border border-gray-700 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
                            >
                                Regenerate Analysis
                            </button>
                        </div>
                    )}
                </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;