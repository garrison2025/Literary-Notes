#!/usr/bin/env python3
"""Release quality gate; never reports an unverified caption track as passed."""
import argparse,json,re,subprocess,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from validate_job import check

def ff(*args):
    p=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-loglevel','error',*map(str,args)],capture_output=True,text=True)
    return p.returncode,p.stderr[-900:]
def media(path):
    p=subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)],capture_output=True,text=True,check=True)
    return json.loads(p.stdout)
def main():
    p=argparse.ArgumentParser();p.add_argument('--video',required=True);p.add_argument('--job',required=True);p.add_argument('--srt',required=True);p.add_argument('--report',required=True);p.add_argument('--timing');p.add_argument('--expected-duration',type=float);args=p.parse_args()
    video=Path(args.video);job=json.loads(Path(args.job).read_text(encoding='utf8'));srt=Path(args.srt)
    problems=[];warn=[]
    problems+=check(job,strict=False)
    if not video.is_file() or video.stat().st_size<30000:problems.append('Video missing or too small')
    if not srt.is_file():problems.append('SRT missing')
    if problems:
        result={'status':'FAIL','errors':problems,'warnings':warn};Path(args.report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');raise SystemExit(1)
    data=media(video);streams=data['streams'];vs=next((x for x in streams if x['codec_type']=='video'),None);aud=next((x for x in streams if x['codec_type']=='audio'),None)
    if not vs:problems.append('No video stream')
    else:
        if (vs['width'],vs['height'])!=(1080,1920):problems.append('Video is not 1080x1920')
        if vs['codec_name']!='h264':problems.append('Video codec not H264')
        fps=eval_fraction(vs.get('avg_frame_rate','0/1'))
        if abs(fps-30)>.1:problems.append(f'Frame rate {fps}')
    if not aud:problems.append('No audio stream')
    elif aud['codec_name']!='aac':problems.append('Audio not AAC')
    duration=float(data['format']['duration'])
    if args.expected_duration and abs(duration-args.expected_duration)>.7:problems.append('Duration mismatch')
    if not 145<=duration<=215:warn.append(f'Duration {duration:.1f}s outside target 150-210')
    rc,log=ff('-v','error','-xerror','-i',video,'-map','0:v:0','-f','null','-')
    if rc:problems.append('Full video decode failed: '+log)
    rc,log=ff('-v','error','-xerror','-i',video,'-map','0:a:0','-f','null','-')
    if rc:problems.append('Full audio decode failed: '+log)
    content=srt.read_text(encoding='utf-8-sig');parts=re.split(r'\n\s*\n',content.strip())
    captions=[]
    for part in parts:
        lines=part.strip().splitlines()
        if len(lines)<3:continue
        m=re.fullmatch(r'(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})',lines[1].strip())
        if not m:problems.append('Invalid SRT timestamp: '+lines[1]);continue
        nums=list(map(int,m.groups()));a=nums[0]*3600+nums[1]*60+nums[2]+nums[3]/1000;b=nums[4]*3600+nums[5]*60+nums[6]+nums[7]/1000
        if not a<b or b>duration+.75:problems.append('SRT cue invalid duration')
        captions.append((a,b,''.join(lines[2:])))
    if not captions:problems.append('No captions')
    alltext=''.join(re.sub(r'[\s\W]','',x[2]) for x in captions)
    script=''.join(re.sub(r'[\s\W]','',chap['narration']) for chap in job['chapters'])
    if alltext!=script:problems.append(f'Caption text does not exactly match narration ({len(alltext)} vs {len(script)})')
    # CJK fixed caption card check using actual rendered frames; check all cue midpoints.
    # Sampling ALL captions can take tens of seconds; user-facing mandatory QA.
    max_samples=180
    points=[(a+b)/2 for a,b,_ in captions]
    if len(points)>max_samples:
        warn.append('More than 180 captions; sampled subset');points=points[::max(1,len(points)//max_samples)]
    card_errors=[]
    from io import BytesIO
    for k,t in enumerate(points):
        pr=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-loglevel','error','-ss',f'{t:.3f}','-i',str(video),'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1'],capture_output=True)
        if pr.returncode or not pr.stdout:
            card_errors.append([k,'could not extract frame']);continue
        im=Image.open(BytesIO(pr.stdout)).convert('RGB').resize((720,1280))
        a=np.array(im,dtype=np.uint8)
        # Center of caption card must contain pale text pixels and teal card border.
        textregion=a[1045:1190,90:635]
        whites=np.sum((textregion[:,:,0]>200)&(textregion[:,:,1]>205)&(textregion[:,:,2]>200))
        bord=a[1031:1042,70:650]
        teal=np.sum((bord[:,:,1]>80)&(bord[:,:,0]<125)&(bord[:,:,2]<180))
        if whites<55:card_errors.append([k,'No clearly visible white glyph pixels inside subtitle panel',int(whites)])
        if teal<40:card_errors.append([k,'Subtitle panel border not detected',int(teal)])
    if card_errors:problems.append(f'Caption-in-frame checks failed at {len(card_errors)} samples')
    status='PASS_TECHNICAL'
    alignp=Path(args.timing) if args.timing else video.parent/'alignment_status.json'
    astatus={}
    if alignp.exists():astatus=json.loads(alignp.read_text(encoding='utf8'))
    if astatus.get('status')!='ctc_candidate_needs_listening_review' or not astatus.get('human_approved'):
        warn.append('Timing has NOT passed human-reviewed word/character-level sync verification')
        status='NEEDS_MANUAL_TIMING_REVIEW' if not problems else 'FAIL'
    if not job.get('music_rights_checked',False):warn.append('Publishing blocked until background music license marked verified')
    if not job.get('ai_declaration_prepared',False):warn.append('AI declaration not confirmed for Douyin')
    result={'status':'FAIL' if problems else status,'file':video.name,'bytes':video.stat().st_size,'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'duration':duration,'fps':eval_fraction(vs.get('avg_frame_rate','0/1')) if vs else None,'size':(vs['width'],vs['height']) if vs else None,'captions_total':len(captions),'caption_frames_inspected':len(points),'caption_errors':card_errors[:40],'errors':problems,'warnings':warn,'alignment':astatus}
    Path(args.report).parent.mkdir(parents=True,exist_ok=True);Path(args.report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps({'status':result['status'],'caption_frames_checked':len(points),'errors':problems,'warnings':warn},ensure_ascii=False,indent=2))
    if problems:raise SystemExit(1)

def eval_fraction(s):
    try:
        a,b=s.split('/');return float(a)/float(b)
    except Exception:return float(s)
if __name__=='__main__':main()