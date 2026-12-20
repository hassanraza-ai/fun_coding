"""Slice isolated keystrokes from CC0 Freesound previews. Pass the MP3 directory."""

import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, find_peaks, sosfilt

rate = 24000
length = 2160
packs = {
    "rain": "815614",
    "topre": "546033",
    "brown": "400167",
    "violet": "546167",
    "vintage": "665075",
    "spring": "489423",
}


def extract(i):
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(Path(sys.argv[1]) / (i + ".mp3")),
            "-ar",
            str(rate),
            "-ac",
            "1",
            "-f",
            "f32le",
            "-",
        ]
    )
    a = np.frombuffer(raw, dtype="<f4")
    a = sosfilt(butter(2, [75, 9300], fs=rate, btype="band", output="sos"), a)
    env = np.sqrt(np.mean(a[: len(a) // 24 * 24].reshape(-1, 24) ** 2, axis=1) + 1e-14)
    db = 20 * np.log10(env)
    peaks, _ = find_peaks(db, distance=98, height=np.percentile(db, 93))
    candidates = []
    for p in peaks:
        if p < 70 or p > len(db) - 140:
            continue
        onset = p
        while onset > p - 16 and db[onset - 1] > db[p] - 21:
            onset -= 1
        start = (onset - 1) * 24
        sig = a[start : start + length].copy()
        # Reward a quiet gap before the attack, a quiet tail and concentrated short events.
        attack = db[p] - np.percentile(db[onset - 40 : onset - 1], 90)
        decay = db[p] - np.percentile(db[onset + 46 : onset + 94], 94)
        if attack < 7 or decay < 4:
            continue
        sig[:22] *= np.linspace(0, 1, 22)
        sig[780:] *= np.cos(np.linspace(0, np.pi / 2, length - 780)) ** 2
        power = np.abs(np.fft.rfft(sig)) ** 2
        f = np.sum(np.fft.rfftfreq(length, 1 / rate) * power) / np.sum(power)
        rms = np.sqrt(np.mean(sig**2))
        prominence = min(26, attack) + min(24, decay) + db[p] * 0.36
        candidates.append((prominence, start, sig, f, rms))
    # Pick consistent downstrokes, and keep the 26 actual recordings distinct.
    freq = np.median([c[3] for c in candidates])
    choices = sorted(
        candidates, key=lambda c: c[0] - 22 * abs(np.log(c[3] / freq)), reverse=True
    )[:26]
    print(
        i,
        len(candidates),
        "median centroid",
        int(freq),
        "attack positions",
        [round(c[1] / rate, 2) for c in choices[:4]],
    )
    assert len(choices) == 26
    for _, _, s, _, rms in choices:
        gain = min(0.61 / np.max(abs(s)), 0.070 / rms)
        yield np.round(s * gain * 32767).astype("<i2").tobytes()


with wave.open("assets/switches.wav", "w") as f:
    f.setparams((1, 2, rate, 0, "NONE", "not compressed"))
    for i in packs.values():
        for clip in extract(i):
            f.writeframes(clip + bytes(480))
