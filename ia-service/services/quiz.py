import json
import re
import logging
import os
import torch
import gc
from contextlib import contextmanager
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline, BitsAndBytesConfig

logger = logging.getLogger("ia-service")

MODEL_NAME = "mistralai/Ministral-3-3B-Instruct-2512"
HF_HOME = os.getenv("HF_HOME", "/root/.cache/huggingface")

DEFAULT_BATCH_SIZE = 8
MAX_NEW_TOKENS = 400

model = None
tokenizer = None
quiz_generator = None


# ================= GPU OPT =================

def enable_gpu_optimizations():
    if torch.cuda.is_available():
        torch.backends.cudnn.benchmark = True
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True


def load_model():
    global model, tokenizer, quiz_generator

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

    quiz_generator = pipeline(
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

def _quiz_question_count(duration_minutes: float) -> int:
    return max(4, min(10, round(duration_minutes / 2.5)))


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


def _sanitize_quiz(data: list[dict], target_count: int) -> list[dict]:
    cleaned = []
    seen = set()

    for item in data:
        statement = str(item.get("statement_text", "")).strip()
        explanation = str(item.get("explanation", "")).strip()
        correct_answer = item.get("correct_answer")

        if not statement or not explanation:
            continue
        if not isinstance(correct_answer, bool):
            continue

        lowered = statement.lower()
        if lowered in seen:
            continue

        seen.add(lowered)
        cleaned.append({
            "statement_text": statement,
            "correct_answer": correct_answer,
            "explanation": explanation,
        })

        if len(cleaned) >= target_count:
            break

    return cleaned


def _fallback_quiz(summary: str, target_count: int) -> list[dict]:
    chunks = [s.strip() for s in re.split(r"(?<=[.!?])\s+", summary) if s.strip()]
    if not chunks:
        return []

    questions = []
    for i in range(target_count):
        source = chunks[i % len(chunks)]
        is_true = i % 2 == 0
        questions.append({
            "statement_text": source if is_true else f"O conteúdo afirma que: {source} (invertido)",
            "correct_answer": is_true,
            "explanation": f"Baseado no resumo: {source}",
        })
    return questions


# ================= BATCH QUIZ =================

def generate_quiz_batch(
    summaries: list[str],
    durations_minutes: list[float],
    batch_size: int = DEFAULT_BATCH_SIZE,
) -> list[list[dict]]:

    load_model()

    if len(summaries) != len(durations_minutes):
        raise ValueError("summaries and durations must have same length")

    prompts = []
    targets = []
    all_results = []

    for summary, duration in zip(summaries, durations_minutes):
        target_count = _quiz_question_count(duration)
        true_count = target_count // 2
        false_count = target_count - true_count

        targets.append(target_count)

        prompt = f"""
            Voce e um tutor que cria questoes de quiz no formato Certo ou Errado.
            Gere EXATAMENTE {target_count} afirmacoes.
            {true_count} devem ser VERDADEIRAS e {false_count} FALSAS.

            Retorne SOMENTE um JSON valido:
            [{{"statement_text":"...","correct_answer":true,"explanation":"..."}}]

            Regras:
            - Afirmacoes claras.
            - correct_answer booleano.
            - explanation justifica.
            - Misturar verdadeiras e falsas.
            - Basear-se apenas no resumo.
            - Nao incluir texto fora do JSON.

            Resumo:
            {summary}
        """
        prompts.append(prompt)

    with model_context():
        for i in range(0, len(prompts), batch_size):
            batch_prompts = prompts[i:i + batch_size]
            batch_targets = targets[i:i + batch_size]
            batch_summaries = summaries[i:i + batch_size]

            outputs = quiz_generator(
                batch_prompts,
                max_new_tokens=MAX_NEW_TOKENS,
            )

            for j, output in enumerate(outputs):
                prompt = batch_prompts[j]
                summary = batch_summaries[j]
                target_count = batch_targets[j]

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

                sanitized = _sanitize_quiz(parsed, target_count)

                if len(sanitized) < target_count:
                    fallback = _fallback_quiz(summary, target_count)
                    for q in fallback:
                        if len(sanitized) >= target_count:
                            break
                        sanitized.append(q)

                all_results.append(sanitized[:target_count])

            if torch.cuda.is_available():
                torch.cuda.empty_cache()

    return all_results


# ================= SINGLE WRAPPER =================

def generate_quiz_from_summary(summary: str, duration_minutes: float) -> list[dict]:
    results = generate_quiz_batch(
        summaries=[summary],
        durations_minutes=[duration_minutes],
        batch_size=1
    )
    return results[0]