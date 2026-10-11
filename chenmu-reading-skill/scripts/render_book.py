#!/usr/bin/env python3
"""Generic evidence-backed book narration to frame-by-frame Douyin video.

INPUT: original book JSON + separately generated, owner-consented chapter WAVs.
No static photograph panning. No duplicated subtitle layers. 1 caption card per frame.
"""
from __future__ import annotations
import argparse, json, math, re, shutil, subprocess, sys, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import soundfile as sf
from validate_job import check

W,H,FPS,SR=720,1280,30,24000
PALETTE=[(11,28,43),(17,36,53),(18,38,52),(15,33,49)]
GOLD=(249,180,101);MINT=(102,221,174);WHITE=(247,250,246);DIM=(170,195,202)
FONTDIRS=['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']
def font(n,bold=True):
    x=FONTDIRS[0 if bold else 1]
    if not Path(x).exists():
        for v in FONTDIRS:
            if Path(v).exists():x=v;break
    return ImageFont.truetype(x,n)
def smooth(v):
    x=max(0.,min(1.,v));return x*x*(3-2*x)
def clamp(v,a,b):return max(a,min(b,v))
def center(d,y,text,f,fill):
    box=d.textbbox((0,0),text,font=f);w=box[2]-box[0];d.text(((W-w)//2,y),text,font=f,fill=fill)
def wrap(text,maxlen=12):
    # The renderer does not trust long unbounded caption lines.
    units=[text[i:i+maxlen] for i in range(0,len(text),maxlen)]
    return units[:2]
def subcues(chap_text):
    """Semantic caption chunks, not arbitrary N-character wrapping."""
    groups=[];start=0;buf=''
    for i,c in enumerate(chap_text):
        buf+=c
        if c in '，。？！；：,!?;:' or len(buf)>=16:
            if buf.strip():groups.append((start,i+1,buf.strip()))
            start=i+1;buf=''
    if buf.strip():groups.append((start,len(chap_text),buf.strip()))
    out=[]
    for a,b,s in groups:
        if len(s)>24:
            mid=a+len(s)//2
            out.extend([(a,mid,chap_text[a:mid]),(mid,b,chap_text[mid:b])])
        else:out.append((a,b,s))
    return out

def read_audio(job,voice_dir):
    chapters=[];meta=[];pos=0
    for i,_ in enumerate(job['chapters']):
        wav=Path(voice_dir)/f'voice_{i:02}.wav'
        if not wav.is_file():raise FileNotFoundError(f'Chapter {i} WAV missing: {wav}; do NOT substitute public voice')
        a,sr=sf.read(wav,dtype='float32')
        if a.ndim>1:a=a.mean(axis=1)
        if sr!=SR:
            from scipy.signal import resample_poly
            from math import gcd
            g=gcd(sr,SR);a=resample_poly(a,SR//g,sr//g).astype('float32')
        if len(a)<SR*3:raise ValueError(f'Chapter {i} audio abnormally short')
        chapters.append(a)
        meta.append({'index':i,'start':pos/SR,'duration':len(a)/SR,'end':(pos+len(a))/SR})
        pos+=len(a)
        if i<len(job['chapters'])-1:pos+=int(SR*.28)
    total=np.zeros(pos,dtype=np.float32)
    for m,a in zip(meta,chapters):total[int(round(m['start']*SR)):int(round(m['start']*SR))+len(a)]=a
    return total,meta

def music_mix(voice):
    n=len(voice);t=np.arange(n,dtype=np.float32)/SR
    # All musical tones are synthesized mathematically. No copyrighted samples.
    music=np.zeros(n,dtype=np.float32)
    root=[174.61,220,261.626,196]
    dur=n/SR;beat=60/84.;chord_time=4*beat
    for i in range(math.ceil(dur/chord_time)):
        a=int(i*chord_time*SR);b=min(n,a+int(chord_time*SR));
        if b<=a:continue
        ts=np.arange(b-a,dtype=np.float32)/SR
        f=root[i%4];en=np.minimum(1,ts/.42)*np.minimum(1,(b-a-1-np.arange(b-a))/(.46*SR))
        en=np.maximum(0,en)
        music[a:b]+=(.35*np.sin(2*np.pi*f*ts)+.18*np.sin(2*np.pi*(f*1.5)*ts)+.12*np.sin(2*np.pi*(f*2)*ts))*en
    # The point is melodic background rather than loud mechanical beat.
    pulse=(np.sin(2*np.pi*(1/beat)*t)*.5+.5)**10
    music+=.045*pulse*np.sin(2*np.pi*110*t)
    block=max(1,int(.075*SR));energy=np.maximum(np.array([float(np.sqrt(np.mean(voice[i:i+block]**2))) for i in range(0,n,block)],dtype=np.float32),1e-4)
    rms=np.repeat(energy,block)[:n]
    reduction=np.where(rms>.018,.25,.7)
    bed=music*reduction*.020
    voice=voice.copy();v_rms=np.sqrt(np.mean(voice*voice)+1e-10)
    voice*=min(2.0,.095/max(v_rms,.001))
    left=voice+bed*.95;right=voice+bed*1.05
    stereo=np.stack([left,right],axis=1)
    peak=max(.0001,float(np.max(np.abs(stereo))))
    if peak>.80:stereo*=.80/peak
    return stereo.astype('float32')

def locate(time_meta,alignment,job):
    scenes=[];subs=[];aligned=bool(alignment)
    for m,chapter in zip(time_meta,job['chapters']):
        i=m['index'];t0=m['start'];dur=m['duration'];text=chapter['narration'];total=max(1,len(text))
        table=None
        if alignment:
            obj=alignment.get('chapters',{}).get(str(i),{});table={z['index']:z for z in obj.get('timing',[])}
            if not table:raise ValueError(f'No usable CTC aligned characters for chapter {i}')
        def point(k,end=False):
            if table:
                hits=[x for index,x in table.items() if index<=k] if end else [x for index,x in table.items() if index>=k]
                if hits:return t0+(max(hits,key=lambda x:x['index'])['end'] if end else min(hits,key=lambda x:x['index'])['start'])
            return t0+dur*k/total
        off=0
        for s in chapter['scenes']:
            num=len(s['text']);aa=point(off);bb=point(off+num-1,end=True)
            if bb<=aa:bb=aa+.2
            scenes.append({**s,'start':aa,'end':min(m['end'],bb),'chapter':i})
            off+=num
        for a,b,s in subcues(text):
            aa=point(a);bb=point(b-1,end=True)
            if bb<=aa:bb=aa+.20
            subs.append({'start':aa,'end':min(m['end'],bb),'text':s,'chapter':i})
    return scenes,subs,'ctc_candidate_needs_listening_review' if aligned else 'estimate_unverified'

def draw_stick(d,x,y,t,pose=0,scale=1):
    swing=math.sin(t*10);color=MINT
    r=int(28*scale);cx,cy=int(x),int(y)
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(237,189,143))
    shoulder=(cx,cy+int(44*scale));hip=(cx,cy+int(148*scale))
    d.line([shoulder,hip],fill=color,width=int(16*scale))
    p=pose%3
    if p==0:
        hands=[(cx-int(84*scale),cy+int(95*scale)+int(8*swing)),(cx+int(74*scale),cy+int(90*scale)-int(9*swing))]
    elif p==1:hands=[(cx-int(45*scale),cy+int(30*scale)),(cx+int(89*scale),cy+int(46*scale)+int(8*swing))]
    else:hands=[(cx-int(50*scale),cy+int(132*scale)),(cx+int(50*scale),cy+int(132*scale))]
    for pt in hands:d.line([shoulder,pt],fill=color,width=int(11*scale))
    for mul in [-1,1]:d.line([hip,(cx+int(mul*64*scale+swing*10*mul),cy+int(258*scale))],fill=(216,225,229),width=int(13*scale))

def art(d,action,t,p,scene):
    p=smooth(p);cx=360;Y=560
    # True object-level articulated/simulated motion, not shifting background photos.
    if action=='reading':
        draw_stick(d,210,470,t,1,.8)
        d.rounded_rectangle((365,450,600,770),radius=21,fill=(222,226,202),outline=(75,119,123),width=5)
        flip=abs(math.cos(2*math.pi*p*2))
        d.polygon([(485,463),(485+100*flip,474),(485+98*flip,753),(485,742)],fill=(252,244,220))
        d.line((485,455,485,764),fill=(70,135,145),width=6)
        for i in range(5):d.line((389,508+i*43,462,508+i*43),fill=(96,125,124),width=3)
        center(d,810,'每天读一页',font(39),GOLD)
    elif action=='calendar':
        d.rounded_rectangle((150,355,566,821),radius=30,fill=(239,243,223))
        d.rectangle((150,355,566,435),fill=MINT)
        center(d,370,'习惯打卡',font(39),PALETTE[0])
        for j in range(20):
            x=186+(j%5)*76;y=462+(j//5)*78
            d.rounded_rectangle((x,y,x+61,y+59),radius=8,fill=(194,210,199))
            if j<int(p*20):d.line([(x+8,y+30),(x+23,y+44),(x+50,y+10)],fill=(18,132,109),width=7,joint='curve')
    elif action=='plant':
        x=360;y=815;h=260*p
        d.ellipse((200,818,520,851),fill=(71,94,105))
        d.line((x,y,x+int(7*math.sin(t*3)),y-h),fill=(106,200,138),width=13)
        for j in range(4):
            if p>(j+1)/5:
                yy=y-h*(j+1)/5;ss=(-1)**j
                d.ellipse((x+ss*25-65,yy-42,x+ss*25+65,yy+1),fill=(96,202,133))
        d.ellipse((x-13,y-h-13,x+13,y-h+13),fill=(155,239,163))
    elif action=='clock':
        d.ellipse((172,375,547,750),fill=(234,239,228),outline=(93,167,151),width=10)
        for j in range(12):
            a=j*math.pi/6;x=360+163*math.sin(a);y=562-163*math.cos(a)
            d.ellipse((x-5,y-5,x+5,y+5),fill=(56,78,84))
        d.line((360,562,360+110*math.cos(math.pi*p*1.25),562-110*math.sin(math.pi*p*1.25)),fill=(30,115,108),width=13)
        d.line((360,562,360+135*math.cos(p*2*math.pi),562+135*math.sin(p*2*math.pi)),fill=(222,116,92),width=7)
        center(d,796,'先做两分钟',font(44),GOLD)
    elif action=='steps':
        for j in range(3):
            x=100+j*167;y=795-j*113
            d.rectangle((x,y,x+165,850),fill=[(63,141,144),(70,168,146),(94,210,161)][j])
        xx=125+440*p; yy=796-(int(p*2.99))*113-275
        draw_stick(d,xx,yy,t,0,.48)
    elif action=='phone':
        draw_stick(d,195,425,t,2,.72)
        d.rounded_rectangle((415,375,570,790),radius=35,fill=(58,77,99),outline=(150,192,201),width=6)
        d.rounded_rectangle((431,432,553,690),radius=11,fill=(185,211,206))
        for j in range(3):
            y=466+j*79;d.rounded_rectangle((445,y,538,y+55),radius=10,fill=[GOLD,MINT,(112,171,220)][j])
        d.line((430,600,550-45*p,400+120*p),fill=(215,84,81),width=12)
    elif action=='identity':
        draw_stick(d,300,438,t,1,.86)
        d.rounded_rectangle((400,470,628,715),radius=25,fill=(42,78,85),outline=MINT,width=4)
        d.text((428,499),'我是一个',font=font(30),fill=WHITE)
        d.text((426,555),'爱读书',font=font(42),fill=GOLD)
        d.text((434,625),'的人',font=font(31),fill=WHITE)
        d.ellipse((590,650-40*p,619,679-40*p),fill=MINT)
    elif action in ('walking','restart'):
        draw_stick(d,180+300*p,470,t,0,.87)
        d.line((50,824,655,824),fill=(74,115,124),width=8)
        for j in range(7):
            x=90+j*80;d.line((x,824,x+18,824-18),fill=MINT if j<7*p else (71,98,104),width=8)
        if action=='restart':center(d,870,'中断了，也能重新开始',font(31),GOLD)
    elif action in ('habit','goals'):
        labels=['提示','行动','奖励'] if action=='habit' else ['目标','系统','行动']
        for i,s in enumerate(labels):
            x=75+i*212;y=445-int(40*smooth(p*3-i))
            d.rounded_rectangle((x,y,x+195,y+230),radius=21,fill=[(47,109,119),(53,153,139),(202,151,89)][i])
            d.text((x+25,y+67),s,font=font(39),fill=WHITE)
            if i<2:d.line([(x+165,y+181),(x+210,y+181)],fill=WHITE,width=6)
    else: # chart
        d.line((70,818,660,818),fill=(98,137,149),width=5)
        d.line((91,812,91,385),fill=(98,137,149),width=5)
        points=[]
        for i in range(45):
            x=100+i*12.;y=790-315*((i/44)**1.8)*p-18*math.sin(i*.21+t)
            points.append((x,y))
        d.line(points,fill=MINT,width=11,joint='curve')
        center(d,854,'每天进步一点点',font(33),GOLD)

def render_frame(t,job,scenes,cues):
    # Every frame fully clears canvas: no old caption remnants / double overlays.
    item=scenes[0]
    for x in scenes:
        if x['start']<=t:
            item=x
        else:
            break
    chapter=item['chapter'];action=item['action'];p=(t-item['start'])/max(.25,item['end']-item['start'])
    im=Image.new('RGB',(W,H),PALETTE[chapter%len(PALETTE)]);d=ImageDraw.Draw(im)
    for y in range(100,950,95):
        d.line((0,y,W,y+2),fill=(25,47,62),width=2)
    d.rounded_rectangle((32,62,294,116),radius=24,fill=(36,72,80))
    d.ellipse((47,79,72,104),fill=MINT)
    d.text((85,68),job.get('brand','陈慕读书'),font=font(29),fill=WHITE)
    head=item.get('headline','');head_lines=wrap(head,11)
    for i,s in enumerate(head_lines):center(d,160+i*67,s,font(52),WHITE if i==0 else GOLD)
    d.line((61,320,659,320),fill=(53,80,99),width=4)
    art(d,action,t,p,item)
    d.text((43,912),f'{chapter+1:02d} / {len(job["chapters"]):02d}  {job["book_title"]}',font=font(25),fill=DIM)
    # EXACTLY one caption card, fixed inner bounding region.
    d.rectangle((0,1008,W,1223),fill=(11,25,38))
    d.rounded_rectangle((38,1030,683,1197),radius=24,fill=(15,43,50),outline=(81,155,146),width=3)
    d.rounded_rectangle((54,1047,64,1181),radius=4,fill=GOLD)
    active=None
    for c in cues:
        if c['start']-.01<=t<c['end']+.10:
            active=c;break
    if active:
        text=active['text'].strip()
        lines=wrap(text,12)
        if len(text)>24:lines=wrap(text[:24],12)
        f=font(40 if len(text)>20 else 44)
        start_y=1070 if len(lines)==1 else 1057
        for j,line in enumerate(lines):
            bbox=d.textbbox((0,0),line,font=f);tw=bbox[2]-bbox[0]
            d.text((min(670-tw,max(90,(W-tw)//2)),start_y+j*60),line,font=f,fill=WHITE)
    return im

def srt_time(sec):
    millis=max(0,round(sec*1000));h=millis//3600000;m=(millis%3600000)//60000;s=(millis%60000)//1000;ms=millis%1000
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
def draw_cover(job,path):
    im=Image.new('RGB',(1080,1920),(12,31,47));d=ImageDraw.Draw(im)
    F=lambda n:font(int(n))
    d.rounded_rectangle((84,120,560,230),radius=50,fill=(38,76,79))
    d.text((135,141),job.get('brand','陈慕读书'),font=font(62),fill=WHITE)
    line1=job['title'];units=[line1[x:x+9] for x in range(0,min(len(line1),28),9)]
    y=380
    for i,line in enumerate(units[:3]):
        d.text((92,y+i*132),line,font=font(92 if i<2 else 79),fill=WHITE if i<2 else GOLD)
    d.rounded_rectangle((110,990,972,1515),radius=55,fill=(27,60,68),outline=(63,130,129),width=6)
    d.polygon([(180,1100),(500,1050),(512,1394),(202,1460)],fill=(211,239,223))
    d.polygon([(523,1055),(850,1109),(842,1444),(512,1394)],fill=(237,212,150))
    d.line((512,1063,512,1394),fill=(97,151,136),width=12)
    d.text((155,1595),'3分钟读懂一本书',font=F(68),fill=MINT)
    d.text((157,1725),job.get('book_title',''),font=F(62),fill=WHITE)
    im.save(path,quality=94)

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--job',required=True);ap.add_argument('--voice-dir');ap.add_argument('--audio-file');ap.add_argument('--alignment');ap.add_argument('--out-dir',required=True);ap.add_argument('--preview-seconds',type=float,default=None);ap.add_argument('--preview-only',action='store_true');args=ap.parse_args()
    job=json.loads(Path(args.job).read_text(encoding='utf-8'))
    errors=check(job,strict=not args.preview_only)
    if errors:raise ValueError('; '.join(errors))
    if not args.alignment and not args.preview_only:raise ValueError('Production requires CTC timing candidate and human review; use --preview-only for estimated preview')
    if not args.voice_dir and not args.audio_file:raise ValueError('Provide voice-dir chapter WAVs or a 1-chapter audio-file')
    dest=Path(args.out_dir);dest.mkdir(parents=True,exist_ok=True)
    if args.audio_file:
        if len(job['chapters'])!=1:raise ValueError('--audio-file only with a 1-chapter job')
        a,s=sf.read(args.audio_file,dtype='float32');a=a.mean(axis=1) if a.ndim>1 else a
        if s!=SR:
            from scipy.signal import resample_poly
            from math import gcd
            g=gcd(s,SR);a=resample_poly(a,SR//g,s//g).astype('float32')
        if len(a)<SR*3:raise ValueError('Audio file too short')
        voice=a;meta=[{'index':0,'start':0.,'duration':len(a)/SR,'end':len(a)/SR}]
    else:voice,meta=read_audio(job,args.voice_dir)
    alignment=json.loads(Path(args.alignment).read_text(encoding='utf-8')) if args.alignment else None
    if alignment and len(alignment.get('chapters',{}))<len(job['chapters']):raise ValueError('Alignment incomplete')
    scenes,cues,timing_status=locate(meta,alignment,job)
    duration=len(voice)/SR
    if args.preview_seconds:duration=min(duration,args.preview_seconds)
    frames=math.ceil(duration*FPS)
    if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):raise RuntimeError('ffmpeg and ffprobe required')
    audio=mix=music_mix(voice[:int(duration*SR)])
    sf.write(dest/'master_audio.wav',mix,SR)
    draw_cover(job,dest/'cover.jpg')
    (dest/'title.txt').write_text(job['title'],encoding='utf8')
    (dest/'description.txt').write_text(job['description'],encoding='utf8')
    (dest/'sources.json').write_text(json.dumps(job['sources'],ensure_ascii=False,indent=2),encoding='utf8')
    (dest/'scenes.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2),encoding='utf8')
    (dest/'subtitles.srt').write_text(''.join(f'{i}\n{srt_time(c["start"])} --> {srt_time(min(c["end"],duration))}\n{c["text"]}\n\n' for i,c in enumerate(cues,1) if c['start']<duration),encoding='utf8')
    (dest/'alignment_status.json').write_text(json.dumps({'status':timing_status,'human_approved':bool(alignment and alignment.get('verified_by_human')),'scenes':len(scenes),'captions':len(cues),'duration':round(duration,3)},ensure_ascii=False,indent=2),encoding='utf8')
    output=dest/'video.mp4'
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','pipe:0','-i',str(dest/'master_audio.wav'),'-filter:v','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-threads','3','-crf','19','-pix_fmt','yuv420p','-r',str(FPS),'-c:a','aac','-b:a','192k','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ac','2','-movflags','+faststart','-shortest',str(output)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE)
    try:
        for n in range(frames):
            pic=render_frame((n+.5)/FPS,job,scenes,cues)
            proc.stdin.write(pic.tobytes())
            if n%240==0:print(f'Rendering {n}/{frames}',flush=True)
    except (Exception,BrokenPipeError):
        proc.stdin.close();msg=proc.stderr.read();proc.wait();raise RuntimeError(f'Render failed: {msg.decode("utf8",errors="replace")[-2000:]}')
    proc.stdin.close();msg=proc.stderr.read();code=proc.wait()
    if code:raise RuntimeError(msg.decode('utf8',errors='replace')[-2000:])
    print('CREATED',output,output.stat().st_size,'Duration',round(duration,2),'Timing',timing_status)
    # Do not include private per-chapter voice samples in release output.

if __name__=='__main__':main()