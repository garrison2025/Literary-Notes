"""CPU Chinese CTC forced alignment of previously generated narration.

Requires model download at first use (transformers 4.x, torch, torchaudio).
Produces timing candidates, NEVER automatically asserts perfect speech sync.
"""
import argparse,json,os
from pathlib import Path
import numpy as np

def main():
    p=argparse.ArgumentParser();p.add_argument('--job',required=True);p.add_argument('--voice-dir',required=True);p.add_argument('--out',required=True);args=p.parse_args()
    import soundfile as sf,torch,torchaudio
    from transformers import Wav2Vec2Processor,Wav2Vec2ForCTC
    job=json.loads(Path(args.job).read_text(encoding='utf-8'))
    model_id='jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn'
    torch.set_num_threads(min(4,os.cpu_count() or 4))
    proc=Wav2Vec2Processor.from_pretrained(model_id)
    model=Wav2Vec2ForCTC.from_pretrained(model_id).cpu().eval()
    vocab=proc.tokenizer.get_vocab();blank=proc.tokenizer.pad_token_id
    out={'method':'wav2vec2-ctc-forced-align','model':model_id,'verified_by_human':False,'chapters':{}}
    for ci,chap in enumerate(job['chapters']):
        file=Path(args.voice_dir)/f'voice_{ci:02}.wav';data,sr=sf.read(file,dtype='float32')
        if data.ndim>1:data=data.mean(axis=1)
        aud=torch.tensor(data.copy())
        if sr!=16000:aud=torchaudio.functional.resample(aud,sr,16000)
        chars=[(i,c,vocab[c]) for i,c in enumerate(chap['narration']) if c in vocab and vocab[c]!=blank]
        if len(chars)<len(chap['narration'])*.65:raise RuntimeError(f'CTC vocabulary coverage poor for chapter {ci}')
        with torch.inference_mode():logits=model(aud.unsqueeze(0)).logits
        prob=logits.log_softmax(-1).cpu().contiguous()
        labels=torch.tensor([[x[2] for x in chars]],dtype=torch.int32)
        positions,scores=torchaudio.functional.forced_align(prob,labels,blank=blank)
        spans=torchaudio.functional.merge_tokens(positions[0],scores[0].exp())
        if len(spans)!=len(chars):raise RuntimeError('CTC merged alignment token mismatch')
        factor=(len(aud)/16000)/logits.shape[1]
        mapping=[]
        for (idx,c,_),s in zip(chars,spans):
            mapping.append({'index':idx,'char':c,'start':round(s.start*factor,3),'end':round(s.end*factor,3),'confidence':round(float(s.score),4)})
        low=[x for x in mapping if x['confidence']<0.2]
        out['chapters'][str(ci)]={'duration':round(len(aud)/16000,3),'timing':mapping,'aligned':len(mapping),'low_confidence_count':len(low),'needs_review':len(low)>0}
        print('Chapter',ci,'aligned',len(mapping),'low_conf',len(low),flush=True)
    Path(args.out).parent.mkdir(parents=True,exist_ok=True)
    Path(args.out).write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
    print('NOTE: actual alignment is a CANDIDATE. Approve after listening before public release.')

if __name__=='__main__':main()