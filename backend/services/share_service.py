from __future__ import annotations

import os
import smtplib
import tempfile
from datetime import datetime
from email.message import EmailMessage

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from core.config import get_settings


def build_summary_pdf_bytes(title: str, summary: str, created_at: datetime) -> bytes:
    temp = tempfile.NamedTemporaryFile(suffix=".pdf", delete=False)
    temp_path = temp.name
    temp.close()

    try:
        doc = SimpleDocTemplate(temp_path, pagesize=A4, leftMargin=48, rightMargin=48, topMargin=48, bottomMargin=48)
        styles = getSampleStyleSheet()
        content = [
            Paragraph(title, styles["Title"]),
            Spacer(1, 6),
            Paragraph("<b>Resumo</b>", styles["Heading2"]),
            Spacer(1, 8),
        ]

        for block in summary.split("\n"):
            if not block.strip():
                continue
            content.append(Paragraph(block.strip(), styles["BodyText"]))
            content.append(Spacer(1, 8))

        doc.build(content)

        with open(temp_path, "rb") as f:
            return f.read()
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


def send_summary_pdf_email(destination_email: str, video_title: str, pdf_path: str):
    settings = get_settings()

    if not settings.smtp_host or not settings.smtp_sender:
        raise RuntimeError("SMTP is not configured")

    msg = EmailMessage()
    msg["Subject"] = f"✨ Seu resumo está pronto: {video_title}"
    msg["From"] = f"Summarize AI <{settings.smtp_sender}>"
    msg["To"] = destination_email

    body = (
        f"Olá,\n\n"
        f"Seus insights sobre o vídeo \"{video_title}\" foram processados com sucesso.\n\n"
        f"Anexamos a este e-mail uma versão em PDF organizada para facilitar sua leitura e arquivamento.\n\n"
        f"Esperamos que este resumo ajude você a economizar tempo e focar no que importa.\n\n"
        f"---\n"
        f"Equipe Summarize.\n"
        f"Transformando horas de vídeo em minutos de leitura."
    )
    
    msg.set_content(body)

    with open(pdf_path, "rb") as f:
        safe_title = "".join([c for c in video_title if c.isalnum() or c in (' ', '_')]).rstrip()
        filename = f"Resumo_{safe_title[:30].replace(' ', '_')}.pdf"
        
        msg.add_attachment(
            f.read(),
            maintype="application",
            subtype="pdf",
            filename=filename,
        )

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        if settings.smtp_use_tls:
            server.starttls()
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)
