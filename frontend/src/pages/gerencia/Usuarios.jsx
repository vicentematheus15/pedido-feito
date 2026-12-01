import { useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { api } from '../../services/api.js';
import { useDados } from '../../hooks/useDados.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useAviso } from '../../contexts/AvisoContext.jsx';
import { Botao, Campo, Cartao, Carregando, Etiqueta, Interruptor, Modal, Selecao, TituloPagina } from '../../components/ui.jsx';
import { PERFIS } from '../../utils/perfis.js';

const CORES_PERFIL = { garcom: 'laranja', cozinha: 'amarelo', caixa: 'roxo', gerente: 'azul' };
const VAZIO = { id: null, nome: '', login: '', senha: '', perfil: 'garcom' };

// Cadastro de usuários e perfis de acesso
export default function Usuarios() {
  const { usuario: eu } = useAuth();
  const aviso = useAviso();
  const { dados: usuarios, carregando, recarregar } = useDados('/usuarios');
  const [emEdicao, setEmEdicao] = useState(null);
  const [salvando, setSalvando] = useState(false);

  async function executar(acao, mensagem) {
    setSalvando(true);
    try {
      await acao();
      if (mensagem) aviso.sucesso(mensagem);
      await recarregar();
      return true;
    } catch (falha) {
      aviso.erro(falha.message);
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function salvar(e) {
    e.preventDefault();
    const { id, nome, login, senha, perfil } = emEdicao;
    const corpo = { nome, login, perfil, ...(senha && { senha }) };
    const ok = await executar(
      () => (id ? api.put(`/usuarios/${id}`, corpo) : api.post('/usuarios', corpo)),
      id ? 'Usuário atualizado' : 'Usuário criado',
    );
    if (ok) setEmEdicao(null);
  }

  if (carregando) return <Carregando />;

  return (
    <>
      <TituloPagina titulo="Usuários" subtitulo={`${usuarios.filter((u) => u.ativo).length} ativos`}>
        <Botao icone={UserPlus} onClick={() => setEmEdicao(VAZIO)}>
          Novo usuário
        </Botao>
      </TituloPagina>

      <Cartao className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-2">Nome</th>
              <th className="px-4 py-2">Login</th>
              <th className="px-4 py-2">Perfil</th>
              <th className="px-4 py-2">Ativo</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {usuarios.map((u) => (
              <tr key={u.id} className={u.ativo ? '' : 'text-stone-400'}>
                <td className="px-4 py-3 font-medium">
                  {u.nome}
                  {u.id === eu.id && <span className="ml-2 text-xs font-normal text-stone-500">(você)</span>}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{u.login}</td>
                <td className="px-4 py-3">
                  <Etiqueta cor={CORES_PERFIL[u.perfil]}>{PERFIS[u.perfil].nome}</Etiqueta>
                </td>
                <td className="px-4 py-3">
                  <Interruptor
                    ligado={u.ativo}
                    rotulo={u.ativo ? 'Desativar usuário' : 'Ativar usuário'}
                    desabilitado={u.id === eu.id || salvando}
                    aoMudar={(ativo) => executar(() => api.put(`/usuarios/${u.id}`, { ativo }), ativo ? 'Usuário ativado' : 'Usuário desativado')}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setEmEdicao({ id: u.id, nome: u.nome, login: u.login, senha: '', perfil: u.perfil })}
                    className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
                    aria-label={`Editar ${u.nome}`}
                  >
                    <Pencil size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>

      <Modal aberto={Boolean(emEdicao)} titulo={emEdicao?.id ? 'Editar usuário' : 'Novo usuário'} aoFechar={() => setEmEdicao(null)}>
        {emEdicao && (
          <form onSubmit={salvar} className="flex flex-col gap-4">
            <Campo
              rotulo="Nome"
              name="nomeUsuario"
              value={emEdicao.nome}
              onChange={(e) => setEmEdicao({ ...emEdicao, nome: e.target.value })}
              maxLength={80}
              required
              autoFocus
            />
            <div className="grid grid-cols-2 gap-3">
              <Campo
                rotulo="Login"
                name="loginUsuario"
                autoCapitalize="none"
                value={emEdicao.login}
                onChange={(e) => setEmEdicao({ ...emEdicao, login: e.target.value })}
                maxLength={40}
                required
              />
              <Selecao
                rotulo="Perfil"
                name="perfil"
                value={emEdicao.perfil}
                disabled={emEdicao.id === eu.id}
                onChange={(e) => setEmEdicao({ ...emEdicao, perfil: e.target.value })}
              >
                {Object.entries(PERFIS).map(([chave, { nome }]) => (
                  <option key={chave} value={chave}>
                    {nome}
                  </option>
                ))}
              </Selecao>
            </div>
            <Campo
              rotulo={emEdicao.id ? 'Nova senha (deixe em branco para manter)' : 'Senha'}
              name="senhaUsuario"
              type="password"
              autoComplete="new-password"
              value={emEdicao.senha}
              onChange={(e) => setEmEdicao({ ...emEdicao, senha: e.target.value })}
              minLength={6}
              required={!emEdicao.id}
              dica="Mínimo de 6 caracteres"
            />
            <Botao type="submit" carregando={salvando}>
              Salvar
            </Botao>
          </form>
        )}
      </Modal>
    </>
  );
}
