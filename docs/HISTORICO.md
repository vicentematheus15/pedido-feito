# Histórico do projeto — SA Foods

Registro das decisões tomadas antes e durante o desenvolvimento, das etapas
e do conteúdo de cada commit.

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
| Acesso ao banco | **Sequelize** (ORM) | Filtros combinados dos relatórios ficam simples; relações entre tabelas; permite trocar para Postgres mudando só a configuração. Prisma descartado por escolha do autor |
| Linguagem | JavaScript | Maior familiaridade do autor |
| Estilo | Tailwind CSS | Mais simples e com visual próprio |
| Tempo real | Socket.IO | Substitui o papel do MQTT: pedidos aparecem na cozinha na hora |
| Login | JWT + senha com hash (bcrypt) | Acesso diferenciado por perfil |
| Variáveis de ambiente | `.env` lido com o recurso nativo do Node (`process.loadEnvFile`) | Uma dependência a menos |
| Valores em dinheiro | Guardados em **centavos** (inteiro) | Evita erros de arredondamento |
| Execução | Local | Apresentação feita na máquina local |

### Regras de negócio
| Tema | Decisão |
|---|---|
| Quem lança o pedido | O **garçom**, logado, pelo celular/tablet |
| Cobrança | **Por mesa**: a conta da mesa reúne vários pedidos (rodadas) |
| Nome do cliente | **Um por conta** (responsável pela mesa) |
| Quando o caixa vê a conta | Só depois que o garçom **pede a conta** |
| Pedir a conta | Só quando todos os pedidos estão entregues ou cancelados |
| Reabrir conta | O garçom pode reabrir se o cliente quiser pedir mais |
| Liberar mesa | Conta sem nenhum pedido válido pode ser cancelada |
| Cancelar pedido | Garçom: só enquanto "Recebido". Depois: só o gerente, com motivo |
| Pagamento | Uma forma (dinheiro, crédito, débito ou Pix), troco no dinheiro, taxa de serviço de 10% opcional, divisão por N pessoas apenas informativa |
| Preço no pedido | Nome e preço do produto são copiados para o item no momento do pedido |
| Bebidas | Tudo passa pela cozinha (simplificação) |
| Cardápio | Sem fotos: nome, descrição, preço, categoria, disponível |
| Gerência | Acessa todas as telas; cadastra cardápio, mesas e usuários; relatórios |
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
| Commits | Um por etapa, feitos localmente; o repositório é enviado (zip com `.git`) para outra máquina, onde é feito o `git push` |
| Mensagens de commit | Em português, com prefixo (`feat:`, `docs:`, `chore:`) |
| Relatório técnico | Word (.docx) editável, convertido para PDF pelo autor |

---

## 3. Etapas de desenvolvimento

1. **Base do projeto** — estrutura backend/frontend, banco, models e dados de exemplo
2. **Login e perfis** — autenticação JWT e acesso por perfil
3. **Garçom** — mesas, abertura de conta e lançamento de pedidos
4. **Cozinha e tempo real** — painel da cozinha ao vivo e aviso ao garçom
5. **Caixa** — pedir a conta, reabrir e fechar com pagamento
6. **Gerência: cadastros** — cardápio, mesas e usuários
7. **Gerência: relatórios** — indicadores, filtros, gráfico e CSV
8. **Acabamento** — ajustes de responsividade, build único e README completo
9. **Entregáveis** — diagramas, relatório técnico e este histórico finalizado
