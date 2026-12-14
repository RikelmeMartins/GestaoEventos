import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GraduationCap, LogOut, Pencil, Plus, Search, ShieldCheck, Trash2, Users } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import api, { errosDosCampos, mensagemErro } from "../services/api";
import { iniciais } from "../utils/texto";

const PERFIS = [
    { id: "participante", nome: "Participante" },
    { id: "organizador", nome: "Organizador" },
    { id: "administrador", nome: "Administrador" },
];

const nomePerfil = (id) => PERFIS.find((p) => p.id === id)?.nome ?? id;

function Usuarios() {
    const { usuario: eu } = useAuth();
    const [usuarios, setUsuarios] = useState([]);
    const [busca, setBusca] = useState("");
    const [termo, setTermo] = useState("");
    const [perfil, setPerfil] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [aviso, setAviso] = useState("");
    const [ocupado, setOcupado] = useState(null);

    useEffect(() => {
        const espera = setTimeout(() => setTermo(busca.trim()), 300);
        return () => clearTimeout(espera);
    }, [busca]);

    useEffect(() => {
        let ativo = true;
        setCarregando(true);
        api.get("/usuarios/", { params: { busca: termo || undefined, perfil: perfil || undefined } })
            .then(({ data }) => { if (ativo) { setUsuarios(data); setErro(""); } })
            .catch((err) => { if (ativo) setErro(mensagemErro(err)); })
            .finally(() => { if (ativo) setCarregando(false); });
        return () => { ativo = false; };
    }, [termo, perfil]);

    async function alterarPerfil(u, novo) {
        if (!window.confirm(`Mudar ${u.nome} para ${nomePerfil(novo)}? A pessoa precisará entrar de novo.`)) return;
        setErro("");
        setAviso("");
        setOcupado(u.id);
        try {
            const { data } = await api.patch(`/usuarios/${u.id}/perfil`, { perfil: novo });
            setUsuarios((lista) => lista.map((x) => (x.id === data.id ? data : x)));
            setAviso(`${data.nome} agora é ${nomePerfil(data.perfil)}.`);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setOcupado(null);
        }
    }

    async function encerrarSessoes(u) {
        if (!window.confirm(`Encerrar todas as sessões de ${u.nome}? Ela será desconectada de todos os aparelhos.`)) return;
        setErro("");
        setAviso("");
        setOcupado(u.id);
        try {
            const { data } = await api.post(`/usuarios/${u.id}/encerrar-sessoes`);
            setAviso(data.mensagem);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setOcupado(null);
        }
    }

    return (
        <section className="painel secao-admin" aria-label="Usuários" aria-busy={carregando}>
            <div className="barra-filtros">
                <span className="campo-lupa">
                    <Search size={16} aria-hidden="true" />
                    <input
                        className="busca"
                        type="search"
                        placeholder="Buscar por nome ou e-mail"
                        aria-label="Buscar usuários"
                        maxLength={100}
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />
                </span>
                <select className="filtro" aria-label="Perfil" value={perfil} onChange={(e) => setPerfil(e.target.value)}>
                    <option value="">Todos os perfis</option>
                    {PERFIS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
                {!carregando && <span className="total">{usuarios.length} {usuarios.length === 1 ? "usuário" : "usuários"}</span>}
            </div>

            {aviso && <p className="sucesso" role="status">{aviso}</p>}
            {erro && <p className="erro" role="alert">{erro}</p>}

            {!carregando && usuarios.length === 0 ? (
                <p className="vazio">Nenhum usuário encontrado.</p>
            ) : (
                <div className="rolagem-x">
                    <table className="tabela-dados">
                        <thead>
                            <tr>
                                <th>Usuário</th>
                                <th>Curso</th>
                                <th>2FA</th>
                                <th>Perfil</th>
                                <th><span className="sr-only">Ações</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {usuarios.map((u) => {
                                const souEu = u.id === eu.id;
                                return (
                                    <tr key={u.id}>
                                        <td>
                                            <div className="pessoa">
                                                <span className="avatar" aria-hidden="true">{iniciais(u.nome)}</span>
                                                <div>
                                                    <strong>
                                                        {u.nome}
                                                        {souEu && <span className="pilula selo-voce">você</span>}
                                                    </strong>
                                                    <span>{u.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{u.curso?.sigla ?? "—"}</td>
                                        <td>
                                            {u.dois_fatores_ativo
                                                ? <span className="pilula positivo"><ShieldCheck size={13} aria-hidden="true" /> Ativa</span>
                                                : <span className="pilula">Não</span>}
                                        </td>
                                        <td>
                                            <select
                                                className="filtro"
                                                aria-label={`Perfil de ${u.nome}`}
                                                value={u.perfil}
                                                disabled={souEu || ocupado === u.id}
                                                onChange={(e) => alterarPerfil(u, e.target.value)}
                                            >
                                                {PERFIS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                                            </select>
                                        </td>
                                        <td className="num">
                                            {!souEu && (
                                                <button
                                                    className="botao-icone"
                                                    onClick={() => encerrarSessoes(u)}
                                                    disabled={ocupado === u.id}
                                                    title="Encerrar sessões"
                                                    aria-label={`Encerrar sessões de ${u.nome}`}
                                                >
                                                    <LogOut size={16} aria-hidden="true" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

function Cursos() {
    const [cursos, setCursos] = useState([]);
    const [novo, setNovo] = useState({ nome: "", sigla: "" });
    const [editando, setEditando] = useState(null);
    const [campos, setCampos] = useState({});
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [aviso, setAviso] = useState("");

    async function carregar() {
        try {
            const { data } = await api.get("/cursos/");
            setCursos(data);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregar();
    }, []);

    function limpar() {
        setErro("");
        setAviso("");
        setCampos({});
    }

    async function criar(e) {
        e.preventDefault();
        limpar();
        try {
            const { data } = await api.post("/cursos/", novo);
            setNovo({ nome: "", sigla: "" });
            setAviso(`Curso ${data.nome} (${data.sigla}) criado.`);
            await carregar();
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        }
    }

    async function salvar(e) {
        e.preventDefault();
        limpar();
        try {
            const { data } = await api.put(`/cursos/${editando.id}`, { nome: editando.nome, sigla: editando.sigla });
            setEditando(null);
            setAviso(`Curso ${data.nome} (${data.sigla}) atualizado.`);
            await carregar();
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        }
    }

    async function excluir(curso) {
        if (!window.confirm(`Excluir o curso ${curso.nome}?`)) return;
        limpar();
        try {
            await api.delete(`/cursos/${curso.id}`);
            setAviso(`Curso ${curso.nome} excluído.`);
            await carregar();
        } catch (error) {
            setErro(mensagemErro(error));
        }
    }

    function comecarEdicao(curso) {
        limpar();
        setEditando({ ...curso });
    }

    return (
        <div className="grade-cursos">
            <form className="painel form-curso" onSubmit={criar}>
                <h2><Plus size={18} aria-hidden="true" /> Novo curso</h2>
                <label className="campo">
                    Nome do curso
                    <input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} required maxLength={120} />
                    {!editando && campos.nome && <span className="erro-campo">{campos.nome[0]}</span>}
                </label>
                <label className="campo">
                    Sigla
                    <input value={novo.sigla} onChange={(e) => setNovo({ ...novo, sigla: e.target.value })} required maxLength={10} />
                    {!editando && campos.sigla && <span className="erro-campo">{campos.sigla[0]}</span>}
                </label>
                <button className="botao botao-principal">Criar curso</button>
            </form>

            <section className="painel secao-admin" aria-labelledby="titulo-cursos" aria-busy={carregando}>
                <div className="painel-cabecalho">
                    <h2 id="titulo-cursos">Cursos cadastrados</h2>
                    {!carregando && <span className="total">{cursos.length}</span>}
                </div>

                {aviso && <p className="sucesso" role="status">{aviso}</p>}
                {erro && <p className="erro" role="alert">{erro}</p>}

                {!carregando && cursos.length === 0 ? (
                    <p className="vazio">Nenhum curso cadastrado.</p>
                ) : (
                    <ul className="lista-cursos">
                        {cursos.map((c) => editando?.id === c.id ? (
                            <li key={c.id}>
                                <form className="linha-curso" onSubmit={salvar}>
                                    <input
                                        className="filtro nome-curso"
                                        aria-label="Nome do curso"
                                        value={editando.nome}
                                        onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                                        required
                                        maxLength={120}
                                    />
                                    <input
                                        className="filtro sigla"
                                        aria-label="Sigla"
                                        value={editando.sigla}
                                        onChange={(e) => setEditando({ ...editando, sigla: e.target.value })}
                                        required
                                        maxLength={10}
                                    />
                                    <button className="botao botao-principal">Salvar</button>
                                    <button type="button" className="botao-texto" onClick={() => setEditando(null)}>Cancelar</button>
                                </form>
                                {(campos.nome || campos.sigla) && (
                                    <p className="erro-campo">{(campos.nome ?? campos.sigla)[0]}</p>
                                )}
                            </li>
                        ) : (
                            <li key={c.id} className="linha-curso">
                                <span className="curso-info">
                                    <span className="sigla-curso">{c.sigla}</span>
                                    {c.nome}
                                </span>
                                <span className="acoes-linha">
                                    <button
                                        className="botao-icone"
                                        onClick={() => comecarEdicao(c)}
                                        title="Editar"
                                        aria-label={`Editar ${c.nome}`}
                                    >
                                        <Pencil size={16} aria-hidden="true" />
                                    </button>
                                    <button
                                        className="botao-icone perigo"
                                        onClick={() => excluir(c)}
                                        title="Excluir"
                                        aria-label={`Excluir ${c.nome}`}
                                    >
                                        <Trash2 size={16} aria-hidden="true" />
                                    </button>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

export default function Admin() {
    const [params, setParams] = useSearchParams();
    const aba = params.get("aba") === "cursos" ? "cursos" : "usuarios";

    return (
        <>
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Sistema</p>
                    <h1>Administração</h1>
                    <p>Usuários, perfis e cursos do sistema.</p>
                </div>
            </div>

            <div className="abas abas-admin" role="tablist">
                <button role="tab" aria-selected={aba === "usuarios"} onClick={() => setParams({}, { replace: true })}>
                    <Users size={16} aria-hidden="true" /> Usuários
                </button>
                <button role="tab" aria-selected={aba === "cursos"} onClick={() => setParams({ aba: "cursos" }, { replace: true })}>
                    <GraduationCap size={16} aria-hidden="true" /> Cursos
                </button>
            </div>

            {aba === "usuarios" ? <Usuarios /> : <Cursos />}
        </>
    );
}