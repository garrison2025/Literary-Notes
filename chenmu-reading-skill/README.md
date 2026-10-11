# 陈慕读书 · 3分钟读一本书：可执行 Skill

每次用户只要告诉 ChatGPT 一本书的**书名**，按根目录 `SKILL.md` 完成核实、脚本、动画分镜和资料；然后使用你的**本人授权克隆声音**生成旁白（私有运行）、声学对齐、动画渲染、字幕校准与质量检查，最后交付完整 MP4、竖屏封面、标题、发布文案和 SRT。账号固定为**陈慕读书**。

## Quick start

```bash
pip install -r requirements.txt
python scripts/validate_job.py --job examples/demo.json --preview
python scripts/render_book.py --job examples/demo.json --audio-file /path/to/approved_demo_narration.wav --out-dir /tmp/chenmu-demo --preview-only --preview-seconds 8
```

在 AI 完成真实书籍研究后，生成 `jobs/new_book.json`，而不是直接把示例文件改个名字：

```bash
python scripts/validate_job.py --job jobs/new_book.json
# 私密设备/私有 CI 中：不发布参考声音/不把 WAV 放在交付 ZIP
python scripts/clone_voice.py --job jobs/new_book.json --reference /PRIVATE/owner_reference.wav --out-dir /PRIVATE/new_book_voice
python scripts/force_align.py --job jobs/new_book.json --voice-dir /PRIVATE/new_book_voice --out /PRIVATE/new_book_alignment.json
# 人工听感复核后，在 alignment.json 设置 verified_by_human=true
python scripts/render_book.py --job jobs/new_book.json --voice-dir /PRIVATE/new_book_voice --alignment /PRIVATE/new_book_alignment.json --out-dir /mnt/data/新书
python scripts/qa.py --job jobs/new_book.json --video /mnt/data/新书/video.mp4 --srt /mnt/data/新书/subtitles.srt --timing /mnt/data/新书/alignment_status.json --report /mnt/data/新书/qa.json
python scripts/package.py --dir /mnt/data/新书
```

如果没有中文声学模型或参考音频，仍可在已有授权音频上生成**预览**，但绝不冒充已经完成精确同步的商业发布成片。`video.mp4` 为可运行视频内容，字幕在渲染时画入**一个固定边框内**，不是叠加在有字幕的视频上。

音频生成依赖额外安装 `qwen-tts`, `torch`, `torchaudio`；对齐依赖 `transformers`, `torch`, `torchaudio`。需要 ffmpeg、ffprobe 与中文字体。默认零新增付费 API，但免费算力及模型网络下载额度不能保证永久可用。

默认不调用抖音 API、不上传任何作品。用户在抖音创作者中心自行集中预约，上传时注意 AI 声明与版权核对。

## 已验证范围

本包内部的输入验证、字幕框生成、人物/物体逐帧动画、音轨合成、MP4 输出及测试被实际运行测试；**完整新书的联网资料研究、自动声音克隆、声学强制对齐和抖音公开发布，仍要求适用环境和人工核验**。避免将这些尚未执行的环节说成已完成。

## Reusable private GitHub voice workflow

Optional `.github/workflows/private-book-voice.yml` is intended for the already tested **private** `garrison2025/Literary-Notes` experimental branch. It listens for `chenmu-reading-skill/jobs/active.json` changes and generates per-chapter WAV artifacts without publishing the speaker reference. Importantly it depends on the previous authorized private reference preparation workflow still being present. Long-term persistence of its detached Git blob cannot be guaranteed; the skill must fail closed if unavailable.