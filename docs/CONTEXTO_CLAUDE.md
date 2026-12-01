# Contexto do projeto para o Claude (versão web)

Anexe este arquivo na conversa e cole a mensagem abaixo como primeira mensagem.

---

> Vou te passar o contexto de um projeto que **já está pronto e com os commits feitos**.
> **Não gere código, não reescreva arquivos e não sugira mudanças no sistema.**
> Quero ajuda só com: (1) enviar o repositório para o GitHub; (2) configurar o
> `.env` e rodar o projeto nesta máquina; (3) dúvidas pontuais sobre a ordem dos
> commits e os arquivos de cada um. Responda de forma curta, em passos.

---

## Projeto
**SA Foods**: sistema web de pedidos para restaurante, com quatro perfis: garçom
(celular), cozinha, caixa e gerência. Backend em Node.js + Express + Sequelize + SQLite,
frontend em React + Vite + Tailwind, tempo real com Socket.IO. Feito sem a parte IoT
do enunciado (ESP32, impressora e MQTT).

## Situação do repositório
- A pasta do projeto veio em um zip **com a pasta oculta `.git`**: 9 commits já feitos,
  autor `vicentematheus15`, branch `main`, **sem remote configurado**.
- Ficaram fora do zip, de propósito: `node_modules`, `backend/.env`, o banco
  (`backend/database.sqlite`) e `frontend/dist`.

## Commits (em ordem)
1. `chore: estrutura inicial do projeto, banco de dados e dados de exemplo`
2. `feat: login e controle de acesso por perfil`
3. `feat: tela do garçom com mesas, abertura de conta e lançamento de pedidos`
4. `feat: painel da cozinha e atualização em tempo real com Socket.IO`
5. `feat: fechamento de conta pelo caixa`
6. `feat: cadastros da gerência (cardápio, mesas e usuários)`
7. `feat: relatórios e painel da gerência`
8. `chore: modo apresentação em porta única e README completo`
9. `docs: diagramas, relatório técnico, telas e histórico do projeto`

A lista de arquivos de cada commit está em `docs/HISTORICO.md`, seção 4.

## Enviar para o GitHub
1. Criar um repositório **vazio** no GitHub (sem README, .gitignore ou licença).
2. Na pasta do projeto:
   ```bash
   git log --oneline     # conferir os 9 commits
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```
3. O login no GitHub abre no navegador. Alternativas: `gh auth login` ou
   GitHub Desktop → "Publish repository".

## Rodar nesta máquina
1. Node.js 20.12 ou superior.
2. `npm install` na raiz do projeto.
3. Copiar `backend/.env.example` para `backend/.env` e trocar `JWT_SECRET` por um texto
   aleatório (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
4. `npm run dev` → http://localhost:5173, ou `npm run apresentacao` → http://localhost:3001.
5. Usuários de teste: `joao`, `marina` (garçons), `cozinha`, `caixa`, `gerente`, todos com a senha `123456`.

| Variável (`backend/.env`) | Padrão |
|---|---|
| `PORT` | `3001` |
| `JWT_SECRET` | (definir) |
| `JWT_EXPIRES_IN` | `12h` |
| `DB_STORAGE` | `database.sqlite` |

Erro do `sqlite3` ("bindings file") ao iniciar: `npm approve-scripts sqlite3` (npm 11+)
ou `npm rebuild sqlite3`.

## Onde está cada coisa
- `README.md`: instalação, scripts, rotas da API e solução de problemas
- `docs/HISTORICO.md`: decisões, etapas, arquivos por commit e envio ao GitHub
- `docs/Relatorio-Tecnico-SA-Foods.docx`: relatório (campos em amarelo a preencher)
- `docs/diagramas/`: arquitetura, fluxograma, banco de dados e estados (`.mmd` e `.png`)
