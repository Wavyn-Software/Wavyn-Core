"""Genera los iconos de los proyectos de Wavyn (icons/*.svg, *.png de 1024 x 1024 e *.ico): `python scripts/icons.py`.

Todos tienen el mismo fondo; cada uno, su símbolo y sus colores.

- `--sheet <archivo>`: además, una hoja para verlos juntos y en pequeño.
- `--into <carpeta>`: solo copia los que ya están hechos a una aplicación (la carpeta se llama como su icono).

Necesita Pillow y Chrome o Edge (en CHROME, si no está en su sitio), que es quien dibuja el SVG.
"""

import io
import math
import os
import pathlib
import struct
import subprocess
import sys
import tempfile

from PIL import Image

SIZE = 1024
FOLDER = pathlib.Path(__file__).resolve().parent.parent / "icons"
BROWSERS = [
    os.environ.get("CHROME", ""),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]
DARK = "#0a0720"


def arc(radius, side, spread=48):
    """Una onda de la emisión: un arco a la izquierda (-1) o a la derecha (1) del centro."""
    x = 512 + side * radius * math.cos(math.radians(spread))
    y = radius * math.sin(math.radians(spread))
    return f'<path d="M{x:.1f} {512 - y:.1f}A{radius} {radius} 0 0 {int(side > 0)} {x:.1f} {512 + y:.1f}"/>'


LINE = 'fill="none" stroke="url(#ink)" stroke-linecap="round" stroke-linejoin="round"'

# Nombre: (colores, símbolo)
ICONS = {
    # La organización: una W hecha de ondas, con el punto de emisión en el centro
    "Wavyn-Software": (
        ("#22e6ff", "#7a5cff", "#ff2fd0"),
        f'<path {LINE} stroke-width="104" d="M218 372V540a147 147 0 0 0 294 0V500V540a147 147 0 0 0 294 0V372"/>'
        '<circle cx="512" cy="330" r="70" fill="url(#ink)"/>',
    ),
    # La emisión
    "Wavyn-APP": (
        ("#2fd4ff", "#a04bff", "#ff2fb9"),
        f'<g {LINE} stroke-width="82">{arc(206, -1)}{arc(206, 1)}{arc(346, -1)}{arc(346, 1)}</g>'
        '<circle cx="512" cy="512" r="96" fill="url(#ink)"/>',
    ),
    # Un escudo con una marca de visto
    "Wavyn-Moderation": (
        ("#ffb13d", "#ff4d7a", "#c13bff"),
        '<path fill="url(#ink)" stroke="url(#ink)" stroke-width="44" stroke-linejoin="round" '
        'd="M512 206L776 300V508C776 664 664 772 512 830C360 772 248 664 248 508V300Z"/>'
        f'<path fill="none" stroke="{DARK}" stroke-width="82" stroke-linecap="round" stroke-linejoin="round" '
        'd="M390 520L480 610L640 430"/>',
    ),
    # Un robot
    "Wavyn-Droid": (
        ("#8dff6a", "#1fe0a8", "#1fb6ff"),
        f'<path {LINE} stroke-width="52" d="M512 390V268"/><circle cx="512" cy="240" r="56" fill="url(#ink)"/>'
        '<g fill="url(#ink)"><rect x="244" y="372" width="536" height="416" rx="128"/>'
        '<rect x="164" y="500" width="56" height="168" rx="28"/><rect x="804" y="500" width="56" height="168" rx="28"/></g>'
        f'<g fill="{DARK}"><circle cx="400" cy="544" r="54"/><circle cx="624" cy="544" r="54"/>'
        '<rect x="408" y="660" width="208" height="48" rx="24"/></g>',
    ),
    # Las capas sobre las que están las demás
    "Wavyn-Core": (
        ("#5ce1ff", "#3d8bff", "#6a4dff"),
        '<path fill="url(#ink)" stroke="url(#ink)" stroke-width="56" stroke-linejoin="round" '
        'd="M512 240L776 384L512 528L248 384Z"/>'
        f'<g {LINE} stroke-width="72"><path d="M236 532L512 682L788 532"/><path d="M236 676L512 826L788 676"/></g>',
    ),
}


def svg(colors, symbol):
    start, middle, end = colors
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">
  <defs>
    <linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="180" y1="220" x2="844" y2="804">
      <stop offset="0" stop-color="{start}"/><stop offset=".5" stop-color="{middle}"/><stop offset="1" stop-color="{end}"/>
    </linearGradient>
    <radialGradient id="light" cx=".5" cy=".5" r=".72">
      <stop offset=".5" stop-color="{DARK}"/><stop offset="1" stop-color="{middle}"/>
    </radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="30"/></filter>
    <clipPath id="tile"><rect width="{SIZE}" height="{SIZE}" rx="232"/></clipPath>
    <g id="symbol">{symbol}</g>
  </defs>
  <g clip-path="url(#tile)">
    <rect width="{SIZE}" height="{SIZE}" fill="{DARK}"/>
    <rect width="{SIZE}" height="{SIZE}" fill="url(#light)" opacity=".5"/>
    <use href="#symbol" filter="url(#glow)" opacity=".45"/>
    <use href="#symbol"/>
  </g>
</svg>
"""


def render(source, target, browser):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        page = pathlib.Path(folder) / "icon.html"
        page.write_text(f"<style>*{{margin:0}}svg{{display:block;width:{SIZE}px}}</style>{source}", encoding="utf8")
        subprocess.run(
            [browser, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
             "--default-background-color=00000000", f"--user-data-dir={folder}/profile",
             f"--window-size={SIZE},{SIZE}", f"--screenshot={target}", page.as_uri()],
            check=True, capture_output=True, timeout=60,
        )  # fmt: skip
    image = Image.open(target).convert("RGBA")
    assert image.size == (SIZE, SIZE) and image.getpixel((0, 0))[3] == 0, target
    image.save(target, optimize=True)


def resized(image, size):
    return image.resize((size, size), Image.LANCZOS)


def save_ico(image, target, sizes=(256, 128, 64, 48, 32, 24, 16)):
    """El de 256, el primero: es el que leen las aplicaciones para la bandeja. Los pequeños, sin comprimir."""
    frames = []
    for size in sizes:
        file = io.BytesIO()
        if size == 256:
            resized(image, size).save(file, "PNG", optimize=True)
            frames.append((size, file.getvalue()))
        else:
            resized(image, size).save(file, "ICO", sizes=[(size, size)], bitmap_format="bmp")
            length, offset = struct.unpack("<II", file.getvalue()[14:22])
            frames.append((size, file.getvalue()[offset : offset + length]))
    header, data = struct.pack("<HHH", 0, 1, len(frames)), b""
    for size, frame in frames:
        offset = 6 + 16 * len(frames) + len(data)
        header += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(frame), offset)
        data += frame
    target.write_bytes(header + data)


def copy_into(app):
    """Los archivos que usa cada aplicación, en su sitio."""
    app = pathlib.Path(app).resolve()
    name = app.name
    image = Image.open(FOLDER / f"{name}.png")
    image.save(app / f"{name}.png", optimize=True)
    resized(image, 256).save(app / "icons" / f"{name}.png", optimize=True)
    save_ico(image, app / "icons" / f"{name}.ico")
    save_ico(image, app / "public" / "favicon.ico", (64, 48, 32, 16))
    for file in (app / "public" / "icon.png", app / "public" / f"{name}.png"):
        if file.exists():
            resized(image, 512).save(file, optimize=True)


def sheet(target):
    """Los iconos en grande, y como se ven en Windows, sobre claro y oscuro."""
    result = Image.new("RGB", (len(ICONS) * 300, 480), "#f3f3f3")
    result.paste("#1c1c1c", (0, 380, result.width, 480))
    for index, name in enumerate(ICONS):
        icon = Image.open(FOLDER / f"{name}.png")
        big = icon.resize((256, 256), Image.LANCZOS)
        result.paste(big, (index * 300 + 22, 16), big)
        for top in (300, 402):
            left = index * 300 + 40
            for size in (64, 48, 32, 24, 16):
                small = icon.resize((size, size), Image.LANCZOS)
                result.paste(small, (left, top + (64 - size) // 2), small)
                left += size + 10
    result.save(target)


if __name__ == "__main__":
    if "--into" in sys.argv:
        copy_into(sys.argv[sys.argv.index("--into") + 1])
        sys.exit()

    browser = next(path for path in BROWSERS if path and pathlib.Path(path).exists())
    FOLDER.mkdir(exist_ok=True)
    for name, (colors, symbol) in ICONS.items():
        source = svg(colors, symbol)
        (FOLDER / f"{name}.svg").write_text(source, encoding="utf8", newline="\n")
        render(source, FOLDER / f"{name}.png", browser)
        save_ico(Image.open(FOLDER / f"{name}.png"), FOLDER / f"{name}.ico")
    if "--sheet" in sys.argv:
        sheet(sys.argv[sys.argv.index("--sheet") + 1])
