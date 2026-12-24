import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/home/antigravity/matheusejjrro-sys/gold-shadow-dynasty")
SCENES = ROOT / "www" / "assets" / "scenes"
ICON_PATH = ROOT / "www" / "assets" / "icon.png"
WAR_ROOM_PATH = SCENES / "empire_war_room.jpg"


def b64_img(path: Path) -> str:
    return "data:image/jpeg;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


WOLF_CROWN_SVG = """
<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#1e180a"/>
      <stop offset="52%" stop-color="#0a0907"/>
      <stop offset="100%" stop-color="#050505"/>
    </radialGradient>
    <linearGradient id="goldHi" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fff4bd"/>
      <stop offset="38%" stop-color="#f5d36c"/>
      <stop offset="100%" stop-color="#c99b24"/>
    </linearGradient>
    <linearGradient id="goldMid" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f5d36c"/>
      <stop offset="55%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#8c6914"/>
    </linearGradient>
    <linearGradient id="goldSh" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#b58d22"/>
      <stop offset="60%" stop-color="#705310"/>
      <stop offset="100%" stop-color="#3a2a07"/>
    </linearGradient>
    <filter id="drop" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="0.92"/>
    </filter>
    <filter id="eyeGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="512" height="512" fill="url(#bgGlow)"/>
  <polygon points="154,30 358,30 482,154 482,358 358,482 154,482 30,358 30,154"
           fill="none" stroke="url(#goldMid)" stroke-width="4.5" opacity="0.92"/>
  <polygon points="164,46 348,46 466,164 466,348 348,466 164,466 46,348 46,164"
           fill="none" stroke="url(#goldSh)" stroke-width="1.8" opacity="0.65"/>
  <polygon points="256,20 266,30 256,40 246,30" fill="#f5d36c"/>
  <polygon points="256,472 266,482 256,492 246,482" fill="#D4AF37"/>
  <polygon points="20,256 30,246 40,256 30,266" fill="#D4AF37"/>
  <polygon points="472,256 482,246 492,256 482,266" fill="#D4AF37"/>

  <g filter="url(#drop)">
    <!-- Sharp Imperial Crown -->
    <polygon points="186,154 166,94 218,132 256,74 294,132 346,94 326,154"
             fill="url(#goldHi)" stroke="#3e2c06" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon points="256,74 294,132 326,154 256,154" fill="url(#goldSh)" opacity="0.52"/>
    <polygon points="186,154 166,94 218,132 218,154" fill="#fff2b3" opacity="0.45"/>
    <rect x="182" y="150" width="148" height="12" rx="1.5" fill="url(#goldMid)" stroke="#3c2a06" stroke-width="1.2"/>
    <circle cx="256" cy="74" r="6" fill="#fff4bd"/>
    <circle cx="166" cy="94" r="4.5" fill="#f5d36c"/>
    <circle cx="346" cy="94" r="4.5" fill="#f5d36c"/>
    <polygon points="256,152 261,156 256,160 251,156" fill="#050505"/>

    <!-- Fierce Angular Wolf Head -->
    <!-- Tall Ears -->
    <polygon points="174,192 128,118 214,174" fill="url(#goldMid)"/>
    <polygon points="174,190 144,138 202,174" fill="#171209"/>
    <polygon points="338,192 384,118 298,174" fill="url(#goldSh)"/>
    <polygon points="338,190 368,138 310,174" fill="#0f0c06"/>

    <!-- Crown Brow -->
    <polygon points="256,172 198,180 156,226 218,224 256,204" fill="url(#goldHi)"/>
    <polygon points="256,172 314,180 356,226 294,224 256,204" fill="url(#goldMid)"/>
    <polygon points="256,172 238,208 256,244 274,208" fill="#fff4bd" opacity="0.72"/>

    <!-- Swept Cheek Mane Left -->
    <polygon points="156,226 112,262 154,282 132,318 192,340 206,274" fill="url(#goldMid)"/>
    <polygon points="156,226 138,266 196,274 218,224" fill="url(#goldSh)"/>
    <polygon points="132,318 192,340 218,386 164,362" fill="#8b6813"/>
    <!-- Swept Cheek Mane Right -->
    <polygon points="356,226 400,262 358,282 380,318 320,340 306,274" fill="url(#goldSh)"/>
    <polygon points="356,226 374,266 316,274 294,224" fill="#63480d"/>
    <polygon points="380,318 320,340 294,386 348,362" fill="#443107"/>

    <!-- Slanted Aggressive Predator Eyes -->
    <polygon points="174,234 226,248 214,262 178,250" fill="#050505"/>
    <polygon points="184,240 220,250 212,257 186,247" fill="#fff0a6" filter="url(#eyeGlow)"/>
    <polygon points="338,234 286,248 298,262 334,250" fill="#050505"/>
    <polygon points="328,240 292,250 300,257 326,247" fill="#f5d36c" filter="url(#eyeGlow)"/>

    <!-- Nose Bridge & Muzzle -->
    <polygon points="256,204 218,224 226,294 256,316" fill="url(#goldHi)"/>
    <polygon points="256,204 294,224 286,294 256,316" fill="url(#goldSh)"/>
    <polygon points="218,224 192,340 228,348 226,294" fill="#caa12b"/>
    <polygon points="294,224 320,340 284,348 286,294" fill="#6e5110"/>

    <!-- Nose -->
    <polygon points="256,306 232,314 242,334 256,342 270,334 280,314" fill="#060606" stroke="url(#goldMid)" stroke-width="1.6"/>
    <polygon points="256,308 238,315 256,321 274,315" fill="#fff4bd" opacity="0.32"/>

    <!-- Sharp Fanged Jaw -->
    <polygon points="192,340 228,348 256,342 284,348 320,340 256,434" fill="url(#goldSh)"/>
    <polygon points="192,340 256,342 256,434" fill="url(#goldMid)"/>
    <polygon points="228,348 256,368 256,434" fill="url(#goldHi)" opacity="0.52"/>
    <polygon points="256,342 284,348 256,434" fill="#3a2a07" opacity="0.72"/>
    <!-- Highlight ridge -->
    <line x1="256" y1="172" x2="256" y2="306" stroke="#fff7cc" stroke-width="1.2" opacity="0.55"/>
    <line x1="256" y1="342" x2="256" y2="432" stroke="#f5d36c" stroke-width="1.1" opacity="0.45"/>
  </g>
</svg>
"""

# Realistic stylized world continent paths (viewBox 0 0 1000 500)
REAL_CONTINENTS_SVG = """
<path d="M90,115 L145,88 L225,85 L290,108 L295,132 L252,155 L235,192 L205,212 L192,232 L170,222 L154,196 L112,174 L84,142 Z"/>
<path d="M225,244 L268,240 L315,274 L334,312 L310,368 L280,425 L260,432 L248,376 L236,315 L218,278 Z"/>
<path d="M300,72 L352,60 L372,88 L332,110 L298,95 Z"/>
<path d="M446,110 L488,82 L538,85 L562,112 L554,148 L528,164 L498,166 L472,156 L448,144 Z"/>
<path d="M452,178 L518,176 L552,202 L582,248 L560,318 L534,378 L504,382 L492,315 L466,274 L444,230 Z"/>
<path d="M554,100 L642,76 L765,78 L868,108 L852,148 L792,182 L758,214 L718,236 L678,220 L654,196 L622,226 L588,212 L566,184 L552,152 Z"/>
<path d="M776,304 L858,308 L878,358 L848,392 L788,382 L768,342 Z"/>
<path d="M780,152 L808,146 L814,178 L790,186 Z"/>
<path d="M708,244 L768,252 L772,272 L706,266 Z"/>
<path d="M442,102 L456,98 L458,122 L440,124 Z"/>
"""


def build_war_room_html() -> str:
    # Crop strictly right half of cover.jpg skyline (no founder silhouette!)
    cover = b64_img(SCENES / "cover.jpg")
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
html, body {{
  margin: 0; padding: 0; width: 1280px; height: 720px; overflow: hidden;
  background: #050505; position: relative;
}}
/* Panorama strictly of rain-lit golden metropolis skyline (no person) */
#city-pan {{
  position: absolute; left: -560px; top: -40px; width: 1920px; height: 760px;
  background: url("{cover}") no-repeat right 20% / 128% auto;
  filter: brightness(0.72) contrast(1.22) saturate(0.95);
}}
/* Architectural dark tint */
#atmos {{
  position: absolute; inset: 0;
  background:
    radial-gradient(ellipse 64% 46% at 50% 68%, rgba(212,175,55,0.22) 0%, rgba(16,13,8,0.34) 55%, rgba(5,5,5,0.92) 100%),
    linear-gradient(180deg, rgba(5,5,5,0.92) 0%, rgba(5,5,5,0.18) 24%, rgba(5,5,5,0.18) 46%, rgba(5,5,5,0.88) 72%, rgba(5,5,5,0.99) 100%);
}}
/* Grand Window Mullions */
.mullion {{
  position: absolute; top: 68px; bottom: 210px; width: 10px;
  background: linear-gradient(90deg, #06070a, #1d1a14, #06070a);
  box-shadow: 0 0 18px rgba(0,0,0,0.85);
}}
.h-mullion {{
  position: absolute; left: 100px; right: 100px; height: 8px;
  background: linear-gradient(180deg, #06070a, #1e1b14, #050608);
}}
/* Vaulted ceiling & side colonnades */
#ceiling {{
  position: absolute; top: 0; left: 0; right: 0; height: 78px;
  background: linear-gradient(180deg, #040406 0%, #111114 78%, #292214 96%, #D4AF37 100%);
  box-shadow: 0 24px 60px rgba(0,0,0,0.94);
  opacity: 0.96;
}}
#ceiling::after {{
  content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 2px;
  background: linear-gradient(90deg, transparent, rgba(212,175,55,0.6), #f5d36c, rgba(212,175,55,0.6), transparent);
}}
.col {{
  position: absolute; top: 0; bottom: 0;
  background: linear-gradient(90deg, #030304 0%, #121216 32%, #241f16 50%, #0d0d11 74%, #020203 100%);
  box-shadow: 0 0 55px rgba(0,0,0,0.95);
}}
.col-l1 {{ left: 0; width: 96px; border-right: 1px solid rgba(212,175,55,0.34); }}
.col-r1 {{ right: 0; width: 96px; border-left: 1px solid rgba(212,175,55,0.34); }}
.col-l2 {{ left: 224px; width: 32px; opacity: 0.85; border-right: 1px solid rgba(212,175,55,0.22); }}
.col-r2 {{ right: 224px; width: 32px; opacity: 0.85; border-left: 1px solid rgba(212,175,55,0.22); }}

/* Warm recessed sconce lamps */
.lamp {{
  position: absolute; top: 150px; width: 6px; height: 86px; border-radius: 3px;
  background: linear-gradient(180deg, #fff5c4, #D4AF37 50%, #7d5d10);
  box-shadow: 0 0 28px 10px rgba(212,175,55,0.42), 0 0 90px 28px rgba(212,175,55,0.16);
}}
.lamp-l {{ left: 93px; }}
.lamp-r {{ right: 93px; }}
.lamp-l2 {{ left: 237px; top: 185px; height: 52px; opacity: 0.8; }}
.lamp-r2 {{ right: 237px; top: 185px; height: 52px; opacity: 0.8; }}

/* Dark herringbone polished floor deck */
#floor {{
  position: absolute; left: 0; right: 0; bottom: 0; height: 245px;
  background:
    radial-gradient(ellipse 56% 120% at 50% 0%, rgba(212,175,55,0.2) 0%, rgba(10,10,14,0.92) 60%, #050505 100%),
    linear-gradient(180deg, #0b0c10 0%, #050507 100%);
  border-top: 1px solid rgba(212,175,55,0.2);
}}

/* Executive Leather Chairs around the apex table (subtle silhouettes) */
.chair {{
  position: absolute; bottom: 162px; width: 58px; height: 74px; border-radius: 14px 14px 4px 4px;
  background: linear-gradient(180deg, #1b1916 0%, #0a0908 100%);
  border-top: 1px solid rgba(212,175,55,0.24);
  box-shadow: 0 -4px 20px rgba(0,0,0,0.8);
}}
/* Monumental Circular Black Marble War Table */
#table-outer {{
  position: absolute; left: 50%; bottom: -210px; transform: translateX(-50%) perspective(880px) rotateX(62deg);
  width: 1020px; height: 610px; border-radius: 50%;
  background:
    radial-gradient(ellipse at 50% 44%, #1a1710 0%, #090b10 48%, #020304 100%);
  border: 14px solid #15120c;
  box-shadow:
    inset 0 0 85px rgba(0,0,0,0.92),
    inset 0 0 22px rgba(212,175,55,0.48),
    0 -18px 80px rgba(212,175,55,0.26),
    0 0 0 2px rgba(212,175,55,0.72);
  overflow: hidden;
}}
#table-map {{
  position: absolute; inset: 12px; width: calc(100% - 24px); height: calc(100% - 24px);
}}
/* Central Brushed Gold Wall Medallion (subtle physical sculpture, not neon) */
#wall-crest {{
  position: absolute; left: 50%; top: 152px; transform: translateX(-50%);
  width: 165px; height: 165px; opacity: 0.78;
  filter: drop-shadow(0 8px 26px rgba(0,0,0,0.9)) drop-shadow(0 0 24px rgba(212,175,55,0.25));
}}
#pedestal-glow {{
  position: absolute; left: 50%; bottom: 130px; transform: translateX(-50%);
  width: 720px; height: 220px;
  background: radial-gradient(ellipse 50% 52% at 50% 80%, rgba(245,211,108,0.24) 0%, rgba(212,175,55,0.06) 55%, transparent 78%);
  pointer-events: none;
}}
canvas#fx {{ position: absolute; inset: 0; width: 1280px; height: 720px; }}
</style></head>
<body>
  <div id="city-pan"></div>
  <div id="atmos"></div>
  <div class="mullion" style="left: 365px;"></div>
  <div class="mullion" style="left: 545px;"></div>
  <div class="mullion" style="left: 725px;"></div>
  <div class="mullion" style="left: 905px;"></div>
  <div class="h-mullion" style="top: 326px;"></div>
  <div class="col col-l2"></div>
  <div class="col col-r2"></div>
  <div class="lamp lamp-l2"></div>
  <div class="lamp lamp-r2"></div>
  <div id="floor"></div>

  <!-- Executive chair silhouettes behind table -->
  <div class="chair" style="left: 330px; height: 64px; bottom: 186px; opacity: 0.88;"></div>
  <div class="chair" style="left: 446px; height: 72px; bottom: 204px;"></div>
  <div class="chair" style="left: 611px; height: 78px; bottom: 210px; border-top-color: rgba(245,211,108,0.45);"></div>
  <div class="chair" style="left: 776px; height: 72px; bottom: 204px;"></div>
  <div class="chair" style="left: 892px; height: 64px; bottom: 186px; opacity: 0.88;"></div>

  <div id="pedestal-glow"></div>

  <div id="table-outer">
    <svg id="table-map" viewBox="0 0 1000 500" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="gl"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <radialGradient id="tg" cx="50%" cy="50%" r="48%">
          <stop offset="0%" stop-color="#f5d36c" stop-opacity="0.32"/>
          <stop offset="70%" stop-color="#D4AF37" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#050505" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="500" cy="250" rx="465" ry="225" fill="url(#tg)" stroke="rgba(212,175,55,0.42)" stroke-width="1.6"/>
      <ellipse cx="500" cy="250" rx="355" ry="172" fill="none" stroke="rgba(212,175,55,0.18)" stroke-width="1" stroke-dasharray="6 10"/>
      <ellipse cx="500" cy="250" rx="225" ry="108" fill="none" stroke="rgba(212,175,55,0.22)" stroke-width="1"/>
      <line x1="35" y1="250" x2="965" y2="250" stroke="rgba(212,175,55,0.12)" stroke-width="1"/>
      <line x1="500" y1="25" x2="500" y2="475" stroke="rgba(212,175,55,0.12)" stroke-width="1"/>
      <!-- Detailed World Continents -->
      <g fill="rgba(212,175,55,0.28)" stroke="#f5d36c" stroke-width="1.15" opacity="0.92">
        {REAL_CONTINENTS_SVG}
      </g>
      <!-- Geopolitical Supply Arcs -->
      <g fill="none" stroke-width="2.1" filter="url(#gl)">
        <path d="M296,322 Q390,145 486,126" stroke="#f5d36c" opacity="0.9"/>
        <path d="M210,162 Q350,82 486,126" stroke="#2ecc71" opacity="0.82"/>
        <path d="M486,126 Q625,75 774,166" stroke="#f5d36c" opacity="0.9"/>
        <path d="M296,322 Q540,425 774,166" stroke="#D4AF37" opacity="0.65" stroke-dasharray="8 6"/>
        <path d="M530,224 Q650,235 814,344" stroke="#e74c3c" opacity="0.72"/>
        <path d="M210,162 Q232,250 296,322" stroke="#2ecc71" opacity="0.72"/>
      </g>
      <!-- Key Financial Capital Nodes -->
      <g filter="url(#gl)">
        <circle cx="296" cy="322" r="6.5" fill="#2ecc71"/>
        <circle cx="210" cy="162" r="6" fill="#f5d36c"/>
        <circle cx="486" cy="126" r="6.5" fill="#f5d36c"/>
        <circle cx="530" cy="224" r="5" fill="#e74c3c"/>
        <circle cx="774" cy="166" r="6.5" fill="#2ecc71"/>
        <circle cx="814" cy="344" r="5" fill="#f5d36c"/>
        <circle cx="628" cy="196" r="4.5" fill="#f5d36c"/>
        <circle cx="242" cy="240" r="4" fill="#2ecc71"/>
        <circle cx="456" cy="122" r="4.5" fill="#fff0a6"/>
      </g>
    </svg>
  </div>

  <!-- Physical translucent gold emblem hovering softly as holo projection -->
  <div id="wall-crest">{WOLF_CROWN_SVG.replace('fill="url(#bgGlow)"', 'fill="none"').replace('stroke="url(#goldMid)" stroke-width="4.5" opacity="0.92"', 'stroke="url(#goldMid)" stroke-width="2.5" opacity="0.3"').replace('stroke="url(#goldSh)" stroke-width="1.8" opacity="0.65"', 'stroke="none"')}</div>

  <div class="col col-l1"></div>
  <div class="col col-r1"></div>
  <div class="lamp lamp-l"></div>
  <div class="lamp lamp-r"></div>
  <div id="ceiling"></div>
  <canvas id="fx" width="1280" height="720"></canvas>
  <script>
    const c = document.getElementById('fx');
    const ctx = c.getContext('2d');
    let seed = 1337;
    const rnd = () => {{ seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }};
    // Subtle rain on glass panes
    ctx.strokeStyle = 'rgba(245,220,160,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 110; i++) {{
      const x = 110 + rnd() * 1060;
      const y = 78 + rnd() * 340;
      const l = 16 + rnd() * 42;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l*0.1, y + l); ctx.stroke();
    }}
    // Floating ambient gold dust motes
    for (let i = 0; i < 65; i++) {{
      const x = 160 + rnd() * 960;
      const y = 140 + rnd() * 490;
      const r = 0.7 + rnd() * 1.9;
      const a = 0.14 + rnd() * 0.45;
      const grad = ctx.createRadialGradient(x,y,0,x,y,r*3);
      grad.addColorStop(0, `rgba(245,211,108,${{a}})`);
      grad.addColorStop(1, 'rgba(245,211,108,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, r*3, 0, Math.PI*2); ctx.fill();
    }}
    // Deep film vignette
    const vg = ctx.createRadialGradient(640,360,290,640,360,780);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = vg;
    ctx.fillRect(0,0,1280,720);
  </script>
</body></html>"""


def main():
    tmp_icon = ROOT / "tools" / "_icon.html"
    tmp_war = ROOT / "tools" / "_war.html"
    tmp_icon.write_text(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;width:512px;height:512px;overflow:hidden;background:#050505;}}
svg{{width:512px;height:512px;display:block;}}</style></head><body>{WOLF_CROWN_SVG}</body></html>""", encoding="utf-8")
    tmp_war.write_text(build_war_room_html(), encoding="utf-8")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 512, "height": 512})
        page.goto(f"file://{tmp_icon}")
        page.wait_for_timeout(150)
        page.screenshot(path=str(ICON_PATH), type="png")
        page.close()

        page2 = browser.new_page(viewport={"width": 1280, "height": 720})
        page2.goto(f"file://{tmp_war}")
        page2.wait_for_timeout(350)
        page2.screenshot(path=str(WAR_ROOM_PATH), type="jpeg", quality=88)
        page2.close()
        browser.close()

    tmp_icon.unlink(missing_ok=True)
    tmp_war.unlink(missing_ok=True)
    print(f"Refined {ICON_PATH} ({ICON_PATH.stat().st_size} B)")
    print(f"Refined {WAR_ROOM_PATH} ({WAR_ROOM_PATH.stat().st_size} B)")


if __name__ == "__main__":
    main()
