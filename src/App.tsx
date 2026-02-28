import React, { useState, useRef, useLayoutEffect } from 'react';
import { toPng, toBlob } from 'html-to-image';
import { Download, Copy, Sparkles, Type, AlignLeft, AlignCenter, AlignRight, Palette, Image as ImageIcon, Layout, Layers, Stamp, Quote } from 'lucide-react';

const FONTS = [
  { name: '思源宋体', value: 'font-serif-sc', label: '优雅端庄' },
  { name: '站酷小薇', value: 'font-xiaowei', label: '文艺清新' },
  { name: '思源黑体', value: 'font-sans-sc', label: '现代极简' },
  { name: '龙藏毛笔', value: 'font-long-cang', label: '行云流水' },
  { name: '麻山正体', value: 'font-ma-shan-zheng', label: '苍劲有力' },
  { name: '潇洒行书', value: 'font-xing', label: '狂放不羁' },
  { name: '经典英文', value: 'font-playfair', label: 'Nobody tells you' },
  { name: '手写英文', value: 'font-caveat', label: 'that some' },
  { name: '优雅英文', value: 'font-cormorant', label: 'Editorial' },
  { name: '灵动英文', value: 'font-dancing', label: 'Dancing' },
];

const THEMES = [
  { name: '奶油', bg: '#FDFBF7', text: '#3A3A3A', border: '#EAE5D9' },
  { name: '墨绿', bg: '#2C3E35', text: '#F0EBE1', border: '#3A5246' },
  { name: '宣纸', bg: '#F4F1E1', text: '#2B2B2B', border: '#E3DECD' },
  { name: '暗夜', bg: '#1A1A1A', text: '#E5E5E5', border: '#333333' },
  { name: '玫瑰', bg: '#F9F0F0', text: '#4A3B3B', border: '#E8DADA' },
];

const INSPIRATIONS = [
  "在这个喧嚣的世界里，\n给自己留一片安静的角落。\n\n𝘕𝘰𝘣𝘰𝘥𝘺 𝘵𝘦𝘭𝘭𝘴 𝘺𝘰𝘶 𝘵𝘩𝘢𝘵 𝘴𝘰𝘮𝘦 𝘥𝘢𝘺𝘴 𝘢𝘳𝘦 𝘫𝘶𝘴𝘵 𝘧𝘰𝘳 𝘣𝘳𝘦𝘢𝘵𝘩𝘪𝘯𝘨.",
  "我们都在阴沟里，但仍有人仰望星空。\n\n—— 王尔德",
  "你没有如期归来，而这正是离别的意义。\n\n—— 北岛",
  "我用什么才能留住你？\n我给你瘦落的街道、绝望的落日、荒郊的月亮。\n我给你一个久久望着孤月的人的悲哀。\n\n—— 博尔赫斯",
  "岁月不饶人，我亦未曾饶过岁月。\n\n—— 木心",
  "万物皆有裂痕，那是光照进来的地方。\n\n—— 莱昂纳德·科恩"
];

const RATIOS = [
  { id: '9/16', label: '9:16', desc: '壁纸/视频' },
  { id: '3/4', label: '3:4', desc: '小红书图文' },
  { id: '1/1', label: '1:1', desc: '正方形' }
];

const TEXTURES = [
  { id: 'none', label: '纯净无纹理' },
  { id: 'paper', label: '复古纸张' },
  { id: 'noise', label: '胶片噪点' }
];

export default function App() {
  const [content, setContent] = useState(INSPIRATIONS[0]);
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState(FONTS[0].value);
  const [theme, setTheme] = useState(THEMES[0]);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [lineHeight, setLineHeight] = useState(1.8);
  const [padding, setPadding] = useState(32);
  const [bgImage, setBgImage] = useState<string | null>(null);
  
  // New States
  const [aspectRatio, setAspectRatio] = useState('9/16');
  const [bgBlur, setBgBlur] = useState(0);
  const [bgOverlay, setBgOverlay] = useState(20);
  const [texture, setTexture] = useState('none');
  const [signature, setSignature] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  });
  const [watermark, setWatermark] = useState('');
  const [showQuotes, setShowQuotes] = useState(false);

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
  }, [content, fontSize, lineHeight, padding, fontFamily, textAlign, theme, bgImage, aspectRatio, showQuotes, signature, date, watermark]);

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

  const handleCopy = async () => {
    if (canvasRef.current) {
      try {
        const blob = await toBlob(canvasRef.current, { cacheBust: true, pixelRatio: 3 });
        if (blob) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          alert('已成功复制到剪贴板！');
        }
      } catch (err) {
        console.error('Failed to copy image', err);
        alert('复制失败，请尝试直接保存图片。');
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

  const handleRandom = () => {
    const random = INSPIRATIONS[Math.floor(Math.random() * INSPIRATIONS.length)];
    setContent(random);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f5f5f0] text-[#2b2b2b] font-serif-sc">
      {/* Left Panel: Controls */}
      <div className="w-full md:w-[400px] lg:w-[480px] p-6 md:p-8 flex flex-col gap-8 overflow-y-auto border-r border-[#e5e5e0] bg-white/50 backdrop-blur-sm shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-widest text-[#5A5A40]">文艺便签</h1>
          <div className="flex gap-2">
            <button 
              onClick={handleCopy}
              className="flex items-center gap-2 bg-white text-[#5A5A40] border border-[#5A5A40] px-3 py-2 rounded-full hover:bg-[#5A5A40]/5 transition-colors shadow-sm text-sm tracking-widest"
              title="复制图片"
            >
              <Copy size={16} />
            </button>
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 bg-[#5A5A40] text-white px-4 py-2 rounded-full hover:bg-[#4a4a35] transition-colors shadow-sm text-sm tracking-widest"
            >
              <Download size={16} />
              保存
            </button>
          </div>
        </div>

        {/* 1. 尺寸与内容 */}
        <div className="flex flex-col gap-6 bg-white p-6 rounded-3xl border border-[#e5e5e0] shadow-sm">
          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
              <Layout size={16} /> 画布比例
            </label>
            <div className="flex gap-2">
              {RATIOS.map((ratio) => (
                <button
                  key={ratio.id}
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`flex-1 p-2 flex flex-col items-center justify-center rounded-xl border transition-all ${
                    aspectRatio === ratio.id 
                      ? 'border-[#5A5A40] bg-[#5A5A40]/5 text-[#5A5A40]' 
                      : 'border-[#e5e5e0] hover:border-[#b5b5b0] text-[#8a8a80]'
                  }`}
                >
                  <div className="text-sm font-medium">{ratio.label}</div>
                  <div className="text-[10px] opacity-60">{ratio.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
                <Type size={16} /> 笔记内容
              </label>
              <button onClick={handleRandom} className="text-xs text-[#5A5A40] hover:underline flex items-center gap-1">
                <Sparkles size={14} /> 随机灵感
              </button>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-40 p-4 bg-[#fcfcfc] border border-[#e5e5e0] rounded-2xl focus:outline-none focus:border-[#5A5A40] focus:ring-1 focus:ring-[#5A5A40] transition-all resize-none shadow-inner"
              placeholder="写下你的灵感..."
            />
          </div>
        </div>

        {/* 2. 字体排版 */}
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

        {/* 3. 背景与质感 */}
        <div className="flex flex-col gap-6 bg-white p-6 rounded-3xl border border-[#e5e5e0] shadow-sm">
          <div className="flex flex-col gap-3">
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
                  className={`w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center ${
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
                  className="w-10 h-10 rounded-full border-2 border-[#5A5A40] scale-110 overflow-hidden relative"
                  title="自定义图片"
                >
                  <img src={bgImage} alt="bg" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                </button>
              )}
            </div>
          </div>

          {bgImage && (
            <div className="flex flex-col gap-4 p-4 bg-[#fcfcfc] rounded-2xl border border-[#e5e5e0]">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs text-[#8a8a80] tracking-widest">背景模糊: {bgBlur}px</label>
                </div>
                <input type="range" min="0" max="20" value={bgBlur} onChange={(e) => setBgBlur(Number(e.target.value))} className="w-full accent-[#5A5A40]" />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs text-[#8a8a80] tracking-widest">背景暗化: {bgOverlay}%</label>
                </div>
                <input type="range" min="0" max="80" value={bgOverlay} onChange={(e) => setBgOverlay(Number(e.target.value))} className="w-full accent-[#5A5A40]" />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
              <Layers size={16} /> 纸张质感
            </label>
            <div className="flex gap-2">
              {TEXTURES.map((tex) => (
                <button
                  key={tex.id}
                  onClick={() => setTexture(tex.id)}
                  className={`flex-1 py-2 px-1 text-xs text-center rounded-xl border transition-all ${
                    texture === tex.id 
                      ? 'border-[#5A5A40] bg-[#5A5A40]/5 text-[#5A5A40]' 
                      : 'border-[#e5e5e0] hover:border-[#b5b5b0] text-[#8a8a80]'
                  }`}
                >
                  {tex.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest">留白边距: {padding}px</label>
            </div>
            <input 
              type="range" 
              min="16" max="80" 
              value={padding} 
              onChange={(e) => setPadding(Number(e.target.value))}
              className="w-full accent-[#5A5A40]"
            />
          </div>
        </div>

        {/* 4. 装饰与落款 */}
        <div className="flex flex-col gap-6 bg-white p-6 rounded-3xl border border-[#e5e5e0] shadow-sm">
          <div className="flex items-center justify-between">
            <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
              <Quote size={16} /> 语录装饰
            </label>
            <button 
              onClick={() => setShowQuotes(!showQuotes)}
              className={`w-10 h-6 rounded-full transition-colors relative ${showQuotes ? 'bg-[#5A5A40]' : 'bg-[#e5e5e0]'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${showQuotes ? 'left-5' : 'left-1'}`} />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest flex items-center gap-2">
              <Stamp size={16} /> 落款与日期
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="作者署名"
                className="flex-1 p-3 bg-[#fcfcfc] border border-[#e5e5e0] rounded-xl focus:outline-none focus:border-[#5A5A40] text-sm"
              />
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="日期"
                className="flex-1 p-3 bg-[#fcfcfc] border border-[#e5e5e0] rounded-xl focus:outline-none focus:border-[#5A5A40] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest">自定义水印</label>
            <input
              type="text"
              value={watermark}
              onChange={(e) => setWatermark(e.target.value)}
              placeholder="例如：@我的小红书"
              className="w-full p-3 bg-[#fcfcfc] border border-[#e5e5e0] rounded-xl focus:outline-none focus:border-[#5A5A40] text-sm"
            />
          </div>
        </div>
        
        <div className="text-center text-xs text-[#8a8a80] mt-4 pb-8">
          Designed for Literary Souls
        </div>
      </div>

      {/* Right Panel: Preview */}
      <div className="flex-1 flex items-center justify-center p-8 md:p-12 bg-[#e8e8e3] overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-white/20 blur-[100px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#5A5A40]/5 blur-[100px]" />
        </div>

        {/* Canvas Container */}
        <div 
          className="relative shadow-[0_20px_60px_rgba(0,0,0,0.1)] transition-all duration-300 ease-out w-full max-w-[500px] md:w-auto"
          style={{ 
            height: 'min(85vh, 800px)',
            maxHeight: `calc(100vw * ${aspectRatio.split('/')[1]} / ${aspectRatio.split('/')[0]} - 4rem)`,
            aspectRatio: aspectRatio,
          }}
        >
          {/* The actual element to be exported */}
          <div 
            ref={canvasRef}
            className={`w-full h-full overflow-hidden flex flex-col transition-colors duration-300 ${fontFamily} relative`}
            style={{ 
              backgroundColor: bgImage ? '#000' : theme.bg,
              color: theme.text,
              padding: `${padding}px`,
            }}
          >
            {/* Background Image Layer */}
            {bgImage && (
              <div className="absolute inset-0 z-0 overflow-hidden">
                <img 
                  src={bgImage} 
                  alt="Background" 
                  className="w-full h-full object-cover" 
                  style={{ 
                    filter: `blur(${bgBlur}px)`, 
                    transform: `scale(${1 + bgBlur/50})` // Prevent blurred edges from showing background
                  }} 
                />
                <div className="absolute inset-0" style={{ backgroundColor: `rgba(0,0,0,${bgOverlay / 100})` }} />
              </div>
            )}

            {/* Texture Layers */}
            {texture === 'noise' && (
              <div 
                className="absolute inset-0 z-0 opacity-[0.15] mix-blend-overlay pointer-events-none" 
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} 
              />
            )}
            {texture === 'paper' && (
              <div 
                className="absolute inset-0 z-0 opacity-[0.4] mix-blend-multiply pointer-events-none" 
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='paper'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.04' result='noise' /%3E%3CfeDiffuseLighting in='noise' lighting-color='%23fff' surfaceScale='2'%3E%3CfeDistantLight azimuth='45' elevation='60' /%3E%3C/feDiffuseLighting%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23paper)'/%3E%3C/svg%3E")` }} 
              />
            )}
            
            {/* Inner border for artistic feel */}
            <div 
              className="w-full h-full border transition-colors duration-300 flex flex-col relative z-10"
              style={{ borderColor: bgImage ? 'rgba(255,255,255,0.2)' : theme.border }}
            >
              {/* Quotes Decoration */}
              {showQuotes && (
                <div 
                  className="absolute top-2 left-4 text-8xl opacity-10 font-playfair leading-none select-none" 
                  style={{ color: bgImage ? '#ffffff' : theme.text }}
                >
                  "
                </div>
              )}

              {/* Content Area */}
              <div 
                ref={contentRef}
                className="flex-1 overflow-hidden flex flex-col justify-center"
                style={{
                  padding: `${padding * 0.8}px`,
                  textAlign,
                }}
              >
                <div 
                  ref={textRef}
                  className="whitespace-pre-wrap break-words relative z-10"
                  style={{
                    fontSize: `${fontSize}px`,
                    lineHeight,
                    color: bgImage ? '#ffffff' : theme.text,
                    textShadow: bgImage ? '0 2px 10px rgba(0,0,0,0.5)' : 'none',
                  }}
                >
                  {content || '写下你的灵感...'}
                </div>
              </div>
              
              {/* Footer Decorations */}
              <div 
                className="absolute bottom-0 left-0 w-full p-6 flex justify-between items-end"
                style={{ color: bgImage ? '#ffffff' : theme.text }}
              >
                <div className="text-xs tracking-widest opacity-40">
                  {watermark}
                </div>
                
                <div className="flex flex-col items-end gap-2">
                  {signature && (
                    <div 
                      className="px-2 py-1 border rounded-sm text-sm tracking-widest opacity-80" 
                      style={{ 
                        color: bgImage ? '#ffffff' : '#8B0000', 
                        borderColor: bgImage ? 'rgba(255,255,255,0.5)' : 'rgba(139,0,0,0.5)' 
                      }}
                    >
                      {signature}
                    </div>
                  )}
                  {date && (
                    <div className="text-xs opacity-60 font-playfair tracking-wider">
                      {date}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
