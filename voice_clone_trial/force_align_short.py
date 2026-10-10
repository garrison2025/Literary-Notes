import json,re,os,sys
from pathlib import Path
import numpy as np
import torch,torchaudio,soundfile as sf
from transformers import Wav2Vec2Processor,Wav2Vec2ForCTC

torch.set_num_threads(4)
model_id="jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn"
selected=[0,5,6,7]
texts=json.load(open("voice_clone_trial/douyin_optimized_chapters.json",encoding="utf8"))
processor=Wav2Vec2Processor.from_pretrained(model_id)
model=Wav2Vec2ForCTC.from_pretrained(model_id).cpu().eval()
vocab=processor.tokenizer.get_vocab()
blank=processor.tokenizer.pad_token_id
out={"model":model_id,"method":"Chinese CTC force alignment to authored narration","chapters":{},"status":"needs_manual_listening_review"}
for ix in selected:
  matches=list(Path("voice").rglob(f"clone_{ix:02d}.wav"))
  if len(matches)!=1:raise RuntimeError(f"Missing clone chapter {ix}: {matches}")
  data,sr=sf.read(str(matches[0]),dtype="float32")
  if data.ndim>1:data=data.mean(axis=1)
  audio=torch.from_numpy(data)
  if sr!=16000:audio=torchaudio.functional.resample(audio,sr,16000)
  chars=[(i,c,vocab[c]) for i,c in enumerate(texts[ix]) if c in vocab and vocab[c]!=blank]
  unknown=[c for c in texts[ix] if c not in vocab and c not in "，。！？：；、,.!?;: "]
  with torch.inference_mode():
    logits=model(audio.unsqueeze(0)).logits
    probs=logits.log_softmax(-1).cpu().contiguous()
  tokens=torch.tensor([[c[2] for c in chars]],dtype=torch.int32)
  aligned,scores=torchaudio.functional.forced_align(probs,tokens,blank=blank)
  spans=torchaudio.functional.merge_tokens(aligned[0],scores[0].exp())
  if len(spans)!=len(chars):raise RuntimeError(f"Mismatch in aligned character spans {ix}, {len(spans)}, {len(chars)}")
  time_factor=(len(audio)/16000)/logits.shape[1]
  timing=[]
  for (index,char,token),span in zip(chars,spans):
    timing.append({"index":index,"char":char,"start":round(span.start*time_factor,3),"end":round(span.end*time_factor,3),"confidence":round(float(span.score),4)})
  mean_conf=float(np.mean([x["confidence"] for x in timing])) if timing else 0
  out["chapters"][str(ix)]={"characters":len(texts[ix]),"aligned":len(timing),"unknown":unknown,"duration":round(len(audio)/16000,3),"mean_confidence":round(mean_conf,3),"timing":timing}
  print("ALIGN",ix,"characters",len(timing),"unknown",len(unknown),"mean_score",round(mean_conf,3),flush=True)
Path("results").mkdir(exist_ok=True)
Path("results/word_alignment_candidates.json").write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf8")
