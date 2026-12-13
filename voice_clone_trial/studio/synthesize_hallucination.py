"""Reuse previously authorized private Qwen3-TTS voice; export only synthesized phrases."""
import json,os,sys
from pathlib import Path
import torch,soundfile as sf,numpy as np
from qwen_tts import Qwen3TTSModel
job=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
assert job['authorized_private_voice'] is True and job['rate']=='native 1.0x'
assert len(job['segments'])==20
group=int(os.environ['PART'])
assert group in (0,1,2,3)
torch.set_num_threads(4)
model=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-0.6B-Base',device_map='cpu',dtype=torch.float32,attn_implementation='eager')
out=Path('studio_out');out.mkdir(exist_ok=True);report=[]
for i in range(group*5,group*5+5):
    item=job['segments'][i]
    with torch.inference_mode():
        wavs,sr=model.generate_voice_clone(text=item['zh'],language='Chinese',ref_audio='/tmp/private_reference.wav',ref_text='大家好，今天想和你分享一本，我觉得很值得读的书。',max_new_tokens=max(850,len(item['zh'])*24))
    audio=np.asarray(wavs[0]);duration=len(audio)/sr
    if not np.isfinite(audio).all() or not 0.6<duration<25:raise RuntimeError('invalid synthesized phrase')
    name=f'part_{i:02d}.wav';sf.write(out/name,audio,sr)
    report.append({'scene':item['scene'],'text':item['zh'],'file':name,'sample_rate':sr,'seconds':duration,'rate':'native 1.0x','model':'Qwen3-TTS-12Hz-0.6B-Base'})
    (out/'manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('Completed owner voice',i,round(duration,2),'seconds',flush=True)
