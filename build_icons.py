"""Use the project's supplied PNG logos for both deployments and the legacy SVG URL."""
from base64 import b64encode
from pathlib import Path
from shutil import copyfile


def sync_artwork():
    base = Path(__file__).resolve().parent
    docs, public = base / "docs", base / "public"
    public.mkdir(exist_ok=True)
    png = b64encode((docs / "icon-192.png").read_bytes()).decode("ascii")
    # Keep the old icon URL working for previously installed shortcuts.
    (docs / "icon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">\n'
        '  <title>Observatorio Monarca del Bosque de Niebla</title>\n'
        f'  <image width="192" height="192" href="data:image/png;base64,{png}"/>\n'
        '</svg>\n',
        encoding="utf-8",
    )
    for name in ("icon-192.png", "icon-512.png", "icon.svg", "instituciones.png"):
        copyfile(docs / name, public / name)


if __name__ == "__main__":
    sync_artwork()
