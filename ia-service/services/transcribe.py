from faster_whisper import WhisperModel

_whisper_model = None

def _get_whisper_model() -> WhisperModel:
    global _whisper_model
    if _whisper_model is None:
        _whisper_model = WhisperModel("small", device="cuda", compute_type="float16")
    return _whisper_model


def transcribe_audio(audio_path: str) -> str:
    model = _get_whisper_model()

    segments, _ = model.transcribe(
        audio_path,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500),
        beam_size=1,
        best_of=1
    )

    ordered_texts = [s.text.strip() for s in segments]
    return " ".join(ordered_texts)
