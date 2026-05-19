import os
import re
import gc
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline, BitsAndBytesConfig
from contextlib import contextmanager


MODEL_NAME = "mistralai/Mistral-7B-Instruct-v0.3"
HF_HOME = os.getenv("HF_HOME", "/root/.cache/huggingface")

TOKENS_PER_BLOCK = 1226
ONE_HOUR_SECONDS = 60 * 60
DEFAULT_BATCH_SIZE = 4

model = None
tokenizer = None
summarizer = None


def enable_gpu_optimizations():
    if torch.cuda.is_available():
        torch.backends.cudnn.benchmark = True
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True


def get_optimal_batch_size():
    if not torch.cuda.is_available():
        return DEFAULT_BATCH_SIZE

    try:
        gpu_mem_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
        return max(4, min(int(gpu_mem_gb / 2), 16))
    except Exception:
        return DEFAULT_BATCH_SIZE


def load_model():
    global model, tokenizer, summarizer

    if model is not None:
        return

    enable_gpu_optimizations()

    quantization_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_compute_dtype=torch.float16,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True
    )

    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    model = AutoModelForCausalLM.from_pretrained(
        MODEL_NAME,
        device_map="cuda",
        quantization_config=quantization_config,
        cache_dir=HF_HOME,
        local_files_only=True,
    )

    summarizer = pipeline(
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


def clean_transcript(text: str) -> str:
    patterns = [
        r"Corrigir:\s*.*?(?=\n\n|\Z)",
        r"Seu resumo deve.*?(?=\n\n|\Z)",
        r"Aqui está um exemplo.*?(?=\n\n|\Z)",
        r"Agora, aqui está meu resumo:.*?(?=\n\n|\Z)",
        r"Resumo:\s*$",
    ]

    for p in patterns:
        text = re.sub(p, "", text, flags=re.DOTALL | re.IGNORECASE)

    return text.strip()


def chunk_text_by_sentence(text, tok, max_tokens=TOKENS_PER_BLOCK):
    sentences = re.split(r'(?<=[.!?])\s+', text)

    chunks = []
    current_chunk = ""
    current_tokens = 0

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue

        sentence_tokens = len(tok.encode(sentence))

        if sentence_tokens > max_tokens:
            if current_chunk:
                chunks.append(current_chunk.strip())
                current_chunk = ""
                current_tokens = 0
            chunks.append(sentence)
            continue

        if current_tokens + sentence_tokens <= max_tokens:
            current_chunk += (" " if current_chunk else "") + sentence
            current_tokens += sentence_tokens
        else:
            chunks.append(current_chunk.strip())
            current_chunk = sentence
            current_tokens = sentence_tokens

    if current_chunk:
        chunks.append(current_chunk.strip())

    return chunks


def get_chunk_generation_params(chunk_token_length, is_long_video):
    if not is_long_video:
        return {}

    if chunk_token_length < 400:
        return {}

    if chunk_token_length < 900:
        return {
            "repetition_penalty": 1.1,
            "no_repeat_ngram_size": 3
        }

    return {
        "repetition_penalty": 1.15,
        "no_repeat_ngram_size": 4
    }


def group_chunks_by_size(chunks, tok):
    groups = {
        "small": [],
        "medium": [],
        "large": []
    }

    for idx, chunk in enumerate(chunks):
        tokens = len(tok.encode(chunk))

        if tokens < 400:
            groups["small"].append(idx)
        elif tokens < 900:
            groups["medium"].append(idx)
        else:
            groups["large"].append(idx)

    return groups


def summarize_text(text: str, video_duration_seconds: float, batch_size: int = None) -> str:
    load_model()

    if batch_size is None:
        batch_size = get_optimal_batch_size()

    is_long_video = video_duration_seconds > ONE_HOUR_SECONDS

    if is_long_video:
        text = clean_transcript(text)

    text_chunks = chunk_text_by_sentence(
        text,
        tokenizer,
        max_tokens=TOKENS_PER_BLOCK
    )

    total_chunks = len(text_chunks)
    chunk_groups = group_chunks_by_size(text_chunks, tokenizer)

    PROMPT_TEMPLATE = """Você é um roteirista histórico. Crie um resumo conciso com no maximo 5 frases desta transcrição.

        Regras:
        - Não inicie frases com 'O autor fala' ou 'O vídeo mostra'
        - Independentemente do idioma original do vídeo ou da transcrição, o resumo FINAL deve ser escrito exclusivamente em Português do Brasil.
        - Apenas um parágrafo
        - Inclua eventos-chave, nomes, datas e relações de causa e efeito
        - Ordem cronológica
        - Sem repetições ou informações irrelevantes
        - Ignore CTAs
        - Corrija nomes(ex: figuras históricas, lugares, paises, etc)
        - Não corrija datas
        - Não inclua notas editoriais

        Transcrição:
        {chunk}

        Resumo:
    """

    partial_summaries = [None] * total_chunks

    with model_context():
        for group_indices in chunk_groups.values():
            if not group_indices:
                continue

            for i in range(0, len(group_indices), batch_size):
                batch_indices = group_indices[i:i + batch_size]
                batch_prompts = []
                max_new_tokens_in_batch = 0
                batch_gen_params = {}

                for idx in batch_indices:
                    chunk = text_chunks[idx]
                    prompt = PROMPT_TEMPLATE.format(chunk=chunk)
                    batch_prompts.append(prompt)

                    chunk_tokens = len(tokenizer.encode(chunk))
                    max_new_tokens_in_batch = max(
                        max_new_tokens_in_batch,
                        min(1000, int(chunk_tokens * 0.45) + 60)
                    )

                    batch_gen_params = get_chunk_generation_params(
                        chunk_tokens,
                        is_long_video
                    )

                results = summarizer(
                    batch_prompts,
                    max_new_tokens=max_new_tokens_in_batch,
                    **batch_gen_params
                )

                for j, result in enumerate(results):
                    generated_text = result[0]["generated_text"]
                    prompt_text = batch_prompts[j]

                    resume = (
                        generated_text[len(prompt_text):].strip()
                        if generated_text.startswith(prompt_text)
                        else generated_text.strip()
                    )

                    resume = re.sub(
                        r"\bEND\b",
                        "",
                        resume,
                        flags=re.IGNORECASE
                    ).strip()

                    partial_summaries[batch_indices[j]] = resume

                if torch.cuda.is_available():
                    torch.cuda.empty_cache()

    return "\n".join(s for s in partial_summaries if s)