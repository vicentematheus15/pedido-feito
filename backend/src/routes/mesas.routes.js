import { Router } from 'express';
import { Conta, Mesa, Pedido, Usuario } from '../models/index.js';
import { STATUS_CONTA_EM_ANDAMENTO } from '../services/contaService.js';

export const rotasMesas = Router();

// GET /api/mesas  ->  mesas ativas com a situação calculada pela conta aberta
rotasMesas.get('/', async (req, res) => {
  const mesas = await Mesa.findAll({ where: { ativa: true }, order: [['numero', 'ASC']] });

  const contas = await Conta.findAll({
    where: { status: STATUS_CONTA_EM_ANDAMENTO },
    include: [
      { model: Usuario, as: 'garcom', attributes: ['id', 'nome'] },
      { model: Pedido, as: 'pedidos', attributes: ['id', 'status'] },
    ],
  });
  const contaPorMesa = new Map(contas.map((conta) => [conta.mesaId, conta]));

  const resultado = mesas.map((mesa) => {
    const conta = contaPorMesa.get(mesa.id);
    if (!conta) return { id: mesa.id, numero: mesa.numero, status: 'livre', conta: null };

    const contar = (...status) => conta.pedidos.filter((p) => status.includes(p.status)).length;
    return {
      id: mesa.id,
      numero: mesa.numero,
      status: conta.status === 'aberta' ? 'ocupada' : 'aguardando_pagamento',
      conta: {
        id: conta.id,
        nomeCliente: conta.nomeCliente,
        subtotal: conta.subtotal,
        criadoEm: conta.criadoEm,
        garcom: conta.garcom,
        pedidosNaCozinha: contar('recebido', 'em_preparo'),
        pedidosProntos: contar('pronto'),
      },
    };
  });

  res.json(resultado);
});
