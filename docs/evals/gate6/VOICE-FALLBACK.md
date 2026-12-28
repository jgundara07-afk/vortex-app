# Gate 6 turn 2 voice fallback proof

Lane: off. **Built from Vortex rules. No model lane ran.**

- Real brief: `docs/dogfood/avalanche/BRIEF.json` (Avalanche Visual Prototype).
- Path tested: typed/paste fallback using the same `mergeTranscript` / `cleanupTranscript` and `parseDump` helpers as `VoiceField`.
- Local speech label: Local speech-to-text. Audio stays on this computer. No cloud speech service, no keys.
- Unavailable note: No local speech model is installed here. Type or paste your words instead.
- Parsed fills: idea, who, features, look, success, not (6 of 9).
- Gates: PASS 28/28; failed: none.
- Packs: domain campaign-outreach; style avalanche-ink; UI colour limit: 3.
- Label in prompt and architecture: present (Built from Vortex rules. No model lane ran.).
- Hashes: prompt c8450ad96022e60a; architecture 43e1a97ce62fae3e.

## Not proven

- Microphone permission and real local speech-to-text remain unproven: no local speech model ran and no microphone was used.
- The compiler is not proven. Gate 0 still needs Jatin's Windows laptop.
