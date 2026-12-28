# AllForOne — Etapa 5

Esta etapa conclui a primeira versão funcional do AllForOne.

## Novidades

- Área de Filmes e séries com atalhos para serviços de assinatura, plataformas gratuitas, descoberta de disponibilidade e acervos.
- Lista pessoal com título, tipo (filme/série), onde assistir, status (Quero ver, Assistindo, Visto) e anotação.
- Alteração rápida de status, edição e exclusão com opção de desfazer.
- Busca na lista usando a busca da própria tela.
- Atalhos adicionais para X, Facebook, busca de imóveis (VivaReal, ZAP e OLX), Amazon Brasil e comunidades de jogos de tabuleiro.
- Perfil de jogos com Couple, Saboteur, Imagem & Ação e Perfil 8.
- Backup JSON atualizado para incluir a lista pessoal de filmes e séries.

## Comportamento de links

Clique normal abre o destino na mesma aba. `Ctrl` + clique (Windows/Linux) ou `Cmd` + clique (macOS) abre em nova aba. O clique com botão do meio segue o comportamento padrão do navegador. Os cartões de acesso rápido para ChatGPT, Gemini e Claude acompanham os endereços editados em Meus links.

Quando a paleta `Ctrl + K` não encontra um comando ou link interno para o termo digitado, oferece pesquisa no Google e na Amazon Brasil.

## Atualizar uma instalação anterior

1. Antes de substituir os arquivos, abra Meus links e exporte um backup JSON.
2. Substitua os arquivos da instalação pelos cinco arquivos deste pacote, mantendo-os juntos na mesma pasta.
3. Abra a página e confira Meus links. A atualização adiciona os novos atalhos padrão uma única vez, sem apagar links personalizados.
4. Se for importar um backup antigo (Etapas 2 a 4), links e dados existentes de produtividade continuam compatíveis. Como backups antigos não têm a lista `media`, a lista de filmes e séries atual é preservada.

## Testes recomendados

1. Clique normalmente em um link e confirme que ele substitui a aba atual.
2. Use `Ctrl` + clique (ou `Cmd` + clique no macOS) em um link e confirme que abre outra aba.
3. Teste a mesma regra nos links fixados, nas áreas Fé/Games/IAs, nos serviços de streaming e nos atalhos rápidos das IAs.
4. Abra `Ctrl + K`, digite um termo inexistente e teste as opções Google e Amazon.
5. Crie um filme e uma série; altere os status, edite e exclua um item, usando Desfazer.
6. Exporte um backup e confirme que o JSON contém `media` além dos links e dados de produtividade.
7. Importe um backup da Etapa 4 e confirme que a lista pessoal de filmes e séries atual é preservada.
8. Teste os atalhos para X, Facebook, imóveis, Amazon e jogos de tabuleiro em Meus links.

## Verificações realizadas

- Sintaxe dos três arquivos JavaScript verificada com Node.js.
- Folha de estilos analisada com PostCSS.
- Estrutura HTML conferida: IDs sem duplicidade e arquivos JavaScript referenciados presentes.
- Conferência estática dos links: não há `target="_blank"` nem `window.open()` forçando nova aba.
- A execução visual automatizada não foi concluída neste ambiente; faça a conferência final no navegador seguindo os testes acima.

## Observações

- A disponibilidade atual dos títulos em streamings deve ser conferida no JustWatch ou no serviço correspondente. O campo “Onde assistir” é manual; não há consulta automática de catálogos.
- A confirmação visual foi preparada para verificação no navegador final. A análise estática dos arquivos e os testes de integridade do pacote devem ser executados junto à entrega.
