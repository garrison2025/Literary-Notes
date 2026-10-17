# 陈慕读书：每日哲学视频私人配音输入接口

此目录仅限私人仓库 garrison2025/Literary-Notes 的 `experiment/private-voice-clone-20261010` 分支。不得公开音色参考录音、仓库令牌、模型参考文件或生成的人声音轨。

## 每日工作流

1. 完成中文哲学文案两轮审稿后，再生成每日 JSON 文件 `YYYY-MM-DD.json`，必须含 `authorized_private_voice: true`、`date`、`topic`、恰好8个 `segments[i].zh`，每段中文8–230字符。每天只新增一个不同日期的文件；同一天需要重做时须先核对当前内容和安全性，再原地修改该日文件，避免重复任务。
2. `.github/workflows/chenmu-philosophy-private-daily.yml` 监听此目录下 JSON 变化，push 新文件即自动运行；不依赖默认分支 workflow_dispatch 权限。运行在GitHub托管临时CPU机器上，采用已验证的Qwen/Qwen3-TTS-12Hz-0.6B-Base和授权私人音色。
3. 通过GitHub Actions的运行记录核对8个matrix分段全部 success；下载该次运行的 `philosophy-private-voice-<run_id>-0..7` artifact ZIP，每包内为对应 `part_0X.wav`。注意 artifact 只有短期保留，不应将参考音频或任何密钥纳入发布素材包。
4. 先检查所有WAV能否解码、时长及是否存在明显遗漏；按 0→7顺序以约0.25–0.6秒停顿拼合自然原速旁白。根据真实人声制作中英双语字幕、代码MG动画；将用户在ChatGPT Library提供的授权配乐低音量混合，不能用其他声音替代。
5. 输出16:9横屏110–135秒（实际语速为准），经ffprobe及完整解码、抽帧检查后交付MP4、封面、SRT与文案。任一片缺失/工作流失败/音质有问题，即记为未通过，报告真实失败环节。

## 注意

- 上一次成功参考运行：38672982696（2026-10-15，旧Rawls硬编码单期任务）。
- 首次采用新接口的运行：39079624385（2026-10-18）。
- 本工作流不运行FFmpeg成片渲染，仅生成私人人声音频，成片质检在当前制作环境完成。
- 绝不因仅成功提交JSON或触发Actions而宣布已交付完整MP4。
- 不更新旧Rawls工作流或相关历史文案。
