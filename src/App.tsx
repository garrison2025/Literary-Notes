import React, { useState, useRef, useLayoutEffect } from 'react';
import { toPng } from 'html-to-image';
import { Download, Type, AlignLeft, AlignCenter, AlignRight, Palette, Image as ImageIcon } from 'lucide-react';

const FONTS = [
  { name: '思源宋体', value: 'font-serif-sc', label: '优雅端庄' },
  { name: '站酷小薇', value: 'font-xiaowei', label: '文艺清新' },
  { name: '潇洒行书', value: 'font-xing', label: '狂放不羁' },
  { name: '经典英文', value: 'font-playfair', label: 'Nobody tells you' },
  { name: '手写英文', value: 'font-caveat', label: 'that some' },
];

const THEMES = [
  { name: '奶油', bg: '#FDFBF7', text: '#3A3A3A', border: '#EAE5D9' },
  { name: '墨绿', bg: '#2C3E35', text: '#F0EBE1', border: '#3A5246' },
  { name: '宣纸', bg: '#F4F1E1', text: '#2B2B2B', border: '#E3DECD' },
  { name: '暗夜', bg: '#1A1A1A', text: '#E5E5E5', border: '#333333' },
  { name: '玫瑰', bg: '#F9F0F0', text: '#4A3B3B', border: '#E8DADA' },
];

export default function App() {
  const [content, setContent] = useState('在这个喧嚣的世界里，\n给自己留一片安静的角落。\n\n𝘕𝘰𝘣𝘰𝘥𝘺 𝘵𝘦𝘭𝘭𝘴 𝘺𝘰𝘶 𝘵𝘩𝘢𝘵 𝘴𝘰𝘮𝘦 𝘥𝘢𝘺𝘴 𝘢𝘳𝘦 𝘫𝘶𝘴𝘵 𝘧𝘰𝘳 𝘣𝘳𝘦𝘢𝘵𝘩𝘪𝘯𝘨.');
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState(FONTS[0].value);
  const [theme, setTheme] = useState(THEMES[0]);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [lineHeight, setLineHeight] = useState(1.8);
  const [padding, setPadding] = useState(32);
  const [bgImage, setBgImage] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  // Auto-fit text logic
  useLayoutEffect(() => {
    const container = contentRef.current;
    const textNode = textRef.current;
    if (!container || !textNode) return;

    // Reset to user's chosen size
    textNode.style.fontSize = `${fontSize}px`;
    
    let currentSize = fontSize;
    // Reduce font size until it fits, down to a minimum of 8px
    while (container.scrollHeight > container.clientHeight + 1 && currentSize > 8) {
      currentSize -= 0.5;
      textNode.style.fontSize = `${currentSize}px`;
    }
  }, [content, fontSize, lineHeight, padding, fontFamily, textAlign, theme, bgImage]);

  const handleExport = async () => {
    if (canvasRef.current) {
      try {
        const dataUrl = await toPng(canvasRef.current, { cacheBust: true, pixelRatio: 3 });
        const link = document.createElement('a');
        link.download = `文艺便签-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Failed to export image', err);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBgImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f5f5f0] text-[#2b2b2b] font-serif-sc">
      {/* Left Panel: Controls */}
      <div className="w-full md:w-[400px] lg:w-[480px] p-6 md:p-8 flex flex-col gap-8 overflow-y-auto border-r border-[#e5e5e0] bg-white/50 backdrop-blur-sm shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-widest text-[#5A5A40]">文艺便签</h1>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 bg-[#5A5A40] text-white px-4 py-2 rounded-full hover:bg-[#4a4a35] transition-colors shadow-sm text-sm tracking-widest"
          >
            <Download size={16} />
            保存图片
          </button>
        </div>

        {/* Text Input */}
        <div className="flex flex-col gap-3">
          <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
            <Type size={16} /> 笔记内容
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-48 p-4 bg-white border border-[#e5e5e0] rounded-2xl focus:outline-none focus:border-[#5A5A40] focus:ring-1 focus:ring-[#5A5A40] transition-all resize-none shadow-inner"
            placeholder="写下你的灵感..."
          />
        </div>

        {/* Typography Controls */}
        <div className="flex flex-col gap-6 bg-white p-6 rounded-3xl border border-[#e5e5e0] shadow-sm">
          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest">字体选择</label>
            <div className="grid grid-cols-2 gap-2">
              {FONTS.map((font) => (
                <button
                  key={font.value}
                  onClick={() => setFontFamily(font.value)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    fontFamily === font.value 
                      ? 'border-[#5A5A40] bg-[#5A5A40]/5 text-[#5A5A40]' 
                      : 'border-[#e5e5e0] hover:border-[#b5b5b0]'
                  }`}
                >
                  <div className={`text-lg ${font.value}`}>{font.name}</div>
                  <div className="text-xs opacity-60 mt-1">{font.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest">最大字体大小: {fontSize}px</label>
              <div className="text-[10px] text-[#8a8a80] opacity-80">（文字过多时会自动缩小）</div>
            </div>
            <input 
              type="range" 
              min="12" max="48" 
              value={fontSize} 
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-[#5A5A40]"
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest">行间距: {lineHeight}</label>
            </div>
            <input 
              type="range" 
              min="1.2" max="3" step="0.1"
              value={lineHeight} 
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="w-full accent-[#5A5A40]"
            />
          </div>

          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest">对齐方式</label>
            <div className="flex gap-2">
              {[
                { id: 'left', icon: AlignLeft },
                { id: 'center', icon: AlignCenter },
                { id: 'right', icon: AlignRight },
              ].map((align) => (
                <button
                  key={align.id}
                  onClick={() => setTextAlign(align.id as any)}
                  className={`flex-1 p-3 flex justify-center rounded-xl border transition-all ${
                    textAlign === align.id 
                      ? 'border-[#5A5A40] bg-[#5A5A40]/5 text-[#5A5A40]' 
                      : 'border-[#e5e5e0] hover:border-[#b5b5b0] text-[#8a8a80]'
                  }`}
                >
                  <align.icon size={20} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Theme Controls */}
        <div className="flex flex-col gap-4 bg-white p-6 rounded-3xl border border-[#e5e5e0] shadow-sm">
          <div className="flex items-center justify-between">
            <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
              <Palette size={16} /> 纸张背景
            </label>
            <label className="cursor-pointer text-xs text-[#5A5A40] hover:underline flex items-center gap-1">
              <ImageIcon size={14} /> 上传图片
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            {THEMES.map((t) => (
              <button
                key={t.name}
                onClick={() => {
                  setTheme(t);
                  setBgImage(null);
                }}
                className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center ${
                  theme.name === t.name && !bgImage ? 'border-[#5A5A40] scale-110' : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: t.bg }}
                title={t.name}
              >
                {theme.name === t.name && !bgImage && <div className="w-2 h-2 rounded-full bg-[#5A5A40]" />}
              </button>
            ))}
            {bgImage && (
              <button
                className="w-12 h-12 rounded-full border-2 border-[#5A5A40] scale-110 overflow-hidden relative"
                title="自定义图片"
              >
                <img src={bgImage} alt="bg" className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
              </button>
            )}
          </div>
          
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest">留白边距: {padding}px</label>
            </div>
            <input 
              type="range" 
              min="16" max="64" 
              value={padding} 
              onChange={(e) => setPadding(Number(e.target.value))}
              className="w-full accent-[#5A5A40]"
            />
          </div>
        </div>
        
        <div className="text-center text-xs text-[#8a8a80] mt-4 pb-8">
          Designed for 9:16 Mobile Screens
        </div>
      </div>

      {/* Right Panel: Preview */}
      <div className="flex-1 flex items-center justify-center p-8 md:p-12 bg-[#e8e8e3] overflow-hidden relative">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-white/20 blur-[100px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#5A5A40]/5 blur-[100px]" />
        </div>

        {/* 9:16 Canvas Container */}
        <div 
          className="relative shadow-[0_20px_60px_rgba(0,0,0,0.1)] transition-all duration-300 ease-out w-full max-w-[450px] md:w-auto"
          style={{ 
            height: 'min(85vh, 800px)',
            maxHeight: 'calc(100vw * 16 / 9 - 4rem)',
            aspectRatio: '9/16',
          }}
        >
          {/* The actual element to be exported */}
          <div 
            ref={canvasRef}
            className={`w-full h-full overflow-hidden flex flex-col transition-colors duration-300 ${fontFamily} relative`}
            style={{ 
              backgroundColor: bgImage ? 'transparent' : theme.bg,
              color: theme.text,
              padding: `${padding}px`,
            }}
          >
            {bgImage && (
              <div className="absolute inset-0 z-0">
                <img src={bgImage} alt="Background" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/20" /> {/* Slight overlay for readability */}
              </div>
            )}
            
            {/* Inner border for artistic feel */}
            <div 
              className="w-full h-full border transition-colors duration-300 flex flex-col relative z-10"
              style={{ borderColor: bgImage ? 'rgba(255,255,255,0.3)' : theme.border }}
            >
              {/* Content Area */}
              <div 
                ref={contentRef}
                className="flex-1 overflow-hidden flex flex-col"
                style={{
                  padding: `${padding * 0.8}px`,
                  textAlign,
                }}
              >
                <div 
                  ref={textRef}
                  className="whitespace-pre-wrap break-words"
                  style={{
                    fontSize: `${fontSize}px`,
                    lineHeight,
                    color: bgImage ? '#ffffff' : theme.text,
                    textShadow: bgImage ? '0 2px 10px rgba(0,0,0,0.3)' : 'none',
                  }}
                >
                  {content || '写下你的灵感...'}
                </div>
              </div>
              
              {/* Footer / Watermark */}
              <div 
                className="absolute bottom-0 left-0 w-full p-6 flex justify-between items-end opacity-40"
                style={{ color: bgImage ? '#ffffff' : theme.text }}
              >
                <div className="text-xs tracking-widest uppercase font-playfair">
                  Literary Notes
                </div>
                <div className="w-8 h-[1px] bg-current" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
