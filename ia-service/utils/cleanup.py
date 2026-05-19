import tempfile
import logging
from contextlib import contextmanager


logger = logging.getLogger(__name__)


@contextmanager
def temporary_workspace(prefix: str = "ia_job_"):
    temp_dir = tempfile.TemporaryDirectory(prefix=prefix)
    try:
        logger.info(f"Created temporary workspace: {temp_dir.name}")
        yield temp_dir.name
    finally:
        try:
            temp_dir.cleanup()
            logger.info(f"Cleaned up temporary workspace: {temp_dir.name}")
        except Exception as e:
            logger.warning(f"Failed to cleanup temporary workspace: {e}")
