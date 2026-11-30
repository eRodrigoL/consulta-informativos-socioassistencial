export function exportarNavegacao(registros, fichas, podeExportar) {
  const itens = new Map();
  const identificadores = new Set();

  for (const { id, fields } of registros) {
    if (!podeExportar(fields.Situação, 'Publicada')) continue;
    const identificador = fields.Identificador?.trim();
    const rotulo = fields.Nome?.trim();
    const ordem = fields.Ordem ?? 0;
    const pais = fields['Item pai'] ?? [];
    const vinculos = fields.Ficha ?? [];
    if (!identificador || !rotulo || identificadores.has(identificador) ||
        !Number.isSafeInteger(ordem) || pais.length > 1 || vinculos.length > 1) {
      throw new Error(`Item de navegação inválido ou duplicado: ${identificador || id}.`);
    }
    identificadores.add(identificador);
    itens.set(id, {
      no: { id: identificador, rotulo },
      ordem,
      pai: pais[0],
      ficha: vinculos[0],
    });
  }

  const raizes = [];
  const emVisita = new Set();
  const visibilidade = new Map();

  function visivel(id) {
    if (emVisita.has(id)) throw new Error(`Ciclo na navegação: ${itens.get(id).no.id}.`);
    if (visibilidade.has(id)) return visibilidade.get(id);
    const { pai } = itens.get(id);
    emVisita.add(id);
    const paiVisivel = !pai || (itens.has(pai) && visivel(pai));
    emVisita.delete(id);
    visibilidade.set(id, paiVisivel);
    return paiVisivel;
  }

  const ordenados = [...itens].sort(([, a], [, b]) =>
    a.ordem - b.ordem || a.no.rotulo.localeCompare(b.no.rotulo, 'pt-BR') ||
    a.no.id.localeCompare(b.no.id),
  );
  for (const [id, { no, pai, ficha }] of ordenados) {
    if (!visivel(id)) continue;
    if (fichas.has(ficha)) no.fichaId = fichas.get(ficha);
    if (pai) (itens.get(pai).no.filhos ??= []).push(no);
    else raizes.push(no);
  }
  const fichasOcultas = new Set(
    [...itens.values()].filter(({ ficha }) => ficha && !fichas.has(ficha)).map(({ no }) => no),
  );

  function filtrar(ramos, pai) {
    const visiveis = ramos.filter((no) => {
      if (no.filhos) {
        no.filhos = filtrar(no.filhos, no.id);
        if (!no.filhos.length) delete no.filhos;
      }
      return no.filhos || !fichasOcultas.has(no);
    });
    let atualizacoes;
    if (!pai) {
      const indice = visiveis.findIndex((no) => no.id === 'atualizacoes');
      if (indice >= 0) atualizacoes = visiveis.splice(indice, 1)[0];
    }
    if (pai !== 'SCFV') {
      visiveis.sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR') || a.id.localeCompare(b.id));
    }
    if (atualizacoes) visiveis.unshift(atualizacoes);
    return visiveis;
  }

  return filtrar(raizes);
}
