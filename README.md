# Consulta de Informativos Socioassistenciais

Aplicação web em planejamento para profissionais do Sistema Único de Assistência Social (SUAS), com foco no atendimento nos Centros de Referência de Assistência Social (CRAS). O projeto tem como referência inicial o CRAS Parque das Américas, em Mauá (SP). O recorte inicial abrange o Serviço de Proteção e Atendimento Integral à Família (PAIF) e o Serviço de Convivência e Fortalecimento de Vínculos (SCFV).

## Consulta

A página será gratuita e aberta, sem cadastro ou login. A navegação será feita por uma árvore de assuntos e por busca textual. Cada ficha terá um link direto, uma resposta curta, a abrangência da orientação, a referência específica ao documento oficial e a data da última verificação.

A seção **Atualizações** reunirá mudanças relevantes em benefícios, critérios, documentação e fluxos. Cada registro indicará o que mudou, a abrangência, a data de início dos efeitos quando conhecida e a fonte oficial. Quando houver uma ficha relacionada, a atualização apontará para ela.

## Edição e publicação

A interface está prevista em Angular e Angular Material. O Airtable é a base editorial prevista para fichas, fontes, fundamentações e revisões. Cada fundamentação vincula uma ficha ao trecho que sustenta a informação, como um artigo, uma seção ou uma página.

Ferramentas de IA podem apoiar a identificação de mudanças em fontes oficiais. A publicação depende da conferência das fontes oficiais e de revisão humana. Orientações locais exigem documentação oficial aplicável à unidade. O histórico de revisões registra o conteúdo aprovado e suas referências.

A página estática será gerada a partir de uma exportação dos campos aprovados para publicação. O fluxo inicial será manual e não exigirá planos pagos. Credenciais, rascunhos e dados pessoais de pessoas atendidas ficam fora dos dados publicados. A base editorial também não armazena dados de atendimento.

## Estado do projeto

O projeto está em planejamento. O próximo marco é validar o modelo editorial com fichas de PAIF e SCFV antes de implementar a interface.

## Contribuição

Consulte as [convenções Git para branches e commits](https://github.com/eRodrigoL/docs/blob/main/conven%C3%A7%C3%B5es-git--branches-e-commits.md).

## Desenvolvimento local

Use Node.js 24. Instale as dependências com `npm ci` e inicie o servidor com `npm start`.

## Publicação estática

Execute `npm run build` para gerar a página. O diretório de publicação é `dist/consulta-cras/browser`. No Cloudflare Pages, configure esse diretório como saída e use `npm run build` como comando de compilação.

### Catálogo de benefícios

A compilação exporta o catálogo quando `AIRTABLE_BASE_ID` e `AIRTABLE_TOKEN` estão configurados no ambiente de build. Use um token com leitura de registros e acesso restrito à base editorial. O navegador recebe apenas o arquivo estático `beneficios.json`. Em desenvolvimento, `npm run exportar:beneficios` permite gerar esse arquivo antes de iniciar o servidor. Sem credenciais, o projeto usa o catálogo disponível no diretório `public`, que começa vazio.

Em produção, o catálogo inclui fichas com situação **Aprovada** e referências específicas. Nas implantações de prévia do Cloudflare Pages, o catálogo inclui também fichas e parâmetros em **Rascunho** ou **Em revisão**. A interface identifica esse ambiente como **Prévia editorial**. Quem tem acesso à URL da prévia pode consultar seu catálogo. Configure `AIRTABLE_BASE_ID` e `AIRTABLE_TOKEN` separadamente nos ambientes necessários. O parâmetro **Salário mínimo nacional** usa valor em centavos, datas de vigência e fonte oficial. Marque-o como **Aprovado** após revisão. Use `{{sm:1/4}}` depois da expressão normativa para apresentar o equivalente em reais. Outros exemplos incluem `{{sm:1/2}}` e `{{sm:2}}`. Uma nova build é necessária após aprovar registros novos no Airtable.

Nas fichas, o campo **Quem tem direito** descreve o público. **Critérios para obter** registra as condições de acesso, e **Critérios para manter** registra condicionalidades, atualização cadastral ou duração da concessão. Em **Como solicitar**, escreva uma etapa por linha para exibir o fluxo em ordem. Identifique o órgão responsável em cada etapa, conforme as fontes da ficha.

As páginas gerais usam fichas do tema **Consulta**. Para criar uma seção na descrição, comece um novo parágrafo com `## Título da seção` na primeira linha e escreva o texto nas linhas seguintes. O campo **Descrição** e as fundamentações alimentam as páginas gerais e as fichas de benefícios. A seção **Atualizações** lista as revisões publicadas nos últimos 30 dias, incluindo o dia atual no horário de São Paulo. Em **Revisões**, use o título para informar o que mudou, entrou ou saiu, preencha o resumo, a data de publicação e as fundamentações, vincule as **Fichas relacionadas** e marque **Exibir em Atualizações**. Para registrar a retirada de um item e preservar o link durante esse período, arquive o item na tabela **Navegação** e mantenha sua ficha aprovada vinculada à revisão.

Para conferir conteúdo em revisão na máquina de desenvolvimento, rode `npm run exportar:beneficios -- --rascunhos`, inicie a aplicação com `npm start` e abra `http://localhost:4200/#/explorar?previa=1`. A exportação de prévia é gravada em `.preview`, que só entra na configuração de desenvolvimento. A compilação a partir da branch de produção `main` inclui apenas os registros liberados para publicação.

### Navegação

A tabela **Navegação** define a árvore de assuntos. Cada registro tem **Nome**, **Identificador** estável, **Ordem** para a sequência das faixas etárias do SCFV, **Situação**, **Item pai** e **Ficha** opcional. **Atualizações** vem primeiro na raiz. Os demais itens são ordenados alfabeticamente pelo **Nome** em cada nível. Os filhos diretos de SCFV seguem a ordem das faixas etárias. Deixe **Item pai** em branco para criar um item no primeiro nível. Para criar um subnível, vincule um único pai. Vincule uma única ficha para exibir seu conteúdo. Preserve o identificador ao renomear um item para manter seus links diretos.

Em produção, a árvore inclui itens **Publicada**. A prévia também inclui **Rascunho** e **Em revisão**. Arquivar um item oculta seus descendentes. A ficha vinculada segue o filtro editorial. Um item com ficha indisponível ainda pode servir como grupo se tiver descendentes visíveis. Os identificadores `atualizacoes` e `beneficios` habilitam, respectivamente, a lista de atualizações e a exibição do salário mínimo na página. Para publicar mudanças da base, gere uma nova implantação.

### Vínculos, notas e busca

A consulta associa os nomes e as siglas inequívocos aos assuntos disponíveis no catálogo. A busca ignora acentos e diferenças de maiúsculas e minúsculas, exige todos os termos separados por espaço e mantém os ancestrais dos resultados na árvore.

Para citar uma fonte no texto de uma ficha, escreva `[^identificador]` após o trecho e use como identificador o campo **ID** da fundamentação que vincula a ficha à fonte. A consulta atribui um número à nota na lista **Fontes oficiais**. O número leva à referência na própria página e o título da fonte abre o documento em outra aba.

Em **Fontes**, registre o título oficial e o endereço direto do documento quando ele abrir para leitura no navegador. Se o servidor iniciar um download automático, use a página oficial que hospeda o arquivo, para que a pessoa escolha se quer baixá-lo. Em **Fundamentações**, use **Referência específica** para indicar o artigo, a seção ou a página. Preencha **URL do trecho** quando houver um link oficial mais preciso, como uma âncora de artigo ou uma página de PDF. Quando o campo fica vazio, a consulta usa a URL da fonte.
