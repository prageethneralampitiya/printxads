# Invitation Media Assets (`frontend/public/invitations-media/`)

Organize each video invitation template inside its own subfolder:

```text
frontend/public/invitations-media/
└── <template-slug>/
    ├── video.mp4      # 9:16 vertical invitation video (muted during playback)
    ├── audio.wav      # (or audio.mp3) looping background music
    └── poster.jpg     # optional still frame
```

Register new templates in:
- `frontend/src/data/video-cinema-themes.ts` (`videoSrc`, `audioSrc`, `stopAtSec`, `playbackRate`)
- `frontend/src/data/invitation-templates.ts`
- `frontend/src/lib/invite-platform-store.ts`
