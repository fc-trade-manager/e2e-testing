# FC Trade Manager — Testes E2E

[English](README.md) | **Português (BR)**

![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33?logo=playwright&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
[![qa](https://github.com/fc-trade-manager/environment/actions/workflows/qa.yml/badge.svg)](https://github.com/fc-trade-manager/environment/actions/workflows/qa.yml)

Testes **end-to-end** automatizados do [FC Trade Manager](https://github.com/fc-trade-manager/frontend), escritos com **Playwright** e TypeScript. Cobrem só os fluxos críticos pela interface; validações finas e casos de erro ficam nos [testes de API](https://github.com/fc-trade-manager/api-testing). Seguem a parte E2E do [plano de testes](https://github.com/fc-trade-manager/docs).

> **Projeto de fã não oficial.** Não é afiliado, endossado nem conectado à Electronic Arts. Todos os dados usados nos testes são fictícios.

---

## Sumário

- [O que é coberto](#o-que-é-coberto)
- [Decisões de projeto](#decisões-de-projeto)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Pré-requisitos](#pré-requisitos)
- [Rodando a suíte](#rodando-a-suíte)
- [Configuração](#configuração)
- [Problemas conhecidos encontrados pela suíte](#problemas-conhecidos-encontrados-pela-suíte)
- [Limitações conhecidas](#limitações-conhecidas)
- [Integração Contínua](#integração-contínua)
- [Repositórios relacionados](#repositórios-relacionados)

---

## O que é coberto

| ID | Fluxo | Spec |
| --- | --- | --- |
| E2E-01 | Cadastro, login e logout; rota protegida redireciona ao login | `tests/e2e-01-auth.spec.ts` |
| E2E-02 | Catálogo (estado vazio, filtros, paginação) e watchlist (metas, último preço, sparkline, variação 24h, ordenação, carta repetida) | `tests/e2e-02-catalog-watchlist.spec.ts` |
| E2E-03 | Trades e dashboard (2 compras, 1 venda com taxa de 5%, venda inválida, apagar uma compra) | `tests/e2e-03-trades-dashboard.spec.ts` |
| E2E-04 | Alerta de preço (estado vazio, alerta após o preço cruzar a meta de compra, marcar como lido, sem duplicata) | `tests/e2e-04-price-alert.spec.ts` |
| E2E-05 | Sessão e refresh de token (access token inválido é renovado; refresh revogado leva ao login) | `tests/e2e-05-session-refresh.spec.ts` |

Todos os fluxos também verificam estados vazios e de carregamento (RNF07) e a ausência de rolagem horizontal na largura mínima de 360 px (RNF06).

![report](docs/img/report.png)

## Decisões de projeto

- **Preparação pela API, não pela interface.** Uma fixture cria o usuário, os preços e os dados por HTTP e injeta a sessão no `localStorage` (`fc.session`). Só o E2E-01 faz cadastro e login pela tela; os outros já começam autenticados. Os testes ficam rápidos e uma falha aponta para o fluxo testado, não para a tela de login.
- **Preços são globais, então as cartas são particionadas.** O preço de uma carta é compartilhado por todos os usuários, e os testes rodam em paralelo (4 workers, e os projetos Chromium e mobile rodam as mesmas specs ao mesmo tempo). Dois testes escrevendo na mesma carta sobrescreviam o preço um do outro e geravam um valor de alerta errado. O helper `cardsFor(cards, base, count)` dá a cada spec uma base própria e a cada worker um deslocamento (`parallelIndex`), de modo que dois testes simultâneos nunca tocam na mesma carta. Testes do mesmo worker rodam em sequência, então reaproveitar a carta é seguro.
- **Estado inicial determinístico.** O E2E-04 coloca o preço acima da meta de compra antes de adicionar o item à watchlist e só depois o faz cruzar. O teste não depende do que uma execução anterior deixou no banco.
- **Esperar um job em segundo plano sem dormir.** O alerta é criado por um serviço que roda a cada 5 s (modo de teste). O teste usa `expect.poll` na API com limite de 30 s e faz novo poll por alguns ciclos para provar que não surge duplicata. Não há `waitForTimeout` em lugar nenhum.
- **Seletores.** `data-testid` ou `getByRole`, nunca classe CSS. Os ids estão documentados no README do front.
- **Os testes de sessão manipulam tokens reais.** O E2E-05 troca o access token por um inválido e espera a chamada real a `POST /api/auth/refresh`. Depois revoga o refresh token pela API e verifica o redirecionamento ao login e a limpeza da sessão guardada.
- **Isolamento.** Cada teste cria o próprio usuário, com e-mail único.
- **Trace só quando útil.** `retries: 1` no CI, trace na primeira repetição, vídeo e screenshot só na falha, e workers limitados.

## Estrutura do repositório

```text
e2e-testing/
├── tests/             # uma spec por fluxo (E2E-01 a E2E-05)
├── pages/             # Page Objects por tela
├── fixtures/          # cliente da API, fixtures (usuário, cartas, sessão) e cardsFor()
├── playwright.config.ts
├── .env.example
└── .github/workflows/e2e.yml
```

## Pré-requisitos

- Node.js 22 ou superior.
- O ambiente em **modo de teste** com o front, pelo repositório [environment](https://github.com/fc-trade-manager/environment):

```bash
docker compose -f docker-compose.yml -f docker-compose.test.yml --profile ui up -d --build --wait
```

  O modo de teste desliga a simulação de preços e deixa o intervalo de alertas em 5 segundos (`PriceAlert__CheckIntervalSeconds=5`). Sem ele, o E2E-04 pode não ver o alerta a tempo.
- O histórico de preços carregado (veja o README do environment), para os sparklines e a variação de 24h terem dados.

## Rodando a suíte

```bash
npm install
npx playwright install chromium firefox webkit
cp .env.example .env     # Windows (CMD): copy .env.example .env
```

| Objetivo | Comando |
| --- | --- |
| Perfil de merge (Chromium + mobile 360×800) | `npm test` |
| Nightly (todos os navegadores) | `npm run test:nightly` |
| Modo interativo | `npm run test:ui` |
| Navegador visível | `npm run test:headed` |
| Abrir o último relatório HTML | `npm run report` |

Para rodar uma spec em um navegador só: `npx playwright test tests/e2e-01-auth.spec.ts --project=chromium`.

## Configuração

| Variável | Padrão | Observação |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:5173` | Front |
| `API_URL` | `http://localhost:5041` | API, usada pelas fixtures para criar usuários, preços e dados |
| `CI` | não definida | Quando definida: `retries: 1` e 2 workers |

Os relatórios vão para `playwright-report/`. O trace é guardado na primeira repetição; vídeo e screenshot só na falha.

## Problemas conhecidos encontrados pela suíte

A suíte roda com um **projeto mobile de 360×800** porque o plano de testes exige que o layout funcione nessa largura (RNF06). Dois problemas reais de responsividade apareceram. Eles estão no front, não nos testes, então foram documentados em vez de escondidos:

| Onde | Problema | Como a suíte trata |
| --- | --- | --- |
| E2E-01 (mobile) | O menu da conta não expõe o botão de logout em 360 px, e o fluxo não consegue continuar | O teste é pulado no mobile com `test.fixme(isMobile, ...)`; o motivo aparece no relatório. Continua rodando em todos os navegadores desktop |
| E2E-03 (mobile) | A página rola na horizontal cerca de 108 px depois do fluxo de trades | Só essa asserção é pulada no mobile e uma anotação `known-issue` entra no relatório. O resto do fluxo continua rodando no mobile |

Os dois mecanismos são diferentes de propósito. No E2E-01 a falha acontece no meio do fluxo, então o teste inteiro é pulado. No E2E-03 só a checagem final de layout falha, então o fluxo funcional mantém a cobertura no mobile.

Quando o front for corrigido, remova o `fixme` e o ramo `isMobile`.

![bug1](docs/img/bug1.png)
![bug2](docs/img/bug2.png)

## Limitações conhecidas

- O front não tem filtro por overall (a API tem), então o E2E-02 filtra por raridade e posição.
- O E2E-04 depende do intervalo de alertas da API (5 s no modo de teste) e faz poll por até 30 s.
- As mensagens de erro de carta repetida na watchlist e de venda inválida vêm da API; os testes só verificam que um erro é exibido.
- O projeto mobile cobre só a largura de 360 px; não emula dispositivos móveis reais.

## Integração contínua

Esta suíte roda no workflow `qa` do repositório [environment](https://github.com/fc-trade-manager/environment#integração-contínua-pipeline-de-qa), contra um stack novo em modo de teste a cada execução. Veja o README dele para saber como disparar e onde ficam os relatórios.mode stack on every run. See that README for how to trigger it and where the reports are.

## Repositórios relacionados

[backend](https://github.com/fc-trade-manager/backend) · [frontend](https://github.com/fc-trade-manager/frontend) · [environment](https://github.com/fc-trade-manager/environment) · [docs](https://github.com/fc-trade-manager/docs) · [api-testing](https://github.com/fc-trade-manager/api-testing) · [performance-testing](https://github.com/fc-trade-manager/performance-testing)
