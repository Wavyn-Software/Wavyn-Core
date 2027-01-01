"""Genera las tarjetas que se ven al compartir cada repositorio (social/*.png, 1280 x 640): `python scripts/social.py`.

Se suben a mano en GitHub: Settings > General > Social preview. Lo importante va a 80 px del borde, como pide su plantilla.
Usa los iconos ya hechos (scripts/icons.py) y necesita lo mismo.
"""

import pathlib
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

from icons import BROWSERS, DARK, FOLDER, ICONS
from PIL import Image

WIDTH, HEIGHT = 1280, 640
TARGET = FOLDER.parent / "social"
# GitHub no admite más
MAX_BYTES = 1_000_000

# Nombre del icono: (título, qué es, etiquetas)
CARDS = {
    "Wavyn-Software": (
        "Wavyn Software",
        "Free, open-source desktop tools for streamers and their moderators",
        ("Twitch", "Kick", "YouTube", "OBS Studio"),
    ),
    "Wavyn-APP": (
        "Wavyn - APP",
        "OBS overlays, alerts and a single chat for your streams",
        ("Twitch", "Kick", "YouTube", "OBS Studio"),
    ),
    "Wavyn-Moderation": (
        "Wavyn - Moderation",
        "Moderate the channels of other streamers from a single window",
        ("Twitch", "Kick", "YouTube"),
    ),
    "Wavyn-Droid": (
        "Wavyn - Droid",
        "Run Android apps on Windows and use them as video sources in OBS",
        ("Android", "Windows", "OBS Studio"),
    ),
    "Wavyn-Core": (
        "Wavyn - Core",
        "The components, hooks, models and styles shared by the Wavyn apps",
        ("React", "TypeScript", "SCSS", "Rust"),
    ),
}


def page(name):
    title, text, tags = CARDS[name]
    start, middle, end = ICONS[name][0]
    chips = "".join(f"<li>{tag}</li>" for tag in tags)
    footer = "github.com/Wavyn-Software" + ("" if name == "Wavyn-Software" else f"/{name}")
    return f"""<!doctype html><meta charset="utf-8"><style>
* {{ margin: 0; box-sizing: border-box }}
body {{ width: {WIDTH}px; height: {HEIGHT}px; padding: 80px; display: flex; align-items: center; gap: 64px; overflow: hidden;
  position: relative; color: #edf2fa; font-family: Inter, "Segoe UI", sans-serif;
  background: radial-gradient(circle at 18% 50%, {middle}55, transparent 46%),
    radial-gradient(circle at 100% 0, {end}38, transparent 42%), {DARK} }}
body::after {{ content: ""; position: absolute; inset: auto 0 0; height: 10px;
  background: linear-gradient(90deg, {start}, {middle}, {end}) }}
img {{ width: 320px; height: 320px; flex: none; border-radius: 73px; box-shadow: 0 24px 70px #0009 }}
h1 {{ font-size: 70px; font-weight: 700; line-height: 1.1; letter-spacing: -1.5px; white-space: nowrap }}
p {{ margin-top: 20px; font-size: 34px; line-height: 1.35; color: #b9c3d6; text-wrap: balance }}
ul {{ margin-top: 32px; padding: 0; display: flex; gap: 12px; list-style: none }}
li {{ padding: 9px 18px; border: 2px solid {middle}99; border-radius: 99px; background: {middle}26; font-size: 23px; font-weight: 600 }}
footer {{ margin-top: 34px; font-size: 23px; color: #8b97ad }}
</style><img src="{(FOLDER / f"{name}.png").as_uri()}"><main><h1>{title}</h1><p>{text}</p><ul>{chips}</ul><footer>{footer}</footer></main>"""


def render(name, browser):
    target = TARGET / f"{name}.png"
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        source = pathlib.Path(folder) / "card.html"
        source.write_text(page(name), encoding="utf8")
        subprocess.run(
            [browser, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
             "--allow-file-access-from-files", f"--user-data-dir={folder}/profile",
             f"--window-size={WIDTH},{HEIGHT}", f"--screenshot={target}", source.as_uri()],
            check=True, capture_output=True, timeout=60,
        )  # fmt: skip
    image = Image.open(target).convert("RGB")
    assert image.size == (WIDTH, HEIGHT), target
    image.save(target, optimize=True)
    assert target.stat().st_size < MAX_BYTES, f"{target}: pesa demasiado para GitHub"
    return f"{target.name}: {target.stat().st_size // 1024} KB"


if __name__ == "__main__":
    browser = next(path for path in BROWSERS if path and pathlib.Path(path).exists())
    TARGET.mkdir(exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        print(*pool.map(lambda name: render(name, browser), CARDS), sep="\n")
