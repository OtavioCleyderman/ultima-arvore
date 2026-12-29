# Última Árvore

**[Jogar agora](https://otaviocleyderman.github.io/ultima-arvore/)**

Jogo de navegador: escolha uma árvore e um lugar, e assista a um dia comum.
Pessoas e bichos passam. De repente ela morre, e o jogador não pode fazer nada:
quem protege uma árvore somos nós.

## Rodar

```bash
npm install
npm run dev     # abre em http://localhost:5173
npm test        # sorteio do dia
npm run build   # gera o site em dist/
```

## Onde mexer

- `src/data.js`: árvores, locais, causas e mensagens finais.
- `src/story.js`: quem passa, quando e como a árvore morre.
- `src/actors.js`: bichos, pessoas, máquinas e cenário.
- `src/scene.js`: árvores, movimento e animações de morte (Three.js).
- `src/trees.js`: as três árvores, folhas caindo e poeira.
- `src/forest.js`: a floresta perdida, contada no navegador de quem joga.
- `src/share.js`: a imagem do resultado, para compartilhar ou salvar.
- `src/effects.js`: fogo, fumaça, lascas, lama e poeira das mortes.
- `src/environment.js`: céu, chão, vegetação e horizonte.
- `src/sound.js`: efeitos sonoros.
- `.claude/skills/`: guias de Three.js de terceiros (licenças MIT na pasta).

## Publicação

O site fica em https://otaviocleyderman.github.io/ultima-arvore/ e é publicado pelo arquivo
`.github/workflows/publicar.yml` a cada envio para a branch principal, desde que o
repositório seja público e o GitHub Pages use a fonte "GitHub Actions"
(Settings → Pages).
