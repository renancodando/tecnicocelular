// RNCWEB · player de sequência renderizada: o realismo vem do Cycles, o navegador só troca quadro e funde dois vizinhos.

export type Ancoras = Record<string, Record<string, [number, number]>>;

export interface Enquadre {
  cx: number;
  cy: number;
  escala: number;
}

export class Sequencia {
  readonly enquadre: Enquadre = { cx: 0.64, cy: 0.5, escala: 1 };
  private imgs: (HTMLImageElement | null)[];
  private alvo = 0;
  private atual = 0;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private sujo = true;
  private ultimoEnquadre = '';
  private caixa = { x: 0, y: 0, s: 0 };
  ancoras: Ancoras = {};
  aoDesenhar?: () => void;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly total: number,
    private base: string,
  ) {
    this.imgs = new Array(total).fill(null);
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.redimensionar();
    new ResizeObserver(() => this.redimensionar()).observe(canvas);
  }

  private url(i: number) {
    return `${this.base}q${String(i).padStart(3, '0')}.webp`;
  }

  private carregarUm(i: number) {
    return new Promise<void>((ok) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.imgs[i] = img;
        if (Math.abs(i - this.atual) < 3) this.sujo = true;
        ok();
      };
      img.onerror = () => ok();
      img.src = this.url(i);
    });
  }

  // ordem de chegada: quadro 0, depois uma grade cada vez mais fina. Quem rola cedo já vê o filme inteiro em baixa cadência.
  async carregar(aoProgresso?: (p: number) => void) {
    const ordem: number[] = [];
    const visto = new Set<number>();
    for (const passo of [24, 12, 6, 3, 2, 1]) {
      for (let i = 0; i < this.total; i += passo) if (!visto.has(i)) visto.add(i), ordem.push(i);
    }
    const essenciais = ordem.filter((i) => i % 12 === 0).length;
    let feitos = 0;
    let fila = 0;
    let liberar: () => void = () => {};
    const prontoEssencial = new Promise<void>((r) => (liberar = r));
    const trabalhador = async () => {
      while (fila < ordem.length) {
        const i = ordem[fila++];
        await this.carregarUm(i);
        feitos++;
        if (feitos <= essenciais) aoProgresso?.(feitos / essenciais);
        if (feitos === essenciais) liberar();
      }
    };
    for (let t = 0; t < 6; t++) trabalhador();
    await prontoEssencial;
  }

  carregarAnc(url: string) {
    return fetch(url)
      .then((r) => r.json())
      .then((j: Ancoras) => (this.ancoras = j))
      .catch(() => {});
  }

  irPara(quadro: number) {
    this.alvo = Math.max(0, Math.min(this.total - 1, quadro));
  }

  private redimensionar() {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.imageSmoothingQuality = 'high';
    this.sujo = true;
  }

  private vizinho(i: number) {
    for (let d = 0; d < this.total; d++) {
      if (this.imgs[i - d]) return this.imgs[i - d];
      if (this.imgs[i + d]) return this.imgs[i + d];
    }
    return null;
  }

  quadro(dt: number) {
    const k = 1 - Math.exp(-dt * 10);
    const antes = this.atual;
    this.atual += (this.alvo - this.atual) * k;
    if (Math.abs(this.alvo - this.atual) < 0.002) this.atual = this.alvo;
    const e = this.enquadre;
    const chave = `${e.cx.toFixed(4)}|${e.cy.toFixed(4)}|${e.escala.toFixed(4)}`;
    if (!this.sujo && antes === this.atual && chave === this.ultimoEnquadre) return;
    this.ultimoEnquadre = chave;
    this.sujo = false;
    this.desenhar();
    this.aoDesenhar?.();
  }

  private desenhar() {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    const movel = canvas.clientWidth <= 860;
    const lado = (movel ? Math.min(W * 1.12, H * 0.78) : H * 1.02) * this.enquadre.escala;
    const x = this.enquadre.cx * W - lado / 2;
    const y = this.enquadre.cy * H - lado / 2;
    this.caixa = { x: x / this.dpr, y: y / this.dpr, s: lado / this.dpr };
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const i0 = Math.floor(this.atual);
    const t = this.atual - i0;
    const a = this.vizinho(i0);
    if (a) {
      ctx.globalAlpha = 1;
      ctx.drawImage(a, x, y, lado, lado);
    }
    const b = t > 0.02 ? this.vizinho(i0 + 1) : null;
    if (b && b !== a) {
      ctx.globalAlpha = t;
      ctx.drawImage(b, x, y, lado, lado);
      ctx.globalAlpha = 1;
    }
    // pré-decodifica os próximos quadros na direção da rolagem para o drawImage não travar
    const dir = Math.sign(this.alvo - this.atual) || 1;
    for (let d = 1; d <= 3; d++) this.imgs[i0 + d * dir]?.decode?.().catch(() => {});
  }

  // posição na tela de um ponto exportado do Blender (coordenadas normalizadas do quadro)
  ponto(nome: string) {
    const i0 = Math.floor(this.atual);
    const t = this.atual - i0;
    const p0 = this.ancoras[i0]?.[nome];
    const p1 = this.ancoras[Math.min(this.total - 1, i0 + 1)]?.[nome] ?? p0;
    if (!p0 || !p1) return null;
    const nx = p0[0] + (p1[0] - p0[0]) * t;
    const ny = p0[1] + (p1[1] - p0[1]) * t;
    return { x: this.caixa.x + nx * this.caixa.s, y: this.caixa.y + ny * this.caixa.s };
  }
}
