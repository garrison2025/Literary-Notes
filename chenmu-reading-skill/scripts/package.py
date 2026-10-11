"""ZIP release assets only. NEVER include owner's raw reference or chapter WAVs."""
from pathlib import Path
import argparse,zipfile,json,os
ITEMS=['video.mp4','cover.jpg','title.txt','description.txt','subtitles.srt','sources.json','scenes.json','qa.json','alignment_status.json']
def main():
    p=argparse.ArgumentParser();p.add_argument('--dir',required=True);p.add_argument('--out');args=p.parse_args()
    src=Path(args.dir);out=Path(args.out or str(src.with_suffix('.zip')))
    if not (src/'video.mp4').is_file():raise FileNotFoundError('No completed MP4')
    if not (src/'qa.json').is_file():raise FileNotFoundError('No QA report; cannot package')
    qa=json.loads((src/'qa.json').read_text(encoding='utf8'))
    if qa.get('status')!='PASS_TECHNICAL':raise RuntimeError('Video not approved for release: '+str(qa.get('status')))
    if not (src/'alignment_status.json').is_file():raise RuntimeError('No alignment status')
    a=json.loads((src/'alignment_status.json').read_text(encoding='utf8'))
    if not a.get('human_approved'):raise RuntimeError('Human listening review of alignment is required before release')
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for item in ITEMS:
            f=src/item
            if f.exists():z.write(f,arcname=item)
    print('Packaged',out,'size',out.stat().st_size)
if __name__=='__main__':main()
