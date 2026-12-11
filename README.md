# Hub de Aplicações — 0.3.0

Portal da Subsecretaria de Administração | SEE-MG, com React, TypeScript, Vite e CSS responsivo. Mantém busca, filtros, acessibilidade e identidade visual, com quatro aplicações reais: Painel de Bugs, Painel de Itens, Solicitações de Melhoria do SGD e Criação de Contas. Os destinos abrem em nova aba com `noopener noreferrer` e mantêm suas próprias permissões.

## Desenvolvimento

Node.js 22.12 ou superior (referência: `.nvmrc`).

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
npm run format:check
```

O caminho do portal é `/hub-aplicacoes-see/`. `npm run build` verifica TypeScript e gera `dist/`.

## Catálogo e administração

Por padrão, o catálogo exibe os quatro registros reais locais, com aviso de sincronização não configurada. Não há gravações demonstrativas. Para consultar Google Sheets, configure o leitor público Apps Script; para administrar, configure o Web App Google separado, com login institucional e lista individual de administradores, usando `.env.example`.

**[Guia completo de Google Sheets, Apps Script, autenticação e implantação](docs/google-apps-script.md)** — inclui inicialização idempotente, schemas, permissões, concorrência, auditoria, CORS, limites de confiança e alternativa com backend controlado.

Não existe autenticação administrativa no React. O painel real é hospedado pelo Apps Script e usa `google.script.run`; toda autorização é feita no backend. Não insira credenciais, IDs privados ou informações institucionais sensíveis no código ou em `VITE_*`. Não foi realizada implantação Google nesta entrega: planilha, propriedades privadas, contas autorizadas, deployments e validação institucional permanecem requisitos externos.

## Estrutura

- `src/data/`: catálogo real inicial.
- `src/services/`: carregamento remoto, validação e busca.
- `src/components/`: cards e acesso à administração Google.
- `apps-script/admin/`: backend, interface administrativa e carga inicial.
- `apps-script/public/`: projeto separado de leitura anônima, sem funções de escrita.
- `tests/backend.test.ts`: execução do código Apps Script com serviços Google simulados.
- `src/App.test.tsx`: navegação, dados reais, estados de configuração/erro e integração de leitura.

## GitHub Pages

Configure Settings → Pages → Source como **GitHub Actions**. O workflow valida PRs e publica `dist/` após merge em `main`; não publica branches de PR. Para integração remota, cadastre as variáveis de Actions `VITE_CATALOG_URL` e `VITE_ADMIN_URL` e gere novo build. Sem elas, continua disponível o catálogo real inicial local. Não são necessários segredos para publicar no Pages; o workflow usa permissões temporárias nativas do GitHub.

A execução local não comprova execução do workflow, publicação, consentimento Google ou CORS na origem de produção. O guia apresenta os testes de aceite externos necessários.
