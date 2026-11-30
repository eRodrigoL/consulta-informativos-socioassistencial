export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function padraoTexto(termos: string[], palavraInteira = false) {
  const alternativas = [...new Set(termos.filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((termo) => termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
  if (!alternativas.length) return undefined;
  const grupo = alternativas.join('|');
  return palavraInteira
    ? `(?<![\\p{L}\\p{N}])(?:${grupo})(?![\\p{L}\\p{N}])`
    : `(?:${grupo})`;
}

export function textoMapeado(texto: string) {
  const indices: number[] = [];
  let normalizado = '';
  let posicao = 0;
  for (const caractere of texto) {
    const parte = normalizar(caractere);
    for (let i = 0; i < parte.length; i++) indices.push(posicao);
    normalizado += parte;
    posicao += caractere.length;
  }
  indices.push(posicao);
  return { normalizado, indices };
}
