# OHM — Laboratório Mobile

Site cinematográfico para assistência técnica de celulares. Um celular 3D modelado em código conduz a história pela rolagem: tela trincada reparada por varredura, vista explodida com callouts técnicos, termografia sobre a placa e close nas lentes. Depois, reparos em lista, orçamento em forma de frase com preço em odômetro, depoimentos e contato.

<!-- RNCWEB -->

## Stack

- **Vite + TypeScript**, sem framework: só o que precisa chegar no navegador.
- **Three.js** carregado em chunk separado (lazy), modelo 100% procedural, sem arquivo GLB.
- Estúdio de luz gerado em código (softboxes no mapa de ambiente), titânio com anisotropia, bloom, grão de filme e vinheta em pós-processamento.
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
  cena/        modelo 3D, texturas em canvas, estúdio de luz e pós-processamento
  config/      dados do negócio, catálogo e renderização no build
  estilos/     tokens, base e seções
  modulos/     história (roteiro da rolagem), orçamento, interface e animações
```

## Desempenho

- Three.js só baixa depois que o texto do herói já está na tela.
- O render 3D pausa quando a história sai da tela ou a aba fica oculta.
- No celular: sem bloom, sem MSAA e pixel ratio menor; o resto da cena é igual.
- Pixel ratio limitado, materiais clonados por camada, texturas geradas em canvas (zero imagem pesada).
- Respeita `prefers-reduced-motion`.

## Deploy

Pronto para Vercel: `vercel.json` já define cache imutável dos assets e cabeçalhos de segurança.
