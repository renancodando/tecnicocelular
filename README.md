# OHM — Laboratório Mobile

Site imersivo para assistência técnica de celulares. Celular 3D modelado em código, vista explodida guiada pela rolagem, termografia interativa, simulador de orçamento e rastreio de ordem de serviço.

<!-- RNCWEB -->

## Stack

- **Vite + TypeScript**, sem framework: só o que precisa chegar no navegador.
- **Three.js** carregado em chunk separado (lazy), modelo 100% procedural, sem arquivo GLB.
- **GSAP** (ScrollTrigger + SplitText) e **Lenis** para rolagem suave.
- Fontes self-hosted (Geist, Geist Mono, Instrument Serif) via Fontsource.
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

## Personalizar para outro cliente

Tudo que muda de uma loja para outra está em dois arquivos:

| Arquivo | O que controla |
| --- | --- |
| `src/config/negocio.ts` | Nome, WhatsApp, endereço, horários, fuso, números do herói, garantia |
| `src/config/catalogo.ts` | Serviços, preços base, faixas por aparelho, marcas e modelos do simulador, OS de demonstração |

O plugin em `vite.config.ts` injeta esses dados no `index.html` durante o build (`{{chave}}` e `<!--@bloco-->`). Depois de editar, rode `npm run build`.

## Estrutura

```
src/
  cena/        modelo 3D, texturas em canvas e palco WebGL
  config/      dados do negócio, catálogo e renderização no build
  estilos/     tokens, base e seções
  modulos/     anatomia, termografia, simulador, rastreio, navegação, animações
```

## Desempenho

- Three.js só baixa depois que o texto do herói já está na tela.
- O render 3D pausa quando a seção sai da tela ou a aba fica oculta; a termografia idem.
- Pixel ratio limitado, materiais clonados por camada, texturas geradas em canvas (zero imagem pesada).
- Respeita `prefers-reduced-motion`.

## Deploy

Pronto para Vercel: `vercel.json` já define cache imutável dos assets e cabeçalhos de segurança.
