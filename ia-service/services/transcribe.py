import os
import gc
import torch
from faster_whisper import WhisperModel

def transcribe_audio(audio_path: str) -> str:
    model = WhisperModel("small", device="cuda", compute_type="float16")

    segments, _ = model.transcribe(
        audio_path,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500),
        beam_size=1,
        best_of=1
    )

    ordered_texts = [s.text.strip() for s in segments]
    final_text = " ".join(ordered_texts)

    del model
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()

    return final_text
