# Última Árvore

Jogo de navegador: escolha uma árvore e um lugar, e sobreviva o máximo que conseguir.
No fim, alguém sempre derruba. A mensagem fica.

## Rodar

```bash
npm install
npm run dev     # abre em http://localhost:5173
npm test        # regras do jogo
npm run build   # gera o site em dist/
```

## Onde mexer

- `src/data.js`: árvores, locais, ameaças e mensagens finais.
- `src/game.js`: regras.
- `src/scene.js`: desenho 3D (Three.js).
