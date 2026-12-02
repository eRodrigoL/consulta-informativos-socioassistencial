export interface ItemConsulta {
  id: string;
  rotulo: string;
  fichaId?: string;
  filhos?: ItemConsulta[];
}

export function localizarItem(itens: ItemConsulta[], id: string): ItemConsulta | undefined {
  for (const item of itens) {
    if (item.id === id) return item;
    const filho = item.filhos && localizarItem(item.filhos, id);
    if (filho) return filho;
  }
  return undefined;
}

export function caminhoDoItem(itens: ItemConsulta[], id: string): string[] {
  for (const item of itens) {
    if (item.id === id) return [id];
    const caminho = item.filhos && caminhoDoItem(item.filhos, id);
    if (caminho?.length) return [item.id, ...caminho];
  }
  return [];
}
