# Atlas Melódico 🎸

Pratique 1.001 padrões melódicos de guitarra em um catálogo interativo, com áudio sintetizado, contorno de altura e digitação sugerida.

**[Abrir no GitHub Pages](https://leoportogtr86.github.io/atlas-melodico/)**

```sh
npm ci
npm run dev
npm test
npm run build
```

O catálogo combina motivos didáticos e estratégias de direção, articulação rítmica e resolução. Não é uma coletânea de transcrições. Cada entrada é identificada por uma sequência única de alturas relativas à tônica; trocar de tom no player não aumenta a contagem. As digitações são sugestões em afinação padrão (E A D G B E), não a única posição possível.

- `src/catalog.js`: dados de escalas, famílias e geração determinística.
- `src/music.js`: transposição, mapeamento no braço e planejamento temporal.
- `src/audio.js`: áudio local agendado pelo relógio da Web Audio API.
- `src/diagrams.js`: SVG e animação Motion, com opção nativa de movimento reduzido.
- `docs/`: build estático usado no Pages (main, /docs).

Sem conta, microfone, fontes externas ou telemetria. Favoritos ficam no navegador. O [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) orientou o uso de recursos nativos e o suporte a movimento reduzido; não é dependência. Vite compila os módulos e Motion anima a leitura dos diagramas.
