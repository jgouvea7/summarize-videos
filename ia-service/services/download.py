import os
import re
import subprocess
import yt_dlp


def sanitize(name: str) -> str:
    """Remove invalid filesystem characters from a string."""
    return re.sub(r'[\\/*?:"<>|]', "", name)


def get_audio_duration(audio_path: str) -> float:
    """Get the duration of an audio file in seconds using ffprobe."""
    result = subprocess.run(
        [
            "ffprobe", "-i", audio_path, "-show_entries", "format=duration",
            "-v", "quiet", "-of", "csv=p=0",
        ],
        stdout=subprocess.PIPE, text=True
    )
    return float(result.stdout.strip())


def download_audio(url: str, output_folder: str) -> tuple[str, str]:
    os.makedirs(output_folder, exist_ok=True)

    ydl_opts = {
        'format': 'bestaudio[ext=m4a]/bestaudio/best',
        'outtmpl': os.path.join(output_folder, '%(title)s.%(ext)s'),

        'noplaylist': True,
        'quiet': True,
        'no_warnings': True,

        'geo_bypass': True,
        'retries': 10,
        'fragment_retries': 10,

        'http_headers': {
            'User-Agent': 'Mozilla/5.0',
        },

        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            file_path = ydl.prepare_filename(info)
            if not file_path.endswith(".mp3"):
                file_path = os.path.splitext(file_path)[0] + ".mp3"

        titulo_limpo = sanitize(info["title"])
        return file_path, titulo_limpo

    except yt_dlp.utils.DownloadError as e:
        error_msg = str(e)
        if "403" in error_msg or "Forbidden" in error_msg:
            raise Exception(
                f"YouTube blocked the request (403 Forbidden). "
                f"This may be due to: (1) IP rate limiting, (2) geo-restrictions, "
                f"or (3) YouTube's bot detection. Try: updating yt-dlp, using a VPN, "
                f"or extracting cookies from your browser. Error: {error_msg}"
            )
        else:
            raise Exception(f"Failed to download video: {error_msg}")
    except Exception as e:
        raise Exception(f"Unexpected error during download: {str(e)}")
