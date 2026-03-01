import React, { useState, useRef, useLayoutEffect } from 'react';
import { toPng, toBlob } from 'html-to-image';
import { Download, Copy, Sparkles, Type, AlignLeft, AlignCenter, AlignRight, Palette, Image as ImageIcon, Layout, Stamp, Quote, Loader2 } from 'lucide-react';

const FONTS = [
  { name: '高级大明', value: 'font-editorial', label: '杂志排版' },
  { name: '诗意细明', value: 'font-poetic', label: '纤细柔美' },
  { name: '日系硬笔', value: 'font-pen', label: '手写温度' },
  { name: '古典复古', value: 'font-classic', label: '传统韵味' },
  { name: '极简黑体', value: 'font-clean', label: '现代留白' },
  { name: '霞鹜文楷', value: 'font-lxgw', label: '温润如玉' },
  { name: '悠哉手写', value: 'font-yozai', label: '自然随性' },
  { name: '得意黑体', value: 'font-smiley', label: '文艺现代' },
  { name: '霞鹜漫黑', value: 'font-bright', label: '清新手绘' },
  { name: '站酷小薇', value: 'font-xiaowei', label: '清秀婉约' },
  { name: '龙藏书法', value: 'font-longcang', label: '飘逸行书' },
  { name: '思源宋体', value: 'font-noto-serif', label: '经典优雅' },
  { name: '奇异圆宋', value: 'font-kiwi', label: '可爱圆润' },
  { name: '治愈圆体', value: 'font-zen-maru', label: '温和柔软' },
  { name: '现代圆体', value: 'font-mplus', label: '饱满清晰' },
  { name: '古印宋', value: 'font-guyinsong', label: '古印宋' },
  { name: '雏明朝', value: 'font-hinamincho', label: 'ひな明朝' },
  { name: '梅雨煎茶', value: 'font-meiyujiancha', label: '梅雨煎茶' },
  { name: '后现代体', value: 'font-houxiandai', label: '后现代体' },
  { name: '新青年体', value: 'font-xinqingnian', label: '新青年体' },
  { name: '悠然体', value: 'font-youran', label: '悠然体' },
  { name: '苍穹体', value: 'font-cangqiong', label: '苍穹体' },
  { name: '江湖体', value: 'font-jianghu', label: '江湖体' },
  { name: '魏碑', value: 'font-weibei', label: '魏碑' },
  { name: '简正隶黑', value: 'font-jianzhenglhei', label: '简正隶黑' },
  { name: '牌匾宋', value: 'font-paibiansong', label: '牌匾宋' },
  { name: '飞扬行书', value: 'font-feiyangxingshu', label: '飞扬行书' },
  { name: '爨宝子碑', value: 'font-cuanbaozi', label: '爨宝子碑' },
  { name: '唐朝体', value: 'font-tangchao', label: '唐朝体' },
  { name: '剪映咏梅', value: 'font-jianyingyongmei', label: '剪映咏梅' },
  { name: '榜楷体', value: 'font-bangkai', label: '榜楷体' },
  { name: '云魅手书', value: 'font-yunmeishoushu', label: '云魅手书' },
  { name: '启功行楷', value: 'font-qigongxingkai', label: '启功行楷' },
  { name: '拙书', value: 'font-zhuoshu', label: '拙书' },
  { name: '风波灵龙', value: 'font-fengbolinglong', label: '风波灵龙' },
  { name: '隽永', value: 'font-juanyong', label: '隽永' },
  { name: '刘炳森', value: 'font-liubingsen', label: '刘炳森' },
  { name: '思源粗黑', value: 'font-bold-noto-sans font-black', label: '极粗无衬线' },
  { name: '思源粗宋', value: 'font-bold-noto-serif font-black', label: '极粗衬线体' },
  { name: '站酷快乐粗', value: 'font-bold-zcool-kuaile font-bold', label: '粗体活泼黑' },
  { name: '站酷黄油粗', value: 'font-bold-zcool-huangyou font-bold', label: '粗体几何黑' },
  { name: '现代特粗圆', value: 'font-bold-mplus-rounded font-black', label: '特粗圆体' },
  { name: '日系特粗圆', value: 'font-bold-zen-maru font-black', label: '特粗日系圆' },
  { name: '特粗明朝', value: 'font-bold-shippori font-extrabold', label: '特粗日系宋' },
  { name: '雷鬼粗体', value: 'font-bold-reggae font-bold', label: '力量感粗黑' },
  { name: '游星粗体', value: 'font-bold-yusei font-bold', label: '马克笔粗体' },
  { name: '马善政粗楷', value: 'font-bold-mashan font-bold', label: '粗犷毛笔字' },
];

const THEMES = [
  { name: '奶油', bg: '#FDFBF7', text: '#3A3A3A', border: '#EAE5D9' },
  { name: '墨绿', bg: '#2C3E35', text: '#F0EBE1', border: '#3A5246' },
  { name: '宣纸', bg: '#F4F1E1', text: '#2B2B2B', border: '#E3DECD' },
  { name: '暗夜', bg: '#1A1A1A', text: '#E5E5E5', border: '#333333' },
  { name: '玫瑰', bg: '#F9F0F0', text: '#4A3B3B', border: '#E8DADA' },
];

const TEXTURES = [
  { name: '纯色', value: 'none' },
  { name: '水彩纸', value: 'url("https://api.allorigins.win/raw?url=https%3A%2F%2Fwww.transparenttextures.com%2Fpatterns%2Fcream-paper.png")' },
  { name: '粗糙皮纸', value: 'url("https://api.allorigins.win/raw?url=https%3A%2F%2Fwww.transparenttextures.com%2Fpatterns%2Fstucco.png")' },
  { name: '宣纸纹理', value: 'url("https://api.allorigins.win/raw?url=https%3A%2F%2Fwww.transparenttextures.com%2Fpatterns%2Frice-paper.png")' },
  { name: '复古信纸', value: 'url("https://api.allorigins.win/raw?url=https%3A%2F%2Fwww.transparenttextures.com%2Fpatterns%2Flined-paper.png")' },
  { name: '手账网格', value: 'url("https://api.allorigins.win/raw?url=https%3A%2F%2Fwww.transparenttextures.com%2Fpatterns%2Fnotebook.png")' },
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

function useLocalStorage<T>(key: string, initialValue: T | (() => T)) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        return JSON.parse(item);
      }
      return initialValue instanceof Function ? initialValue() : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue instanceof Function ? initialValue() : initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue] as const;
}

export default function App() {
  const [content, setContent] = useLocalStorage('wenyi_content', INSPIRATIONS[0]);
  const [fontSize, setFontSize] = useLocalStorage('wenyi_fontSize', 24);
  const [fontFamily, setFontFamily] = useLocalStorage('wenyi_fontFamily', FONTS[0].value);
  const [theme, setTheme] = useLocalStorage('wenyi_theme', THEMES[0]);
  const [textAlign, setTextAlign] = useLocalStorage<'left' | 'center' | 'right'>('wenyi_textAlign', 'left');
  const [lineHeight, setLineHeight] = useLocalStorage('wenyi_lineHeight', 1.8);
  const [padding, setPadding] = useLocalStorage('wenyi_padding', 32);
  const [bgImage, setBgImage] = useLocalStorage<string | null>('wenyi_bgImage', null);
  const [texture, setTexture] = useLocalStorage('wenyi_texture', TEXTURES[0].value);
  
  // New States
  const [aspectRatio, setAspectRatio] = useLocalStorage('wenyi_aspectRatio', '9/16');
  const [bgBlur, setBgBlur] = useLocalStorage('wenyi_bgBlur', 0);
  const [bgOverlay, setBgOverlay] = useLocalStorage('wenyi_bgOverlay', 20);
  const [signature, setSignature] = useLocalStorage('wenyi_signature', '');
  const [date, setDate] = useLocalStorage('wenyi_date', () => {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  });
  const [watermark, setWatermark] = useLocalStorage('wenyi_watermark', '');
  const [showQuotes, setShowQuotes] = useLocalStorage('wenyi_showQuotes', false);
  const [textColor, setTextColor] = useLocalStorage('wenyi_textColor', '');
  const [fontWeight, setFontWeight] = useLocalStorage('wenyi_fontWeight', 400);
  
  // Loading states
  const [isExporting, setIsExporting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);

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
  }, [content, fontSize, lineHeight, padding, fontFamily, textAlign, theme, bgImage, aspectRatio, showQuotes, signature, date, watermark, textColor, fontWeight]);

  const handleExport = async () => {
    if (canvasRef.current && !isExporting && !isCopying) {
      setIsExporting(true);
      try {
        await document.fonts.ready;
        // 预渲染一次，解决 html-to-image 首次渲染可能丢失外部字体的问题
        await toPng(canvasRef.current, { pixelRatio: 1, useCORS: true });
        
        // 实际渲染
        const dataUrl = await toPng(canvasRef.current, { pixelRatio: 2, useCORS: true });
        const link = document.createElement('a');
        link.download = `文艺便签-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Failed to export image', err);
        alert('保存失败，请稍后重试。');
      } finally {
        setIsExporting(false);
      }
    }
  };

  const handleCopy = async () => {
    if (canvasRef.current && !isExporting && !isCopying) {
      setIsCopying(true);
      try {
        await document.fonts.ready;
        // 预渲染一次
        await toBlob(canvasRef.current, { pixelRatio: 1, useCORS: true });
        
        // 实际渲染
        const blob = await toBlob(canvasRef.current, { pixelRatio: 2, useCORS: true });
        if (blob) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          alert('已成功复制到剪贴板！');
        }
      } catch (err) {
        console.error('Failed to copy image', err);
        alert('复制失败，请尝试直接保存图片。');
      } finally {
        setIsCopying(false);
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
              disabled={isCopying || isExporting}
              className="flex items-center gap-2 bg-white text-[#5A5A40] border border-[#5A5A40] px-3 py-2 rounded-full hover:bg-[#5A5A40]/5 transition-colors shadow-sm text-sm tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
              title="复制图片"
            >
              {isCopying ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
            </button>
            <button 
              onClick={handleExport}
              disabled={isCopying || isExporting}
              className="flex items-center gap-2 bg-[#5A5A40] text-white px-4 py-2 rounded-full hover:bg-[#4a4a35] transition-colors shadow-sm text-sm tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isExporting ? '处理中...' : '保存'}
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
              <label className="text-sm text-[#8a8a80] tracking-widest">字体粗细: {fontWeight}</label>
            </div>
            <input 
              type="range" 
              min="100" max="900" step="100"
              value={fontWeight} 
              onChange={(e) => setFontWeight(Number(e.target.value))}
              className="w-full accent-[#5A5A40]"
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-[#8a8a80] tracking-widest">字体颜色</label>
              {textColor && (
                <button 
                  onClick={() => setTextColor('')}
                  className="text-xs text-[#5A5A40] hover:underline"
                >
                  恢复默认
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input 
                type="color" 
                value={textColor || (bgImage ? '#ffffff' : theme.text)} 
                onChange={(e) => setTextColor(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border-0 p-0"
              />
              <span className="text-sm text-[#8a8a80]">{textColor || '默认颜色'}</span>
            </div>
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

          <div className="flex flex-col gap-3">
            <label className="text-sm text-[#8a8a80] tracking-widest">纸张纹理</label>
            <div className="grid grid-cols-3 gap-2">
              {TEXTURES.map((t) => (
                <button
                  key={t.name}
                  onClick={() => setTexture(t.value)}
                  className={`p-2 rounded-xl border text-center transition-all text-sm ${
                    texture === t.value 
                      ? 'border-[#5A5A40] bg-[#5A5A40]/5 text-[#5A5A40]' 
                      : 'border-[#e5e5e0] hover:border-[#b5b5b0] text-[#8a8a80]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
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

            {/* Texture Layer */}
            {!bgImage && texture !== 'none' && (
              <div 
                className="absolute inset-0 z-0 opacity-60"
                style={{ backgroundImage: texture }}
              />
            )}
            
            {/* Inner border for artistic feel */}
            <div 
              className="w-full h-full transition-colors duration-300 flex flex-col relative z-10"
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
                    color: textColor || (bgImage ? '#ffffff' : theme.text),
                    fontWeight,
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
