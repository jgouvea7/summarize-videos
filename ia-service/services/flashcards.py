import json
import re
import os
from contextlib import contextmanager
import gc
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM, BitsAndBytesConfig, pipeline


MODEL_NAME = "mistralai/Ministral-3-3B-Instruct-2512"
HF_HOME = os.getenv("HF_HOME", "/root/.cache/huggingface")

DEFAULT_BATCH_SIZE = 8
MAX_NEW_TOKENS = 400

model = None
tokenizer = None
flashcard_generator = None


# ================= GPU OPT =================

def enable_gpu_optimizations():
    if torch.cuda.is_available():
        torch.backends.cudnn.benchmark = True
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True


def load_model():
    global model, tokenizer, flashcard_generator

    if model is not None:
        return

    enable_gpu_optimizations()

    quantization_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_compute_dtype=torch.float16,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
    )

    tokenizer = AutoTokenizer.from_pretrained(
        MODEL_NAME,
        cache_dir=HF_HOME,
        local_files_only=True,
    )

    model = AutoModelForCausalLM.from_pretrained(
        MODEL_NAME,
        device_map="cuda",
        quantization_config=quantization_config,
        cache_dir=HF_HOME,
        local_files_only=True,
    )

    flashcard_generator = pipeline(
        "text-generation",
        model=model,
        tokenizer=tokenizer,
        do_sample=False,
        pad_token_id=tokenizer.eos_token_id,
    )


@contextmanager
def model_context():
    try:
        yield
    finally:
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        gc.collect()


# ================= HELPERS =================

def _flashcard_count_from_duration(duration_seconds: float) -> int:
    minutes = duration_seconds / 60.0
    if minutes <= 10:
        return 3
    if minutes <= 30:
        return 5
    return 7


def _extract_json_array(text: str) -> list[dict]:
    fenced = re.search(r"```json\s*(\[.*?\])\s*```", text, flags=re.DOTALL | re.IGNORECASE)
    candidate = fenced.group(1) if fenced else None

    if candidate is None:
        bracketed = re.search(r"(\[.*\])", text, flags=re.DOTALL)
        candidate = bracketed.group(1) if bracketed else "[]"

    data = json.loads(candidate)
    if isinstance(data, list):
        return data
    return []


def _sanitize_flashcards(data: list[dict], target_count: int) -> list[dict]:
    cleaned = []
    seen_questions = set()

    for item in data:
        question = str(item.get("question", "")).strip()
        answer = str(item.get("answer", "")).strip()

        if not question or not answer:
            continue

        lowered = question.lower()
        if lowered in seen_questions:
            continue

        seen_questions.add(lowered)
        cleaned.append({"question": question, "answer": answer})

        if len(cleaned) >= target_count:
            break

    return cleaned


def _fallback_flashcards(summary: str, target_count: int) -> list[dict]:
    chunks = [s.strip() for s in re.split(r"(?<=[.!?])\s+", summary) if s.strip()]
    if not chunks:
        return []

    cards = []
    for i in range(target_count):
        source = chunks[i % len(chunks)]
        cards.append(
            {
                "question": f"Qual o ponto-chave #{i + 1} do resumo?",
                "answer": source,
            }
        )
    return cards


# ================= BATCH FLASHCARDS =================

def generate_flashcards_batch(
    summaries: list[str],
    durations: list[float],
    batch_size: int = DEFAULT_BATCH_SIZE,
) -> list[list[dict]]:

    load_model()

    if len(summaries) != len(durations):
        raise ValueError("summaries and durations must have same length")

    all_results = []
    prompts = []
    targets = []

    for summary, duration in zip(summaries, durations):
        target_count = _flashcard_count_from_duration(duration)
        targets.append(target_count)

        prompt = f"""Voce e um tutor que cria flashcards de estudo.
            Gere EXATAMENTE {target_count} flashcards com base no resumo abaixo.
            Retorne SOMENTE um JSON valido no formato:
            [{{"question":"...","answer":"..."}}]

            Regras:
            - Perguntas objetivas e claras.
            - Respostas completas e concisas.
            - Foque nos pontos principais.
            - Nao inclua markdown ou texto fora do JSON.

            Resumo:
            {summary}
        """
        prompts.append(prompt)

    with model_context():
        for i in range(0, len(prompts), batch_size):
            batch_prompts = prompts[i:i + batch_size]
            batch_targets = targets[i:i + batch_size]
            batch_summaries = summaries[i:i + batch_size]

            outputs = flashcard_generator(
                batch_prompts,
                max_new_tokens=MAX_NEW_TOKENS,
            )

            for j, output in enumerate(outputs):
                prompt = batch_prompts[j]
                target_count = batch_targets[j]
                summary = batch_summaries[j]

                generated_text = output[0]["generated_text"]

                response_text = (
                    generated_text[len(prompt):].strip()
                    if generated_text.startswith(prompt)
                    else generated_text.strip()
                )

                try:
                    parsed = _extract_json_array(response_text)
                except Exception:
                    parsed = []

                sanitized = _sanitize_flashcards(parsed, target_count)

                if len(sanitized) < target_count:
                    fallback = _fallback_flashcards(summary, target_count)
                    for card in fallback:
                        if len(sanitized) >= target_count:
                            break
                        sanitized.append(card)

                all_results.append(sanitized[:target_count])

            if torch.cuda.is_available():
                torch.cuda.empty_cache()

    return all_results


# ================= SINGLE WRAPPER =================

def generate_flashcards_from_summary(summary: str, duration_seconds: float) -> list[dict]:
    results = generate_flashcards_batch(
        summaries=[summary],
        durations=[duration_seconds],
        batch_size=1
    )
    return results[0]