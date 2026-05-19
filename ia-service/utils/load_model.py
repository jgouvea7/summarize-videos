from huggingface_hub import snapshot_download
import logging
import os
import time

logger = logging.getLogger("ia-service")

MODEL_NAME = "mistralai/Mistral-7B-Instruct-v0.3"
HF_HOME = os.getenv("HF_HOME", "/root/.cache/huggingface")


def preload_model():
    logger.info("[MODEL PRELOAD] Starting weight download...")
    start = time.time()

    try:
        snapshot_download(
            repo_id=MODEL_NAME,
            cache_dir=HF_HOME,
            local_files_only=False,
        )

        elapsed = time.time() - start
        logger.info(f"[MODEL PRELOAD] Completed in {elapsed:.1f}s")

    except Exception as e:
        logger.error(f"[MODEL PRELOAD] Failed: {e}")
        raise