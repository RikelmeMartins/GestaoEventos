import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { mensagemErro } from "../services/api";
import { MESES, NOMES_SITUACAO, diasAte, periodo, rotulo, situacao } from "../utils/datas";
import FaixaSemestre from "../components/FaixaSemestre";
import { useAuth } from "../contexts/AuthContext";

const ABAS = [
    { id: "proximos", nome: "Próximos", inclui: (s) => s === "proximo" || s === "acontecendo", vazio: "Nenhum evento marcado para os próximos dias." },
    { id: "encerrados", nome: "Encerrados", inclui: (s) => s === "encerrado", vazio: "Nenhum evento encerrado ainda." },
    { id: "cancelados", nome: "Cancelados", inclui: (s) => s === "cancelado", vazio: "Nenhum evento cancelado." },
    { id: "todos", nome: "Todos", inclui: () => true, vazio: "Nenhum evento cadastrado." },
];

const FILTROS = ["busca", "categoria", "curso", "de", "ate", "vagas"];

function quandoComeca(iso) {
    const dias = diasAte(iso);
    const d = new Date(iso);
    if (dias === 0) return "hoje";
    if (dias === 1) return "amanhã";
    return `em ${dias} dias (${d.getDate()} ${MESES[d.getMonth()]})`;
}

function Destaque({ eventos }) {
    const atual = eventos.find((e) => situacao(e) === "acontecendo");
    if (atual) return <p>Acontecendo agora: <strong>{atual.titulo}</strong>, em {atual.local}.</p>;

    const proximo = eventos.find((e) => situacao(e) === "proximo");
    if (proximo) return <p>Próximo: <strong>{proximo.titulo}</strong>, {quandoComeca(proximo.data_inicial)}.</p>;

    return <p>Nenhum evento marcado para os próximos meses.</p>;
}

function LinhasCarregando() {
    return [1, 2, 3, 4].map((n) => (
        <tr key={n} aria-hidden="true">
            <td className="col-evento"><span className="esqueleto" style={{ width: 260 }} /></td>
            <td className="col-quando"><span className="esqueleto" style={{ width: 120 }} /></td>
            <td className="col-local"><span className="esqueleto" style={{ width: 110 }} /></td>
            <td className="col-atividades num"><span className="esqueleto" style={{ width: 24, marginLeft: "auto" }} /></td>
            <td className="col-vagas num"><span className="esqueleto" style={{ width: 32, marginLeft: "auto" }} /></td>
        </tr>
    ));
}

export default function Eventos() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [eventos, setEventos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [tentativa, setTentativa] = useState(0);
    const [abaAtual, setAbaAtual] = useState("proximos");
    const [busca, setBusca] = useState(params.get("busca") ?? "");
    const buscaNaUrl = params.get("busca") ?? "";
    const ultimaBusca = useRef(buscaNaUrl);

    useEffect(() => {
        if (buscaNaUrl !== ultimaBusca.current) {
            ultimaBusca.current = buscaNaUrl;
            setBusca(buscaNaUrl);
        }
    }, [buscaNaUrl]);
    
    const { usuario } = useAuth();
    const [cursos, setCursos] = useState([]);

    const consulta = params.toString();
    const temFiltro = FILTROS.some((nome) => params.get(nome));

    function mudarFiltro(nome, valor) {
        setParams((atuais) => {
            const novos = new URLSearchParams(atuais);
            if (valor) novos.set(nome, valor);
            else novos.delete(nome);
            return novos;
        }, { replace: true });
    }

    function limparFiltros() {
        setBusca("");
        setParams({}, { replace: true });
    }

    useEffect(() => {
        api.get("/eventos/categorias")
            .then((resposta) => setCategorias(resposta.data))
            .catch(() => setCategorias([]));
    }, []);

    useEffect(() => {
        api.get("/cursos/")
            .then((resposta) => setCursos(resposta.data))
            .catch(() => setCursos([]));
    }, []);

    useEffect(() => {
        const espera = setTimeout(() => mudarFiltro("busca", busca.trim()), 300);
        return () => clearTimeout(espera);
    }, [busca]);

    useEffect(() => {
        let ativo = true;
        setCarregando(true);
        setErro("");
        api.get(`/eventos/?${consulta}`)
            .then((resposta) => { if (ativo) setEventos(resposta.data); })
            .catch((err) => { if (ativo) setErro(mensagemErro(err)); })
            .finally(() => { if (ativo) setCarregando(false); });
        return () => { ativo = false; };
    }, [consulta, tentativa]);

    const esqueleto = carregando && eventos.length === 0;
    const aba = ABAS.find((a) => a.id === abaAtual);
    const daAba = (a) => eventos.filter((e) => a.inclui(situacao(e)));
    const linhas = daAba(aba).sort((a, b) =>
        aba.id === "encerrados" ? b.data_inicial.localeCompare(a.data_inicial) : a.data_inicial.localeCompare(b.data_inicial)
    );

    return (
        <>
            <div className="titulo">
                <div>
                    <h1>Eventos</h1>
                    {!esqueleto && !erro && !temFiltro && (
                        <Destaque eventos={[...eventos].sort((a, b) => a.data_inicial.localeCompare(b.data_inicial))} />
                    )}
                </div>
            </div>

            {erro ? (
                <div className="erro" role="alert">
                    <span>Não foi possível carregar os eventos. {erro}</span>
                    <button className="botao-texto" onClick={temFiltro ? limparFiltros : () => setTentativa((t) => t + 1)}>
                        {temFiltro ? "Limpar filtros" : "Tentar de novo"}
                    </button>
                </div>
            ) : (
            <>
            {esqueleto ? (
                <section className="painel semestre" aria-busy="true">
                    <span className="esqueleto" style={{ width: 240, height: 20, marginBottom: 16 }} />
                    <span className="esqueleto" style={{ height: 180 }} />
                </section>
            ) : (
                <FaixaSemestre eventos={eventos} />
            )}
            <section aria-label="Lista de eventos">
                <div className="abas" role="tablist">
                    {ABAS.map((a) => (
                    <button key={a.id} role="tab" aria-selected={a.id === abaAtual} onClick={() => setAbaAtual(a.id)}>
                        {a.nome}
                        {!esqueleto && <span className="contagem num">{daAba(a).length}</span>}
                    </button>
                    ))}
                </div>

                <div className="filtros">
                    <input
                        className="busca"
                        type="search"
                        placeholder="Buscar por nome, local ou categoria"
                        aria-label="Buscar eventos"
                        maxLength={100}
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                    />

                    <select
                        className="filtro"
                        aria-label="Curso"
                        value={params.get("curso") ?? ""}
                        onChange={(e) => mudarFiltro("curso", e.target.value)}
                    >
                        <option value="">Todos os cursos</option>
                        {cursos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>

                    {usuario?.curso && params.get("curso") !== String(usuario.curso.id) && (
                        <button className="botao" onClick={() => mudarFiltro("curso", String(usuario.curso.id))}>
                            Do meu curso ({usuario.curso.sigla})
                        </button>
                    )}

                    <select
                        className="filtro"
                        aria-label="Categoria"
                        value={params.get("categoria") ?? ""}
                        onChange={(e) => mudarFiltro("categoria", e.target.value)}
                    >
                        <option value="">Todas as categorias</option>
                        {categorias.map((c) => <option key={c} value={c}>{rotulo(c)}</option>)}
                    </select>

                    <label className="filtro-data">
                        De
                        <input type="date" value={params.get("de") ?? ""} onChange={(e) => mudarFiltro("de", e.target.value)} />
                    </label>

                    <label className="filtro-data">
                        Até
                        <input
                            type="date"
                            min={params.get("de") ?? undefined}
                            value={params.get("ate") ?? ""}
                            onChange={(e) => mudarFiltro("ate", e.target.value)}
                        />
                    </label>

                    <label className="filtro-check">
                        <input
                            type="checkbox"
                            checked={params.get("vagas") === "true"}
                            onChange={(e) => mudarFiltro("vagas", e.target.checked ? "true" : "")}
                        />
                        Só com vagas
                    </label>

                    {temFiltro && <button className="botao-texto" onClick={limparFiltros}>Limpar filtros</button>}
                </div>

                <div className="ferramentas">
                    {!esqueleto && <span className="total">{linhas.length} {linhas.length === 1 ? "evento" : "eventos"}</span>}
                </div>

                {!esqueleto && linhas.length === 0 ? (
                    <p className="vazio">{temFiltro ? "Nenhum evento encontrado com esses filtros." : aba.vazio}</p>
                ) : (
                <table className="tabela" aria-busy={carregando}>
                    <thead>
                        <tr>
                            <th>Evento</th>
                            <th>Quando</th>
                            <th>Local</th>
                            <th className="num">Atividades</th>
                            <th className="num">Vagas</th>
                        </tr>
                    </thead>
                    <tbody>
                        {esqueleto ? <LinhasCarregando /> : linhas.map((evento) => {
                            const s = situacao(evento);
                            return (
                                <tr key={evento.id} onClick={() => navigate(`/eventos/${evento.id}`)}>
                                    <td className="col-evento">
                                        <div className="evento-nome">
                                            <Link to={`/eventos/${evento.id}`} onClick={(e) => e.stopPropagation()}>{evento.titulo}</Link>
                                            {aba.id === "todos" && s !== "proximo" && <span className={`pilula ${s}`}>{NOMES_SITUACAO[s]}</span>}
                                            {aba.id === "proximos" && s === "acontecendo" && <span className="pilula acontecendo">{NOMES_SITUACAO[s]}</span>}
                                        </div>
                                        <p className="sublinha">
                                            {rotulo(evento.categoria)} · {evento.curso?.sigla ?? "Todos os cursos"} · {evento.organizador?.nome ?? "—"}
                                        </p>
                                    </td>
                                    <td className="col-quando">{periodo(evento.data_inicial, evento.data_fim)}</td>
                                    <td className="col-local">{evento.local}</td>
                                    <td className="col-atividades num">
                                        {evento.atividades.length}<span className="unidade so-celular"> {evento.atividades.length === 1 ? "atividade" : "atividades"}</span>
                                    </td>
                                    <td className="col-vagas num">
                                        {evento.vagas}<span className="unidade so-celular"> vagas</span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                )}
            </section>
            </>
            )}
        </>
    );
}