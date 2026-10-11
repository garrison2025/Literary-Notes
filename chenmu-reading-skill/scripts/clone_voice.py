"""Authorized voice clone: outputs chapter WAVs. Never puts reference in release outputs.

Depends on qwen-tts, torch, soundfile; CPU model can be slow. REFERENCE must
be a PRIVATE local file on an authorized device/private ephemeral runner.
"""
from pathlib import Path
import argparse, json, os, time

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--job',required=True);ap.add_argument('--reference',required=True);ap.add_argument('--out-dir',required=True);ap.add_argument('--reference-text',default='大家好，今天想和你分享一本，我觉得很值得读的书。');ap.add_argument('--chapter',type=int,default=None);args=ap.parse_args()
    from validate_job import check
    job=json.loads(Path(args.job).read_text(encoding='utf-8'))
    errors=check(job,strict=False)
    if errors:raise ValueError('; '.join(errors))
    ref=Path(args.reference).resolve();dst=Path(args.out_dir).resolve()
    if not ref.is_file():raise FileNotFoundError('Private owner reference WAV is missing')
    if dst==ref.parent or ref.is_relative_to(dst):raise ValueError('Voice reference must be OUTSIDE output folder')
    import torch,soundfile as sf
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(min(4,os.cpu_count() or 4));dst.mkdir(parents=True,exist_ok=True)
    print('Loading Qwen3-TTS-12Hz-0.6B-Base; standard/native speed',flush=True)
    model=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-0.6B-Base',device_map='cpu',dtype=torch.float32,attn_implementation='eager')
    indices=range(len(job['chapters'])) if args.chapter is None else [args.chapter]
    for i in indices:
        audio_path=dst/f'voice_{i:02}.wav'
        if audio_path.exists() and audio_path.stat().st_size>10000:
            print('SKIP existing',i,flush=True);continue
        text=job['chapters'][i]['narration']
        print('Generating chapter',i,len(text),'chars',flush=True);start=time.monotonic()
        with torch.inference_mode():
            wavs,sr=model.generate_voice_clone(text=text,language='Chinese',ref_audio=str(ref),ref_text=args.reference_text,max_new_tokens=max(850,len(text)*8))
        sf.write(audio_path,wavs[0],sr)
        if len(wavs[0])/sr<3:raise RuntimeError('TTS output too short')
        print('DONE',i,'duration',round(len(wavs[0])/sr,2),'seconds','CPU seconds',round(time.monotonic()-start,1),flush=True)
    (dst/'voice_manifest.json').write_text(json.dumps({'job_book':job['book_title'],'voice_model':'Qwen3-TTS-12Hz-0.6B-Base','rate':'native 1.0x','reference':'private external path (not copied)','chapter_count':len(job['chapters'])},ensure_ascii=False,indent=2),encoding='utf-8')

if __name__=='__main__':main()