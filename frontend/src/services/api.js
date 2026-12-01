// Comunicação com a API. Todas as chamadas passam por aqui, que:
// - adiciona o token de login no cabeçalho;
// - converte a resposta de JSON;
// - transforma respostas de erro em exceções com a mensagem da API.

const CHAVE_TOKEN = 'pedido-feito:token';

export const tokenSalvo = {
  ler: () => localStorage.getItem(CHAVE_TOKEN),
  salvar: (token) => localStorage.setItem(CHAVE_TOKEN, token),
  apagar: () => localStorage.removeItem(CHAVE_TOKEN),
};

// Função chamada quando a API responde 401 (token expirado/inválido)
let aoExpirarSessao = () => {};
export function definirAoExpirarSessao(funcao) {
  aoExpirarSessao = funcao;
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const token = tokenSalvo.ler();
  const cabecalhos = {};
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (token) cabecalhos.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor');
  }

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    if (resposta.status === 401 && token) aoExpirarSessao();
    throw new Error(dados?.erro || `Erro ${resposta.status} na comunicação com o servidor`);
  }
  return dados;
}

api.get = (caminho) => api(caminho);
api.post = (caminho, corpo = {}) => api(caminho, { metodo: 'POST', corpo });
api.put = (caminho, corpo = {}) => api(caminho, { metodo: 'PUT', corpo });
api.patch = (caminho, corpo = {}) => api(caminho, { metodo: 'PATCH', corpo });
api.delete = (caminho) => api(caminho, { metodo: 'DELETE' });
