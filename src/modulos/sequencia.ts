// RNCWEB · player de sequência renderizada: o realismo vem do Cycles, o navegador só troca quadro e funde dois vizinhos.

export interface DadosQuadro {
  q4?: [number, number][];
  tv?: number;
  tb?: number;
  [ancora: string]: [number, number] | [number, number][] | number | undefined;
}
export type Ancoras = Record<string, DadosQuadro>;

export interface Enquadre {
  cx: number;
  cy: number;
  escala: number;
}

export class Sequencia {
  readonly enquadre: Enquadre = { cx: 0.64, cy: 0.5, escala: 1 };
  readonly caixa = { x: 0, y: 0, s: 0 };
  private imgs: (HTMLImageElement | null)[];
  private alvo = 0;
  private atual = 0;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private sujo = true;
  private ultimoEnquadre = '';
  private largura = 0;
  ancoras: Ancoras = {};
  readonly ouvintes: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    readonly total: number,
    private base: string,
    private passo = 1,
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
        if (Math.abs(i - this.atual) < this.passo * 3) this.sujo = true;
        ok();
      };
      img.onerror = () => ok();
      img.src = this.url(i);
    });
  }

  // grade progressiva: quadro 0, depois cada vez mais fina. Quem rola cedo já vê o filme inteiro em cadência menor.
  async carregar(aoProgresso?: (p: number) => void) {
    const ordem: number[] = [];
    const visto = new Set<number>();
    for (const grade of [32, 16, 8, 4, 2, 1]) {
      const salto = Math.max(grade, this.passo);
      for (let i = 0; i < this.total; i += salto) if (i % this.passo === 0 && !visto.has(i)) visto.add(i), ordem.push(i);
    }
    const essenciais = ordem.filter((i) => i % 16 === 0).length;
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

  // a barra de endereço do celular muda a altura da janela o tempo todo: só redimensiona de verdade quando a largura muda
  // ou a altura muda muito, e redesenha na hora para o canvas nunca aparecer limpo (era o "pisca" no celular)
  private redimensionar() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (w === this.largura && Math.abs(h * dpr - this.canvas.height) < 160 && dpr === this.dpr) return;
    this.largura = w;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.imageSmoothingQuality = 'high';
    this.desenhar();
    this.ouvintes.forEach((f) => f());
  }

  private vizinho(i: number) {
    for (let d = 0; d < this.total; d++) {
      if (this.imgs[i - d]) return this.imgs[i - d];
      if (this.imgs[i + d]) return this.imgs[i + d];
    }
    return null;
  }

  quadro(dt: number) {
    const antes = this.atual;
    this.atual += (this.alvo - this.atual) * (1 - Math.exp(-dt * 10));
    if (Math.abs(this.alvo - this.atual) < 0.002) this.atual = this.alvo;
    const e = this.enquadre;
    const chave = `${e.cx.toFixed(4)}|${e.cy.toFixed(4)}|${e.escala.toFixed(4)}`;
    if (!this.sujo && antes === this.atual && chave === this.ultimoEnquadre) return;
    this.ultimoEnquadre = chave;
    this.sujo = false;
    this.desenhar();
    this.ouvintes.forEach((f) => f());
  }

  private desenhar() {
    const { ctx, canvas, passo } = this;
    const W = canvas.width;
    const H = canvas.height;
    const movel = canvas.clientWidth <= 860;
    const lado = (movel ? Math.min(W * 1.12, H * 0.74) : H * 1.02) * this.enquadre.escala;
    const x = this.enquadre.cx * W - lado / 2;
    const y = this.enquadre.cy * H - lado / 2;
    Object.assign(this.caixa, { x: x / this.dpr, y: y / this.dpr, s: lado / this.dpr });
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const i0 = Math.floor(this.atual / passo) * passo;
    const t = (this.atual - i0) / passo;
    const a = this.vizinho(i0);
    if (a) ctx.drawImage(a, x, y, lado, lado);
    const b = t > 0.02 ? this.vizinho(i0 + passo) : null;
    if (b && b !== a) {
      ctx.globalAlpha = t;
      ctx.drawImage(b, x, y, lado, lado);
      ctx.globalAlpha = 1;
    }
    // no celular o quadro quadrado não cabe inteiro na altura: as bordas de cima e de baixo somem num degradê
    if (movel) {
      const fade = (y0: number, y1: number) => {
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, '#000');
        ctx.fillStyle = g;
        ctx.fillRect(0, Math.min(y0, y1) - 1, W, Math.abs(y1 - y0) + 2);
      };
      fade(y + lado * 0.8, y + lado);
      fade(y + lado * 0.1, y);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, y + lado, W, H);
    }
    const dir = Math.sign(this.alvo - this.atual) || 1;
    for (let d = 1; d <= 3; d++) this.imgs[i0 + d * dir * passo]?.decode?.().catch(() => {});
  }

  private interpolado<T>(ler: (d: DadosQuadro) => T | undefined, misturar: (a: T, b: T, t: number) => T) {
    const i0 = Math.floor(this.atual);
    const t = this.atual - i0;
    const a = this.ancoras[i0] && ler(this.ancoras[i0]);
    const b = (this.ancoras[Math.min(this.total - 1, i0 + 1)] && ler(this.ancoras[Math.min(this.total - 1, i0 + 1)])) ?? a;
    if (a === undefined || b === undefined) return null;
    return misturar(a, b, t);
  }

  // posição na tela de um ponto exportado do Blender (coordenadas normalizadas do quadro)
  ponto(nome: string) {
    const p = this.interpolado(
      (d) => d[nome] as [number, number] | undefined,
      (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as [number, number],
    );
    return p && { x: this.caixa.x + p[0] * this.caixa.s, y: this.caixa.y + p[1] * this.caixa.s };
  }

  valor(nome: 'tv' | 'tb') {
    return this.interpolado((d) => d[nome] as number | undefined, (a, b, t) => a + (b - a) * t) ?? 0;
  }

  cantosTela() {
    const q = this.interpolado(
      (d) => d.q4,
      (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t] as [number, number]),
    );
    return q && q.map(([x, y]) => [this.caixa.x + x * this.caixa.s, this.caixa.y + y * this.caixa.s] as [number, number]);
  }
}
