#!/usr/bin/env python3
"""Generate the native-app source assets for the Capacitor iOS wrapper.

Outputs (committed to the repo, consumed in CI by `npx @capacitor/assets`):
  assets/icon-only.png    1024x1024  app icon artwork (no rounding, Apple crops)
  assets/icon-foreground.png 1024x1024  foreground layer (safe padding for Android-style masks)
  assets/icon-background.png 1024x1024  solid brand background layer
  assets/splash.png       2732x2732  universal splash: brand background + centred logo
  assets/logo.png         ~512 wide  splash logo (kept centred on all devices)

The icon re-uses the existing public/icons/icon-512.png artwork (drawn from
logo-mark.png on the brand green) but re-composed natively: solid background,
logo mark centred at 62% width — how App Store icons are typically built.
"""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)

GREEN = (39, 69, 64, 255)  # #274540 — brand primary

mark = Image.open(os.path.join(ROOT, "public", "icons", "logo-mark.png")).convert("RGBA")

def canvas(size):
    return Image.new("RGBA", (size, size), GREEN)

def compose_icon(size, mark_ratio):
    im = canvas(size)
    m = int(size * mark_ratio)
    logo = mark.resize((m, m), Image.LANCZOS)
    im.alpha_composite(logo, ((size - m) // 2, (size - m) // 2))
    return im.convert("RGB")

# App icon: mark at 62% — comfortable, matches Apple's own metadata layouts.
compose_icon(1024, 0.62).save(os.path.join(OUT, "icon-only.png"))

# Foreground layer for adaptive masks: mark at 55% keeps clear of every mask.
compose_icon(1024, 0.55).save(os.path.join(OUT, "icon-foreground.png"))

# Background layer: plain brand colour.
canvas(1024).convert("RGB").save(os.path.join(OUT, "icon-background.png"))

# Splash: 2732x2732 (iPad Pro 12.9" @2x — the largest; @capacitor/assets
# scales it for every device). Logo mark centred at ~20% width.
splash = canvas(2732)
m = int(2732 * 0.20)
logo = mark.resize((m, m), Image.LANCZOS)
splash.alpha_composite(logo, ((2732 - m) // 2, (2732 - m) // 2))
splash.convert("RGB").save(os.path.join(OUT, "splash.png"))

# Standalone splash logo (used by @capacitor/assets for phone-sized splashes).
mark.resize((512, 512), Image.LANCZOS).convert("RGB").save(os.path.join(OUT, "logo.png"))

for f in sorted(os.listdir(OUT)):
    p = os.path.join(OUT, f)
    print(f, Image.open(p).size, f"{os.path.getsize(p)//1024} KB")
