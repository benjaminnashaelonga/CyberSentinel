
from datetime import datetime, timedelta
from io import BytesIO
from html import escape

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import SessionLocal
from models import Asset, SecurityEvent, Alert
from routers.auth import get_current_user

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
    dependencies=[Depends(get_current_user)]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def safe(value):
    return escape(str(value if value is not None else "-"))


def get_period_start(period):
    now = datetime.now()

    periods = {
        "24h": now - timedelta(hours=24),
        "7d": now - timedelta(days=7),
        "30d": now - timedelta(days=30),
        "all": None,
    }

    if period not in periods:
        raise HTTPException(
            status_code=400,
            detail="Période invalide. Utilisez 24h, 7d, 30d ou all."
        )

    return periods[period]


def filter_by_period(query, model, start_date):
    if start_date is not None:
        query = query.filter(model.created_at >= start_date)
    return query


def draw_footer(canvas, document):
    canvas.saveState()

    width, height = A4

    canvas.setStrokeColor(colors.HexColor("#263449"))
    canvas.line(2 * cm, 1.6 * cm, width - 2 * cm, 1.6 * cm)

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))

    canvas.drawString(
        2 * cm,
        1.1 * cm,
        "CyberSentinel | Rapport de sécurité confidentiel"
    )

    canvas.drawRightString(
        width - 2 * cm,
        1.1 * cm,
        f"Page {document.page}"
    )

    canvas.restoreState()


@router.get("/pdf")
def generate_pdf(
    period: str = Query(
        default="7d",
        description="Période : 24h, 7d, 30d ou all"
    ),
    db: Session = Depends(get_db)
):
    start_date = get_period_start(period)

    try:
        # RÉCUPÉRATION DES ACTIFS
        assets = db.query(Asset).all()

        # RÉCUPÉRATION DES ÉVÉNEMENTS
        events_query = db.query(SecurityEvent)
        events_query = filter_by_period(
            events_query,
            SecurityEvent,
            start_date
        )

        events = events_query.order_by(
            SecurityEvent.created_at.desc()
        ).all()

        # RÉCUPÉRATION DES ALERTES
        alerts_query = db.query(Alert)
        alerts_query = filter_by_period(
            alerts_query,
            Alert,
            start_date
        )

        alerts = alerts_query.order_by(
            Alert.created_at.desc()
        ).all()

        # STATISTIQUES
        total_assets = len(assets)

        active_assets = sum(
            1 for asset in assets
            if (asset.status or "").lower() == "active"
        )

        total_events = len(events)

        critical_events = sum(
            1 for event in events
            if (event.severity or "").lower() == "critical"
        )

        unread_alerts = sum(
            1 for alert in alerts
            if (alert.status or "").lower() == "unread"
        )

        severity_counts = {
            "Low": 0,
            "Medium": 0,
            "High": 0,
            "Critical": 0,
        }

        for event in events:
            severity = (event.severity or "low").capitalize()

            if severity in severity_counts:
                severity_counts[severity] += 1

        # CRÉATION DU PDF
        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=2 * cm,
            leftMargin=2 * cm,
            topMargin=2 * cm,
            bottomMargin=2.2 * cm,
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Title"],
            fontSize=25,
            textColor=colors.HexColor("#0f172a"),
            alignment=TA_CENTER,
            spaceAfter=15,
        )

        subtitle_style = ParagraphStyle(
            "ReportSubtitle",
            parent=styles["Normal"],
            fontSize=11,
            textColor=colors.HexColor("#64748b"),
            alignment=TA_CENTER,
            spaceAfter=25,
        )

        heading_style = ParagraphStyle(
            "ReportHeading",
            parent=styles["Heading2"],
            fontSize=15,
            textColor=colors.HexColor("#0f172a"),
            spaceBefore=15,
            spaceAfter=10,
        )

        body_style = ParagraphStyle(
            "ReportBody",
            parent=styles["BodyText"],
            fontSize=9,
            leading=14,
        )

        small_style = ParagraphStyle(
            "ReportSmall",
            parent=styles["BodyText"],
            fontSize=8,
            leading=11,
        )

        story = []

        # PAGE DE COUVERTURE
        story.append(Spacer(1, 3 * cm))
        story.append(Paragraph("CYBERSENTINEL", title_style))

        story.append(
            Paragraph(
                "ADVANCED SECURITY MONITORING PLATFORM",
                subtitle_style
            )
        )

        story.append(
            Paragraph(
                "RAPPORT DE SÉCURITÉ INFORMATIQUE",
                heading_style
            )
        )

        story.append(Spacer(1, 1 * cm))

        period_names = {
            "24h": "Dernières 24 heures",
            "7d": "Derniers 7 jours",
            "30d": "Derniers 30 jours",
            "all": "Historique complet",
        }

        cover_data = [
            ["Date du rapport", datetime.now().strftime("%d/%m/%Y %H:%M")],
            ["Période analysée", period_names[period]],
            ["Actifs surveillés", str(total_assets)],
            ["Événements détectés", str(total_events)],
            ["Alertes enregistrées", str(len(alerts))],
        ]

        cover_table = Table(
            cover_data,
            colWidths=[6 * cm, 9 * cm]
        )

        cover_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#e2e8f0")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#0f172a")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("PADDING", (0, 0), (-1, -1), 10),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ])
        )

        story.append(cover_table)
        story.append(Spacer(1, 2 * cm))

        story.append(
            Paragraph(
                "Document confidentiel destiné à l'analyse et au suivi "
                "de la sécurité informatique.",
                body_style
            )
        )

        story.append(PageBreak())

        # 1. RÉSUMÉ EXÉCUTIF
        story.append(
            Paragraph("1. Résumé exécutif", heading_style)
        )

        summary_data = [
            ["INDICATEUR", "VALEUR"],
            ["Total des actifs", str(total_assets)],
            ["Actifs opérationnels", str(active_assets)],
            ["Événements détectés", str(total_events)],
            ["Événements critiques", str(critical_events)],
            ["Total des alertes", str(len(alerts))],
            ["Alertes non lues", str(unread_alerts)],
        ]

        summary_table = Table(
            summary_data,
            colWidths=[9 * cm, 6 * cm]
        )

        summary_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("PADDING", (0, 0), (-1, -1), 8),
            ])
        )

        story.append(summary_table)

        # 2. RÉPARTITION DES MENACES
        story.append(
            Paragraph("2. Répartition des menaces", heading_style)
        )

        severity_data = [["NIVEAU", "NOMBRE"]]

        for severity, count in severity_counts.items():
            severity_data.append([severity, str(count)])

        severity_table = Table(
            severity_data,
            colWidths=[9 * cm, 6 * cm]
        )

        severity_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("PADDING", (0, 0), (-1, -1), 8),
            ])
        )

        story.append(severity_table)

        # 3. HISTORIQUE DES ÉVÉNEMENTS
        story.append(
            Paragraph("3. Historique des événements", heading_style)
        )

        event_data = [[
            "ID",
            "ÉVÉNEMENT",
            "GRAVITÉ",
            "ADRESSE IP",
            "STATUT"
        ]]

        for event in events[:100]:
            event_data.append([
                str(event.id),
                Paragraph(safe(event.title), small_style),
                safe(event.severity),
                safe(event.source_ip),
                safe(event.status),
            ])

        if len(event_data) == 1:
            event_data.append(["-", "Aucun événement", "-", "-", "-"])

        event_table = Table(
            event_data,
            colWidths=[
                1.2 * cm,
                5.3 * cm,
                2.3 * cm,
                3.2 * cm,
                3 * cm,
            ],
            repeatRows=1
        )

        event_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ])
        )

        story.append(event_table)

        # 4. HISTORIQUE DES ALERTES
        story.append(
            Paragraph("4. Historique des alertes", heading_style)
        )

        alert_data = [[
            "ID",
            "ALERTE",
            "GRAVITÉ",
            "STATUT",
            "DATE"
        ]]

        for alert in alerts[:100]:
            alert_date = (
                alert.created_at.strftime("%d/%m/%Y")
                if alert.created_at
                else "-"
            )

            alert_data.append([
                str(alert.id),
                Paragraph(safe(alert.title), small_style),
                safe(alert.severity),
                safe(alert.status),
                alert_date,
            ])

        if len(alert_data) == 1:
            alert_data.append(["-", "Aucune alerte", "-", "-", "-"])

        alert_table = Table(
            alert_data,
            colWidths=[
                1.2 * cm,
                5.5 * cm,
                2.5 * cm,
                2.5 * cm,
                3.3 * cm,
            ],
            repeatRows=1
        )

        alert_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ])
        )

        story.append(alert_table)

        # 5. RECOMMANDATIONS
        story.append(
            Paragraph("5. Recommandations de sécurité", heading_style)
        )

        recommendations = []

        if critical_events > 0:
            recommendations.append(
                "Examiner immédiatement les événements critiques "
                "et appliquer les mesures correctives nécessaires."
            )

        if unread_alerts > 0:
            recommendations.append(
                "Traiter les alertes non lues afin de réduire "
                "les risques de sécurité."
            )

        if active_assets < total_assets:
            recommendations.append(
                "Vérifier les actifs qui ne sont pas opérationnels."
            )

        if total_events == 0:
            recommendations.append(
                "Vérifier le fonctionnement de la collecte des événements."
            )

        if not recommendations:
            recommendations.append(
                "Maintenir la surveillance et poursuivre les contrôles "
                "réguliers de sécurité."
            )

        for index, recommendation in enumerate(recommendations, 1):
            story.append(
                Paragraph(
                    f"{index}. {safe(recommendation)}",
                    body_style
                )
            )
            story.append(Spacer(1, 6))

        story.append(Spacer(1, 1 * cm))

        story.append(
            Paragraph(
                "FIN DU RAPPORT - CYBERSENTINEL",
                subtitle_style
            )
        )

        # GÉNÉRATION FINALE
        document.build(
            story,
            onFirstPage=draw_footer,
            onLaterPages=draw_footer
        )

        buffer.seek(0)

        filename = f"CyberSentinel_Report_{period}.pdf"

        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la génération du rapport : {str(error)}"
        )
