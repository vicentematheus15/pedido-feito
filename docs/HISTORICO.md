# Histórico do projeto — Pedido Feito

Registro das decisões tomadas antes e durante o desenvolvimento, das etapas,
do conteúdo de cada commit e de como enviar o repositório para o GitHub.

---

## 1. Contexto

Atividade Prática Integradora: *Projeto de Sistema Comercial para Área de Foods*.
O enunciado original prevê um app IoT MQTT Panel, um ESP32 com impressora térmica
e uma plataforma web.

**Escopo deste trabalho:** somente o **sistema web**, sem a parte de IoT
(sem ESP32, sem impressora térmica, sem app MQTT Panel e sem broker MQTT).

| Item do enunciado | Como ficou neste projeto |
|---|---|
| App IoT MQTT Panel (atendente envia pedidos) | Tela web do **garçom**, responsiva para celular/tablet |
| Comunicação via MQTT | Comunicação em tempo real via **WebSocket (Socket.IO)** |
| ESP32 + impressora térmica | Fora do escopo (impressão de comanda pode ser adicionada depois) |
| Plataforma web: Cozinha, Caixa, Gerência | Mantida, com login e acesso por perfil |
| Banco de dados (opcional) | **SQLite**, com histórico completo de pedidos |

---

## 2. Decisões

### Tecnologia
| Decisão | Escolha | Motivo |
|---|---|---|
| Backend | Node.js + Express | Pedido do projeto |
| Frontend | React (Vite) | Pedido do projeto |
| Banco | **SQLite** | Sugerido no enunciado; é um arquivo, não exige instalação; volume de dados de um restaurante é pequeno |
| Acesso ao banco | **Sequelize** (ORM) | Filtros combinados dos relatórios ficam simples; relações entre tabelas; permite trocar para Postgres mudando só a configuração. Prisma descartado por escolha do autor; SQL puro descartado por exigir montar os filtros na mão |
| Linguagem | JavaScript | Maior familiaridade do autor |
| Estilo | Tailwind CSS | Mais simples e com visual próprio |
| Tempo real | Socket.IO | Substitui o papel do MQTT: pedidos aparecem na cozinha na hora |
| Login | JWT + senha com hash (bcrypt) | Acesso diferenciado por perfil |
| Variáveis de ambiente | `.env` lido com o recurso nativo do Node (`process.loadEnvFile`) | Uma dependência a menos |
| Valores em dinheiro | Guardados em **centavos** (inteiro) | Evita erros de arredondamento |
| Gráficos | Recharts, carregado só nas telas da gerência | O celular do garçom não baixa a biblioteca |
| Execução | Local | Apresentação feita na máquina local |

### Regras de negócio
| Tema | Decisão |
|---|---|
| Quem lança o pedido | O **garçom**, logado, pelo celular/tablet |
| Cobrança | **Por mesa**: a conta da mesa reúne vários pedidos (rodadas) |
| Nome do cliente | **Um por conta** (responsável pela mesa) |
| Quando o caixa vê a conta | Só depois que o garçom **pede a conta** (opção mais simples; também bate com o enunciado) |
| Pedir a conta | Só quando todos os pedidos estão entregues ou cancelados |
| Reabrir conta | O garçom (ou o caixa) pode reabrir se o cliente quiser pedir mais |
| Liberar mesa | Conta sem nenhum pedido válido pode ser cancelada |
| Cancelar pedido | Garçom: só enquanto "Recebido". Depois: só o gerente, com motivo |
| Pagamento | Uma forma (dinheiro, crédito, débito ou Pix), troco no dinheiro, taxa de serviço de 10% opcional, divisão por N pessoas apenas informativa |
| Preço no pedido | Nome e preço do produto são copiados para o item no momento do pedido |
| Bebidas | Tudo passa pela cozinha (simplificação) |
| Cardápio | Sem fotos: nome, descrição, preço, categoria, disponível |
| Gerência | Acessa todas as telas; cadastra cardápio, mesas e usuários; relatórios completos (indicadores, gráfico por hora, CSV) |
| Impressão | Fora no primeiro momento |

### Etapas do pedido e da conta
```
Pedido: Recebido → Em preparo → Pronto → Entregue      (ou Cancelado)
Conta:  Aberta → Aguardando pagamento → Paga            (ou Cancelada)
Mesa:   Livre / Ocupada / Aguardando pagamento          (calculado pela conta)
```

### Organização do trabalho
| Decisão | Escolha |
|---|---|
| Desenvolvimento | Individual |
| Commits | Um por etapa, feitos localmente (autor `vicentematheus15`); o repositório é enviado em um zip com a pasta `.git` para outra máquina, onde é feito o `git push` |
| Mensagens de commit | Em português, com prefixo (`feat:`, `docs:`, `chore:`) |
| Relatório técnico | Word (.docx) editável, convertido para PDF pelo autor |

### Nome do sistema
| Decisão | Escolha |
|---|---|
| Nome | **Pedido Feito**. Trocadilho com "prato feito" que descreve o que o sistema faz. Durante o desenvolvimento, o nome provisório era "SA Foods" |
| Repositório no GitHub | `pedido-feito` |

---

## 3. Etapas de desenvolvimento

1. **Base do projeto**: estrutura backend/frontend, banco, models e dados de exemplo
2. **Login e perfis**: autenticação JWT e acesso por perfil
3. **Garçom**: mesas, abertura de conta e lançamento de pedidos
4. **Cozinha e tempo real**: painel da cozinha ao vivo e aviso ao garçom
5. **Caixa**: pedir a conta, reabrir e fechar com pagamento
6. **Gerência: cadastros**: cardápio, mesas e usuários
7. **Gerência: relatórios**: indicadores, filtros, gráfico e CSV
8. **Acabamento**: modo apresentação (porta única) e README completo
9. **Entregáveis**: diagramas, relatório técnico, telas e este histórico
10. **Nome definitivo**: troca do nome provisório "SA Foods" por "Pedido Feito"

---

## 4. Commits

Os commits já estão feitos no repositório, nesta ordem. A lista de arquivos de
cada um serve como documentação. Também serve de plano B, caso seja preciso refazer
os commits manualmente (ver seção 6).

| # | Mensagem | Arquivos criados (A) ou alterados (M) |
|---|---|---|
| 1 | `chore: estrutura inicial do projeto, banco de dados e dados de exemplo` | A: `.gitattributes`, `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `backend/package.json`, `backend/.env.example`, `backend/src/app.js`, `backend/src/server.js`, `backend/src/config/env.js`, `backend/src/database/conexao.js`, `backend/src/database/seed.js`, `backend/src/database/rodarSeed.js`, `backend/src/middlewares/erros.js`, `backend/src/models/*.js` (8), `backend/src/routes/index.js`, `backend/src/utils/ErroApi.js`, `docs/HISTORICO.md`, `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/public/favicon.svg`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/index.css` |
| 2 | `feat: login e controle de acesso por perfil` | A: `backend/src/middlewares/autenticacao.js`, `backend/src/routes/auth.routes.js`, `frontend/src/components/Layout.jsx`, `frontend/src/components/RotaProtegida.jsx`, `frontend/src/components/ui.jsx`, `frontend/src/contexts/AuthContext.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/NaoEncontrada.jsx`, `frontend/src/pages/EmBreve.jsx`, `frontend/src/services/api.js`, `frontend/src/utils/perfis.js` · M: `backend/package.json`, `backend/src/middlewares/erros.js`, `backend/src/routes/index.js`, `frontend/src/App.jsx`, `package-lock.json` |
| 3 | `feat: tela do garçom com mesas, abertura de conta e lançamento de pedidos` | A: `backend/src/routes/mesas.routes.js`, `cardapio.routes.js`, `contas.routes.js`, `pedidos.routes.js`, `backend/src/services/contaService.js`, `pedidoService.js`, `frontend/src/pages/garcom/Mesas.jsx`, `ContaMesa.jsx`, `NovoPedido.jsx`, `frontend/src/components/CartaoPedido.jsx`, `ModalCancelarPedido.jsx`, `frontend/src/contexts/AvisoContext.jsx`, `frontend/src/hooks/useDados.js`, `frontend/src/utils/formatar.js`, `status.js` · M: `backend/src/routes/index.js`, `frontend/src/App.jsx` |
| 4 | `feat: painel da cozinha e atualização em tempo real com Socket.IO` | A: `backend/src/socket/index.js`, `frontend/src/pages/cozinha/PainelCozinha.jsx`, `frontend/src/components/NotificacoesAoVivo.jsx`, `frontend/src/hooks/useAoVivo.js`, `useAgora.js`, `frontend/src/utils/som.js` · M: `backend/package.json`, `backend/src/server.js`, `backend/src/routes/pedidos.routes.js`, `backend/src/services/contaService.js`, `pedidoService.js`, `frontend/package.json`, `frontend/src/App.jsx`, `frontend/src/components/Layout.jsx`, `frontend/src/contexts/AuthContext.jsx`, `frontend/src/pages/garcom/ContaMesa.jsx`, `Mesas.jsx`, `package-lock.json` |
| 5 | `feat: fechamento de conta pelo caixa` | A: `backend/src/utils/formatar.js`, `frontend/src/pages/caixa/ContasCaixa.jsx`, `FechamentoConta.jsx` · M: `backend/src/routes/contas.routes.js`, `backend/src/services/contaService.js`, `frontend/src/App.jsx`, `frontend/src/components/ui.jsx`, `frontend/src/pages/garcom/ContaMesa.jsx` |
| 6 | `feat: cadastros da gerência (cardápio, mesas e usuários)` | A: `backend/src/routes/usuarios.routes.js`, `frontend/src/pages/gerencia/Cardapio.jsx`, `GerenciaMesas.jsx`, `Usuarios.jsx` · M: `backend/src/middlewares/autenticacao.js`, `backend/src/routes/cardapio.routes.js`, `index.js`, `mesas.routes.js`, `frontend/src/App.jsx`, `frontend/src/components/ui.jsx`, `frontend/src/pages/garcom/Mesas.jsx`, `NovoPedido.jsx` |
| 7 | `feat: relatórios e painel da gerência` | A: `backend/src/routes/relatorios.routes.js`, `backend/src/services/relatorioService.js`, `frontend/src/pages/gerencia/Painel.jsx`, `Pedidos.jsx`, `frontend/src/utils/periodo.js` · M: `backend/src/routes/index.js`, `frontend/package.json`, `frontend/src/App.jsx`, `frontend/src/components/Layout.jsx`, `package-lock.json` |
| 8 | `chore: modo apresentação em porta única e README completo` | M: `README.md`, `backend/src/app.js`, `backend/src/server.js`, `package.json` |
| 9 | `docs: diagramas, relatório técnico, telas e histórico do projeto` | A: `docs/CONTEXTO_CLAUDE.md`, `docs/Relatorio-Tecnico-SA-Foods.docx`, `docs/diagramas/*.mmd` e `*.png` (arquitetura, fluxograma, banco de dados, estados), `docs/telas/*.jpg` (9 telas) · M: `docs/HISTORICO.md`, `README.md` |
| 10 | `chore: renomeia o sistema para Pedido Feito` | Renomeado: `docs/Relatorio-Tecnico-SA-Foods.docx` → `docs/Relatorio-Tecnico-Pedido-Feito.docx` (regerado) · M: `package.json`, `package-lock.json`, `backend/package.json`, `backend/src/config/env.js`, `frontend/package.json`, `frontend/index.html`, `frontend/src/components/Layout.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/cozinha/PainelCozinha.jsx`, `frontend/src/services/api.js`, `docs/telas/*.jpg`, `docs/HISTORICO.md`, `docs/CONTEXTO_CLAUDE.md`, `README.md` |

---

## 5. Registro do desenvolvimento

Problemas encontrados e ajustes feitos durante as etapas:

- **npm 11 e o sqlite3:** a versão atual do npm não executa scripts de instalação por
  padrão, e o `sqlite3` precisa do dele para baixar o binário nativo. Foi liberado só
  esse pacote (`npm approve-scripts sqlite3`), o que gravou `allowScripts` no
  `package.json`. Em versões anteriores do npm o campo é ignorado e tudo funciona normalmente.
- **Avisos cobrindo botões no celular:** os avisos (toasts) ficavam sobre a barra
  "Ver pedido". No celular eles passaram para o topo da tela.
- **Cardápio da gerência no celular:** a lista de produtos ultrapassava a largura da tela.
  O layout foi ajustado.
- **Painel ao vivo:** a consulta do painel enviava o fim do período fixo, então
  pedidos novos não entravam na atualização ao vivo. Agora só o início é enviado e o
  servidor usa o momento atual como fim.
- **Gráfico:** o eixo mostrava valores quebrados (R$ 450, R$ 900...). As marcas passaram
  a ser calculadas em passos redondos.
- **Tamanho do pacote:** com o Recharts o pacote principal passou de 500 kB. As telas
  da gerência passaram a ser carregadas sob demanda.
- **Testes:** cada etapa foi validada com roteiros de teste da API (cerca de 135
  verificações), testes de interface em navegador automatizado (celular e computador)
  e um teste ponta a ponta com garçom, cozinha e caixa simultâneos. Os roteiros não
  fazem parte do repositório.

### Observações
- `frontend/src/pages/EmBreve.jsx` era a tela provisória "Em construção" das etapas
  iniciais e não é mais usada. Pode ser apagada.
- O relatório (`docs/Relatorio-Tecnico-Pedido-Feito.docx`) tem campos destacados em
  amarelo para preencher: instituição, curso, nome, professor, cidade e responsabilidades.

---

## 6. Enviar para o GitHub (na outra máquina)

O zip contém a pasta do projeto **com a pasta oculta `.git`**, ou seja, todos os
commits acima já estão feitos. Ficam de fora (de propósito): `node_modules`,
`backend/.env`, o banco SQLite e `frontend/dist`.

1. Descompacte o zip (`pedido-feito.zip`). Ele cria a pasta `pedido-feito`. No
   Windows a pasta `.git` fica oculta, mas está lá.
2. Crie no GitHub um repositório **vazio** chamado `pedido-feito` (sem README, sem
   .gitignore e sem licença).
3. Na pasta `pedido-feito` (troque `SEU_USUARIO` pelo seu usuário do GitHub):
   ```bash
   git log --oneline          # deve mostrar os 10 commits
   git remote add origin https://github.com/SEU_USUARIO/pedido-feito.git
   git push -u origin main
   ```
4. Na primeira vez, o Git pede login no GitHub (abre o navegador). Outras opções:
   `gh auth login` (GitHub CLI) ou abrir a pasta no GitHub Desktop e usar
   "Publish repository".

**Plano B** (só se a pasta `.git` se perder): `git init -b main` e commits manuais na
ordem da seção 4 (`git add <arquivos>` e `git commit -m "<mensagem>"`). Nesse caso os
arquivos alterados em várias etapas entram já na versão final no primeiro commit em
que aparecem.

Depois de enviar, para rodar o sistema nessa máquina, siga a seção
"Configurando em outra máquina" do README (inclui a criação do `backend/.env`).
