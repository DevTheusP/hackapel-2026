# /// script
# requires-python = ">=3.10"
# dependencies = ["faster-whisper"]
# ///
"""Transcreve áudio (mp3, wav, m4a, ogg...) para texto, 100% local.

Uso:
    uv run geral/scripts/transcrever.py audio.mp3 [outro.mp3 ...] [--modelo small]

Salva <audio>.txt ao lado de cada arquivo. Modelos: tiny, base, small, medium, large-v3
(maior = mais lento e mais preciso). faster-whisper e pesos Whisper: licença MIT.
"""
import argparse
from pathlib import Path

from faster_whisper import WhisperModel

p = argparse.ArgumentParser()
p.add_argument("audios", nargs="+", type=Path)
p.add_argument("--modelo", default="small")
p.add_argument("--idioma", default="pt")
args = p.parse_args()

modelo = WhisperModel(args.modelo, device="cpu", compute_type="int8")

for audio in args.audios:
    trechos, _ = modelo.transcribe(str(audio), language=args.idioma, vad_filter=True)
    texto = " ".join(t.text.strip() for t in trechos)
    saida = audio.with_suffix(".txt")
    saida.write_text(texto + "\n", encoding="utf-8")
    print(f"\n== {audio.name} -> {saida}\n{texto}")
