import os

os.makedirs("frontend/public/icons", exist_ok=True)
os.makedirs("frontend/public/flags", exist_ok=True)

# 6. NATO APP-6 Icons (simplified)
nato_icons = {
    "infantry": '<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="20" width="80" height="60" fill="none" stroke="blue" stroke-width="4"/><line x1="10" y1="20" x2="90" y2="80" stroke="blue" stroke-width="4"/><line x1="90" y1="20" x2="10" y2="80" stroke="blue" stroke-width="4"/></svg>',
    "armor": '<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="20" width="80" height="60" fill="none" stroke="blue" stroke-width="4"/><ellipse cx="50" cy="50" rx="20" ry="10" fill="none" stroke="blue" stroke-width="4"/></svg>',
    "artillery": '<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="20" width="80" height="60" fill="none" stroke="blue" stroke-width="4"/><circle cx="50" cy="50" r="10" fill="blue"/></svg>',
    "naval": '<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="none" stroke="red" stroke-width="4"/><path d="M20,60 Q50,90 80,60" fill="none" stroke="red" stroke-width="4"/></svg>',
    "air": '<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><path d="M10,80 L50,20 L90,80 Z" fill="none" stroke="green" stroke-width="4"/><path d="M40,60 L50,40 L60,60" fill="none" stroke="green" stroke-width="4"/></svg>'
}
for name, svg in nato_icons.items():
    with open(f"frontend/public/icons/{name}.svg", "w") as f:
        f.write(svg)

# 7. Flags (simplified placeholders for 14 countries: core 8 + 6 new)
# Core: USA, CHN, RUS, GBR, FRA, IND, PAK, ISR
# New: TUR, SAU, JPN, KOR, AUS, DEU
flags = ["usa", "chn", "rus", "gbr", "fra", "ind", "pak", "isr", "tur", "sau", "jpn", "kor", "aus", "deu"]
for name in flags:
    svg = f'<svg width="120" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="80" fill="#eaeaea"/><text x="40" y="45" font-family="Arial" font-weight="bold" fill="black">{name.upper()}</text></svg>'
    with open(f"frontend/public/flags/{name}.svg", "w") as f:
        f.write(svg)

# 8. Favicons and PWA icons
logo_svg = '<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#0f172a"/><polygon points="256,50 450,400 62,400" fill="#3b82f6" opacity="0.8"/><polygon points="256,150 400,450 112,450" fill="#60a5fa" opacity="0.6"/></svg>'

with open("frontend/public/icon.svg", "w") as f:
    f.write(logo_svg)
with open("frontend/public/apple-icon.svg", "w") as f:
    f.write(logo_svg)

# Mocking .ico format by just copying the SVG (Next.js accepts .svg for favicons often or handles it via <link>)
# But to be exact:
with open("frontend/public/favicon.ico", "w") as f:
    f.write("<svg>KshetraNetra</svg>")

print("Asset generation complete.")
