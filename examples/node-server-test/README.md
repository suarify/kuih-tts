# Node server test — @suarify/kuih-tts

A minimal Node.js (≥20) server-style consumer of the published npm package.
It loads **every voice and size** (12 voices, 31 combinations), synthesizes
one short line with each, and checks the audio is finite and non-silent.
Models download automatically from the public Hugging Face repos on first
use; after that everything runs offline and in-process.

```bash
cd examples/node-server-test
npm install
npm test
```

Exit code is non-zero if any combination fails. The 1MB rendering of each
voice is written to `../../docs/audio/<voice>-1m.wav` as a downloadable
sample (see [docs/audio](../../docs/audio/README.md)).

For a minimal HTTP server wrapping the same calls, see the package
`stream()` API: each yielded chunk can be written straight to a response.
