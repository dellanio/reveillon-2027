# Réveillon 2027 · Recife
Cartão de Dellanio e Família com fogos interativos sobre o Marco Zero do Recife.

[Abrir o cartão no GitHub Pages](https://dellanio.github.io/reveillon-2027/)

[Baixe o cartão completo](https://raw.githubusercontent.com/dellanio/reveillon-2027/main/index.html) e abra o arquivo salvo no navegador.

## Uso
Abra index.html em navegador com WebGL 2 e Web Audio. Nenhum servidor é necessário para o arquivo compilado. Alguns aplicativos só permitem visualizar o código. Nesses casos, baixe o arquivo e abra no navegador. O arquivo já está pronto para hospedagem estática.

- Assistir agora inicia a contagem de três segundos.
- Esperar a virada usa o relógio do aparelho e a meia-noite de 1º de janeiro de 2027 no Recife (03h UTC). Antes do evento, deixe a aba ativa, com a hora automática do sistema habilitada. O navegador pode recusar a solicitação de manter a tela acesa. A opção desaparece após a virada.
- O som é liberado ao tocar no botão de início. O ícone de alto-falante liga e desliga o áudio.
- O espetáculo dura cerca de 26 segundos. Desde a abertura, deslize a barra no rodapé para escolher entre nove formatos de fogos e o modo Surpresa. Selecionar um formato dispara uma amostra. Toque ou arraste no céu para lançar outros. A tecla de espaço também lança um fogo quando o foco está fora dos botões.
- No celular, arraste um dedo para lançar uma sequência. Arraste dois dedos para olhar ao redor e faça pinça para aproximar ou afastar. Os disparos continuam durante a navegação.
- No computador, use o botão direito para girar e a roda para o zoom. As setas e as teclas + e − também funcionam.
- Geral, Praça, Torre, Mar e Céu são atalhos de câmera. Geral e a tecla 0 restauram a vista inicial. A seta para baixo recolhe os controles.
- O botão com seta circular repete a apresentação. A casa retorna ao início.

## Desenvolvimento
Use Node 24. Na pasta do projeto execute npm ci, npm test e npm run build. O build gera `index.html` e uma cópia idêntica em `docs/index.html`. Para atualizar o GitHub Pages, envie a pasta `docs` gerada junto com as alterações na branch `main`.
O template contém os controles e o CSS. src/app.js define as entradas, o roteiro e a programação do show. Altere os dois textos em src/letters.js e recompile. O relógio está em src/sim/sim.ts. O botão de esperar a virada usa um instante fixo, não uma consulta a servidor.

## Renderização e créditos
- Base adaptada do projeto dellanio/fantastic-game-starter em 6d2ecb0. Foram aproveitados a separação da simulação, o gerador com semente e a estrutura de câmera e renderização. A simulação usa intervalos de 1/60 s calculados a partir da hora absoluta para evitar acumular atraso. Não inclui o restante do modelo de jogo.
- Three.js r188, WebGL 2 e GLSL para compatibilidade com os efeitos do Wobble FX. A vista inicial usa a imagem aprovada como textura do cais, da praça e das fachadas. A torre, o quebra-mar e a orla foram recriados com geometria em 3D. As vistas fora do enquadramento original são interpretações artísticas. A água reflete a cena com uma câmera espelhada. A navegação permite girar 360 graus, inclinar a vista e ajustar a distância e o campo de visão. Letras desenhadas com fontes incorporadas e pontilhadas por partículas.
- Wobble FX de dxu, https://github.com/dxu/wobble-fx/tree/main/fireworks em e0d4f9c. Arquivos em src/fire e src/random.mjs, com lançamento adaptado à orla do Recife em show.mjs. Licença MIT incluída. As fórmulas de trajetória são aproximações visuais. O ruído lowbias32 é de Chris Wellons. Curva de coração conforme MathWorld.
- Efeito de explosão original gerado com Sound. Subidas, marcação da contagem e panorâmica estéreo com Web Audio. Sem música.
- Fontes Great Vibes, Cormorant Garamond e Manrope. As licenças das fontes, do Three.js e do Wobble FX ficam também no HTML gerado.
