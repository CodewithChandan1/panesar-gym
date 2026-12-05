#!/usr/bin/env python3
"""
Builds the Panesar Gym diet library.

  python3 scripts/diet/build.py

Outputs
  public/diet-pdfs/<id>.pdf          printable diet charts (kind == "pdf")
  src/data/diet-templates.json       all templates with computed macros/costs
                                     (used by the Owner dashboard Diet Library)
Requires: reportlab  (pip install reportlab)
"""
import json
import math
import os
import sys
from collections import OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)

from foods import FOODS  # noqa: E402
from templates import GENERAL_RULES, GOAL_RULES, TEMPLATES  # noqa: E402

from reportlab.lib.colors import HexColor  # noqa: E402
from reportlab.lib.pagesizes import A4  # noqa: E402
from reportlab.lib.units import mm  # noqa: E402
from reportlab.pdfbase import pdfmetrics  # noqa: E402
from reportlab.pdfbase.ttfonts import TTFont  # noqa: E402
from reportlab.pdfgen import canvas  # noqa: E402

# ---- Brand (site palette) ----
CHARCOAL = HexColor("#0E0E11")
SURFACE = HexColor("#16161B")
VOLT = HexColor("#B4F224")
WHITE = HexColor("#FFFFFF")
GREY = HexColor("#9B9BA4")
LIGHT = HexColor("#F3F3F5")  # light tint of grey for print-friendly rows
INK = HexColor("#0E0E11")

GYM = {
    "name": "PANESAR GYM",
    "sub": "UNISEX GYM • JALANDHAR",
    "address": "GNDU RC, Ladhewali Road, Chohak Kallan Village, Jalandhar, Punjab 144005",
    "phone": "+91 98554 71618",
    "insta": "@panesar_gym_unisex",
    "coach": "Coach Avtar Singh (5× Mr India)",
}

GOAL_LABEL = {"fat_loss": "FAT LOSS", "weight_gain": "WEIGHT GAIN", "maintenance": "MAINTENANCE"}
BUDGET_LABEL = {"low": "LOW BUDGET", "medium": "MEDIUM BUDGET", "high": "HIGH BUDGET"}
DIET_LABEL = {"veg": "PURE VEG", "egg_veg": "VEG + EGG", "nonveg": "NON-VEG (VEG SWAPS)"}


LOGO_SMALL = None


def prepare_logo():
    """Downscale the logo so each PDF stays small."""
    global LOGO_SMALL
    src = os.path.join(ROOT, "public", "images", "panesar-logo.jpg")
    if not os.path.exists(src):
        return
    try:
        from PIL import Image

        out = os.path.join("/tmp", "panesar-logo-pdf.jpg")
        im = Image.open(src).convert("RGB")
        im.thumbnail((220, 220))
        im.save(out, "JPEG", quality=85)
        LOGO_SMALL = out
    except Exception:
        LOGO_SMALL = src


def register_fonts():
    gf = "/usr/share/fonts/truetype/google-fonts"
    pdfmetrics.registerFont(TTFont("P-Reg", os.path.join(gf, "Poppins-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("P-Med", os.path.join(gf, "Poppins-Medium.ttf")))
    pdfmetrics.registerFont(TTFont("P-Bold", os.path.join(gf, "Poppins-Bold.ttf")))


def item_parts(it):
    return (it, 1) if isinstance(it, str) else (it[0], it[1])


def item_label(key, n):
    label = FOODS[key][0]
    if label.endswith(" ×1"):
        return label[:-3] + f" ×{n}"
    return f"{label} ×{n}" if n > 1 else label


def pdf_text(s):
    # Poppins has no "→" glyph
    return s.replace("→", "»")


def compute(t):
    meals_out = []
    tot = dict(kcal=0.0, p=0.0, c=0.0, f=0.0, cost=0.0)
    weekly = OrderedDict()
    for time, name, items, note in t["meals"]:
        m = dict(kcal=0.0, p=0.0)
        labels = []
        for it in items:
            k, n = item_parts(it)
            _, kcal, p, c, f, cost = FOODS[k]
            m["kcal"] += kcal * n
            m["p"] += p * n
            tot["kcal"] += kcal * n
            tot["p"] += p * n
            tot["c"] += c * n
            tot["f"] += f * n
            tot["cost"] += cost * n
            labels.append(item_label(k, n))
            weekly[k] = weekly.get(k, 0) + n * 7
        meals_out.append(
            dict(time=time, name=name, items=labels, notes=note or "",
                 kcal=round(m["kcal"]), protein=round(m["p"]))
        )
    month = tot["cost"] * 30
    lo = int(math.floor(month * 0.85 / 100.0) * 100)
    hi = int(math.ceil(month * 1.15 / 100.0) * 100)
    return meals_out, tot, (lo, hi), weekly


def rr(c, x, y, w, h, r, fill=None, stroke=None, lw=0.8):
    c.saveState()
    if fill is not None:
        c.setFillColor(fill)
    if stroke is not None:
        c.setStrokeColor(stroke)
        c.setLineWidth(lw)
    c.roundRect(x, y, w, h, r, stroke=1 if stroke is not None else 0, fill=1 if fill is not None else 0)
    c.restoreState()


def wrap(text, font, size, width):
    words = pdf_text(text).split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if pdfmetrics.stringWidth(trial, font, size) <= width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def chip(c, x, y, text, filled=True):
    c.setFont("P-Bold", 7.2)
    w = pdfmetrics.stringWidth(text, "P-Bold", 7.2) + 12
    rr(c, x, y, w, 15, 7.5, fill=VOLT if filled else None, stroke=None if filled else VOLT)
    c.setFillColor(CHARCOAL if filled else VOLT)
    c.drawString(x + 6, y + 4.6, text)
    return w


def header(c, W, H, t):
    band = 44 * mm
    c.setFillColor(CHARCOAL)
    c.rect(0, H - band, W, band, stroke=0, fill=1)
    c.setFillColor(VOLT)
    c.rect(0, H - band, W, 1.6, stroke=0, fill=1)
    logo = LOGO_SMALL
    if logo and os.path.exists(logo):
        c.drawImage(logo, 16 * mm, H - 22 * mm, 14 * mm, 14 * mm, mask="auto")
    c.setFillColor(WHITE)
    c.setFont("P-Bold", 13)
    c.drawString(33 * mm, H - 14 * mm, "PANESAR")
    c.setFillColor(VOLT)
    c.drawString(33 * mm + pdfmetrics.stringWidth("PANESAR ", "P-Bold", 13), H - 14 * mm, "GYM")
    c.setFillColor(GREY)
    c.setFont("P-Med", 6.8)
    c.drawString(33 * mm, H - 18.5 * mm, GYM["sub"])
    c.setFont("P-Med", 7.2)
    c.drawRightString(W - 16 * mm, H - 14 * mm, "DIET CHART")
    c.setFillColor(WHITE)
    c.drawRightString(W - 16 * mm, H - 18.5 * mm, GYM["coach"])

    c.setFillColor(WHITE)
    c.setFont("P-Bold", 21)
    c.drawString(16 * mm, H - 32 * mm, t["title"])
    c.setFillColor(GREY)
    c.setFont("P-Reg", 9)
    c.drawString(16 * mm, H - 37.5 * mm, t["subtitle"])
    x = W - 16 * mm
    for txt, filled in [(DIET_LABEL[t["diet"]], False), (BUDGET_LABEL[t["budget"]], False), (GOAL_LABEL[t["goal"]], True)]:
        c.setFont("P-Bold", 7.2)
        w = pdfmetrics.stringWidth(txt, "P-Bold", 7.2) + 12
        x -= w
        chip(c, x, H - 39 * mm, txt, filled)
        x -= 5
    return H - band


def footer(c, W, page, total):
    c.setFillColor(CHARCOAL)
    c.rect(0, 0, W, 14 * mm, stroke=0, fill=1)
    c.setFillColor(VOLT)
    c.rect(0, 14 * mm, W, 1.2, stroke=0, fill=1)
    c.setFont("P-Med", 7)
    c.setFillColor(WHITE)
    c.drawString(16 * mm, 8 * mm, f"Panesar Gym  •  {GYM['phone']}  •  {GYM['insta']}")
    c.setFillColor(GREY)
    c.drawString(16 * mm, 4.4 * mm, GYM["address"])
    c.drawRightString(W - 16 * mm, 6 * mm, f"Page {page}/{total}")


def stat_boxes(c, W, top, t, tot, cost):
    stats = [
        ("CALORIES", f"{round(tot['kcal'])}", "kcal / day"),
        ("PROTEIN", f"{round(tot['p'])} g", "per day"),
        ("CARBS", f"{round(tot['c'])} g", "per day"),
        ("FATS", f"{round(tot['f'])} g", "per day"),
        ("WATER", f"{t['waterLiters']:g} L", "per day"),
        ("BUDGET", f"₹{cost[0]:,}–{cost[1]:,}", "approx / month"),
    ]
    x0, gap = 16 * mm, 3 * mm
    bw = (W - 32 * mm - gap * 5) / 6
    bh = 19 * mm
    y = top - 6 * mm - bh
    for i, (lab, val, sub) in enumerate(stats):
        x = x0 + i * (bw + gap)
        hl = i in (0, 1)
        rr(c, x, y, bw, bh, 7, fill=CHARCOAL if hl else LIGHT)
        c.setFillColor(VOLT if hl else GREY)
        c.setFont("P-Bold", 6.3)
        c.drawString(x + 3 * mm, y + bh - 5.5 * mm, lab)
        c.setFillColor(WHITE if hl else INK)
        size = 12.5 if len(val) < 9 else 9
        c.setFont("P-Bold", size)
        c.drawString(x + 3 * mm, y + 6.8 * mm, val)
        c.setFillColor(GREY)
        c.setFont("P-Reg", 6.2)
        c.drawString(x + 3 * mm, y + 3 * mm, sub)
    c.setFillColor(GREY)
    c.setFont("P-Reg", 7)
    c.drawString(16 * mm, y - 4.5 * mm, t["reference"] + "  •  Coach adjusts portions to your body weight.")
    return y - 8 * mm


def meal_table(c, W, top, meals):
    x0 = 16 * mm
    tw = W - 32 * mm
    col_time = 27 * mm
    col_stats = 24 * mm
    col_items = tw - col_time - col_stats
    c.setFillColor(INK)
    c.setFont("P-Bold", 11)
    c.drawString(x0, top - 2 * mm, "Daily Meal Plan")
    y = top - 7 * mm
    for i, m in enumerate(meals):
        item_lines = []
        for it in m["items"]:
            item_lines += wrap("•  " + it, "P-Reg", 8, col_items - 8 * mm)
        note_lines = wrap(m["notes"], "P-Reg", 7, col_items - 8 * mm) if m["notes"] else []
        h = 7.5 * mm + len(item_lines) * 3.9 * mm + len(note_lines) * 3.4 * mm + 2 * mm
        y -= h
        rr(c, x0, y, tw, h - 1.6 * mm, 6, fill=LIGHT if i % 2 == 0 else WHITE, stroke=HexColor("#E4E4E8"), lw=0.5)
        top_y = y + h - 1.6 * mm
        c.setFillColor(VOLT)
        c.rect(x0, y + 1.5 * mm, 1.6, h - 4.6 * mm, stroke=0, fill=1)
        c.setFillColor(INK)
        c.setFont("P-Bold", 8.5)
        c.drawString(x0 + 4 * mm, top_y - 5 * mm, m["time"])
        c.setFillColor(GREY)
        c.setFont("P-Med", 7)
        c.drawString(x0 + 4 * mm, top_y - 8.6 * mm, m["name"].upper())
        c.setFillColor(INK)
        c.setFont("P-Reg", 8)
        ly = top_y - 5 * mm
        for ln in item_lines:
            c.drawString(x0 + col_time + 2 * mm, ly, ln)
            ly -= 3.9 * mm
        c.setFillColor(GREY)
        c.setFont("P-Reg", 7)
        for ln in note_lines:
            c.drawString(x0 + col_time + 2 * mm, ly, ln)
            ly -= 3.4 * mm
        sx = x0 + tw - col_stats + 2 * mm
        rr(c, sx, top_y - 7.2 * mm, col_stats - 5 * mm, 5.6 * mm, 2.8 * mm, fill=CHARCOAL)
        c.setFillColor(VOLT)
        c.setFont("P-Bold", 7.2)
        c.drawCentredString(sx + (col_stats - 5 * mm) / 2, top_y - 5.4 * mm, f"{m['protein']} g protein")
        c.setFillColor(GREY)
        c.setFont("P-Med", 7)
        c.drawCentredString(sx + (col_stats - 5 * mm) / 2, top_y - 11 * mm, f"{m['kcal']} kcal")
    return y


def bullet_block(c, x, top, width, title, lines, accent=VOLT):
    c.setFillColor(INK)
    c.setFont("P-Bold", 10.5)
    c.drawString(x, top, title)
    y = top - 5.5 * mm
    for ln in lines:
        wrapped = wrap(ln, "P-Reg", 8, width - 6 * mm)
        c.setFillColor(accent)
        c.circle(x + 1.3 * mm, y + 1.1 * mm, 1.1 * mm, stroke=0, fill=1)
        c.setFillColor(INK)
        c.setFont("P-Reg", 8)
        for w in wrapped:
            c.drawString(x + 4.5 * mm, y, w)
            y -= 3.9 * mm
        y -= 1.4 * mm
    return y


def grocery(c, x, top, width, weekly):
    c.setFillColor(INK)
    c.setFont("P-Bold", 10.5)
    c.drawString(x, top, "Weekly Grocery List (1 person)")
    y = top - 6 * mm
    colw = width / 2
    items = [(FOODS[k][0].replace(" ×1", ""), n) for k, n in weekly.items() if k not in ("black_coffee",)]
    half = math.ceil(len(items) / 2)
    for col in range(2):
        yy = y
        for label, n in items[col * half:(col + 1) * half]:
            rr(c, x + col * colw, yy - 1.4 * mm, colw - 3 * mm, 5.4 * mm, 2.4 * mm, fill=LIGHT)
            c.setFillColor(INK)
            c.setFont("P-Reg", 7.2)
            short = label if pdfmetrics.stringWidth(label, "P-Reg", 7.2) < colw - 22 * mm else label[:40] + "…"
            c.drawString(x + col * colw + 2.5 * mm, yy + 0.3 * mm, short)
            c.setFont("P-Bold", 7.2)
            c.drawRightString(x + col * colw + colw - 5.5 * mm, yy + 0.3 * mm, f"×{n:g}")
            yy -= 6.2 * mm
    return y - half * 6.2 * mm


def build_pdf(t, meals, tot, cost, weekly, out_path):
    W, H = A4
    c = canvas.Canvas(out_path, pagesize=A4)
    c.setTitle(f"Panesar Gym — {t['title']}")
    c.setAuthor("Panesar Gym, Jalandhar")
    c.setSubject("Diet chart")
    # Page 1
    top = header(c, W, H, t)
    top = stat_boxes(c, W, top, t, tot, cost)
    meal_table(c, W, top, meals)
    footer(c, W, 1, 2)
    c.showPage()
    # Page 2
    c.setFillColor(CHARCOAL)
    c.rect(0, H - 16 * mm, W, 16 * mm, stroke=0, fill=1)
    c.setFillColor(VOLT)
    c.rect(0, H - 16 * mm, W, 1.4, stroke=0, fill=1)
    c.setFillColor(WHITE)
    c.setFont("P-Bold", 11)
    c.drawString(16 * mm, H - 10 * mm, t["title"])
    c.setFillColor(GREY)
    c.setFont("P-Med", 7.5)
    c.drawRightString(W - 16 * mm, H - 10 * mm, "PANESAR GYM • DIET CHART")
    left_x, col_w = 16 * mm, (W - 32 * mm - 8 * mm) / 2
    right_x = left_x + col_w + 8 * mm
    y1 = bullet_block(c, left_x, H - 26 * mm, col_w, "Swaps (same goal)", t["swaps"])
    y1 = bullet_block(c, left_x, y1 - 4 * mm, col_w, "Goal rules", GOAL_RULES[t["goal"]])
    y2 = bullet_block(c, right_x, H - 26 * mm, col_w, "Daily habits", GENERAL_RULES)
    ytop = min(y1, y2) - 6 * mm
    yg = grocery(c, left_x, ytop, W - 32 * mm, weekly)
    # Disclaimer
    box_h = 21 * mm
    by = max(18 * mm, yg - box_h - 6 * mm)
    rr(c, left_x, by, W - 32 * mm, box_h, 6, fill=CHARCOAL)
    c.setFillColor(VOLT)
    c.setFont("P-Bold", 8)
    c.drawString(left_x + 4 * mm, by + box_h - 6 * mm, "IMPORTANT")
    c.setFillColor(WHITE)
    c.setFont("P-Reg", 7.3)
    disclaimer = (
        "General guidance for healthy adults who train. Values are approximate (IFCT/USDA averages) and prices "
        "are rough market estimates. If you have diabetes, BP, thyroid, kidney issues, are pregnant or take "
        "medicines, consult your doctor first. Talk to Coach Avtar Singh before changing your plan."
    )
    ly = by + box_h - 10.5 * mm
    for ln in wrap(disclaimer, "P-Reg", 7.3, W - 40 * mm):
        c.drawString(left_x + 4 * mm, ly, ln)
        ly -= 3.6 * mm
    footer(c, W, 2, 2)
    c.showPage()
    c.save()


def main():
    register_fonts()
    prepare_logo()
    out_dir = os.path.join(ROOT, "public", "diet-pdfs")
    os.makedirs(out_dir, exist_ok=True)
    data = []
    for t in TEMPLATES:
        meals, tot, cost, weekly = compute(t)
        pdf_url = None
        if t["kind"] == "pdf":
            path = os.path.join(out_dir, f"{t['id']}.pdf")
            build_pdf(t, meals, tot, cost, weekly, path)
            pdf_url = f"/diet-pdfs/{t['id']}.pdf"
        notes = " ".join(
            ["Swaps: " + " | ".join(t["swaps"])] + [t["reference"] + "."]
        )
        data.append(
            dict(
                id=t["id"], kind=t["kind"], goal=t["goal"], budget=t["budget"], diet=t["diet"],
                title=t["title"], subtitle=t["subtitle"], reference=t["reference"],
                dailyCalories=round(tot["kcal"]), proteinGrams=round(tot["p"]),
                carbsGrams=round(tot["c"]), fatsGrams=round(tot["f"]),
                waterLiters=t["waterLiters"], monthlyCostInr=list(cost),
                meals=meals, swaps=t["swaps"], notes=notes, pdfUrl=pdf_url,
            )
        )
        print(f"{t['id']:30} {round(tot['kcal']):5} kcal  P{round(tot['p']):4}  ₹{cost[0]}–{cost[1]}/mo  {pdf_url or '(manual)'}")
    with open(os.path.join(ROOT, "src", "data", "diet-templates.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
