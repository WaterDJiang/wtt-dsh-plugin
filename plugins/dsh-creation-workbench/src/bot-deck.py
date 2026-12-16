"""Build and re-open a bounded, native DrawingML lesson. No file paths come from the model."""
from io import BytesIO
import json
import sys
from unicodedata import east_asian_width
from zipfile import ZipFile

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt

THEMES = {
    "lecture-blue@1": ("132A54", "2458C9", "EAF1FF", "5EE4CC", "F6F9FF"),
    "workshop-jade@1": ("103E3A", "077962", "DEF2E9", "FAD06B", "F8F9F2"),
}
WHITE = "FFFFFF"
W, H = 13 + 1 / 3, 7.5


def rect(slide, x, y, w, h, fill):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor.from_string(fill)
    shape.line.fill.background()
    shape.shadow.inherit = False
    return shape


def text(slide, name, value, x, y, w, h, size, color, bold=False, lines=1):
    if not value:
        return
    # Reserve space for East Asian line breaks and fallback fonts.
    units = sum(1.0 if east_asian_width(c) in ("F", "W", "A") else 0.58 for c in value)
    size = min(size, w * 68 * max(1, lines - 0.24 if lines > 1 else 1) / max(units, 1), h * 54 / lines)
    if size < 9.5:
        raise ValueError("版式文字过长，请精简这一页")
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    shape.name = name
    frame = shape.text_frame
    frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
    frame.word_wrap = lines > 1
    frame.auto_size = MSO_AUTO_SIZE.NONE
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = frame.paragraphs[0]
    p.space_before = p.space_after = 0
    p.line_spacing = 1.08
    run = p.add_run()
    run.text = value
    run.font.name = "Arial"
    run.font.bold = bold
    run.font.size = Pt(size)
    run.font.color.rgb = RGBColor.from_string(color)
    rpr = run._r.get_or_add_rPr()
    rpr.set("lang", "zh-CN")
    east = OxmlElement("a:ea")
    east.set("typeface", "Hiragino Sans GB" if sys.platform == "darwin" else "Microsoft YaHei")
    rpr.append(east)


def build(data):
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(W), Inches(H)
    prs.core_properties.title = data["title"]
    prs.core_properties.author = "WTT Bot"
    prs.core_properties.subject = data["template"]
    dark, accent, tint, light, paper = THEMES[data["template"]]
    total = len(data["pages"])
    for i, page in enumerate(data["pages"]):
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        hero = i == 0 or i == total - 1
        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = RGBColor.from_string(dark if hero else paper)
        ink, highlight, rule = (WHITE, light, light) if hero else (dark, accent, accent)
        rect(slide, 0.72, 0.48, 0.32, 0.08, highlight)
        text(slide, "WTT:series", data["title"], 1.2, 0.33, 9.95, 0.36, 13, highlight, True)
        text(slide, "WTT:page", f"{i+1:02d} / {total:02d}", 11.66, 0.33, 1.0, 0.36, 13, highlight, True)
        text(slide, "Title", page["title"], 0.7, 0.92, 11.98, 0.85, 37, ink, True)
        text(slide, "Lead", page["lead"], 0.73, 1.85, 11.88, 0.62, 20, ink)
        points = page["points"]
        n = len(points)
        if not hero and (page.get("layout") in ("compare", "steps") or data["template"] == "workshop-jade@1") and n < 4:
            width = (11.88 - 0.22 * (n-1)) / n
            for j, point in enumerate(points):
                left = 0.73 + (width + 0.22) * j
                rect(slide, left, 2.94, width, 3.24, WHITE)
                rect(slide, left, 2.94, width, 0.06, accent)
                text(slide, "WTT:index", f"{j+1:02d}", left+0.24, 3.16, 1.3, 0.58, 24, accent, True)
                text(slide, "Point", point, left+0.24, 3.88, width-0.48, 1.96, 20, dark, False, 4)
        else:
            row = 3.56 / n
            for j, point in enumerate(points):
                top = 2.84 + j * row
                rect(slide, 0.73, top, 11.88, 0.012, light if hero else tint)
                text(slide, "WTT:index", f"{j+1:02d}", 0.75, top, 0.72, row, 18, highlight, True)
                text(slide, "Point", point, 1.58, top, 10.96, row, 20, ink, False, 2)
        refs = page.get("refs", [])
        label = "   ·   ".join(ref["label"] for ref in refs)
        if label:
            text(slide, "WTT:source", "依据  " + label, 0.75, 6.60, 11.85, 0.56, 11.5, ink, False, 2)
        rect(slide, 0, H-0.055, W*(i+1)/total, 0.055, rule)
        if data["notes"]:
            notes = [page["notes"], *[r["label"] + "\n" + r["quote"] for r in refs]]
            slide.notes_slide.notes_text_frame.text = "\n\n".join(notes)
    stream = BytesIO()
    prs.save(stream)
    raw = stream.getvalue()
    restored = inspect(raw)
    if len(restored) != total:
        raise ValueError("课件页数不符")
    for actual, planned in zip(restored, data["pages"]):
        if actual["text"] != "\n".join([planned["title"], planned["lead"], *planned["points"]]):
            raise ValueError("课件正文与采用稿不符")
    return raw


def texts(shapes):
    for item in shapes:
        if item.shape_type == MSO_SHAPE_TYPE.GROUP:
            yield from texts(item.shapes)
        elif item.has_table:
            for row in item.table.rows:
                yield "  ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
        elif item.has_text_frame and not item.name.startswith("WTT:") and item.text.strip():
            yield item.text.strip()


def inspect(raw):
    with ZipFile(BytesIO(raw)) as archive:
        if len(archive.infolist()) > 4096 or sum(e.file_size for e in archive.infolist()) > 96 * 1024 * 1024:
            raise ValueError("课件解压后过大")
    prs = Presentation(BytesIO(raw))
    if not 1 <= len(prs.slides) <= 300:
        raise ValueError("课件页数须在 1 至 300 页之间")
    pages = []
    for index, slide in enumerate(prs.slides):
        lines = list(texts(slide.shapes))
        pages.append({"page": index+1, "title": (lines[0] if lines else "")[:100], "text": "\n".join(lines)})
    if not any(p["text"] for p in pages):
        raise ValueError("课件没有可提取的原生文字")
    return pages


def validate_native(raw, template):
    """Accept only the editable elements produced by this renderer."""
    if template not in THEMES:
        raise ValueError("未知课件模板")
    with ZipFile(BytesIO(raw)) as archive:
        if any(n.startswith(("ppt/media/", "ppt/embeddings/", "ppt/activeX/")) for n in archive.namelist()):
            raise ValueError("原生版式不能嵌入图片或其他文件")
    pages = inspect(raw)
    deck = Presentation(BytesIO(raw))
    if deck.core_properties.subject != template or not 2 <= len(pages) <= 16:
        raise ValueError("课件版式或页数不符")
    count = 0
    for slide in deck.slides:
        names = []
        for shape in slide.shapes:
            if shape.shape_type not in (MSO_SHAPE_TYPE.TEXT_BOX, MSO_SHAPE_TYPE.AUTO_SHAPE):
                raise ValueError("课件含非原生版式对象")
            if min(shape.left, shape.top) < 0 or min(shape.width, shape.height) <= 0 or (
                shape.left + shape.width > deck.slide_width + 1 or shape.top + shape.height > deck.slide_height + 1
            ):
                raise ValueError("课件对象超出页面")
            if shape.shape_type == MSO_SHAPE_TYPE.TEXT_BOX:
                if not shape.has_text_frame or not shape.text.strip():
                    raise ValueError("课件缺少可编辑文字")
                names.append(shape.name)
                count += 1
        if names.count("Title") != 1 or names.count("Lead") != 1 or not 2 <= names.count("Point") <= 4:
            raise ValueError("课件缺少标题、引导句或可编辑要点")
        if names.count("WTT:index") != names.count("Point") or names.count("WTT:page") != 1:
            raise ValueError("课件页码或要点编号不符")
    return {"ok": True, "checker": "wtt-native-1", "page_count": len(pages),
            "totals": {"editable_leaf_objects": count}}


if __name__ == "__main__":
    try:
        if sys.argv[1] == "render":
            sys.stdout.buffer.write(build(json.loads(sys.stdin.buffer.read())))
        elif sys.argv[1] == "inspect":
            sys.stdout.buffer.write(json.dumps(inspect(sys.stdin.buffer.read()), ensure_ascii=False).encode())
        elif sys.argv[1] == "validate":
            with open(sys.argv[2], "rb") as stream:
                print(json.dumps(validate_native(stream.read(), sys.argv[3])))
        elif sys.argv[1] == "check":
            # Hand back only local runtime metadata. No document data or paths leave the host.
            import os
            modules = {f for m in tuple(sys.modules.values())
                       if (f := getattr(m, "__file__", None)) and os.path.isabs(f)
                       and ("site-packages" in f or "dist-packages" in f)}
            assets = os.path.join(os.path.dirname(sys.modules["pptx"].__file__), "templates", "default.pptx")
            sys.stdout.write(json.dumps({"python": sys.executable, "files": sorted(modules), "asset": assets}))
        else:
            raise ValueError("不支持的操作")
    except Exception as error:
        sys.exit(str(error))
