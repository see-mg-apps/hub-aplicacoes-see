# Implantação do catálogo gerenciável

## Arquitetura e limites

O GitHub Pages continua público. O React não autentica administradores, não recebe tokens e não chama endpoints de escrita. A opção “Área administrativa” abre o Web App administrativo Google em nova aba. Esse painel usa `google.script.run`, disponível dentro do HtmlService, com autorização em **todas** as funções no servidor.

São **dois projetos Apps Script separados**, compartilhando uma planilha privada:

1. **Leitura pública:** apenas `apps-script/public/Code.gs` e seu manifesto. Executa como implantador, escopo `spreadsheets.readonly`, acesso anônimo. Retorna somente aplicações e categorias ativas, com projeção explícita de campos. Nunca retorna administradores, histórico ou IDs da planilha. Não contém funções de escrita. Se a organização não permitir publicação anônima, não abra permissões do domínio para contornar a política.
2. **Administração:** arquivos de `apps-script/admin/`. Executa como **usuário que acessa**, restrito ao domínio. `Session.getActiveUser().getEmail()` deve fornecer a identidade real; identidade vazia falha de forma fechada. O e-mail precisa terminar exatamente em `@educacao.mg.gov.br` **e** constar como ativo em ADMINISTRADORES. A conta não é recebida do cliente. A interface só é entregue depois da autorização, e cada RPC a verifica novamente. Não há escrita por `doPost`.

Não copie o backend administrativo para o projeto público nem implante a administração como proprietário. Não use login visual, e-mail enviado pelo browser, tokens em query string, JSONP, `mode: no-cors`, proxies públicos ou cookies Google enviados pelo frontend externo.

### CORS e autenticação

Apps Script não oferece uma API geral para configurar cabeçalhos CORS e responder a preflight. O ContentService redireciona para `script.googleusercontent.com`; o GET público simples é feito sem credenciais ou cabeçalhos customizados. **É necessário testar esse GET a partir do domínio real do Pages, inclusive em janela anônima.** Redirecionamentos para login, políticas do Workspace ou falta de cabeçalhos CORS podem impedir a leitura. O frontend mostra erro e permite tentar novamente; nunca substitui silenciosamente uma falha remota pelo catálogo local.

Não foi validado um deployment Google real nesta entrega. Não se afirma que CORS ou identidade funcionarão antes dos testes de implantação. Se o GET anônimo for vedado ou falhar por CORS, a alternativa recomendada é um backend HTTPS controlado (por exemplo Cloud Run), com origem Pages explicitamente permitida e leitura via API Sheets com identidade de serviço. Isso exige uma integração posterior; o adaptador atual aceita apenas URLs Apps Script `/exec`. Para administração externa ao Apps Script, use backend com validação de tokens Google (assinatura, emissor, audiência, expiração), autorização individual e proteção CSRF apropriada, nunca validação exclusiva no React.

## 1. Criar a planilha privada

Crie uma planilha sob uma conta institucional responsável. **Não** publique a planilha na Web nem habilite edição por link. Não registre seu ID, e-mails reais ou conteúdo privado neste repositório.

O inicializador cria as três abas de negócio e uma aba técnica adicional necessária ao histórico:

| Aba             | Colunas (ordem obrigatória)                                                                  |
| --------------- | -------------------------------------------------------------------------------------------- |
| APLICACOES      | id, name, description, url, category, icon, environment, active, order, createdAt, updatedAt |
| CATEGORIAS      | name, active                                                                                 |
| ADMINISTRADORES | email, active                                                                                |
| HISTORICO       | operationId, at, actor, action, applicationId, phase, before, after                          |

`active` deve ser booleano real (TRUE/FALSE ou caixa de seleção), `order` inteiro positivo, datas ISO UTC. Ícones: school, boxes, bug, users. Ambientes: Produção, Homologação, Demonstração. IDs gerados no servidor por UUID; os quatro registros iniciais têm IDs estáveis. As categorias iniciais são “Suporte e Tecnologia” e “Gestão e Cadastros”. Categorias podem ser mantidas pelo responsável diretamente na aba; não há tela de gestão de categorias/administradores. Não inative uma categoria com registros ativos sem antes recategorizá-los: o serviço público omite esses registros.

## 2. Configurar o projeto administrativo

1. Crie um projeto Apps Script institucional separado. Copie `Code.gs`, `Seed.gs`, `Admin.html` e `appsscript.json` de `apps-script/admin/`.
2. Em Configurações do projeto → Propriedades do script, defina `SPREADSHEET_ID` com o ID privado da planilha. Não é variável `VITE_*`.
3. Execute `initialize_` no editor como responsável, autorize os escopos e confira as abas. A função tem sufixo `_`, não é chamável por `google.script.run`. Não há administrador padrão nem bootstrap HTTP.
4. A carga é idempotente por ID: executar novamente não duplica nem sobrescreve registros existentes ou suas edições. Um registro inicial excluído será recriado se o inicializador for executado outra vez. Não use inicialização como rotina de sincronização.
5. Adicione manualmente cada e-mail institucional autorizado em ADMINISTRADORES, com booleano TRUE. Não conceda acesso apenas por domínio.
6. Conceda edição na planilha **somente a esses responsáveis de confiança**. Como o app executa como usuário, as permissões da planilha também precisam permitir sua gravação. Não compartilhe o projeto Apps Script com todos os administradores; somente mantenedores precisam editar código/configuração.
7. Implante como Web App → **executar como usuário que acessa** → acesso somente à organização/domínio. Confira o manifesto e as opções efetivas na UI; políticas do Workspace podem restringir essas opções. Cada administrador faz login e consente com os escopos exigidos pelo Google; obtenha aprovação do administrador Workspace quando necessário.
8. Teste: anônimo negado, conta externa negada, institucional fora da lista negada, entrada inativa negada e administrador ativo autorizado. Se a identidade vier vazia, pare e revise a implantação; não substitua por `getEffectiveUser()` ou por e-mail informado no cliente.

### Modelo de confiança do Sheets

Administradores com edição na planilha são operadores de confiança: podem alterar dados diretamente, inclusive a lista de permissões e o histórico. Revogar um administrador requer **desativá-lo na lista e remover seu acesso à planilha**. O histórico registra operações do app, não alterações manuais; não é um log inviolável. Para separar operadores dos dados ou exigir auditoria imutável, use o backend controlado recomendado acima, com identidade de serviço, armazenamento de auditoria e usuários sem acesso direto à planilha. Não é seguro descrever esta solução como resistente a um editor malicioso da planilha.

### Concorrência e auditoria

`ScriptLock` serializa as gravações e a inicialização do projeto administrativo. Atualização, mudança de status e exclusão exigem `expectedUpdatedAt`, rejeitando versões antigas. Não mantenha múltiplos projetos administrativos escrevendo na mesma planilha: locks de projetos diferentes não se coordenam. Edições manuais também não são protegidas por esse lock.

Cada escrita registra PENDING antes e COMMITTED depois, com identificador da operação, ator, horário e valores anterior/posterior. O Sheets não tem transação atômica entre abas: interrupções podem deixar uma operação pendente ou uma gravação efetivada sem confirmação. O responsável deve reconciliar entradas PENDING sem COMMITTED comparando a aplicação com `before`/`after`. Não faça retry automático de cadastro; recarregue e confira antes. A UI não anuncia sucesso em caso de erro. Exclusões pedem confirmação e mantêm o registro anterior no histórico privado.

## 3. Configurar o leitor público

1. Crie **outro** projeto, copiando somente `apps-script/public/Code.gs` e seu `appsscript.json`.
2. Configure sua propriedade privada `SPREADSHEET_ID` apontando para a mesma planilha.
3. Use uma conta implantadora com acesso à planilha. O leitor usa a API REST Sheets com `spreadsheets.readonly` e `script.external_request` (para UrlFetchApp), nunca retorna seu token OAuth. Habilite a Google Sheets API no projeto Google Cloud associado quando necessário. Não usa `SpreadsheetApp.openById`, que exige escopo de edição. Implante executando como implantador, acesso anônimo, **apenas se permitido pelas políticas institucionais**.
4. Teste a URL `/exec` em janela anônima: deve retornar JSON com `applications` e `categories`, sem página de login ou dados administrativos. A indisponibilidade retorna objeto genérico de erro, sem detalhes privados. `doPost` não escreve.
5. Teste leitura a partir do Pages e examine o redirecionamento/CORS. Não mude permissões das quatro aplicações vinculadas: os links só navegam para elas, que continuam responsáveis por seu próprio login.

## 4. Configurar o GitHub Pages

Localmente, copie `.env.example` para `.env.local`. Defina:

- `VITE_CATALOG_URL`: URL HTTPS `/exec` do projeto público, sem parâmetros.
- `VITE_ADMIN_URL`: URL HTTPS `/exec` do projeto administrativo, sem parâmetros.

No GitHub, use Settings → Secrets and variables → Actions → **Variables** para os mesmos nomes. O workflow passa as duas variáveis ao build. São URLs de implantação públicas, **não credenciais**. Nunca coloque tokens, e-mails de administradores ou ID da planilha em variáveis VITE. Reexecute o build/deploy após configurar ou alterar as URLs; Vite as incorpora durante o build.

Sem `VITE_CATALOG_URL`, a aplicação mostra os quatro registros reais locais com aviso explícito de que a sincronização não foi configurada. Sem `VITE_ADMIN_URL`, não oferece gravações nem botão de login simulado. Com endpoint configurado, erros HTTP/CORS, JSON inválido ou dados inválidos produzem erro visível, sem fallback silencioso. Timeout de rede depende do navegador; o usuário pode tentar novamente.

## Aceite no ambiente institucional

- Validar leitura anônima do catálogo a partir do Pages e ausência de dados administrativos na resposta.
- Validar todas as identidades negativas e a revogação em cada RPC, não apenas o carregamento da tela.
- Criar, editar, ativar, desativar e excluir um registro de teste; conferir persistência e histórico na planilha.
- Abrir duas sessões, editar o mesmo registro e verificar rejeição do segundo salvamento desatualizado.
- Confirmar os quatro destinos em nova aba e suas permissões próprias, sem flexibilizar o acesso.
- Verificar Workspace, consentimento OAuth, disponibilidade dos deployments e cotas do Apps Script.

Os testes locais executam o código `.gs` em V8 via mocks dos serviços Google. Não substituem estes testes institucionais nem comprovam uma implantação, CORS ou consentimento reais.
