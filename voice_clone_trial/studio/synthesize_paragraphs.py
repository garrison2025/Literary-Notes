"""Private continuous paragraph inference. Captions are independent of synthesis."""
import json, os, sys
from pathlib import Path
import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

job=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
assert job['authorized_private_voice'] is True and job['rate']=='native 1.0x'
assert job['mode']=='continuous_paragraph' and len(job['segments'])==8
group=int(os.environ['PART']); assert group in (0,1,2,3)
torch.set_num_threads(4)
model=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-0.6B-Base',device_map='cpu',dtype=torch.float32,attn_implementation='eager')
out=Path('studio_out');out.mkdir(exist_ok=True);report=[]
for i in range(group*2,group*2+2):
    item=job['segments'][i]
    spoken=item['spoken']
    assert spoken==''.join(c['spoken'] for c in item['captions'])
    assert item['zh']==''.join(c['text'] for c in item['captions'])
    with torch.inference_mode():
        wavs,sr=model.generate_voice_clone(text=spoken,language='Chinese',ref_audio='/tmp/private_reference.wav',ref_text='大家好，今天想和你分享一本，我觉得很值得读的书。',max_new_tokens=max(1800,len(spoken)*24))
    audio=np.asarray(wavs[0]);duration=len(audio)/sr
    if not np.isfinite(audio).all() or not 3<duration<90:raise RuntimeError('invalid synthesized paragraph')
    name=f'part_{i:02d}.wav';sf.write(out/name,audio,sr)
    report.append({'index':i,'scene':item['scene'],'text':item['zh'],'spoken':spoken,'file':name,'sample_rate':sr,'seconds':duration,'rate':'native 1.0x','model':'Qwen3-TTS-12Hz-0.6B-Base','mode':'continuous_paragraph'})
    (out/'manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Completed owner paragraph',i,round(duration,2),'seconds',flush=True)
