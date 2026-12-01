# Pedido Feito — Sistema de Pedidos para Restaurante

Sistema web para restaurantes. O **garçom** lança os pedidos pelo celular, a **cozinha**
acompanha e atualiza o preparo em tempo real, o **caixa** fecha a conta da mesa e a
**gerência** acompanha tudo, com cadastros e relatórios.

> Projeto da Atividade Prática Integradora (Sistema Comercial para Área de Foods),
> desenvolvido **sem a parte de IoT** (ESP32, impressora térmica e app MQTT Panel).
> As decisões do projeto estão em [docs/HISTORICO.md](docs/HISTORICO.md).

---

## Funcionalidades

| Perfil | O que faz |
|---|---|
| **Garçom** | Mapa de mesas (livre, ocupada, pediu a conta) · abre a mesa com o nome do cliente · monta o pedido com busca, categorias, quantidade e observação por item · recebe aviso quando o pedido fica pronto · marca como entregue · cancela pedido ainda não iniciado · pede a conta, reabre ou libera a mesa |
| **Cozinha** | Painel em colunas (Recebidos, Em preparo, Prontos) atualizado ao vivo · alerta sonoro para pedidos novos · cronômetro e destaque em vermelho após 15 min · observações em evidência |
| **Caixa** | Recebe as contas que o garçom enviou · consumo da mesa somado · taxa de serviço de 10% opcional · divisão por pessoas (informativa) · dinheiro com troco, crédito, débito ou Pix · pode devolver a conta ao garçom · pagamentos do dia |
| **Gerente** | Acessa todas as telas · painel com faturamento, ticket médio, vendas por hora, itens mais vendidos, vendas por garçom e por forma de pagamento · histórico de pedidos com filtros (período, mesa, garçom, status, pagamento, valor) e exportação CSV · cadastro de cardápio, mesas e usuários · cancela qualquer pedido informando o motivo |

## Telas

| Garçom (celular) | Cozinha |
|---|---|
| <img src="docs/telas/02-garcom-mesas.jpg" width="260" alt="Mapa de mesas do garçom"> | <img src="docs/telas/05-cozinha.jpg" width="520" alt="Painel da cozinha"> |

| Caixa | Gerência |
|---|---|
| <img src="docs/telas/06-caixa-fechamento.jpg" width="420" alt="Fechamento de conta"> | <img src="docs/telas/07-gerencia-painel.jpg" width="420" alt="Painel da gerência"> |

Mais telas em [docs/telas](docs/telas).

## Tecnologias

- **Backend:** Node.js, Express 5, Sequelize (ORM), SQLite, Socket.IO, JWT, bcrypt
- **Frontend:** React 19 (Vite), React Router, Tailwind CSS 4, Socket.IO Client, Recharts, Lucide (ícones)

## Estrutura de pastas

```
SA/
├── backend/
│   ├── .env.example        # modelo das variáveis de ambiente
│   └── src/
│       ├── config/         # leitura do .env
│       ├── database/       # conexão com o SQLite e dados de exemplo (seed)
│       ├── middlewares/    # autenticação/perfis e tratamento de erros
│       ├── models/         # tabelas (Sequelize) e relacionamentos
│       ├── routes/         # rotas da API
│       ├── services/       # regras de negócio (contas, pedidos, relatórios)
│       ├── socket/         # tempo real (Socket.IO)
│       ├── app.js          # configuração do Express
│       └── server.js       # inicialização do servidor
├── frontend/
│   └── src/
│       ├── components/     # componentes visuais reutilizáveis
│       ├── contexts/       # login (AuthContext) e avisos (AvisoContext)
│       ├── hooks/          # useDados, useAoVivo, useAgora
│       ├── pages/          # telas: garcom, cozinha, caixa, gerencia
│       ├── services/       # comunicação com a API
│       └── utils/          # formatação, status, perfis, som
├── docs/                   # histórico, diagramas e relatório
└── package.json            # scripts que rodam backend e frontend juntos
```

---

## Como rodar

### Pré-requisitos
- **Node.js 20.12 ou superior** (recomendado: versão LTS mais recente) — https://nodejs.org
- npm (já vem com o Node)

### 1. Instalar as dependências
Na pasta do projeto:
```bash
npm install
```

### 2. Criar o arquivo de variáveis de ambiente
Copie o modelo `backend/.env.example` para `backend/.env`:

```powershell
# Windows (PowerShell)
Copy-Item backend\.env.example backend\.env
```
```bash
# Linux/macOS/Git Bash
cp backend/.env.example backend/.env
```

Depois, abra o `backend/.env` e troque o valor de `JWT_SECRET` por um texto aleatório.
Para gerar um:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
> Sem o `.env` o sistema também funciona (usa valores padrão e mostra um aviso), mas o recomendado é criá-lo.

### 3. Rodar em modo de desenvolvimento
```bash
npm run dev
```
- Sistema: **http://localhost:5173**
- API: http://localhost:3001/api/saude

Na primeira execução o banco (`backend/database.sqlite`) é criado automaticamente com
dados de exemplo: usuários, 12 mesas, cardápio e uma semana de histórico de vendas.

### Modo apresentação (uma única porta)
```bash
npm run apresentacao
```
Compila o frontend e sobe tudo em **http://localhost:3001**. No terminal aparecem os
endereços para abrir no **celular/tablet** conectado à mesma rede Wi-Fi
(ex.: `http://192.168.0.10:3001`).

> No Windows, na primeira vez, o firewall pode perguntar se o Node.js pode acessar a
> rede: permita em **redes privadas**, senão o celular não consegue abrir o sistema.

---

## Usuários de demonstração

Todos com a senha **123456**:

| Login | Perfil |
|---|---|
| `joao` | Garçom |
| `marina` | Garçom |
| `cozinha` | Cozinha |
| `caixa` | Caixa |
| `gerente` | Gerente |

Para testar o tempo real, abra perfis diferentes em janelas anônimas ou navegadores diferentes
(o login fica salvo por navegador).

## Banco de dados

- SQLite: o banco é o arquivo `backend/database.sqlite` (fica fora do git).
- Recriar o banco do zero com os dados de exemplo:
  ```bash
  npm run seed
  ```
- Recriar só com os cadastros (sem histórico de vendas):
  ```bash
  npm run seed -- --vazio
  ```

## Variáveis de ambiente (`backend/.env`)

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3001` | Porta da API |
| `JWT_SECRET` | chave de desenvolvimento | Chave que assina os tokens de login |
| `JWT_EXPIRES_IN` | `12h` | Validade do login |
| `DB_STORAGE` | `database.sqlite` | Arquivo do banco (relativo à pasta `backend`) |

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Backend (com reinício automático) + frontend (Vite) |
| `npm run apresentacao` | Compila o frontend e sobe tudo na porta 3001 |
| `npm run build` | Só compila o frontend (`frontend/dist`) |
| `npm start` | Só sobe o backend (serve o frontend se estiver compilado) |
| `npm run seed` | Recria o banco com os dados de exemplo |

---

## API

Todas as rotas ficam em `/api` e, exceto login e saúde, exigem o cabeçalho
`Authorization: Bearer <token>`. O gerente tem acesso a todas.

| Método e rota | Perfil | Descrição |
|---|---|---|
| `POST /auth/login` | — | Login (`{ login, senha }`) |
| `GET /auth/me` | todos | Usuário logado |
| `GET /mesas` | todos | Mesas e situação (`?todas=1` inclui inativas, gerente) |
| `POST/PUT/DELETE /mesas` | gerente | Cadastro de mesas |
| `GET /cardapio` | todos | Categorias com produtos (`?disponiveis=1`) |
| `POST/PUT/DELETE /categorias`, `/produtos` | gerente | Cadastro do cardápio |
| `GET /contas` | caixa | Contas por situação (`?status=aguardando_pagamento`, `?status=paga&hoje=1`) |
| `GET /contas/:id` | garçom, caixa | Conta com pedidos e itens |
| `POST /contas` | garçom | Abre a mesa (`{ mesaId, nomeCliente }`) |
| `POST /contas/:id/pedidos` | garçom | Lança pedido (`{ itens: [{ produtoId, quantidade, observacao }] }`) |
| `POST /contas/:id/solicitar` | garçom | Pede a conta |
| `POST /contas/:id/reabrir` | garçom, caixa | Volta a conta para aberta |
| `POST /contas/:id/cancelar` | garçom | Libera mesa sem consumo |
| `POST /contas/:id/pagar` | caixa | Pagamento (`{ formaPagamento, cobrarTaxaServico, valorRecebido }`) |
| `GET /pedidos/cozinha` | cozinha | Pedidos recebidos, em preparo e prontos |
| `PATCH /pedidos/:id/status` | cozinha, garçom | Muda a etapa (`{ status }`) |
| `POST /pedidos/:id/cancelar` | garçom | Cancela (`{ motivo }`) |
| `GET/POST/PUT /usuarios` | gerente | Cadastro de usuários |
| `GET /relatorios/resumo` | gerente | Indicadores (`?inicio=&fim=` em ISO) |
| `GET /relatorios/pedidos` | gerente | Pedidos com filtros |

Valores em dinheiro trafegam em **centavos** (ex.: `2490` = R$ 24,90).

### Tempo real (Socket.IO)
A conexão exige o token de login. Eventos enviados pelo servidor:

| Evento | Quando |
|---|---|
| `pedido:criado` | Novo pedido lançado (a cozinha toca o alerta) |
| `pedido:atualizado` | Pedido mudou de etapa ou foi cancelado |
| `conta:atualizada` | Conta aberta, pedida, reaberta, cancelada ou paga |
| `cardapio:atualizado` / `mesas:atualizadas` | Gerência alterou o cadastro |
| `notificacao` | Aviso direcionado (pedido pronto → garçom; mesa pediu a conta → caixa) |

---

## Configurando em outra máquina

1. Instale o **Node.js** (20.12 ou superior).
2. Copie/clone o projeto (sem a pasta `node_modules`).
3. Na pasta do projeto, rode `npm install`.
4. Crie o `backend/.env` a partir do `backend/.env.example` e defina um `JWT_SECRET` (passo 2 de "Como rodar").
5. Rode `npm run dev` (desenvolvimento) ou `npm run apresentacao` (demonstração).
6. O banco é criado sozinho na primeira execução.

## Solução de problemas

| Problema | Solução |
|---|---|
| Erro do `sqlite3` ao iniciar ("Could not locate the bindings file") | O npm não executou o script de instalação do SQLite. Rode `npm approve-scripts sqlite3` (npm 11+) ou `npm rebuild sqlite3` |
| Porta 3001 ou 5173 em uso | Feche o outro programa ou mude `PORT` no `backend/.env` (no modo dev, ajuste também o proxy em `frontend/vite.config.js`) |
| Celular não abre o sistema | Confirme a mesma rede Wi-Fi, use o IP mostrado no terminal e libere o Node.js no firewall |
| Quero voltar aos dados iniciais | `npm run seed` |
| Sem som na cozinha | O navegador só libera áudio após um clique: clique em qualquer lugar da tela ou no botão "Som ligado" |

## Documentação

- [docs/Relatorio-Tecnico-Pedido-Feito.docx](docs/Relatorio-Tecnico-Pedido-Feito.docx): relatório técnico (Word)
- [docs/HISTORICO.md](docs/HISTORICO.md): decisões do projeto, etapas, commits e envio ao GitHub
- [docs/CONTEXTO_CLAUDE.md](docs/CONTEXTO_CLAUDE.md): resumo do projeto para usar com um assistente de IA
- Diagramas ([docs/diagramas](docs/diagramas)), com fontes em Mermaid (`.mmd`) e imagens (`.png`):

```mermaid
flowchart LR
  N["Navegadores<br/>garçom · cozinha · caixa · gerência"] <-->|"HTTP + WebSocket"| S["Node.js<br/>Express + Socket.IO"]
  S --> B[("SQLite")]
```

| Diagrama | Arquivo |
|---|---|
| Arquitetura | [arquitetura.png](docs/diagramas/arquitetura.png) |
| Fluxograma de funcionamento | [fluxograma.png](docs/diagramas/fluxograma.png) |
| Banco de dados (ER) | [banco-de-dados.png](docs/diagramas/banco-de-dados.png) |
| Etapas do pedido e da conta | [estados.png](docs/diagramas/estados.png) |
