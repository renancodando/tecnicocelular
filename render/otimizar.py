# RNCWEB · pós dos quadros do Cycles: bloom leve, preto absoluto garantido e WebP em dois tamanhos
# uso: python3 render/otimizar.py
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEM = os.path.join(AQUI, 'quadros')
DESTINO = os.path.join(AQUI, '..', 'public', 'quadros')
TAMANHOS = {'g': (1080, 80), 'p': (720, 76)}


def tratar(caminho):
    img = Image.open(caminho).convert('RGB')
    a = np.asarray(img).astype(np.float32) / 255
    brilho = np.clip(a - 0.72, 0, None)
    halo = np.asarray(Image.fromarray((brilho * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(img.width / 45))).astype(np.float32) / 255
    a = a + halo * 0.55
    # o fundo do site é #000: qualquer resíduo de cinza no preto vira borda visível no canvas
    a = np.clip((a - 0.012) / (1 - 0.012), 0, 1)
    return Image.fromarray((a * 255 + 0.5).astype(np.uint8))


def main():
    arquivos = sorted(f for f in os.listdir(ORIGEM) if f.endswith('.png'))
    for pasta in TAMANHOS:
        os.makedirs(os.path.join(DESTINO, pasta), exist_ok=True)
    for i, nome in enumerate(arquivos):
        base = os.path.splitext(nome)[0]
        if all(os.path.exists(os.path.join(DESTINO, p, base + '.webp')) for p in TAMANHOS) and '--forcar' not in sys.argv:
            continue
        img = tratar(os.path.join(ORIGEM, nome))
        for pasta, (lado, qualidade) in TAMANHOS.items():
            img.resize((lado, lado), Image.LANCZOS).save(os.path.join(DESTINO, pasta, base + '.webp'), 'WEBP', quality=qualidade, method=6)
    total = {p: sum(os.path.getsize(os.path.join(DESTINO, p, f)) for f in os.listdir(os.path.join(DESTINO, p))) for p in TAMANHOS}
    print(len(arquivos), 'quadros', {p: f'{v / 1e6:.1f} MB' for p, v in total.items()})


if __name__ == '__main__':
    main()
