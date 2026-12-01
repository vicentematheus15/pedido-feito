// Erro "esperado" da aplicação, com o código HTTP que deve ser devolvido.
// Ex.: throw new ErroApi(404, 'Mesa não encontrada')
export class ErroApi extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}
