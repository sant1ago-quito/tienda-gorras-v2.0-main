from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.utils import simpleSplit

ROOT = Path(__file__).parent
PDF_PATH = ROOT / 'MANUAL_COMPLETO.pdf'
INPUT_FILES = [ROOT / 'MANUAL_USUARIO_DETALLADO.md', ROOT / 'MANUAL_ADMINISTRADOR_DETALLADO.md']

PAGE_WIDTH, PAGE_HEIGHT = letter
LEFT_MARGIN = 40
TOP_MARGIN = PAGE_HEIGHT - 40
RIGHT_MARGIN = 40
LINE_HEIGHT = 14
MAX_WIDTH = PAGE_WIDTH - LEFT_MARGIN - RIGHT_MARGIN


def format_line(line: str) -> str:
    if line.startswith('# '):
        return line[2:].strip().upper()
    if line.startswith('## '):
        return line[3:].strip()
    if line.startswith('### '):
        return line[4:].strip()
    if line.startswith('- '):
        return '• ' + line[2:]
    if line.startswith('1.') or line.startswith('2.') or line.startswith('3.'):
        return line
    return line


def write_text(c, text_lines):
    x = LEFT_MARGIN
    y = TOP_MARGIN
    for line in text_lines:
        if line.strip() == '':
            y -= LINE_HEIGHT
            if y < 60:
                c.showPage()
                y = TOP_MARGIN
            continue
        formatted = format_line(line)
        wrapped = simpleSplit(formatted, 'Helvetica', 10, MAX_WIDTH)
        for sub in wrapped:
            if y < 60:
                c.showPage()
                y = TOP_MARGIN
            c.drawString(x, y, sub)
            y -= LINE_HEIGHT
    return c


def main():
    c = canvas.Canvas(str(PDF_PATH), pagesize=letter)
    for file_path in INPUT_FILES:
        if not file_path.exists():
            raise FileNotFoundError(f'Missing input file: {file_path}')
        with file_path.open('r', encoding='utf-8') as f:
            content = f.read()
        title = file_path.stem.replace('_', ' ').upper()
        c.setFont('Helvetica-Bold', 14)
        c.drawString(LEFT_MARGIN, TOP_MARGIN, title)
        c.setFont('Helvetica', 10)
        c.drawString(LEFT_MARGIN, TOP_MARGIN - LINE_HEIGHT, '')
        lines = content.splitlines()
        # add blank line after title
        lines.insert(0, '')
        write_text(c, lines)
        c.showPage()
    c.save()
    print(f'PDF generado en: {PDF_PATH}')

if __name__ == '__main__':
    main()
