import { Usuario } from './Usuario.js';
import { Mesa } from './Mesa.js';
import { Categoria } from './Categoria.js';
import { Produto } from './Produto.js';
import { Conta } from './Conta.js';
import { Pedido } from './Pedido.js';
import { ItemPedido } from './ItemPedido.js';

// ---------------------------------------------------------------------------
// Relacionamentos entre as tabelas
//
//   Categoria 1──N Produto
//   Mesa      1──N Conta 1──N Pedido 1──N ItemPedido N──1 Produto
//   Usuario   1──N Conta (garçom que abriu / caixa que fechou)
//   Usuario   1──N Pedido (garçom que lançou / quem cancelou)
// ---------------------------------------------------------------------------

const fkCategoria = { name: 'categoriaId', allowNull: false };
Categoria.hasMany(Produto, { as: 'produtos', foreignKey: fkCategoria });
Produto.belongsTo(Categoria, { as: 'categoria', foreignKey: fkCategoria });

const fkMesa = { name: 'mesaId', allowNull: false };
Mesa.hasMany(Conta, { as: 'contas', foreignKey: fkMesa });
Conta.belongsTo(Mesa, { as: 'mesa', foreignKey: fkMesa });

Conta.belongsTo(Usuario, { as: 'garcom', foreignKey: { name: 'garcomId', allowNull: false } });
Conta.belongsTo(Usuario, { as: 'caixa', foreignKey: { name: 'caixaId', allowNull: true } });

const fkConta = { name: 'contaId', allowNull: false };
Conta.hasMany(Pedido, { as: 'pedidos', foreignKey: fkConta });
Pedido.belongsTo(Conta, { as: 'conta', foreignKey: fkConta });

Pedido.belongsTo(Usuario, { as: 'garcom', foreignKey: { name: 'garcomId', allowNull: false } });
Pedido.belongsTo(Usuario, { as: 'canceladoPor', foreignKey: { name: 'canceladoPorId', allowNull: true } });

const fkPedido = { name: 'pedidoId', allowNull: false };
Pedido.hasMany(ItemPedido, { as: 'itens', foreignKey: fkPedido });
ItemPedido.belongsTo(Pedido, { as: 'pedido', foreignKey: fkPedido });

// Se um produto for excluído, o item continua existindo (com o nome e o
// preço copiados), apenas perde a ligação com o produto.
ItemPedido.belongsTo(Produto, {
  as: 'produto',
  foreignKey: { name: 'produtoId', allowNull: true },
  onDelete: 'SET NULL',
});

export { Usuario, Mesa, Categoria, Produto, Conta, Pedido, ItemPedido };
