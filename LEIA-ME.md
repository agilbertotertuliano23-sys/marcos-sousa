# Marcos Pintura em 3D

No Windows, clique duas vezes em [Abrir 3D.bat](Abrir%203D.bat). Ele usa Python 3 para abrir a sala no navegador padrão e mantém o servidor local na janela do terminal. Feche essa janela ao terminar. Com qualquer servidor HTTP estático do projeto, entre por [index.html](index.html) ou [modelo.html](modelo.html). O 3D usa WebGL 2.

## Abertura no celular

A página inicial exibe a foto, seguida de um vídeo de seis segundos a 30 quadros por segundo. Ao tocar em **Toque para girar**, o 3D assume na mesma pose. Em economia de dados ou com a preferência de movimento reduzido, use o botão de reprodução para iniciar a animação.

O celular usa o modelo de 67 mil faces na abertura e na sala. A inspeção do personagem conserva o modelo completo. Para entrar na sala em uma tela pequena, abra o menu e escolha **Pintar em 3D**.

## Pintura

Segure o botão, a tela ou a barra de espaço. Solte para parar e volte a segurar para continuar. A parede começa parcialmente pintada, como no vídeo de referência. O indicador mede a parte do trabalho que você controla, com seis faixas e o acabamento final. As amostras trocam a cor da tinta na parede, na lata e no rolo, mantendo a posição.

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
- O Marcos é um modelo próprio, feito em `modelo/marcos-clone`. O rosto parte da base [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit), [MIT](assets/3d/LICENCA-ICT-FaceKit.txt). O modelo do site fica em `assets/3d/marcos2.glb` e a versão para celular em `assets/3d/leve-v6/`. A trajetória da segunda demão está em `assets/3d/demao-v6.bin`.
- A versão interativa está nos módulos de `js/pintor/`. Os arquivos originais do Blender permanecem como base. A maquete mobiliada e os controles são montados em tempo de execução.

## Verificação local

Rode `node tools/verificar.mjs` com Node 24. Para inspecionar os shaders e a geometria fora do navegador, use `node tools/previa.mjs maquete,65,1280,780 rosto,36,768,768`. Esse comando usa Python com ModernGL e Pillow e mostra o caminho da pasta de saída. A iluminação ambiente das prévias é aproximada.
