import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import api, { mensagemErro } from "../services/api";
import { rotulo, semestreAtual, situacao } from "../utils/datas";
import { useAuth } from "../contexts/AuthContext";
import CartaoDestaque from "../components/eventos/CartaoDestaque";
import Indicadores from "../components/eventos/Indicadores";
import FaixaSemana from "../components/eventos/FaixaSemana";
import LinhaEvento from "../components/eventos/LinhaEvento";

const ABAS = [
    { id: "proximos", nome: "Próximos", inclui: (s) => s === "proximo" || s === "acontecendo", vazio: "Nenhum evento marcado para os próximos dias." },
    { id: "encerrados", nome: "Encerrados", inclui: (s) => s === "encerrado", vazio: "Nenhum evento encerrado ainda." },
    { id: "cancelados", nome: "Cancelados", inclui: (s) => s === "cancelado", vazio: "Nenhum evento cancelado." },
    { id: "todos", nome: "Todos", inclui: () => true, vazio: "Nenhum evento cadastrado." },
];

const FILTROS = ["busca", "categoria", "curso", "de", "ate", "vagas"];

function VisaoCarregando() {
    return (
        <div className="visao-geral" aria-busy="true">
            <span className="esqueleto" style={{ height: 260, borderRadius: 16 }} />
            <span className="esqueleto" style={{ height: 260, borderRadius: 16 }} />
        </div>
    );
}

function LinhasCarregando() {
    return [1, 2, 3, 4].map((n) => (
        <li key={n} aria-hidden="true" className="linha-evento">
            <span className="esqueleto" style={{ width: 56, height: 60, borderRadius: 12 }} />
            <div>
                <span className="esqueleto" style={{ width: "60%", height: 16 }} />
                <span className="esqueleto" style={{ width: "40%", marginTop: 10 }} />
            </div>
            <span className="esqueleto linha-ocupacao" style={{ height: 8 }} />
        </li>
    ));
}

export default function Eventos() {
    const { usuario, ehOrganizador } = useAuth();
    const [params, setParams] = useSearchParams();
    const [eventos, setEventos] = useState([]);
    const [todos, setTodos] = useState(null);
    const [categorias, setCategorias] = useState([]);
    const [cursos, setCursos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [tentativa, setTentativa] = useState(0);
    const [abaAtual, setAbaAtual] = useState("proximos");
    const [busca, setBusca] = useState(params.get("busca") ?? "");

    const buscaNaUrl = params.get("busca") ?? "";
    const ultimaBusca = useRef(buscaNaUrl);
    const consulta = params.toString();
    const temFiltro = FILTROS.some((nome) => params.get(nome));
    const semestre = semestreAtual();
    const diaEscolhido = params.get("de") && params.get("de") === params.get("ate") ? params.get("de") : null;

    function mudarFiltro(nome, valor) {
        setParams((atuais) => {
            const novos = new URLSearchParams(atuais);
            if (valor) novos.set(nome, valor);
            else novos.delete(nome);
            return novos;
        }, { replace: true });
    }

    function escolherDia(dia) {
        setParams((atuais) => {
            const novos = new URLSearchParams(atuais);
            if (dia) {
                novos.set("de", dia);
                novos.set("ate", dia);
            } else {
                novos.delete("de");
                novos.delete("ate");
            }
            return novos;
        }, { replace: true });
    }

    function limparFiltros() {
        setBusca("");
        ultimaBusca.current = "";
        setParams({}, { replace: true });
    }

    useEffect(() => {
        if (buscaNaUrl !== ultimaBusca.current) {
            ultimaBusca.current = buscaNaUrl;
            setBusca(buscaNaUrl);
        }
    }, [buscaNaUrl]);

    useEffect(() => {
        const espera = setTimeout(() => {
            ultimaBusca.current = busca.trim();
            mudarFiltro("busca", busca.trim());
        }, 300);
        return () => clearTimeout(espera);
    }, [busca]);

    useEffect(() => {
        api.get("/eventos/categorias")
            .then((resposta) => setCategorias(resposta.data))
            .catch(() => setCategorias([]));
        api.get("/cursos/")
            .then((resposta) => setCursos(resposta.data))
            .catch(() => setCursos([]));
    }, []);

    useEffect(() => {
        let ativo = true;
        api.get("/eventos/")
            .then((resposta) => { if (ativo) setTodos(resposta.data); })
            .catch(() => { if (ativo) setTodos([]); });
        return () => { ativo = false; };
    }, [tentativa]);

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
        aba.id === "encerrados"
            ? b.data_inicial.localeCompare(a.data_inicial)
            : a.data_inicial.localeCompare(b.data_inicial)
    );

    return (
        <>
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Semestre {semestre.rotulo}</p>
                    <h1>Eventos</h1>
                    <p>Encontre eventos acadêmicos, inscreva-se e acompanhe as vagas.</p>
                </div>
                {ehOrganizador && (
                    <Link to="/painel/novo" className="botao botao-principal">
                        <Plus size={18} aria-hidden="true" /> Novo evento
                    </Link>
                )}
            </div>

            {todos === null ? (
                <VisaoCarregando />
            ) : (
                <>
                    <div className="visao-geral">
                        <CartaoDestaque eventos={todos} />
                        <Indicadores eventos={todos} />
                    </div>
                    <FaixaSemana eventos={todos} diaEscolhido={diaEscolhido} onEscolher={escolherDia} />
                </>
            )}

            <section className="painel" aria-labelledby="titulo-lista">
                <div className="painel-cabecalho">
                    <h2 id="titulo-lista">Agenda de eventos</h2>
                    {!esqueleto && !erro && (
                        <span className="total">{linhas.length} {linhas.length === 1 ? "evento" : "eventos"}</span>
                    )}
                </div>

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

                {erro ? (
                    <div className="erro lista-eventos" role="alert">
                        <span>Não foi possível carregar os eventos. {erro}</span>
                        <button className="botao-texto" onClick={temFiltro ? limparFiltros : () => setTentativa((t) => t + 1)}>
                            {temFiltro ? "Limpar filtros" : "Tentar de novo"}
                        </button>
                    </div>
                ) : !esqueleto && linhas.length === 0 ? (
                    <p className="vazio lista-eventos">
                        {temFiltro ? "Nenhum evento encontrado com esses filtros." : aba.vazio}
                    </p>
                ) : (
                    <ul className="lista-eventos" aria-busy={carregando}>
                        {esqueleto ? <LinhasCarregando /> : linhas.map((evento) => <LinhaEvento key={evento.id} evento={evento} />)}
                    </ul>
                )}
            </section>
        </>
    );
}