---
name: chenmu-reading-video
version: 1.0.0
description: 当用户只提供书名、说“做一本书的3分钟视频/陈慕读书”时，负责研究原书、原创讲书脚本、私有克隆声线、音画对齐、语义驱动二维动画、框内字幕、音乐、封面、抖音标题和最终 MP4 的端到端制作与质检。不得用 PPT 图片摇晃替代动画，也不得冒充已完成或已发布。
---

# 陈慕读书 · 3分钟读一本书（可执行 Skill）

## 触发与默认值
- 用户只说“做《书名》”“换成《书名》”“按陈慕读书做某本书”即可启动；不重复询问已确认的参数。
- 账号 **陈慕读书**；平台 **抖音**；作品 **165–195 秒优先，范围150–210秒**，尊重自然声速，不用填充静音凑时长。竖屏1080×1920、30fps、H.264+AAC 双声道。
- 使用用户明确授权的私人克隆音色 **Qwen3-TTS-0.6B-Base，1.0×标准语速**；不得默默换公共 TTS，不额外提速。克隆参考音频不放公开 GitHub、不放交付包、不在答复展示，也不从新录音中推断任何私人信息。
- 默认视频类型：**真实连续二维动作/情景解释**（人物真实动作、书页、时钟、日历、植物、环境改变、习惯链），绝非照片来回摇动；开头0–5秒必须出现叙事冲突或反常识结果。
- 统一**字幕框**：每帧至多一个框、单层、固定坐标，白字有深色背景，底部留抖音 UI 安全区；每屏≤24汉字；先生成声轨，再根据真实声轨产生镜头/字幕，不允许先定死时长。
- 音乐：自己生成的合成乐器（不使用来历不明的 SoundFont），语音自动压混；目标综合响度约 -16 LUFS，峰值不高于 -1.5 dBFS（以实测为准）。
- 用户自己在抖音创作者中心集中上传并预约发布；Skill **只生成发布素材，不自动公开发布**。

## 必须完整执行的流程
1. **核实书籍**：联网或可核实来源确认准确书名、作者、重要观点；区分书中原论述与自己的延伸解释，记录来源 URL 和核实日期；不捏造金句/案例，不长段引用原书。若同名书有歧义，用上下文优先，否则只问必要问题。
2. **原创稿**：写900–1100字左右有事实依据的短视频解说稿（最终以自然语速调整）；0–5 秒悬念→背景→2–4个核心观点→生活情境动作→可执行建议→一句自然互动。不得拿《原子习惯》文本替换书名复用。
3. **结构化任务**：将已核实信息写入 `job.json`（参见 `templates/book_job.example.json`），8±2个章节、30–40个场景。**每个 scene.text 依次拼接必须与该章节旁白完全一致**，每个场景指定真实动作 action（reading, calendar, plant, clock, steps, walking, phone, habit, identity, chart, restart, goals）；引用资料与版权列入 sources。
4. **配音**：参考音频只能在本地授权私密路径或私有 GitHub Actions 临时运行器中处理。`scripts/clone_voice.py --job JOB --reference PRIVATE_WAV --out-dir PRIVATE_DIR`；按章节生成 WAV，并人工试听声音是否像本人和是否出现错词/漏词。若计算环境不可用，不能虚称已完成。
5. **逐字对齐**：优先在私有环境用 `scripts/force_align.py` 的中文 CTC 声学模型按原稿获取实际字符位置，保存 alignment JSON；对低置信度、口误、长停顿人工复核。`render_book.py` 若无对齐资料可用估算制作**预览版**，但不得把它标记为“字幕已精确对齐/可直接发布”。
6. **渲染**：`scripts/render_book.py --job JOB --voice-dir PRIVATE_DIR --alignment ALIGN.json --out-dir RELEASE`。只从原始无字幕绘图开始**一次性画上字幕框与字幕**；不会拿带旧字幕的视频再叠一层，确保白色文本位于框内；每个镜头动作必须与当前叙述有关。自动生成 mp4、封面、标题/描述、srt、镜头表和质检记录。
7. **严格验收**：`scripts/qa.py --video ... --srt ... --job ... --report ...` 全片逐帧解码、音视频流、字幕实际画面、单一框、预览抽帧、版权与配音私密路径核对。字幕同步未核验不得宣称已完成，失败必须返工。
8. **交付**：始终输出 `[书名]_陈慕读书_完整版.mp4`、`封面.jpg`、`标题.txt`、`抖音发布文案.txt`、`字幕.srt`、`质量报告.json`、`来源清单.json`，附 ZIP；用户只需上传并预约抖音。
9. **数据迭代**：发布后如有实际数据，观察3/5秒留存、平均观看、完播、收藏/评论、关注转化；无真实后台数据不得造数。下一本书延续已验证的音色、字号、字幕框和发布样式，不必反复问。

## 命令速查（代码在本 Skill 内）
```bash
python -m pip install -r requirements.txt
python scripts/validate_job.py --job examples/demo.json
python scripts/clone_voice.py --job jobs/新书.json --reference /PRIVATE/owner.wav --out-dir /PRIVATE/voices/新书
python scripts/force_align.py --job jobs/新书.json --voice-dir /PRIVATE/voices/新书 --out /PRIVATE/aligned.json
python scripts/render_book.py --job jobs/新书.json --voice-dir /PRIVATE/voices/新书 --alignment /PRIVATE/aligned.json --out-dir /mnt/data/新书成片
python scripts/qa.py --video /mnt/data/新书成片/video.mp4 --job jobs/新书.json --srt /mnt/data/新书成片/subtitles.srt --report /mnt/data/新书成片/qa.json
python scripts/package.py --dir /mnt/data/新书成片
```
- **无 alignment** 时必须明确加 `--preview-only`，不准冒充正式精确字幕。若只有一条语音，使用 `--audio-file` 可跑单章节预览测试。
- 运行器检查：Python3.10+、ffmpeg/ffprobe、中文 Noto Sans 字体、PyTorch CPU（仅TTS/CTC）、RAM/磁盘足够。首次加载 Qwen 模型需要可访问 Hugging Face 的连接和公开模型权重下载；不承诺所有免费 CPU 配额都能完成。
- 全局 Skill 安装不是 ZIP 上传就完成；本仓库是可读取、可安装的 Codex/Agent 风格技能目录。若当前 ChatGPT 不提供全局 Skill 写入接口，就存入用户 Library 与私人 GitHub，未来收到书名时从这里取配置，**不要声称已安装到账户级技能**。

## 不可绕过的失败条件
- 缺乏书籍可靠来源、文案未核验；敏感音频泄露风险；参考声音未授权；配音和文案不一致；字幕实际画面没有正确显示在框内；只看元数据而没抽帧；视频未完整解码；配乐来源不明；平台 AI 声明未准备；发布状态未查验。出现任一项不标记“最终合格”。