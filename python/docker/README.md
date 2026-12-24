# Kuih TTS as an OpenAI-compatible server

Run Kuih TTS behind the OpenAI speech API shape, so existing OpenAI
clients can point at it by changing only the base URL. No OpenAI
account, no per-character bill, and audio is synthesized locally on CPU.

## Quick start with Docker

Build from the repository root (the build context needs
`pyproject.toml`, `README.md` and `src/`):

```bash
docker build -f docker/Dockerfile -t kuih-tts-server .
docker run -d --name kuih-tts-server -p 8000:8000 kuih-tts-server
```

Check it is up, then synthesize:

```bash
curl http://localhost:8000/health
curl http://localhost:8000/v1/models
```

Models are public on Hugging Face and download automatically on first
use for each voice and size. They cache in `/data/cache`, declared as a
volume in the image so downloads survive container restarts. The first
request for a voice is slower while its model downloads; warm each
voice with one short request before timing it.

Useful `docker run` options:

| Flag | Effect |
| --- | --- |
| `-p 8000:8000` | Publish the API on host port 8000 |
| `-d --name kuih-tts-server` | Run detached with a fixed name |
| `--restart unless-stopped` | Restart the server after a reboot |
| `-e API_KEY=secret` | Require this Bearer token on every request |
| `-v kuih-cache:/data/cache` | Keep downloaded models in a named volume across rebuilds |
| `-e KUIH_TTS_CACHE=/data/cache` | Already the image default; set it to reuse a host cache instead |

Docker Compose equivalent:

```yaml
services:
  kuih-tts:
    build:
      context: .
      dockerfile: docker/Dockerfile
    ports:
      - "8000:8000"
    environment:
      API_KEY: "change-me"
    volumes:
      - kuih-cache:/data/cache
    restart: unless-stopped
volumes:
  kuih-cache:
```

## Run without Docker

From a clone of this repository:

```bash
pip install .
pip install -r docker/requirements.txt
cd docker
uvicorn app:app --host 0.0.0.0 --port 8000
```

Or with only the published package plus this one `app.py` file:
`pip install kuih-tts fastapi "uvicorn[standard]"`, copy `app.py`
anywhere, and run `uvicorn app:app` from that folder. The server
imports the installed `kuih_tts` package; there is no other local
state.

## Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /health` | Liveness probe. Returns `{"status": "ok", "service": "kuih-tts"}` |
| `GET /` | Service info JSON with pointers to docs and health |
| `GET /v1/models` | All 43 voice and size combinations as OpenAI model objects |
| `POST /v1/audio/speech` | Synthesize speech and return audio bytes |
| `GET /docs` | Interactive API documentation from FastAPI |

## POST /v1/audio/speech parameters

| Field | Required | Default | Accepted values | Notes |
| --- | --- | --- | --- | --- |
| `input` | yes | none | Text up to 4096 characters | Mixed script is fine. Empty input returns 400 |
| `model` | no | `kuih-tts` | See model values below | Selects voice and size |
| `voice` | no | from `model` | Kuih voice keys or OpenAI voice names | Overrides the voice from `model`; the size from `model` is kept |
| `response_format` | no | `wav` | `wav`, `mp3`, `flac`, `opus`, `pcm` | Unknown formats return 400. `pcm` is 16-bit little-endian mono at 24 kHz |
| `speed` | no | `1` | Number, clamped to 0.25 to 4.0 | Passed to the synthesis speed control |
| `stream` | no | `false` | boolean | When true, encoded audio is yielded in chunks |
| `pitch` | no | voice default | Number of semitones, clamped to -4 to +4 | Kuih-specific extension, not in the OpenAI schema |
| `volume` | no | `1` | Gain multiplier, clamped to 0 to 2 | Kuih-specific extension. Peak-safe, never above full scale |

Unknown extra fields (for example `language` or `instructions` sent by
some clients) are ignored. Language is detected per word by the Kuih
frontend, so rojak sentences need no language field.

### Model values

| Value | Meaning |
| --- | --- |
| `kuih-tts` | Default. Yeeling on the Fast size |
| `tts-1` | Yeeling Fast (OpenAI alias) |
| `tts-1-hd` | Yeeling 9M (OpenAI alias) |
| `<voice>` such as `yana` | That voice at its default size |
| `<voice>-<size>` such as `yana-fast`, `yeelinghk-9m` | That voice at that size |
| `kuih-tts-<voice>-<size>` | Same as `<voice>-<size>` with the prefix |

Unknown models return 400 with an OpenAI-shaped error.

### Voices

Voice keys, types and sizes. Model ids are `<key>-<size>`:

| Voice key | Type | Sizes | Model ids |
| --- | --- | --- | --- |
| `yeeling` | Female, rojak | fast, 1m, 2m, 9m | `yeeling-fast`, `yeeling-1m`, `yeeling-2m`, `yeeling-9m` |
| `yiklun` | Male, rojak | fast, 1m, 2m, 9m | `yiklun-fast`, `yiklun-1m`, `yiklun-2m`, `yiklun-9m` |
| `yamini` | Female, rojak | fast, 1m, 2m, 9m | `yamini-fast`, `yamini-1m`, `yamini-2m`, `yamini-9m` |
| `yogesh` | Male, rojak | fast, 1m, 2m, 9m | `yogesh-fast`, `yogesh-1m`, `yogesh-2m`, `yogesh-9m` |
| `yana` | Female, rojak | fast, 1m, 2m, 9m | `yana-fast`, `yana-1m`, `yana-2m`, `yana-9m` |
| `yazir` | Male, rojak | fast, 1m, 2m, 9m | `yazir-fast`, `yazir-1m`, `yazir-2m`, `yazir-9m` |
| `yashini` | Female, rojak plus Tamil | fast, 1m, 2m, 9m | `yashini-fast`, `yashini-1m`, `yashini-2m`, `yashini-9m` |
| `yogeshan` | Female, rojak plus Tamil | fast, 1m, 2m, 9m | `yogeshan-fast`, `yogeshan-1m`, `yogeshan-2m`, `yogeshan-9m` |
| `yeelian` | Female, Hokkien only | fast, 1m, 9m | `yeelian-fast`, `yeelian-1m`, `yeelian-9m` |
| `yiklung` | Male, Hokkien only | fast, 1m, 9m | `yiklung-fast`, `yiklung-1m`, `yiklung-9m` |
| `yeelinghk` | Female, Cantonese only | fast, 1m, 9m | `yeelinghk-fast`, `yeelinghk-1m`, `yeelinghk-9m` |
| `yiklunghk` | Male, Cantonese only | fast, 9m | `yiklunghk-fast`, `yiklunghk-9m` |

Default size is `1m` where it exists. `yiklunghk` has no 1m, so its
default is 9m. Rojak voices switch between English, Bahasa Malaysia,
Mandarin, Manglish and Singlish mid-sentence, with Tamil on Yashini and
Yogeshan. Hokkien and Cantonese voices take only their own language in
Hanzi. Cantonese is not mixed into the rojak voices.

### OpenAI voice names

| OpenAI name | Kuih voice |
| --- | --- |
| `alloy` | `yeeling` |
| `echo` | `yiklun` |
| `fable` | `yashini` |
| `onyx` | `yogesh` |
| `nova` | `yana` |
| `shimmer` | `yamini` |

### Response formats

| Format | Media type | Notes |
| --- | --- | --- |
| `wav` | `audio/wav` | Default. 16-bit PCM WAV at 24 kHz mono |
| `mp3` | `audio/mpeg` | Encoded with libsndfile through soundfile |
| `flac` | `audio/flac` | Lossless FLAC |
| `opus` | `audio/ogg` | Ogg Opus |
| `pcm` | `audio/pcm` | Raw 16-bit little-endian samples, no container |

## Examples

Synthesize WAV with curl:

```bash
curl -X POST http://localhost:8000/v1/audio/speech \
  -H "Content-Type: application/json" \
  -d '{"model":"tts-1","voice":"alloy","input":"Selamat pagi, saya dari Kuala Lumpur.","response_format":"wav"}' \
  --output out.wav
```

Synthesize MP3 with a named Kuih voice and size, with the Kuih
`pitch` and `volume` extensions:

```bash
curl -X POST http://localhost:8000/v1/audio/speech \
  -H "Content-Type: application/json" \
  -d '{"model":"yana-fast","voice":"yana","input":"我帮你check一下，kalau boleh, I call you back later lah.","response_format":"mp3","speed":1.1,"pitch":1,"volume":1.25}' \
  --output out.mp3
```

With the OpenAI Python SDK, including streaming and extensions via
`extra_body`:

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:8000/v1", api_key="local")

audio = client.audio.speech.create(
    model="tts-1",
    voice="alloy",
    input="Selamat pagi, saya dari Kuala Lumpur.",
    response_format="mp3",
)
audio.write_to_file("out.mp3")

with client.audio.speech.with_streaming_response.create(
    model="yashini-fast",
    voice="yashini",
    input="வணக்கம், நீங்க எப்படி இருக்கீங்க?",
    response_format="mp3",
    extra_body={"pitch": 1},
) as response:
    response.stream_to_file("streamed.mp3")
```

Require a token:

```bash
docker run -d -p 8000:8000 -e API_KEY=secret kuih-tts-server
curl http://localhost:8000/v1/models -H "Authorization: Bearer secret"
```

## Environment variables

| Variable | Default | Effect |
| --- | --- | --- |
| `API_KEY` | unset (open) | When set, every `/v1` request needs `Authorization: Bearer <key>` |
| `KUIH_TTS_CACHE` | `~/.cache/kuih_tts`, `/data/cache` in Docker | Where downloaded models and Hokkien dictionaries cache |
| `HF_TOKEN` | unset | Optional Hugging Face token. Models are public, so this only raises download rate limits |

## Errors

All errors use the OpenAI shape:
`{"error": {"message": "...", "type": "...", "param": null, "code": "..."}}`.

| Status | When |
| --- | --- |
| 400 | Empty or overlong input, unknown model, voice or format, invalid speed/pitch/volume |
| 401 | `API_KEY` is set and the Bearer token is missing or wrong |
| 422 | Malformed JSON body (FastAPI validation) |

## Operations notes

- Synthesis is CPU-bound in one process. Global load during a request
  is normal. For heavier use, run several containers behind a load
  balancer instead of adding uvicorn workers, because each worker
  loads its own model sessions.
- Warm up each voice you plan to serve with one short request after
  deploy, so the first real user does not pay the download time.
- Container logs show one line per request. `docker logs -f kuih-tts-server`
  follows them.
- Put the container behind your usual HTTPS reverse proxy before
  exposing it beyond localhost. The optional `API_KEY` is a shared
  secret, not a substitute for TLS.
- Hokkien dictionary data downloads once on first Hokkien use and
  caches under the cache dir above.

## Limits inherited from the voices

Mandarin tone 2 may not rise enough. Tamil script support is
experimental. Hokkien and Cantonese raise on characters outside their
dictionaries. Speed and size figures for every voice and size are in
the main README. Synthetic speech should be disclosed to listeners.
