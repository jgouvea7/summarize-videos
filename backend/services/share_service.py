from __future__ import annotations

import os
import ssl
import re
import smtplib
from io import BytesIO
from datetime import datetime
from email.message import EmailMessage

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from core.config import get_settings


def build_summary_pdf_bytes(title: str, summary: str, created_at: datetime) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=48, rightMargin=48, topMargin=48, bottomMargin=48)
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
    buffer.seek(0)
    return buffer.read()


def _sanitize_email_header(value: str) -> str:
    return re.sub(r"[\r\n]", "", value)


def send_summary_pdf_email(destination_email: str, video_title: str, pdf_path: str):
    settings = get_settings()

    if not settings.smtp_host or not settings.smtp_sender:
        raise RuntimeError("SMTP is not configured")

    msg = EmailMessage()
    safe_title = _sanitize_email_header(video_title)
    msg["Subject"] = f"Seu resumo esta pronto: {safe_title}"
    msg["From"] = f"Grimoire AI <{settings.smtp_sender}>"
    msg["To"] = destination_email

    body = (
        f"Ola,\n\n"
        f'Seus insights sobre o video "{safe_title}" foram processados com sucesso.\n\n'
        f"Anexamos a este e-mail uma versao em PDF organizada para facilitar sua leitura e arquivamento.\n\n"
        f"Esperamos que este resumo ajude voce a economizar tempo e focar no que importa.\n\n"
        f"---\n"
        f"Equipe Grimoire.\n"
        f"Transformando horas de video em minutos de leitura."
    )
    
    msg.set_content(body)

    with open(pdf_path, "rb") as f:
        safe_filename = "".join([c for c in safe_title if c.isalnum() or c in (' ', '_')]).rstrip()
        filename = f"Resumo_{safe_filename[:30].replace(' ', '_')}.pdf"
        
        msg.add_attachment(
            f.read(),
            maintype="application",
            subtype="pdf",
            filename=filename,
        )

    context = ssl.create_default_context()
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        if settings.smtp_use_tls:
            server.starttls(context=context)
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(msg)
