import json, os, time
import torch
import soundfile as sf
from qwen_tts import Qwen3TTSModel

chapter = int(os.environ["CHAPTER"])
text = json.load(open("voice_clone_trial/douyin_optimized_chapters.json", encoding="utf-8"))[chapter]
torch.set_num_threads(4)
start = time.monotonic()
model = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-0.6B-Base",
    device_map="cpu",
    dtype=torch.float32,
    attn_implementation="eager",
)
print("Model loaded", chapter, round(time.monotonic() - start, 1), flush=True)
with torch.inference_mode():
    wavs, sr = model.generate_voice_clone(
        text=text,
        language="Chinese",
        ref_audio="reference.wav",
        ref_text="大家好，今天想和你分享一本，我觉得很值得读的书。",
        max_new_tokens=850,
    )
os.makedirs("output", exist_ok=True)
name = f"output/clone_{chapter:02d}.wav"
sf.write(name, wavs[0], sr)
assert len(wavs[0]) / sr > 8
print("Success", chapter, name, round(len(wavs[0]) / sr, 2), flush=True)
