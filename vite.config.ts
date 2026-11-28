import { defineConfig, type Plugin } from 'vite';
import { negocio } from './src/config/negocio';
import * as render from './src/config/render';

// Template caseiro: {{chave.aninhada}} lê de negocio, <!--@bloco--> chama render.bloco(). RNCWEB
function modelo(): Plugin {
  const blocos: Record<string, () => string> = {
    servicos: render.renderServicos,
    depoimentos: render.renderDepoimentos,
    faq: render.renderFaq,
    modelos: render.renderModelos,
    problemas: render.renderProblemas,
    qualidades: render.renderQualidades,
    horarios: render.renderHorarios,
    jsonld: render.renderJsonLd,
  };
  const ler = (caminho: string) =>
    caminho.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], negocio) ?? `{{${caminho}}}`;

  return {
    name: 'modelo-negocio',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/<!--@(\w+)-->/g, (_, nome: string) => blocos[nome]?.() ?? '')
          .replace(/\{\{([\w.]+)\}\}/g, (_, caminho: string) => String(ler(caminho))),
    },
  };
}

export default defineConfig({
  plugins: [modelo()],
  build: {
    target: 'es2022',
    cssMinify: true,
    chunkSizeWarningLimit: 700,
    assetsInlineLimit: 2048,
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three/ },
            { name: 'movimento', test: /node_modules[\\/](gsap|lenis)/ },
          ],
        },
      },
    },
  },
});
