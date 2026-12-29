// Quantas árvores a pessoa já perdeu. Fica só no navegador dela.
const KEY = 'ultima-arvore:perdidas';
let memory = 0; // usado quando o navegador não deixa guardar

export function lost() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(KEY))) || 0);
  } catch {
    return memory;
  }
}

function save(n) {
  memory = n;
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }
}

export const loseTree = () => save(lost() + 1);
export const forget = () => save(0);

// 0 (paisagem inteira) a 0.9 (quase nada em pé), depois de 10 árvores.
export const emptiness = (n) => (Math.min(n, 10) / 10) * 0.9;
