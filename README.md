# OHM — Laboratório Mobile

Site cinematográfico para assistência técnica de celulares. A história é um filme fotorrealista renderizado no Blender Cycles (path tracing) e tocado quadro a quadro pela rolagem: o aparelho trinca, a tela é reparada por uma varredura de luz, desmonta em vista explodida com callouts técnicos, a câmera aproxima da placa com termografia e fecha nas lentes. Depois, reparos em lista com prévia do render no cursor, orçamento em forma de frase com preço em odômetro, depoimentos e contato.

<!-- RNCWEB -->

## Stack

- **Vite + TypeScript**, sem framework: só o que precisa chegar no navegador.
- **Blender Cycles** via `bpy` (PyPI): modelo 100% procedural em `render/cena.py`, iluminação de estúdio com HDRI CC0 da Poly Haven, softboxes e cartão de luz em degradê.
- No navegador, **zero WebGL**: um canvas 2D troca e funde quadros WebP. Leve em qualquer celular.
- **GSAP** (ScrollTrigger + SplitText) e **Lenis** para rolagem suave.
- Fonte Geist self-hosted via Fontsource.
- HTML renderizado no build a partir da configuração: conteúdo indexável sem depender de JS.

## Comandos

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

## Regerar o filme

```bash
python3 -m venv .venv && .venv/bin/pip install bpy==5.2.5
```

```bash
node render/exportar-texturas.cjs
```

```bash
.venv/bin/python render/cena.py --saida render/quadros --amostras 36 --res 1080
```

```bash
.venv/bin/python render/cena.py --saida /tmp/x --ancoras public/quadros/ancoras.json
```

```bash
python3 render/otimizar.py
```

`exportar-texturas.cjs` precisa de um servidor local na raiz (`python3 -m http.server 8765`). O HDRI vai em `render/hdri/` (baixe `studio_small_09_2k.hdr` na Poly Haven). O roteiro de câmera e aparelho está em `ROTEIRO`, no fim de `cena.py`; o mapeamento rolagem → quadro fica em `MAPA`, em `src/modulos/historia.ts`.

## Personalizar para outro cliente

Tudo que muda de uma loja para outra está em dois arquivos:

| Arquivo | O que controla |
| --- | --- |
| `src/config/negocio.ts` | Nome, WhatsApp, endereço, horários, fuso, números do herói, garantia |
| `src/config/catalogo.ts` | Serviços, preços base, faixas por aparelho, marcas e modelos do orçamento |

O plugin em `vite.config.ts` injeta esses dados no `index.html` durante o build (`{{chave}}` e `<!--@bloco-->`). Depois de editar, rode `npm run build`.

## Estrutura

```
src/
  config/      dados do negócio, catálogo e renderização no build
  estilos/     tokens, base e seções
  modulos/     história (roteiro da rolagem), player da sequência, orçamento, interface e animações
render/        cena do Blender, gerador de texturas e pós dos quadros
public/quadros quadros WebP (g = 1080 px, p = 720 px) e âncoras dos callouts
```

## Desempenho

- JS total ~160 KB (GSAP + Lenis + site). Nenhuma biblioteca 3D vai para o navegador.
- Quadros chegam numa grade progressiva (a cada 24, 12, 6, 3, 2, 1): quem rola cedo já vê o filme inteiro em cadência menor.
- Celular e telas pequenas baixam a versão de 720 px; o canvas só redesenha quando o quadro ou o enquadramento mudam.
- Pré-decodificação dos próximos quadros na direção da rolagem, fusão entre vizinhos para suavizar.
- Respeita `prefers-reduced-motion`.

## Deploy

Pronto para Vercel: `vercel.json` já define cache imutável dos assets e cabeçalhos de segurança.
