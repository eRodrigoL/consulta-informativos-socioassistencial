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
