# daniel_trivia

Jogo de trivia da memória estilo "Genius/Simon" — **Edição Copa**.

Memorize a sequência de craques que acende no tabuleiro e responda corretamente para avançar de nível. A cada acerto toca uma narração diferente do Galvão Bueno.

## Como funciona

- **10 níveis** de dificuldade crescente.
- **Elenco de 10 craques**: Pelé, Messi, CR7, Neymar, Ronaldo, Ronaldinho, Zico, Romário, Mbappé e Garrincha.
- A cada nível, os jogadores do tabuleiro são **sorteados e embaralhados** (4 craques nos níveis 1-3, 6 nos 4-6, 8 nos 7-10).
- Cada nível acertado dispara um **som diferente do Galvão Bueno**; o nível 10 fecha com o som de vitória.
- Imagens dos jogadores servidas localmente (`public/players/`).

## Rodando localmente

```bash
npm install
npm run dev
```

Abra o endereço local exibido no terminal.

## Build de produção

```bash
npm run build
npm run preview
```

## Stack

React + TypeScript + Vite. Áudio sintético via Web Audio API; narrações do Galvão via MyInstants.
