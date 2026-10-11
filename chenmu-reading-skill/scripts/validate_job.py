"""Validate book research and all scene-to-narration text coverage."""
import argparse, json, re
from pathlib import Path

ACTIONS={'reading','calendar','plant','clock','steps','walking','phone','habit','identity','chart','restart','goals'}

def norm(s):
    return re.sub(r'\s+', '', s)

def check(data,strict=True):
    errors=[]
    for k in ['book_title','author','brand','title','description','chapters','sources']:
        if not data.get(k): errors.append(f'Missing {k}')
    chapters=data.get('chapters',[])
    if strict and not 6<=len(chapters)<=10: errors.append('Production requires 6–10 chapters')
    if not chapters: errors.append('No chapters')
    if strict and not 24<=sum(len(c.get('scenes',[])) for c in chapters)<=44: errors.append('Production expects 24–44 genuine animated scenes')
    for i,chapter in enumerate(chapters):
        actual=norm(''.join(x.get('text','') for x in chapter.get('scenes',[])))
        expected=norm(chapter.get('narration',''))
        if actual!=expected: errors.append(f'Chapter {i} scenes do not exactly concatenate to narration: {actual[:70]} != {expected[:70]}')
        if not chapter.get('scenes'):errors.append(f'Chapter {i} has no scenes')
        for j,sc in enumerate(chapter.get('scenes',[])):
            if sc.get('action') not in ACTIONS:errors.append(f'Chapter {i} scene {j} unsupported action {sc.get("action")}')
            if not sc.get('headline'):errors.append(f'Chapter {i} scene {j} missing headline')
    for src in data.get('sources',[]):
        if not src.get('url','').startswith('https://'):errors.append('Source URL must be HTTPS')
        if not src.get('checked_at'): errors.append('Missing source verification date')
    if strict and not data.get('source_checked',False):errors.append('Book source verification not marked as complete (source_checked)')
    return errors

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--job',required=True);p.add_argument('--preview',action='store_true');args=p.parse_args()
    data=json.loads(Path(args.job).read_text(encoding='utf-8'))
    errors=check(data,strict=not args.preview)
    print(json.dumps({'ok':not errors,'errors':errors,'chapters':len(data.get('chapters',[])), 'scenes':sum(len(c.get('scenes',[])) for c in data.get('chapters',[]))},ensure_ascii=False,indent=2))
    raise SystemExit(bool(errors))