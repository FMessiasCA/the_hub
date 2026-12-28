# AllForOne — Etapas 1 a 5

Hub pessoal estático construído com HTML, CSS e JavaScript puros. Não exige backend, instalação de pacotes ou etapa de build.

## Arquivos

- `index.html` — estrutura da aplicação, navegação, diálogos e formulários.
- `styles.css` — identidade visual, temas, responsividade e estados de interação.
- `app.js` — navegação, atalhos, links, categorias, biblioteca de IAs e backup.
- `stage4.js` — tarefas, leitura, Sábado, clima, calendário, nota rápida, timer e personalização dos widgets.
- `stage5.js` — lista de filmes e séries, serviços de streaming e backup da biblioteca de entretenimento.

## Como executar

1. Extraia o ZIP em uma pasta.
2. Abra `index.html` no Chrome, Edge ou Firefox. Para publicar, envie os cinco arquivos para um projeto estático na Vercel, mantendo-os na mesma pasta.
3. Permita o uso de armazenamento local no navegador. Os dados ficam associados ao perfil e ao navegador em que foram criados.
4. Para instalar como página inicial, consulte as instruções abaixo. A substituição da página de nova aba pode exigir uma extensão ou configuração específica do navegador.

## Etapas incluídas

### Etapa 1 — design e tela inicial

- Layout bento no desktop, barra lateral recolhível e navegação inferior no celular.
- Temas claro, escuro e automático, com preferência persistente.
- Relógio, data, saudação e central de dúvidas/atalhos.

### Etapa 2 — gerenciamento de links

- Links iniciais organizados por categoria.
- Criar, editar, excluir, fixar, buscar e reordenar links.
- Criar, renomear e excluir categorias.
- Importar/exportar backup JSON e restaurar links padrão.
- Validação de endereços HTTP/HTTPS.

### Etapa 3 — Fé, Games e IAs

- Abas próprias para Fé e Bíblia, Games e Inteligências artificiais.
- Biblioteca de IAs com etiquetas “Uso sempre”, “Testando” e “Descartada”, além de anotações editáveis.
- Pesquisa na paleta `Ctrl + K`: procura ações e links locais e oferece uma pesquisa no Google quando não encontra correspondência interna.

### Etapa 4 — tarefas e widgets

- Gerenciador de tarefas com criação, edição, conclusão, exclusão e opção de desfazer.
- Categorias, prioridades, datas e recorrência diária/semanal. Ao concluir uma tarefa recorrente, a próxima ocorrência é criada automaticamente.
- Filtros Hoje, Pendentes, Concluídas e Todas, além de filtro por categoria e pesquisa.
- Progresso das tarefas do dia no Início e indicadores de prazos no mini calendário.
- Leitura configurável pelo usuário, com referência e link opcional. A sequência aumenta quando a leitura do dia é marcada manualmente; o aplicativo não inventa lições ou referências.
- Contagem para o pôr do sol de sexta-feira e, durante o sábado, para o pôr do sol de sábado. A cidade é localizada automaticamente; o modo sábado automático é opcional.
- Clima por cidade, com temperatura e condições atuais, sensação térmica, umidade, máxima/mínima e probabilidade de chuva quando fornecidas pela API.
- Nota rápida com salvamento local, calendário mensal e timer de foco com sessões de 25, 50 ou 5 minutos.
- Widgets podem ser ativados, desativados e reordenados pela opção “Personalizar widgets”. É possível arrastar ou usar os botões de seta.


### Etapa 5 — Filmes, séries e preferências

- Área “Filmes e séries” com serviços agrupados em Assinaturas, Opções gratuitas, Onde encontrar e Acervos/domínio público.
- Lista pessoal para filmes e séries com título, tipo, onde assistir, notas e status “Quero ver”, “Assistindo” ou “Visto”.
- Alterar o status diretamente no cartão, editar e excluir com opção de desfazer.
- Atalhos adicionais em Meus links para X, Facebook, VivaReal, ZAP Imóveis, OLX Imóveis, Amazon Brasil, Ludopedia, BoardGameGeek e Board Game Arena.
- A seção Games também apresenta os jogos de tabuleiro mencionados: Couple, Saboteur, Imagem & Ação e Perfil 8.
- Os cartões rápidos de ChatGPT, Gemini e Claude acompanham o endereço editado em Meus links.

### Comportamento dos links

- O clique normal em links externos abre o destino na mesma aba.
- `Ctrl` + clique (Windows/Linux) ou `Cmd` + clique (macOS) abre em uma nova aba; o clique com botão do meio segue o comportamento normal do navegador.
- Isso vale também para os links de acesso rápido às IAs, serviços de filmes e séries, resultados da paleta e links fixados.
- Na paleta `Ctrl + K`, quando não houver ação ou link interno correspondente, é possível pesquisar o termo no Google ou na Amazon Brasil.

## Atalhos

| Tecla | Ação |
|---|---|
| `/` | Focar a busca da página |
| `Ctrl + K` | Abrir a paleta de comandos |
| `B` | Recolher/expandir a barra lateral |
| `?` | Abrir dúvidas e atalhos |
| `L` | Ir para Meus links |
| `F` | Abrir Fé e Bíblia |
| `G` | Abrir Games |
| `I` | Abrir biblioteca de IAs |
| `M` | Abrir Filmes e séries |
| `N` | Nova tarefa no Início ou em Tarefas; novo link em Meus links |
| `P` | Iniciar/pausar o timer de foco no Início |
| `T` | Alternar tema |
| `Esc` | Fechar painel, diálogo ou janela aberta |

Os atalhos gerais não são executados enquanto o foco está em campos de texto, caixas de seleção ou áreas editáveis. No celular, a navegação é feita pela barra inferior.

## Clima e pôr do sol

- O clima consulta o serviço público da Open-Meteo e sua API de geocodificação. É necessária conexão com a internet para atualizar as informações.
- A configuração inicial do clima usa Manaus, AM. Para outra cidade, abra o menu do widget Clima e altere a localização.
- O widget Sábado também inicia com Manaus, AM. Em “Configurar local”, informe uma cidade e escolha se deseja ativar o modo sábado automático. O município e o fuso horário são localizados pelo serviço de geocodificação.
- A aplicação guarda o último resultado obtido e o horário da atualização. Sem conexão, usa o último valor salvo; quando nunca houve consulta bem-sucedida, mostra que ainda não há dados, sem criar estimativas.
- O cálculo do sábado depende de coordenadas e fuso horário retornados pelo serviço. Confira se a cidade localizada é a desejada.

Referências técnicas: [documentação da API de previsão Open-Meteo](https://open-meteo.com/en/docs) e [API de geocodificação](https://open-meteo.com/en/docs/geocoding-api).

## Dados e backup

- Links, categorias e configurações da biblioteca ficam em `localStorage` na chave `afo.appData` (formato 2).
- Tarefas, anotações, leitura, local do clima, horários de pôr do sol, timer e ordem/visibilidade dos widgets ficam em `localStorage` na chave `afo.productivity.v1`.
- Tema e estado da barra lateral são armazenados separadamente.
- O backup JSON inclui links/categorias, dados de produtividade e a lista pessoal de filmes e séries. A lista de entretenimento usa a chave `afo.media.v1`. Recomenda-se exportar um backup periodicamente e antes de limpar os dados do navegador.
- Os dados não são sincronizados entre navegadores, dispositivos ou perfis diferentes.
- Backups anteriores das Etapas 2, 3 e 4 continuam aceitos. Quando um backup antigo não contém `media`, a lista de filmes e séries já existente neste navegador é preservada; blocos de produtividade e mídia só são substituídos quando estão presentes no arquivo. Categorias padrão adicionadas nesta versão são mescladas sem remover categorias personalizadas.

## Definir como página inicial

### Google Chrome

1. Abra **Configurações → Inicialização**.
2. Selecione **Abrir uma página específica ou um conjunto de páginas**.
3. Adicione a URL publicada do AllForOne (ou o endereço local do arquivo, se usar localmente).
4. Para mostrar a página ao abrir uma nova janela, deixe essa opção habilitada nas configurações de inicialização.

O Chrome não oferece, nativamente, um campo geral para substituir o conteúdo da nova aba. Para isso, pode ser necessária uma extensão compatível.

### Microsoft Edge

1. Abra **Configurações → Iniciar, página inicial e novas guias**.
2. Em **Quando o Edge iniciar**, escolha abrir estas páginas e adicione o endereço do AllForOne.
3. Na seção de botão Página inicial, também é possível configurar o mesmo endereço.

A personalização da nova aba pode exigir uma extensão do Edge.

### Mozilla Firefox

1. Abra **Configurações → Início**.
2. Em **Página inicial e novas janelas**, selecione **URLs personalizadas**.
3. Informe o endereço publicado do AllForOne.

A página inicial do Firefox e a nova aba são configurações separadas. Para alterar a nova aba pode ser necessária uma extensão compatível.

## Publicar na Vercel

1. Crie um projeto na Vercel e importe um repositório Git que contenha os arquivos do AllForOne, ou utilize a opção de deploy disponível na sua conta.
2. Selecione um projeto estático sem comando de build.
3. Deixe a pasta dos arquivos como diretório raiz e publique.
4. Abra o domínio gerado e teste as funções no navegador.

Não há função de servidor ou variável de ambiente obrigatória. O clima e a consulta do pôr do sol dependem de acesso do navegador aos serviços da Open-Meteo.

## Verificações da entrega

- Sintaxe dos arquivos JavaScript conferida com Node.js.
- CSS analisado com PostCSS.
- HTML conferido quanto a IDs duplicados e referências a scripts ausentes.
- Links externos não forçam nova aba; o navegador controla os modificadores de clique.
- A inspeção visual automatizada não foi concluída neste ambiente; faça a checagem final no navegador.

## Limitações conhecidas

- A leitura diária é configurada e marcada manualmente. Não existe sincronização automática de uma lição oficial nesta etapa.
- A lista de filmes e séries é pessoal e não consulta automaticamente os catálogos dos streamings; o campo “Onde assistir” é preenchido pelo usuário. O JustWatch está disponível como atalho para descobrir a disponibilidade.
- O aplicativo não sincroniza tarefas e notas entre dispositivos.
- A previsão depende da disponibilidade e da resposta da Open-Meteo; o último resultado salvo permanece visível quando a consulta falha.
- A página de nova aba pode exigir extensão, mesmo quando a página inicial já está configurada.
