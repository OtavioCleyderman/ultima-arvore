// Monta a imagem do resultado e entrega a quem jogou: compartilhar ou salvar.
const W = 1080;
const H = 1350;
const FONT = 'system-ui, sans-serif';

// Quebra o texto em linhas que cabem na largura.
function wrap(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(next).width > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

export function buildCard({ title, subtitle, years, fact, source }) {
  const card = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#0d1710';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  // Escreve um parágrafo, quebrando as linhas, e devolve onde o próximo começa.
  const write = (text, y, size, color, weight = 400) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    const lines = wrap(ctx, text, 920);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, y + i * size * 1.35));
    return y + lines.length * size * 1.35;
  };
  write('ÚLTIMA ÁRVORE', 120, 40, '#f4f1e8', 800);
  let y = write(title, 320, 84, '#ff5a3c', 800);
  y = write(`${subtitle} · ${years} anos`, y, 32, '#c9d3c4');
  y = write('Ela não gritou. Não correu. Não pôde se defender.', y + 70, 46, '#f4f1e8', 700);
  y = write(fact, y + 70, 36, '#f4f1e8');
  write(`Fonte: ${source}`, y + 14, 26, '#9fd0ff');
  write('Plante. Cuide. Proteja.', 1260, 52, '#ffd21f', 800);
  return card;
}

// Devolve uma frase curta sobre o que aconteceu, ou '' se a pessoa desistiu.
export async function shareCard(card, text) {
  const blob = await new Promise((done) => card.toBlob(done, 'image/png'));
  const filename = 'ultima-arvore.png';
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      // No site, o convite leva o link do jogo junto.
      const link = window.claude ? '' : `\n${location.origin}${location.pathname}`;
      await navigator.share({ files: [file], text: text + link });
      return 'Compartilhado.';
    } catch (error) {
      if (error.name === 'AbortError') return '';
      // Sem permissão para compartilhar aqui: tenta salvar.
    }
  }
  try {
    if (window.claude?.use) {
      const downloads = await window.claude.use('downloads');
      if (!downloads) return 'Não deu para salvar aqui. Tire um print desta tela.';
      await downloads.save({ filename, data: blob });
    } else {
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: url, download: filename }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return 'Imagem salva. Agora é só enviar.';
  } catch {
    return 'A imagem não foi salva.';
  }
}
