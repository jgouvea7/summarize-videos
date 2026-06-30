from huggingface_hub import snapshot_download
from huggingface_hub.utils import LocalEntryNotFoundError
import logging
import time

logger = logging.getLogger("ia-service")

MODEL_NAME = "mistralai/Mistral-7B-Instruct-v0.3"

def preload_model():
    logger.info("[MODEL PRELOAD] Checking model cache...")
    start = time.time()

    try:
        snapshot_download(
            repo_id=MODEL_NAME,
            local_files_only=True,
        )

        elapsed = time.time() - start
        logger.info(f"[MODEL PRELOAD] Model found in cache ({elapsed:.1f}s).")

    except LocalEntryNotFoundError:
        logger.info("[MODEL PRELOAD] Model not found. Downloading...")

        snapshot_download(
            repo_id=MODEL_NAME,
        )

        elapsed = time.time() - start
        logger.info(f"[MODEL PRELOAD] Download completed ({elapsed:.1f}s).")

    except Exception as e:
        logger.error(f"[MODEL PRELOAD] Failed: {e}")
        raise