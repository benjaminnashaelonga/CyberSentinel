
from io import BytesIO
from datetime import datetime, timedelta
from xml.sax.saxutils import escape

from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import StreamingResponse

from database import SessionLocal
from models import Asset, SecurityEvent, Alert

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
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
    KeepTogether,
)
from reportlab.graphics.shapes import Drawing, Rect, String

router = APIRouter(prefix="/reports", tags=["Reports"])

NAVY = colors.HexColor("#10213A")
BLUE = colors.HexColor("#2563EB")
LIGHT = colors.HexColor("#EFF4FA")
GREY = colors.HexColor("#64748B")
RED = colors.HexColor("#DC2626")


def safe(value):
    return escape(str(value or "Non renseigné"))


def generate_report(period: str):
    db = SessionLocal()

    try:
        now = datetime.now()

        periods = {
            "24h": ("Dernières 24 heures", timedelta(hours=24)),
            "7d": ("7 derniers jours", timedelta(days=7)),
            "30d": ("30 derniers jours", timedelta(days=30)),
            "all": ("Toute l'historique", None),
        }

        if period not in periods:
            raise HTTPException(status_code=400, detail="Période invalide")

        period_label, duration = periods[period]
        start_date = now - duration if duration else None

        events_query = db.query(SecurityEvent)
        alerts_query = db.query(Alert)

        if start_date:
            events_query = events_query.filter(
                SecurityEvent.created_at >= start_date
            )
            alerts_query = alerts_query.filter(
                Alert.created_at >= start_date
            )

        events = events_query.order_by(
            SecurityEvent.created_at.desc()
        ).all()

        alerts = alerts_query.order_by(
            Alert.created_at.desc()
        ).all()

        assets = db.query(Asset).all()

        total_events = len(events)
        total_alerts = len(alerts)
        critical_events = sum(
            1 for e in events if e.severity == "critical"
        )

        unread_alerts = sum(
            1 for a in alerts if a.status == "unread"
        )

        active_assets = sum(
            1 for a in assets if a.status == "active"
        )

        severities = {
            "Faible": sum(1 for e in events if e.severity == "low"),
            "Moyenne": sum(1 for e in events if e.severity == "medium"),
            "Élevée": sum(1 for e in events if e.severity == "high"),
            "Critique": critical_events,
        }

        buffer = BytesIO()

        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=1.8 * cm,
            leftMargin=1.8 * cm,
            topMargin=2 * cm,
            bottomMargin=2 * cm,
            title="Rapport de sécurité CyberSentinel",
            author="CyberSentinel SOC",
        )

        styles = getSampleStyleSheet()

        styles.add(ParagraphStyle(
            name="CoverTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=29,
            leading=36,
            textColor=NAVY,
            alignment=TA_CENTER,
            spaceAfter=18,
        ))

        styles.add(ParagraphStyle(
            name="SectionTitle",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=17,
            textColor=NAVY,
            spaceBefore=12,
            spaceAfter=14,
        ))

        styles.add(ParagraphStyle(
            name="ReportBody",
            parent=styles["BodyText"],
            fontSize=10,
            leading=16,
            textColor=GREY,
        ))

        styles.add(ParagraphStyle(
            name="SmallReport",
            parent=styles["BodyText"],
            fontSize=8,
            leading=11,
            textColor=GREY,
        ))

        story = []

        # COUVERTURE
        story.append(Spacer(1, 4 * cm))
        story.append(Paragraph("CYBERSENTINEL", styles["CoverTitle"]))

        story.append(Paragraph(
            "SECURITY OPERATIONS CENTER",
            ParagraphStyle(
                "CoverSubtitle",
                parent=styles["Normal"],
                alignment=TA_CENTER,
                fontSize=11,
                textColor=BLUE,
                spaceAfter=35,
            )
        ))

        story.append(Paragraph(
            "RAPPORT DE SÉCURITÉ INFORMATIQUE",
            ParagraphStyle(
                "CoverReport",
                parent=styles["Heading1"],
                alignment=TA_CENTER,
                fontSize=19,
                textColor=NAVY,
            )
        ))

        story.append(Spacer(1, 1 * cm))

        cover_data = [
            ["Période analysée", period_label],
            ["Date de génération", now.strftime("%d/%m/%Y %H:%M")],
            ["Classification", "CONFIDENTIEL"],
            ["Établissement", "CyberSentinel SOC"],
        ]

        cover_table = Table(cover_data, colWidths=[5 * cm, 9 * cm])
        cover_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), LIGHT),
            ("TEXTCOLOR", (0, 0), (-1, -1), NAVY),
            ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D8E1EC")),
            ("PADDING", (0, 0), (-1, -1), 12),
        ]))

        story.append(cover_table)
        story.append(Spacer(1, 4 * cm))

        story.append(Paragraph(
            "Document généré automatiquement à partir des données "
            "enregistrées dans la plateforme CyberSentinel.",
            ParagraphStyle(
                "CoverFooter",
                parent=styles["Normal"],
                alignment=TA_CENTER,
                fontSize=9,
                textColor=GREY,
            )
        ))

        story.append(PageBreak())

        # RESUME EXECUTIF
        story.append(Paragraph(
            "01. Résumé exécutif",
            styles["SectionTitle"]
        ))

        story.append(Paragraph(
            f"Ce rapport présente une analyse de la sécurité "
            f"de l'infrastructure pour la période : <b>{period_label}</b>. "
            f"L'analyse porte sur {total_events} événements de sécurité, "
            f"{total_alerts} alertes et {len(assets)} actifs enregistrés.",
            styles["ReportBody"]
        ))

        story.append(Spacer(1, 20))

        metrics = [
            ["INDICATEUR", "RÉSULTAT"],
            ["Actifs enregistrés", str(len(assets))],
            ["Actifs opérationnels", str(active_assets)],
            ["Événements détectés", str(total_events)],
            ["Incidents critiques", str(critical_events)],
            ["Alertes enregistrées", str(total_alerts)],
            ["Alertes non lues", str(unread_alerts)],
        ]

        metrics_table = Table(metrics, colWidths=[10 * cm, 4 * cm])
        metrics_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("BACKGROUND", (0, 1), (-1, -1), LIGHT),
            ("TEXTCOLOR", (0, 1), (-1, -1), NAVY),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.white),
            ("PADDING", (0, 0), (-1, -1), 10),
        ]))

        story.append(metrics_table)

        # ANALYSE DES MENACES
        story.append(Spacer(1, 25))
        story.append(Paragraph(
            "02. Analyse des menaces",
            styles["SectionTitle"]
        ))

        story.append(Paragraph(
            "Répartition des événements selon leur niveau de gravité.",
            styles["ReportBody"]
        ))

        story.append(Spacer(1, 15))

        severity_rows = [["GRAVITÉ", "NOMBRE"]]

        for label, count in severities.items():
            severity_rows.append([label, str(count)])

        severity_table = Table(
            severity_rows,
            colWidths=[10 * cm, 4 * cm]
        )

        severity_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("BACKGROUND", (0, 1), (-1, -1), LIGHT),
            ("TEXTCOLOR", (0, 1), (-1, -1), NAVY),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.white),
            ("PADDING", (0, 0), (-1, -1), 10),
        ]))

        story.append(severity_table)

        # GRAPHIQUE
        drawing = Drawing(450, 155)

        chart_colors = [
            colors.HexColor("#22C55E"),
            colors.HexColor("#EAB308"),
            colors.HexColor("#F97316"),
            RED,
        ]

        max_value = max(severities.values()) if any(severities.values()) else 1

        for index, ((label, count), color) in enumerate(
            zip(severities.items(), chart_colors)
        ):
            y = 115 - index * 32
            width = max(2, 270 * count / max_value)

            drawing.add(String(
                0, y + 3, label,
                fontSize=9,
                fillColor=NAVY
            ))

            drawing.add(Rect(
                100, y, width, 13,
                fillColor=color,
                strokeColor=None
            ))

            drawing.add(String(
                385, y + 2, str(count),
                fontSize=9,
                fillColor=NAVY
            ))

        story.append(Spacer(1, 15))
        story.append(drawing)

        # EVENEMENTS
        story.append(PageBreak())

        story.append(Paragraph(
            "03. Historique des événements",
            styles["SectionTitle"]
        ))

        event_rows = [[
            "ÉVÉNEMENT",
            "IP SOURCE",
            "GRAVITÉ",
            "STATUT",
            "DATE"
        ]]

        for event in events:
            event_rows.append([
                Paragraph(safe(event.title), styles["SmallReport"]),
                Paragraph(safe(event.source_ip), styles["SmallReport"]),
                safe(event.severity),
                safe(event.status),
                event.created_at.strftime("%d/%m/%Y")
                if event.created_at else "—",
            ])

        if not events:
            event_rows.append(["Aucun événement", "", "", "", ""])

        event_table = Table(
            event_rows,
            colWidths=[5 * cm, 2.8 * cm, 2 * cm, 2 * cm, 2.5 * cm],
            repeatRows=1,
        )

        event_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D8E1EC")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("PADDING", (0, 0), (-1, -1), 6),
        ]))

        story.append(event_table)

        # ALERTES
        story.append(Spacer(1, 25))
        story.append(Paragraph(
            "04. Historique des alertes",
            styles["SectionTitle"]
        ))

        alert_rows = [[
            "ALERTE",
            "GRAVITÉ",
            "STATUT",
            "DATE"
        ]]

        for alert in alerts:
            alert_rows.append([
                Paragraph(safe(alert.title), styles["SmallReport"]),
                safe(alert.severity),
                safe(alert.status),
                alert.created_at.strftime("%d/%m/%Y")
                if alert.created_at else "—",
            ])

        if not alerts:
            alert_rows.append(["Aucune alerte", "", "", ""])

        alert_table = Table(
            alert_rows,
            colWidths=[7 * cm, 2.5 * cm, 2.5 * cm, 3 * cm],
            repeatRows=1,
        )

        alert_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D8E1EC")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("PADDING", (0, 0), (-1, -1), 7),
        ]))

        story.append(alert_table)

        # RECOMMANDATIONS
        story.append(PageBreak())

        story.append(Paragraph(
            "05. Recommandations de sécurité",
            styles["SectionTitle"]
        ))

        recommendations = []

        if critical_events:
            recommendations.append(
                "Traiter immédiatement les événements critiques et "
                "examiner leurs adresses IP sources."
            )

        if unread_alerts:
            recommendations.append(
                "Examiner les alertes non lues et documenter les actions "
                "prises par les analystes."
            )

        if active_assets < len(assets):
            recommendations.append(
                "Vérifier les actifs qui ne sont pas opérationnels "
                "et contrôler leur connectivité."
            )

        if not recommendations:
            recommendations.append(
                "Maintenir la surveillance continue et effectuer "
                "des contrôles réguliers de sécurité."
            )

        for index, recommendation in enumerate(recommendations, 1):
            story.append(Paragraph(
                f"<b>{index}.</b> {safe(recommendation)}",
                styles["ReportBody"]
            ))
            story.append(Spacer(1, 12))

        story.append(Spacer(1, 25))

        story.append(Paragraph(
            "06. Conclusion",
            styles["SectionTitle"]
        ))

        story.append(Paragraph(
            f"Durant la période analysée, CyberSentinel a enregistré "
            f"{total_events} événements et {total_alerts} alertes. "
            f"Les équipes de sécurité doivent prioriser les incidents "
            f"critiques et assurer le suivi des alertes ouvertes.",
            styles["ReportBody"]
        ))

        def add_page_number(canvas, document):
            canvas.saveState()
            canvas.setFont("Helvetica", 8)
            canvas.setFillColor(GREY)

            canvas.drawString(
                1.8 * cm,
                1 * cm,
                "CYBERSENTINEL | CONFIDENTIEL"
            )

            canvas.drawRightString(
                A4[0] - 1.8 * cm,
                1 * cm,
                f"Page {document.page}"
            )

            canvas.restoreState()

        doc.build(
            story,
            onFirstPage=add_page_number,
            onLaterPages=add_page_number
        )

        buffer.seek(0)
        return buffer

    finally:
        db.close()


@router.get("/pdf")
def download_report(
    period: str = Query(default="7d")
):
    pdf = generate_report(period)

    filename = f"CyberSentinel_Rapport_{period}.pdf"

    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )
