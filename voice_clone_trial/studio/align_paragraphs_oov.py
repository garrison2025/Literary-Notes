"""Estimate actual caption boundaries with Chinese CTC; do not fabricate timings."""
import json, os, sys, unicodedata, math
from pathlib import Path
import numpy as np
import soundfile as sf
import torch, torchaudio
from transformers import Wav2Vec2Processor,Wav2Vec2ForCTC

torch.set_num_threads(4)
model_id='jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn'
job=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
out=Path('studio_out')
manifest=json.loads((out/'manifest.json').read_text(encoding='utf8'))
processor=Wav2Vec2Processor.from_pretrained(model_id)
model=Wav2Vec2ForCTC.from_pretrained(model_id).cpu().eval()
vocab=processor.tokenizer.get_vocab()
blank=processor.tokenizer.pad_token_id
reports=[]
def lexical(c):return not(c.isspace() or unicodedata.category(c).startswith('P'))
for row in manifest:
    item=job['segments'][row['index']]
    chars=[]; bounds=[]; unmapped=[]
    for cap in item['captions']:
        a=len(chars)
        for ch in cap['spoken']:
            if not lexical(ch):continue
            if ch not in vocab or vocab[ch]==blank:
                # Known internal character absent from this CTC vocabulary.
                # Keep the authored caption intact; its endpoints must still be supported.
                if ch!='妨' or not lexical(cap['spoken'][0]) or ch==cap['spoken'][0] or ch==cap['spoken'].rstrip('。？！、，')[-1]:
                    raise ValueError('unmapped caption boundary or unexpected character: '+ch)
                unmapped.append({'cue':len(bounds),'character':ch})
                continue
            chars.append((ch,vocab[ch]))
        if len(chars)==a:raise ValueError('empty caption')
        bounds.append((a,len(chars),cap['text']))
    data,sr=sf.read(out/row['file'],dtype='float32')
    if data.ndim>1:data=data.mean(axis=1)
    audio=torch.from_numpy(data)
    if sr!=16000:audio=torchaudio.functional.resample(audio,sr,16000)
    inputs=processor(audio.numpy(),sampling_rate=16000,return_tensors='pt').input_values
    with torch.inference_mode():logits=model(inputs).logits
    probs=logits.log_softmax(-1).cpu().contiguous()
    tokens=torch.tensor([[c[1] for c in chars]],dtype=torch.int32)
    aligned,scores=torchaudio.functional.forced_align(probs,tokens,blank=blank)
    spans=torchaudio.functional.merge_tokens(aligned[0],scores[0].exp())
    if len(spans)!=len(chars):raise RuntimeError('character alignment count mismatch')
    factor=(len(audio)/16000)/logits.shape[1]
    cues=[]
    for a,b,txt in bounds:
        start=float(spans[a].start*factor);end=float(spans[b-1].end*factor)
        confidence=float(np.mean([float(s.score) for s in spans[a:b]]))
        if not math.isfinite(confidence) or not 0<=start<end<=row['seconds']+.05:raise ValueError('invalid CTC cue')
        cues.append({'text':txt,'start':round(start,4),'end':round(end,4),'mean_token_score':round(confidence,4)})
    if len(unmapped)>1:raise ValueError('unexpected number of unsupported characters')
    if any(x['end']>y['start']+.001 for x,y in zip(cues,cues[1:])):raise ValueError('overlapping cues')
    report={'scene':row['scene'],'index':row['index'],'duration':row['seconds'],'model':model_id,'method':'CTC forced alignment to spoken text','status':'candidate_needs_listening_review','mean_token_score':round(float(np.mean([float(s.score) for s in spans])),4),'cues':cues,'unmapped_interior_characters':unmapped,'note':'Unsupported interior character is not individually aligned; cue endpoints are supported; caption text preserved. Manual listening review required.'}
    reports.append(report)
    (out/'alignment.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Aligned paragraph',row['index'],len(chars),'characters',len(cues),'cues',report['mean_token_score'],flush=True)
