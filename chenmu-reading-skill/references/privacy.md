# 私人声线与发布安全规则

- Voice clone is a consented copy of the account owner; never extract or publish raw samples, fingerprints, authorization credentials or GitHub blob bytes in SKILL zip / public repository / chat-visible files.
- Only run Qwen3 Base voice-clone inference in a private runner or authorized local machine. Private project exists at `garrison2025/Literary-Notes`, experimental branch `experiment/private-voice-clone-20261010`.
- The optional workflow can reuse a prior private voice preparation script if its reference blob is still present; this prerequisite was previously exercised successfully, but cannot guarantee that detached Git objects remain available forever.
- In new conversations, if access/consent or source file is missing, ask only the essential authorization or voice sample question; DO NOT substitute a public voice without saying so.
- Never bundle Qwen generated per-chapter WAVs or clone reference in release ZIP; final published narrated MP4 necessarily contains the approved synthetic voice.
- Owner uploads videos manually or with approved access to Douyin Creator Center. Do not claim auto-publication, approval or metrics without actual verified evidence.
- Prefer no extra paid APIs and avoid committing video media into GitHub Actions log/immutable history.