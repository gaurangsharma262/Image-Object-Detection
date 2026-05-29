import React, { useState, useRef } from 'react';
import { AnimatedHeading } from './components/AnimatedHeading';
import { FadeIn } from './components/FadeIn';
import { Upload, Download, Sliders, RefreshCw, Award } from 'lucide-react';

interface Detection {
  class: string;
  confidence: number;
  bbox: number[];
  color: string;
}

interface ImageSize {
  width: number;
  height: number;
}

interface DetectionResponse {
  success: boolean;
  original_image: string;
  result_image: string;
  total_objects: number;
  class_counts: Record<string, number>;
  detections: Detection[];
  image_size: ImageSize;
  class_colors: Record<string, string>;
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number>(0.25);
  const [loading, setLoading] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [results, setResults] = useState<DetectionResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const studioRef = useRef<HTMLDivElement>(null);

  const handleFileChange = (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/bmp', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Please select a valid image file (JPG, PNG, BMP, or WebP)');
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setResults(null);
  };

  const onFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const clearUpload = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setResults(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runDetection = async () => {
    if (!selectedFile) return;
    setLoading(true);

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('confidence', confidence.toString());

    try {
      const response = await fetch('/detect', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.error) {
        alert('Error: ' + data.error);
        return;
      }
      setResults(data);
      // Wait a frame then scroll to results
      setTimeout(() => {
        const resultsEl = document.getElementById('results-view');
        resultsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err: any) {
      alert('Detection failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!results) return;

    // Trigger JSON download alongside the image
    const annotations = {
      filename: selectedFile ? selectedFile.name : 'panorama.jpg',
      image_size: results.image_size,
      total_objects: results.total_objects,
      class_counts: results.class_counts,
      detections: results.detections.map(det => ({
        class: det.class,
        confidence: det.confidence,
        bbox: det.bbox
      }))
    };

    const jsonStr = JSON.stringify(annotations, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const originalName = selectedFile ? selectedFile.name : 'panorama.jpg';
    const lastDot = originalName.lastIndexOf('.');
    const baseName = lastDot !== -1 ? originalName.substring(0, lastDot) : originalName;

    const jsonLink = document.createElement('a');
    jsonLink.href = url;
    jsonLink.download = `detected_${baseName}_annotations.json`;

    document.body.appendChild(jsonLink);
    jsonLink.click();
    document.body.removeChild(jsonLink);

    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen bg-black text-white selection:bg-white selection:text-black">
      {/* Background Video */}
      <div className="absolute inset-0 w-full h-screen overflow-hidden z-0">
        <video
          className="w-full h-full object-cover"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260403_050628_c4e32401-fab4-4a27-b7a8-6e9291cd5959.mp4"
          autoPlay
          loop
          muted
          playsInline
        />
        
        {/* Bounding Box Overlay for Buildings visible in the video */}
        <div 
          className="absolute border-2 border-emerald-500 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.4)] animate-pulse" 
          style={{ top: '28%', left: '38%', width: '24%', height: '34%', pointerEvents: 'none' }}
        >
          <div className="absolute top-0 left-0 bg-emerald-500 text-black text-[10px] md:text-xs font-bold px-1.5 py-0.5 transform -translate-y-full flex items-center gap-1 tracking-wider">
            <span>BUILDINGS</span>
            <span className="opacity-85">YOLO v11</span>
          </div>
        </div>
      </div>

      {/* Hero Viewport Wrapper */}
      <div className="relative z-10 flex flex-col h-screen max-w-[1400px] mx-auto">
        {/* Navbar */}
        <header className="px-6 md:px-12 lg:px-16 pt-6">
          <nav className="liquid-glass rounded-xl px-6 py-4 flex items-center justify-between border border-white/10">
            {/* Logo */}
            <div className="text-2xl font-semibold tracking-tight">VEX</div>
            
            {/* Nav Links */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#" className="text-sm font-medium text-gray-400 hover:text-white transition-colors duration-200">Story</a>
              <a href="#" className="text-sm font-medium text-gray-400 hover:text-white transition-colors duration-200">Investing</a>
              <a href="#" className="text-sm font-medium text-gray-400 hover:text-white transition-colors duration-200">Building</a>
              <a href="#" className="text-sm font-medium text-gray-400 hover:text-white transition-colors duration-200">Advisory</a>
            </div>

            {/* CTA Button */}
            <button 
              onClick={scrollToStudio}
              className="bg-white text-black px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors duration-200"
            >
              Start a Chat
            </button>
          </nav>
        </header>

        {/* Hero Content */}
        <div className="flex-1 flex flex-col justify-end px-6 md:px-12 lg:px-16 pb-12 lg:pb-16">
          <div className="lg:grid lg:grid-cols-2 lg:items-end gap-12">
            
            {/* Left Column */}
            <div>
              <AnimatedHeading
                text={`Shaping tomorrow\nwith vision and action.`}
                className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-normal text-white mb-6 leading-tight whitespace-pre-line"
              />
              
              <FadeIn delay={800} duration={1000}>
                <p className="text-base md:text-lg text-gray-300 mb-8 max-w-lg font-light leading-relaxed">
                  We back visionaries and craft ventures that define what comes next.
                </p>
              </FadeIn>

              <FadeIn delay={1200} duration={1000}>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={scrollToStudio}
                    className="bg-white text-black px-8 py-3.5 rounded-lg font-medium hover:bg-gray-100 transition-colors duration-200 text-sm md:text-base"
                  >
                    Start a Chat
                  </button>
                  <button 
                    onClick={scrollToStudio}
                    className="liquid-glass border border-white/20 text-white px-8 py-3.5 rounded-lg font-medium hover:bg-white hover:text-black hover:border-white transition-all duration-300 text-sm md:text-base"
                  >
                    Explore Now
                  </button>
                </div>
              </FadeIn>
            </div>

            {/* Right Column */}
            <div className="flex items-end justify-start lg:justify-end mt-8 lg:mt-0">
              <FadeIn delay={1400} duration={1000}>
                <div className="liquid-glass border border-white/20 px-8 py-4 rounded-xl shadow-2xl backdrop-blur-md">
                  <span className="text-lg md:text-xl lg:text-2xl font-light tracking-wide text-gray-200">
                    Investing. Building. Advisory.
                  </span>
                </div>
              </FadeIn>
            </div>

          </div>
        </div>
      </div>

      {/* Below the Fold: Object Detection Studio */}
      <section 
        ref={studioRef}
        className="relative z-10 border-t border-white/10 bg-black py-24 px-6 md:px-12 lg:px-16"
      >
        <div className="max-w-[1280px] mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-emerald-400 mb-4 tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live YOLOv11 Engine
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-normal tracking-tight text-white mb-4">
              Object Detection Studio
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto font-light text-sm md:text-base leading-relaxed">
              Experience the power of our real-time computer vision system. Upload panoramic images and extract 29 object categories.
            </p>
          </div>

          {/* Upload Box & Slider Controls */}
          <div className="grid lg:grid-cols-3 gap-8 items-start mb-16">
            
            {/* Left Col: Upload studio */}
            <div className="lg:col-span-2 space-y-6">
              <div 
                className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 ${
                  isDragOver ? 'border-white bg-white/5 shadow-2xl' : 'border-white/20 bg-white/[0.02] hover:border-white/40 hover:bg-white/[0.04]'
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={onFileDrop}
                onClick={() => !selectedFile && fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  accept="image/jpeg,image/png,image/bmp,image/webp"
                  onChange={(e) => e.target.files && e.target.files.length > 0 && handleFileChange(e.target.files[0])}
                />

                {!previewUrl ? (
                  <div className="py-8">
                    <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-gray-400">
                      <Upload className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">
                      Drop your panorama here or <span className="underline text-gray-300">browse</span>
                    </h3>
                    <p className="text-gray-500 text-xs md:text-sm font-light">
                      Supports JPG, PNG, BMP, WebP — up to 50MB
                    </p>
                  </div>
                ) : (
                  <div className="relative group max-h-[450px] overflow-hidden rounded-xl flex items-center justify-center">
                    <img 
                      src={previewUrl} 
                      alt="Uploaded Panorama" 
                      className="max-h-[400px] w-auto object-contain rounded-lg shadow-lg"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <button 
                        onClick={clearUpload}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg hover:bg-red-700 transition-all duration-200"
                      >
                        Clear Image
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Col: Control actions */}
            <div className="liquid-glass border border-white/10 p-6 md:p-8 rounded-2xl shadow-xl space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <label className="text-gray-300 font-medium flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    Confidence Threshold
                  </label>
                  <span className="text-emerald-400 font-bold tabular-nums">
                    {confidence.toFixed(2)}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0.05" 
                  max="0.95" 
                  step="0.05"
                  value={confidence}
                  onChange={(e) => setConfidence(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white"
                />
                <div className="flex justify-between text-[10px] text-gray-500">
                  <span>0.05 (High Recall)</span>
                  <span>0.95 (High Precision)</span>
                </div>
              </div>

              <button 
                onClick={runDetection}
                disabled={!selectedFile || loading}
                className="w-full flex items-center justify-center gap-3 bg-white text-black py-4 px-6 rounded-xl font-medium hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Analyzing Panorama...
                  </>
                ) : (
                  <>
                    <Award className="w-5 h-5" />
                    Detect Objects
                  </>
                )}
              </button>
            </div>

          </div>

          {/* Results section */}
          {results && (
            <div id="results-view" className="space-y-12 border-t border-white/10 pt-16 scroll-mt-6">
              
              {/* Results Title & Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <h3 className="text-2xl font-normal text-white">Detection Summary</h3>
                  <span className="bg-emerald-500 text-black text-xs font-bold px-2.5 py-1 rounded-full">
                    {results.total_objects} Objects
                  </span>
                </div>

                <a 
                  href={results.result_image} 
                  download={`detected_${selectedFile ? selectedFile.name : 'panorama.jpg'}`}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 bg-emerald-500 text-black py-3 px-6 rounded-xl font-semibold hover:bg-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all duration-300 text-sm"
                >
                  <Download className="w-4 h-4" />
                  Download Annotated + JSON
                </a>
              </div>

              {/* Stats Cards Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="liquid-glass border border-white/5 p-6 rounded-xl">
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Total Objects</span>
                  <span className="text-3xl font-light tracking-tight text-white">{results.total_objects}</span>
                </div>
                <div className="liquid-glass border border-white/5 p-6 rounded-xl">
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Unique Classes</span>
                  <span className="text-3xl font-light tracking-tight text-white">{Object.keys(results.class_counts).length}</span>
                </div>
                <div className="liquid-glass border border-white/5 p-6 rounded-xl">
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Avg Confidence</span>
                  <span className="text-3xl font-light tracking-tight text-white">
                    {results.detections.length > 0
                      ? (results.detections.reduce((sum, det) => sum + det.confidence, 0) / results.detections.length).toFixed(2)
                      : '0.00'
                    }
                  </span>
                </div>
                <div className="liquid-glass border border-white/5 p-6 rounded-xl">
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">Image Size</span>
                  <span className="text-lg md:text-xl font-light tracking-tight text-white mt-1.5 block">
                    {results.image_size.width} × {results.image_size.height}
                  </span>
                </div>
              </div>

              {/* Side-by-Side Images */}
              <div className="grid md:grid-cols-2 gap-8">
                <div className="liquid-glass border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                  <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
                    <span className="text-sm font-medium text-gray-300">Original Upload</span>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 bg-white/5 px-2 py-0.5 rounded">source</span>
                  </div>
                  <div className="p-4 bg-black flex items-center justify-center">
                    <img src={results.original_image} alt="Original uploaded image" className="max-w-full h-auto rounded object-contain" />
                  </div>
                </div>

                <div className="liquid-glass border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                  <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
                    <span className="text-sm font-medium text-emerald-400">YOLOv11 Annotated</span>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">detected</span>
                  </div>
                  <div className="p-4 bg-black flex items-center justify-center">
                    <img src={`${results.result_image}?t=${Date.now()}`} alt="AI Detected objects" className="max-w-full h-auto rounded object-contain" />
                  </div>
                </div>
              </div>

              {/* Detailed Detections list */}
              <div className="liquid-glass border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-5 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <span className="text-lg font-normal text-white">Detected Classes & Bounding Boxes</span>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(results.class_counts).map(([cls, count]) => {
                      const color = results.class_colors[cls] || '#ffffff';
                      return (
                        <span 
                          key={cls} 
                          className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/5 border border-white/10"
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></span>
                          {cls}
                          <span className="text-gray-500 bg-white/5 px-1.5 py-0.5 rounded-md text-[10px] ml-1">{count}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="divide-y divide-white/5 max-h-[350px] overflow-y-auto">
                  {results.detections
                    .sort((a, b) => b.confidence - a.confidence)
                    .map((det, index) => {
                      const isHigh = det.confidence >= 0.7;
                      const isMed = det.confidence >= 0.4;
                      const confColor = isHigh ? 'text-emerald-400' : isMed ? 'text-amber-400' : 'text-rose-500';

                      return (
                        <div key={index} className="px-6 py-4 flex items-center justify-between hover:bg-white/[0.01] transition-colors">
                          <div className="flex items-center gap-4">
                            <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: det.color }}></div>
                            <div>
                              <div className="text-sm font-medium text-white">{det.class}</div>
                              <div className="text-[11px] font-mono text-gray-500 mt-0.5">
                                bbox: [{det.bbox.map(v => Math.round(v)).join(', ')}]
                              </div>
                            </div>
                          </div>
                          <div className={`text-sm font-bold tabular-nums ${confColor}`}>
                            {(det.confidence * 100).toFixed(1)}%
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

            </div>
          )}

        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/90 py-12 px-6 md:px-12 text-center text-xs text-gray-600 font-light">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            Panorama Object Detection &copy; {new Date().getFullYear()} VEX Systems
          </div>
          <div>
            Powered by <a href="https://docs.ultralytics.com/" target="_blank" rel="noreferrer" className="text-gray-400 hover:text-white transition-colors">Ultralytics YOLOv11</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
