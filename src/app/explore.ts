import { DatePipe, DOCUMENT, NgTemplateOutlet, formatDate } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, isDevMode, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { normalizar, padraoTexto, textoMapeado } from './texto-consulta';
import { caminhoDoItem, ItemConsulta, localizarItem } from './consulta';

interface Referencia {
  id?: string;
  titulo: string;
  url: string;
  trecho: string;
}

interface Pagina {
  id: string;
  titulo: string;
  descricao?: string;
  fontes: Referencia[];
}

interface Beneficio extends Pagina {
  abrangencia: string;
  territorio?: string;
  direito: string;
  publico?: string;
  obtencao: string;
  manutencao: string;
  solicitacao?: string;
}

interface SalarioMinimo {
  inicio: string;
  fim?: string;
  centavos: number;
  fonte: Referencia;
}

interface Atualizacao {
  id: string;
  titulo: string;
  resumo: string;
  publicadaEm: string;
  efeitosEm?: string;
  fichas?: string[];
  fontes: Referencia[];
}

interface Catalogo {
  previa?: boolean;
  navegacao: ItemConsulta[];
  atualizacoes?: Atualizacao[];
  paginas?: Pagina[];
  beneficios: Beneficio[];
  salariosMinimos: SalarioMinimo[];
}

interface Trecho {
  texto: string;
  destino?: string;
  nota?: number;
}

const siglas: Record<string, string[]> = {
  PAIF: ['PAIF'],
  SCFV: ['SCFV'],
  bpc: ['BPC'],
  'cadastro-unico': ['CadÚnico', 'Cadastro Único'],
  'bolsa-familia': ['Bolsa Família', 'Programa Bolsa Família'],
};

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

@Component({
  imports: [RouterLink, NgTemplateOutlet, DatePipe],
  host: { class: 'explore-page' },
  templateUrl: './explore.html',
})
export class Explore {
  private readonly document = inject(DOCUMENT);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly catalogo = toSignal(
    inject(HttpClient)
      .get<Catalogo>(isDevMode() && this.params().get('previa') === '1' ? 'beneficios.previa.json' : 'beneficios.json')
      .pipe(catchError(() => of(null))),
  );
  protected readonly previa = computed(() => this.catalogo()?.previa === true);
  private readonly telaEstreita = this.document.defaultView?.matchMedia('(max-width: 620px)');
  protected readonly menuAberto = signal(!this.telaEstreita?.matches);
  protected readonly arvore = computed(() => this.catalogo()?.navegacao ?? []);
  protected readonly busca = signal('');
  protected readonly termos = computed(() => normalizar(this.busca()).split(/\s+/).filter(Boolean));
  private readonly fichas = computed(() => new Map<string, Pagina | Beneficio>(
    [...(this.catalogo()?.paginas ?? []), ...(this.catalogo()?.beneficios ?? [])]
      .map((ficha) => [ficha.id, ficha]),
  ));
  private readonly destinos = computed(() => {
    const nomes = new Map<string, Set<string>>();
    const visitar = (itens: ItemConsulta[]) => {
      for (const item of itens) {
        const ficha = this.fichas().get(item.fichaId ?? '');
        if (ficha && (!item.filhos?.length || siglas[item.id])) {
          for (const nome of [item.rotulo, ficha.titulo, ...(siglas[item.id] ?? [])]) {
            const termo = normalizar(nome).trim();
            const ids = nomes.get(termo) ?? new Set<string>();
            ids.add(item.id);
            nomes.set(termo, ids);
          }
        }
        visitar(item.filhos ?? []);
      }
    };
    visitar(this.arvore());
    return new Map([...nomes].filter(([, ids]) => ids.size === 1)
      .map(([nome, ids]) => [nome, [...ids][0]]));
  });
  private readonly aliases = computed(() => {
    const grupos = new Map<string, string[]>();
    for (const [nome, id] of this.destinos()) {
      const grupo = grupos.get(id) ?? [];
      grupo.push(nome);
      grupos.set(id, grupo);
    }
    return grupos;
  });
  private readonly padraoVinculo = computed(() => padraoTexto([...this.destinos().keys()], true));

  private readonly indice = computed(() => {
    const textos = new Map<string, string>();
    const visitar = (itens: ItemConsulta[], contexto = '') => {
      for (const item of itens) {
        const ficha = this.fichas().get(item.fichaId ?? '');
        const beneficio = ficha as Beneficio | undefined;
        const nomes = [contexto, item.rotulo, ficha?.titulo, ...(this.aliases().get(item.id) ?? [])].join(' ');
        const conteudo = [ficha?.descricao, beneficio?.direito, beneficio?.publico, beneficio?.obtencao,
          beneficio?.manutencao, beneficio?.solicitacao, beneficio?.abrangencia, beneficio?.territorio,
          ...(ficha?.fontes.flatMap(({ titulo, trecho }) => [titulo, trecho]) ?? []),
          ...(item.id === 'atualizacoes' ? this.atualizacoes().flatMap(({ titulo, resumo }) => [titulo, resumo]) : [])]
          .join(' ').replace(/\[\^[\w-]+\]/g, '');
        const corpo = normalizar(conteudo);
        const padrao = this.padraoVinculo();
        const mencoes = padrao
          ? [...corpo.matchAll(new RegExp(padrao, 'gu'))]
            .flatMap(([nome]) => this.aliases().get(this.destinos().get(nome.replace(/\s+/g, ' ')) ?? '') ?? [])
          : [];
        textos.set(item.id, [normalizar(nomes), corpo, ...mencoes].join(' '));
        visitar(item.filhos ?? [], nomes);
      }
    };
    visitar(this.arvore());
    return textos;
  });
  private readonly correspondencias = computed(() => new Set(
    [...this.indice()].filter(([, texto]) => this.termos().every((termo) => texto.includes(termo)))
      .map(([id]) => id),
  ));
  protected readonly arvoreFiltrada = computed(() => {
    if (!this.termos().length) return this.arvore();
    const filtrar = (itens: ItemConsulta[]): ItemConsulta[] => itens.flatMap((item) => {
      const filhos = filtrar(item.filhos ?? []);
      return filhos.length || this.correspondencias().has(item.id)
        ? [{ ...item, filhos: filhos.length ? filhos : undefined }]
        : [];
    });
    return filtrar(this.arvore());
  });
  private readonly itensPorFicha = computed(() => {
    const itens = new Map<string, ItemConsulta>();
    const visitar = (ramos: ItemConsulta[]) => {
      for (const ramo of ramos) {
        if (ramo.fichaId && !itens.has(ramo.fichaId)) itens.set(ramo.fichaId, ramo);
        visitar(ramo.filhos ?? []);
      }
    };
    visitar(this.arvore());
    return itens;
  });

  protected linksDaAtualizacao(atualizacao: Atualizacao) {
    return (atualizacao.fichas ?? []).flatMap((id) => {
      const ficha = this.fichas().get(id);
      if (!ficha) return [];
      const item = this.itensPorFicha().get(id);
      return [{
        id,
        titulo: ficha.titulo,
        params: { secao: item?.id ?? null, beneficio: null, ficha: item ? null : id },
      }];
    });
  }

  protected readonly item = computed(() => {
    const params = this.params();
    const fichaId = params.get('ficha');
    const ficha = fichaId && this.fichas().get(fichaId);
    if (ficha && this.atualizacoes().some((revisao) => revisao.fichas?.includes(ficha.id))) {
      const item = this.itensPorFicha().get(ficha.id);
      return item ?? { id: ficha.id, fichaId: ficha.id, rotulo: ficha.titulo };
    }
    // Links anteriores das fichas usam o parâmetro beneficio.
    const id = params.get('beneficio') ?? params.get('secao') ?? 'atualizacoes';
    if (this.termos().length) {
      const primeiro = (itens: ItemConsulta[]): ItemConsulta | undefined => {
        for (const item of itens) {
          if (this.correspondencias().has(item.id)) return item;
          const filho = primeiro(item.filhos ?? []);
          if (filho) return filho;
        }
        return undefined;
      };
      return localizarItem(this.arvoreFiltrada(), id) ?? primeiro(this.arvoreFiltrada());
    }
    return localizarItem(this.arvore(), id) ?? localizarItem(this.arvore(), 'atualizacoes') ?? this.arvore().at(0);
  });
  protected readonly caminhoAtivo = computed(() => {
    const id = this.item()?.id;
    return new Set(id ? caminhoDoItem(this.arvoreFiltrada(), id) : []);
  });
  protected readonly pagina = computed(() =>
    this.catalogo()?.paginas?.find(({ id }) => id === this.item()?.fichaId),
  );
  protected readonly blocosDescricao = computed(() =>
    (this.pagina()?.descricao ?? '').split(/\r?\n[ \t]*\r?\n/).map((bloco) => {
      const [primeiraLinha, ...linhas] = bloco.split(/\r?\n/);
      if (primeiraLinha.startsWith('## ') && primeiraLinha.slice(3).trim()) {
        return { titulo: primeiraLinha.slice(3).trim(), texto: linhas.join('\n') };
      }
      return { texto: bloco };
    }),
  );
  protected readonly beneficio = computed(() =>
    this.catalogo()?.beneficios.find(({ id }) => id === this.item()?.fichaId),
  );
  protected readonly atualizacoes = computed(() => {
    const hoje = formatDate(new Date(), 'yyyy-MM-dd', 'en-US', '-0300');
    const limite = new Date(hoje);
    limite.setUTCDate(limite.getUTCDate() - 29);
    const inicio = limite.toISOString().slice(0, 10);
    return this.catalogo()?.atualizacoes?.filter(({ publicadaEm }) =>
      publicadaEm >= inicio && publicadaEm <= hoje,
    ) ?? [];
  });

  protected readonly salarioMinimo = computed(() => {
    const hoje = formatDate(new Date(), 'yyyy-MM-dd', 'en-US', '-0300');
    return this.catalogo()?.salariosMinimos
      .filter(({ inicio, fim }) => inicio <= hoje && (!fim || hoje <= fim))
      .sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
  });

  protected readonly fontesFicha = computed(() =>
    this.beneficio()?.fontes ?? this.pagina()?.fontes ?? [],
  );

  private readonly padraoDestaque = computed(() => {
    const termos = this.termos();
    return padraoTexto([
      ...termos,
      ...termos.flatMap((termo) => this.aliases().get(this.destinos().get(termo) ?? '') ?? []),
    ]);
  });

  protected destacar(texto: string) {
    const padrao = this.padraoDestaque();
    if (!padrao) return [{ texto, marcado: false }];
    const { normalizado, indices } = textoMapeado(texto);
    const partes = [];
    let cursor = 0;
    for (const m of normalizado.matchAll(new RegExp(padrao, 'gu'))) {
      const inicio = indices[m.index];
      const fim = indices[m.index + m[0].length];
      if (fim <= cursor) continue;
      if (inicio > cursor) partes.push({ texto: texto.slice(cursor, inicio), marcado: false });
      partes.push({ texto: texto.slice(Math.max(inicio, cursor), fim), marcado: true });
      cursor = fim;
    }
    if (cursor < texto.length) partes.push({ texto: texto.slice(cursor), marcado: false });
    return partes;
  }

  protected trechos(texto: string): Trecho[] {
    const padrao = this.padraoVinculo();
    const { normalizado, indices } = textoMapeado(texto);
    const partes: Trecho[] = [];
    let cursor = 0;
    const notas = '\\[\\^([a-z0-9_-]+)\\]';
    for (const m of normalizado.matchAll(new RegExp(padrao ? `${notas}|${padrao}` : notas, 'gu'))) {
      const inicio = indices[m.index];
      const fim = indices[m.index + m[0].length];
      if (inicio > cursor) partes.push({ texto: texto.slice(cursor, inicio) });
      const destino = this.destinos().get(m[0].replace(/\s+/g, ' '));
      const nota = m[1] ? this.fontesFicha().findIndex((fonte) => fonte.id?.toLowerCase() === m[1]) + 1 : 0;
      partes.push({
        texto: texto.slice(inicio, fim),
        destino: destino === this.item()?.id ? undefined : destino,
        nota: nota || undefined,
      });
      cursor = fim;
    }
    if (cursor < texto.length) partes.push({ texto: texto.slice(cursor) });
    return partes;
  }

  protected seguirVinculo(evento: MouseEvent, destino: string) {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    if (!localizarItem(this.arvoreFiltrada(), destino)) this.busca.set('');
    if (this.telaEstreita?.matches) this.menuAberto.set(false);
  }

  protected readonly notaAberta = signal<{ numero: number; item?: string; origem: HTMLElement } | null>(null);

  protected irParaNota(evento: Event, numero: number) {
    evento.preventDefault();
    const nota = this.document.getElementById(`nota-${numero}`);
    const origem = evento.currentTarget as HTMLElement;
    if (!nota) return;
    this.notaAberta.set({ numero, item: this.item()?.id, origem });
    nota.focus();
    nota.scrollIntoView({ block: 'nearest' });
  }

  protected voltarDaNota() {
    const nota = this.notaAberta();
    this.notaAberta.set(null);
    nota?.origem.focus();
    nota?.origem.scrollIntoView({ block: 'nearest' });
  }

  protected formatarMoeda(centavos: number) {
    return moeda.format(centavos / 100);
  }

  protected formatarCriterio(texto: string) {
    const salario = this.salarioMinimo();
    return texto.replace(/\s*\{\{sm:(\d+)(?:\/(\d+))?\}\}/g, (_, numerador, denominador = '1') =>
      salario
        ? ` (${this.formatarMoeda(Math.round(salario.centavos * Number(numerador) / Number(denominador)))})`
        : '',
    );
  }
}
