# Marcos Pintura em 3D

No Windows, clique duas vezes em [Abrir 3D.bat](Abrir%203D.bat). Ele usa Python 3 para abrir a sala no navegador padrão e mantém o servidor local na janela do terminal. Feche essa janela ao terminar. Com qualquer servidor HTTP estático do projeto, entre por [index.html](index.html) ou [modelo.html](modelo.html). O 3D usa WebGL 2.

## Pintura

Segure o botão, a tela ou a barra de espaço. Solte para parar e volte a segurar para continuar. A parede começa parcialmente pintada, como no vídeo de referência. O indicador mede a parte do trabalho que você controla, com oito passadas e o acabamento final. As amostras trocam a cor da tinta na parede, na lata e no rolo, mantendo a posição.

A câmera alterna entre Marcos e o contato do rolo com a parede. Ao escolher uma vista, você assume o controle da câmera. As teclas 1 a 4 selecionam as vistas, e R recomeça. A opção de movimento reduzido do sistema desliga os cortes automáticos.

| Tecla | Vista | Prévia local |
| --- | --- | --- |
| 1 | [Pintor](modelo.html?vista=pintor) | [Pintura](modelo/previas/pintor.webp) |
| 2 | [Rolo](modelo.html?vista=rolo) | [Detalhe](modelo/previas/rolo.webp) |
| 3 | [Maquete](modelo.html?vista=maquete) | [Sala e oficina](modelo/previas/maquete.webp) |
| 4 | [Oficina](modelo.html?vista=oficina) | [Bancada](modelo/previas/oficina.webp) |

Arraste para girar a maquete. Use a roda ou a pinça para aproximar. O botão de pintura continua funcionando nesta vista. Na oficina, use **Voltar à sala** para retomar. O ícone de rosto leva à [inspeção do personagem](modelo.html?vista=rosto). Use **Voltar à sala** para retornar com a mesma cor, câmera e avanço.

## Origem dos materiais

- O kit de geometria e a estrutura da estante metálica foram adaptados da Indústria Viva, em `src/three/kit.js` e `src/three/models/site.js`. A sala e a oficina foram construídas para este site.
- O mobiliário doméstico e a bancada usam as malhas e o atlas do acervo local da Oficina de Maquetes, em `obra-live/colecao/moveis-cc0.json`. Modelos da Poly Haven sob CC0. Os identificadores originais estão em [moveis.json](assets/3d/moveis.json). O piso usa a textura 06-madeira dessa oficina.
- Personagem adaptado de [Realistic Male Character, de adhamasalah](https://sketchfab.com/3d-models/realistic-male-character-c67725338c4d40fcafa5918009ccbc37), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com esqueleto, animação, boné e rosto de Marcos. A [máscara e o processo de geração](modelo/rosto-marcos/LEIA-ME.md) ficam em pasta própria.
- A versão interativa está nos módulos de `js/pintor/`. Os arquivos originais do Blender permanecem como base. A maquete mobiliada e os controles são montados em tempo de execução.

## Verificação local

Rode `node tools/verificar.mjs` com Node 24. Para inspecionar os shaders e a geometria fora do navegador, use `node tools/previa.mjs maquete,65,1280,780 rosto,36,768,768`. Esse comando usa Python com ModernGL e Pillow e mostra o caminho da pasta de saída. A iluminação ambiente das prévias é aproximada.
