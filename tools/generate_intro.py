"""
Generates a cinematic 11.5-second 1280x720 H.264/AAC MP4 intro video (www/assets/intro.mp4)
for 金 SHADOW using ffmpeg + procedurally synthesized dark orchestral drone/braam soundtrack.
"""
import math
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path("/home/antigravity/matheusejjrro-sys/gold-shadow-dynasty")
SCENES = ROOT / "www" / "assets" / "scenes"
ICON = ROOT / "www" / "assets" / "icon.png"
OUT_WAV = ROOT / "tools" / "_intro_audio.wav"
OUT_MP4 = ROOT / "www" / "assets" / "intro.mp4"
SR = 44100
DUR = 11.5


def synth_audio():
    n = int(SR * DUR)
    frames = bytearray()
    # Deterministic pseudo-noise for subtle rain texture
    seed = 918273645
    lp_rain = 0.0

    # Deep D-minor dark imperial drone (D1, A1, D2, F2, A2) + braam swells + final gold chime
    for i in range(n):
        t = i / SR
        # Master fade in/out
        env_master = min(1.0, t / 0.8) * min(1.0, (DUR - t) / 1.1)

        # Rain texture
        seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
        noise = ((seed / 0xFFFFFFFF) * 2.0 - 1.0)
        lp_rain = lp_rain * 0.82 + noise * 0.18
        rain = lp_rain * 0.065 * min(1.0, t / 1.0)

        # Sub-bass imperial drone (D1 = 36.71 Hz, A1 = 55 Hz, D2 = 73.42 Hz)
        swell = 0.45 + 0.55 * math.sin(max(0.0, min(math.pi, (t - 0.5) / 8.0 * math.pi)))
        drone = (
            0.34 * math.sin(2 * math.pi * 36.71 * t)
            + 0.22 * math.sin(2 * math.pi * 55.00 * t + 0.3)
            + 0.14 * math.sin(2 * math.pi * 73.42 * t + 0.04 * math.sin(2 * math.pi * 0.4 * t))
            + 0.08 * math.sin(2 * math.pi * 110.0 * t)
            + 0.05 * math.sin(2 * math.pi * 87.31 * t)  # F2 ominous third
        ) * swell

        # Soft heartbeat pulses at scene cuts (2.0, 4.0, 6.0)
        pulse = 0.0
        for hit in (0.15, 2.0, 4.0, 6.0, 8.0):
            dt = t - hit
            if 0.0 <= dt < 0.7:
                f = 78.0 * math.exp(-dt * 5.0) + 32.0
                pulse += 0.42 * math.exp(-dt * 5.6) * math.sin(2 * math.pi * f * dt)

        # Subtle golden braam/bell reveal at t = 7.9s
        chime = 0.0
        dt_c = t - 7.85
        if dt_c >= 0.0:
            # D4, A4, D5, F#5 noble brassy shimmer
            chime = (
                0.20 * math.exp(-dt_c * 1.15) * math.sin(2 * math.pi * 293.66 * dt_c)
                + 0.14 * math.exp(-dt_c * 1.35) * math.sin(2 * math.pi * 440.00 * dt_c)
                + 0.10 * math.exp(-dt_c * 1.55) * math.sin(2 * math.pi * 587.33 * dt_c)
                + 0.06 * math.exp(-dt_c * 2.0) * math.sin(2 * math.pi * 880.00 * dt_c)
            )
            # Low brass impact
            chime += 0.25 * math.exp(-dt_c * 1.8) * math.tanh(2.5 * math.sin(2 * math.pi * 73.42 * dt_c))

        val = (drone * 0.55 + rain + pulse + chime) * env_master
        # Soft limiter
        s = math.tanh(val * 1.15)
        sample_l = int(max(-32767, min(32767, s * 28000)))
        # Tiny stereo widening via subtle rain delay feel
        s_r = math.tanh((val - rain * 0.3 + lp_rain * 0.04) * 1.15)
        sample_r = int(max(-32767, min(32767, s_r * 28000)))
        frames += struct.pack("<hh", sample_l, sample_r)

    with wave.open(str(OUT_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(frames))


def build_video():
    serif = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
    serif_reg = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
    cjk = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
    if not Path(cjk).exists():
        # Find any Noto Serif CJK
        import glob
        hits = glob.glob("/usr/share/fonts/**/*CJK*Serif*", recursive=True) + glob.glob("/usr/share/fonts/**/*Noto*CJK*", recursive=True)
        cjk = hits[0] if hits else serif

    # Build 5 seamless clips with Ken Burns motion + xfade + dark gold typography + final icon emblem
    fc = (
        # Clip 0: room_work (0-2.6s)
        "[0:v]scale=1600:900,zoompan=z='min(1.0+0.0018*on,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=78:s=1280x720:fps=30,format=yuv420p,eq=brightness=-0.10:contrast=1.18,"
        "drawtext=fontfile='" + serif + "':text='ANO 1 — DIA 1  |  R$ 150,00':fontcolor=#f5d36c:fontsize=34:x=(w-text_w)/2:y=h-120:alpha='if(lt(t,0.4),t/0.4,if(lt(t,2.0),1,(2.5-t)/0.5))':shadowcolor=black@0.9:shadowx=2:shadowy=2[v0];"

        # Clip 1: market_trading (2.0-4.6s)
        "[1:v]scale=1600:900,zoompan=z='1.12-0.0014*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=78:s=1280x720:fps=30,format=yuv420p,eq=brightness=-0.10:contrast=1.18,"
        "drawtext=fontfile='" + serif + "':text='DOMINE O CAPITAL':fontcolor=#f5d36c:fontsize=36:x=(w-text_w)/2:y=h-120:alpha='if(lt(t,0.4),t/0.4,if(lt(t,2.0),1,(2.5-t)/0.5))':shadowcolor=black@0.9:shadowx=2:shadowy=2[v1];"

        # Clip 2: fx_migration (4.0-6.6s)
        "[2:v]scale=1600:900,zoompan=z='min(1.0+0.0017*on,1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=78:s=1280x720:fps=30,format=yuv420p,eq=brightness=-0.10:contrast=1.18,"
        "drawtext=fontfile='" + serif + "':text='28 JURISDIÇÕES GLOBAIS':fontcolor=#f5d36c:fontsize=36:x=(w-text_w)/2:y=h-120:alpha='if(lt(t,0.4),t/0.4,if(lt(t,2.0),1,(2.5-t)/0.5))':shadowcolor=black@0.9:shadowx=2:shadowy=2[v2];"

        # Clip 3: shadow_press (6.0-8.6s)
        "[3:v]scale=1600:900,zoompan=z='1.10-0.0012*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=78:s=1280x720:fps=30,format=yuv420p,eq=brightness=-0.14:contrast=1.22,"
        "drawtext=fontfile='" + serif + "':text='300 ANOS DE DINASTIA':fontcolor=#f5d36c:fontsize=38:x=(w-text_w)/2:y=h-120:alpha='if(lt(t,0.4),t/0.4,if(lt(t,2.0),1,(2.5-t)/0.5))':shadowcolor=black@0.9:shadowx=2:shadowy=2[v3];"

        # Clip 4: cover + final emblem reveal (7.9-11.5s -> 108 frames)
        "[4:v]scale=1600:900,zoompan=z='min(1.02+0.0011*on,1.16)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=115:s=1280x720:fps=30,format=yuv420p,eq=brightness=-0.26:contrast=1.20[bg4];"
        "[5:v]scale=230:230,format=rgba,colorkey=0x070707:0.14:0.08,colorchannelmixer=aa=0.96[emblem];"
        "[bg4][emblem]overlay=(W-w)/2:130:enable='gte(t,0.0)',"
        "drawtext=fontfile='" + cjk + "':text='金  SHADOW':fontcolor=#f5d36c:fontsize=66:x=(w-text_w)/2:y=385:shadowcolor=black@0.95:shadowx=0:shadowy=6,"
        "drawtext=fontfile='" + serif_reg + "':text='ESTRATÉGIA  •  GEOPOLÍTICA  •  SUCESSÃO':fontcolor=#d9cfa8:fontsize=20:x=(w-text_w)/2:y=470:shadowcolor=black@0.95:shadowx=0:shadowy=2[v4];"

        # Smooth crossfades
        "[v0][v1]xfade=transition=fade:duration=0.6:offset=2.0[x1];"
        "[x1][v2]xfade=transition=fade:duration=0.6:offset=4.0[x2];"
        "[x2][v3]xfade=transition=fade:duration=0.6:offset=6.0[x3];"
        "[x3][v4]xfade=transition=fade:duration=0.7:offset=7.9,fade=t=in:st=0:d=0.6,fade=t=out:st=10.6:d=0.9[vout]"
    )

    cmd = [
        "ffmpeg", "-y",
        "-loop", "1", "-t", "2.6", "-i", str(SCENES / "room_work.jpg"),
        "-loop", "1", "-t", "2.6", "-i", str(SCENES / "market_trading.jpg"),
        "-loop", "1", "-t", "2.6", "-i", str(SCENES / "fx_migration.jpg"),
        "-loop", "1", "-t", "2.6", "-i", str(SCENES / "shadow_press.jpg"),
        "-loop", "1", "-t", "4.0", "-i", str(SCENES / "cover.jpg"),
        "-loop", "1", "-t", "4.0", "-i", str(ICON),
        "-i", str(OUT_WAV),
        "-filter_complex", fc,
        "-map", "[vout]", "-map", "6:a",
        "-t", str(DUR),
        "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart",
        str(OUT_MP4),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFMPEG ERROR:", res.stderr[-1500:])
        raise SystemExit(1)


def main():
    print("Synthesizing dark orchestral intro audio...")
    synth_audio()
    print("Rendering intro.mp4...")
    build_video()
    OUT_WAV.unlink(missing_ok=True)
    print(f"Generated {OUT_MP4} ({OUT_MP4.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
