# Réveillon 2027 · Recife
Cartão de Dellanio e Família com fogos interativos sobre o Marco Zero do Recife.

[Abrir o cartão no GitHub Pages](https://dellanio.github.io/reveillon-2027/)

[Baixe o cartão completo](https://raw.githubusercontent.com/dellanio/reveillon-2027/main/index.html) e abra o arquivo salvo no navegador.

## Uso
Abra index.html em navegador com WebGL 2 e Web Audio. Nenhum servidor é necessário para o arquivo compilado. Alguns aplicativos só permitem visualizar o código. Nesses casos, baixe o arquivo e abra no navegador. O arquivo já está pronto para hospedagem estática.

- Assistir agora inicia a contagem de três segundos.
- Esperar a virada usa o relógio do aparelho e a meia-noite de 1º de janeiro de 2027 no Recife (03h UTC). Antes do evento, deixe a aba ativa, com a hora automática do sistema habilitada. O navegador pode recusar a solicitação de manter a tela acesa. A opção desaparece após a virada.
- O som é liberado ao tocar no botão de início. O ícone de alto-falante liga e desliga o áudio.
- O espetáculo dura cerca de 26 segundos. Desde a abertura, deslize a barra no rodapé para escolher entre nove formatos de fogos e o modo Surpresa. Cada toque em um botão lança uma amostra. Em sequência, os disparos percorrem a esquerda, o centro e a direita em grupos de três, com ordem e altura aleatórias. A tecla de espaço também dispara quando o foco está fora dos botões. Para escolher o ponto de explosão, toque ou arraste no céu.
- No celular, arraste um dedo para lançar uma sequência. Arraste dois dedos para olhar ao redor e faça pinça para aproximar ou afastar. Os disparos continuam durante a navegação.
- No computador, use o botão direito para girar e a roda para o zoom. As setas e as teclas + e − também funcionam.
- Deslize a faixa de câmeras para escolher Geral, Praça, Galpões, Arrecifes, Artesanato, Torre, Mar ou Céu. Geral e a tecla 0 restauram a vista inicial. A seta para baixo recolhe os controles.
- O botão com seta circular repete a apresentação. A casa retorna ao início.

## A orla em 3D

- [Galpões](https://dellanio.github.io/reveillon-2027/?vista=galpoes) mostra os três armazéns de telha alaranjada, o casario, a ponte e as duas torres ao longe.
- [Arrecifes](https://dellanio.github.io/reveillon-2027/?vista=arrecifes) mostra o passeio da Torre de Cristal sobre a muralha, as esculturas, as rochas e a espuma do lado do mar.
- [Artesanato](https://dellanio.github.io/reveillon-2027/?vista=artesanato) mostra o galpão com cobertura clara, o anexo de vidro, o gramado, o edifício elevado e os armazéns seguintes.

Os volumes e as distâncias são interpretações das três referências fotográficas. A torre conserva o acabamento da arte inicial, sem os andaimes de manutenção. Os atalhos abrem a cena para exploração. Ao iniciar o espetáculo, a câmera volta à vista geral e aceita novos gestos imediatamente.

## Acabamento visual

| Técnica | Aplicação na cena |
| --- | --- |
| Ruído procedural | Variações de escala e cor nas superfícies e nas ondas. |
| Mapeamento de normais | Relevo das rochas, dos telhados e da água, calculado a partir de um mapa de altura. |
| Rugosidade | Textura com brilho variável por material e pela proximidade da linha d’água. |
| Oclusão ambiente | Amostragem da profundidade da imagem em quatro direções e escurecimento local de juntas. |
| Sombras suaves | Mapa direcional estático com filtro de nove amostras. Os fogos iluminam as superfícies separadamente. |
| Espalhamento subsuperficial | Aproximação por espessura e contraluz na coroa da torre. |
| Reflexão planar | Câmera espelhada da cena e dos fogos, com resolução reduzida e distorção pelas ondas. |
| Cáusticas | Padrão animado projetado sobre um fundo raso simulado na faixa de arrebentação. |
| Fresnel | Reflexos mais fortes em ângulos rasantes na água, no cristal e nos materiais molhados. |
| Névoa volumétrica | Sete amostras entre a câmera e a superfície visível, com dispersão da luz de até quatro explosões. |
| Brilho emissivo | Halos de várias escalas nas fontes intensas e nas faíscas. |
| ACES | Mapeamento de tons no passe final seguido de conversão para sRGB. |

O navegador usa alvos de renderização em meia precisão quando disponíveis e um caminho de 8 bits caso contrário. O cenário está em `src/port.js` e `src/harbour.js`. Os materiais, a água e os efeitos de imagem estão em `src/render/` e `src/scene.js`.

## Desenvolvimento
Use Node 24. Na pasta do projeto execute npm ci, npm test e npm run build. O build gera `index.html` e uma cópia idêntica em `docs/index.html`. Para atualizar o GitHub Pages, envie a pasta `docs` gerada junto com as alterações na branch `main`.
O template contém os controles e o CSS. src/app.js define as entradas, o roteiro e a programação do show. Altere os dois textos em src/letters.js e recompile. O relógio está em src/sim/sim.ts. O botão de esperar a virada usa um instante fixo, não uma consulta a servidor.

## Renderização e créditos
- Base adaptada do projeto dellanio/fantastic-game-starter em 6d2ecb0. Foram aproveitados a separação da simulação, o gerador com semente e a estrutura de câmera e renderização. A simulação usa intervalos de 1/60 s calculados a partir da hora absoluta para evitar acumular atraso. Não inclui o restante do modelo de jogo.
- Three.js r188, WebGL 2 e GLSL para compatibilidade com os efeitos do Wobble FX. A vista inicial usa a imagem aprovada como textura do cais, da praça e das fachadas. A torre, o quebra-mar e a orla foram recriados com geometria em 3D. As vistas fora do enquadramento original são interpretações artísticas. A água reflete a cena com uma câmera espelhada. A navegação permite girar 360 graus, inclinar a vista e ajustar a distância e o campo de visão. Letras desenhadas com fontes incorporadas e pontilhadas por partículas.
- Wobble FX de dxu, https://github.com/dxu/wobble-fx/tree/main/fireworks em e0d4f9c. Arquivos em src/fire e src/random.mjs, com lançamento adaptado à orla do Recife em show.mjs. Licença MIT incluída. As fórmulas de trajetória são aproximações visuais. O ruído lowbias32 é de Chris Wellons. Curva de coração conforme MathWorld.
- Efeito de explosão original gerado com Sound. Subidas, marcação da contagem e panorâmica estéreo com Web Audio. Sem música.
- Fontes Great Vibes, Cormorant Garamond e Manrope. As licenças das fontes, do Three.js e do Wobble FX ficam também no HTML gerado.
