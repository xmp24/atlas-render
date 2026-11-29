import json, sys, os, traceback
import numpy as np, soundfile as sf
M = sys.argv[1]; L = json.load(open('lines.json')); os.makedirs('out', exist_ok=True)
REF = {'US': "Listen to me. America is the greatest country in the world, and everybody knows it. Number one, always.",
       'FR': "Honestly, this is the worst meeting I have ever attended. The coffee is terrible and nobody listens to me.",
       'ES': "Oh, hello. I was sleeping a little bit. Is it lunch time already? Maybe one more nap before the siesta.",
       'IN': "Hello my friend. We have the best food, the best cricket and the biggest population on the whole planet."}
if M == 'kokoro':
    from kokoro import KPipeline
    PA = KPipeline(lang_code='a'); PB = KPipeline(lang_code='b')
    V = {'US': ('a', 'am_michael'), 'FR': ('b', 'bm_fable'), 'ES': ('a', 'am_santa'), 'IN': ('b', 'bm_lewis')}
    SP = {'calm': 0.95, 'angry': 1.12, 'happy': 1.08}
    def say(k, t, sp):
        lc, v = V[k]; p = PA if lc == 'a' else PB
        return np.concatenate([np.asarray(a) for _, _, a in p(t, voice=v, speed=sp)])
    for k, ls in L.items():
        for e, t in ls:
            sf.write(f'out/{k}_{e}_kokoro.wav', say(k, t, SP[e]), 24000)
        sf.write(f'out/ref_{k}.wav', say(k, REF[k], 1.0), 24000)
elif M == 'chatterbox':
    import torchaudio as ta
    from chatterbox.tts import ChatterboxTTS
    m = ChatterboxTTS.from_pretrained(device='cpu')
    EX = {'calm': (0.4, 0.5), 'angry': (1.1, 0.3), 'happy': (0.8, 0.4)}
    for k, ls in L.items():
        for e, t in ls:
            try:
                ex, cf = EX[e]
                w = m.generate(t, audio_prompt_path=f'refs/ref_{k}.wav', exaggeration=ex, cfg_weight=cf)
                ta.save(f'out/{k}_{e}_chatterbox.wav', w, m.sr); print('ok', k, e, flush=True)
            except Exception:
                traceback.print_exc()
elif M == 'qwen':
    import torch
    from qwen_tts import Qwen3TTSModel
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
    D = {'US': "A loud, cocky middle-aged American man with a strong American accent, arrogant and theatrical",
         'FR': "A middle-aged Frenchman speaking English with a strong French accent, nasal and complaining",
         'ES': "A sleepy young Spanish man speaking English with a strong Spanish accent, slow and lazy",
         'IN': "A cheerful Indian man speaking English with a strong Indian accent, proud and energetic"}
    E = {'calm': "calm and relaxed", 'angry': "very angry, shouting", 'happy': "happy, laughing and smiling"}
    for k, ls in L.items():
        for e, t in ls:
            try:
                wavs, sr = m.generate_voice_design(text=t, language="English", instruct=D[k] + ", " + E[e])
                sf.write(f'out/{k}_{e}_qwen.wav', np.asarray(wavs[0]).squeeze(), sr); print('ok', k, e, flush=True)
            except Exception:
                traceback.print_exc()
