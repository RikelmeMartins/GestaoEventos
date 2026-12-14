import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    CalendarClock, CalendarDays, CalendarPlus, Clock, Gauge, MapPin, Pencil, Plus, UserRound, Users,
} from "lucide-react";
import FolhaCalendario from "../components/FolhaCalendario";
import BarraOcupacao from "../components/eventos/BarraOcupacao";
import { useAuth } from "../contexts/AuthContext";
import api, { mensagemErro } from "../services/api";
import { NOMES_SITUACAO, periodo, situacao } from "../utils/datas";
import { ocupacao } from "../utils/eventos";

const ABAS = [
    { id: "ativos", nome: "Próximos e em andamento", vazio: "Nenhum evento próximo ou em andamento." },
    { id: "encerrados", nome: "Encerrados", vazio: "Nenhum evento encerrado ainda." },
    { id: "cancelados", nome: "Cancelados", vazio: "Nenhum evento cancelado." },
];

function grupo(evento) {
    const s = situacao(evento);
    if (s === "cancelado") return "cancelados";
    return s === "encerrado" ? "encerrados" : "ativos";
}

function LinhaGestao({ evento, mostrarOrganizador }) {
    const s = situacao(evento);
    const aberto = s === "proximo" || s === "acontecendo";

    return (
        <li className="linha-evento linha-gestao">
            <FolhaCalendario data={evento.data_inicial} situacao={s} />

            <div className="linha-info">
                <div className="linha-titulo">
                    <Link to={`/eventos/${evento.id}`} className="link-evento">{evento.titulo}</Link>
                    {s !== "proximo" && <span className={`pilula ${s}`}>{NOMES_SITUACAO[s]}</span>}
                </div>
                <p className="linha-meta">
                    <span><Clock size={14} aria-hidden="true" /> {periodo(evento.data_inicial, evento.data_fim)}</span>
                    <span><MapPin size={14} aria-hidden="true" /> {evento.local}</span>
                    {mostrarOrganizador && evento.organizador && (
                        <span><UserRound size={14} aria-hidden="true" /> {evento.organizador.nome}</span>
                    )}
                </p>
            </div>

            <div className="linha-ocupacao">
                <BarraOcupacao evento={evento} />
            </div>

            <div className="acoes-linha">
                <Link
                    to={`/painel/eventos/${evento.id}/inscritos`}
                    className="botao-icone"
                    title="Inscritos e presença"
                    aria-label={`Inscritos e presença de ${evento.titulo}`}
                >
                    <Users size={18} aria-hidden="true" />
                </Link>
                {aberto && (
                    <Link
                        to={`/painel/eventos/${evento.id}/atividades/nova`}
                        className="botao-icone"
                        title="Nova atividade"
                        aria-label={`Nova atividade em ${evento.titulo}`}
                    >
                        <CalendarPlus size={18} aria-hidden="true" />
                    </Link>
                )}
                {s !== "cancelado" && (
                    <Link
                        to={`/painel/eventos/${evento.id}/editar`}
                        className="botao-icone"
                        title="Editar evento"
                        aria-label={`Editar ${evento.titulo}`}
                    >
                        <Pencil size={18} aria-hidden="true" />
                    </Link>
                )}
            </div>
        </li>
    );
}

export default function Painel() {
    const { usuario, ehAdmin } = useAuth();
    const [eventos, setEventos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [abaAtual, setAbaAtual] = useState("ativos");

    useEffect(() => {
        api.get("/eventos/")
            .then((resposta) => setEventos(resposta.data))
            .catch((err) => setErro(mensagemErro(err)))
            .finally(() => setCarregando(false));
    }, []);

    const meus = ehAdmin ? eventos : eventos.filter((e) => e.organizador?.id === usuario.id);
    const daAba = (id) => meus.filter((e) => grupo(e) === id);

    const aba = ABAS.find((a) => a.id === abaAtual);
    const lista = daAba(abaAtual).sort((a, b) =>
        abaAtual === "ativos"
            ? a.data_inicial.localeCompare(b.data_inicial)
            : b.data_inicial.localeCompare(a.data_inicial)
    );

    const ativos = daAba("ativos");
    const validos = meus.filter((e) => grupo(e) !== "cancelados");
    const totalInscritos = validos.reduce((soma, e) => soma + ocupacao(e).inscritos, 0);
    const ocupacaoMedia = ativos.length
        ? Math.round(ativos.reduce((soma, e) => soma + ocupacao(e).pct, 0) / ativos.length)
        : 0;

    const indicadores = [
        { nome: ehAdmin ? "Eventos no sistema" : "Eventos criados", valor: meus.length, icone: CalendarDays, cor: "" },
        { nome: "Próximos e em andamento", valor: ativos.length, icone: CalendarClock, cor: "verde" },
        { nome: "Inscrições ativas", valor: totalInscritos, icone: Users, cor: "amarelo" },
        { nome: "Ocupação média (ativos)", valor: `${ocupacaoMedia}%`, icone: Gauge, cor: "rosa" },
    ];

    return (
        <>
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Organização</p>
                    <h1>Meus eventos</h1>
                    <p>{ehAdmin ? "Todos os eventos do sistema." : "Os eventos que você organiza."}</p>
                </div>
                <Link to="/painel/novo" className="botao botao-principal">
                    <Plus size={16} aria-hidden="true" /> Novo evento
                </Link>
            </div>

            {erro ? (
                <div className="erro" role="alert"><span>{erro}</span></div>
            ) : (
                <>
                    {!carregando && (
                        <ul className="kpis kpis-linha" aria-label="Resumo dos seus eventos">
                            {indicadores.map(({ nome, valor, icone: Icone, cor }) => (
                                <li key={nome} className="kpi">
                                    <span className={`kpi-icone ${cor}`}><Icone size={18} aria-hidden="true" /></span>
                                    <span className="kpi-rotulo">{nome}</span>
                                    <strong className="kpi-valor num">{valor}</strong>
                                </li>
                            ))}
                        </ul>
                    )}

                    <section className="painel" aria-label="Eventos" aria-busy={carregando}>
                        <div className="abas" role="tablist">
                            {ABAS.map((a) => (
                                <button key={a.id} role="tab" aria-selected={a.id === abaAtual} onClick={() => setAbaAtual(a.id)}>
                                    {a.nome}
                                    {!carregando && <span className="contagem num">{daAba(a.id).length}</span>}
                                </button>
                            ))}
                        </div>

                        {carregando ? (
                            <div className="lista-eventos">
                                <span className="esqueleto" style={{ height: 88, borderRadius: 14 }} />
                                <span className="esqueleto" style={{ height: 88, borderRadius: 14 }} />
                            </div>
                        ) : meus.length === 0 ? (
                            <p className="vazio lista-eventos">
                                {ehAdmin ? "Nenhum evento cadastrado." : "Você ainda não criou nenhum evento."}
                            </p>
                        ) : lista.length === 0 ? (
                            <p className="vazio lista-eventos">{aba.vazio}</p>
                        ) : (
                            <ul className="lista-eventos">
                                {lista.map((evento) => (
                                    <LinhaGestao key={evento.id} evento={evento} mostrarOrganizador={ehAdmin} />
                                ))}
                            </ul>
                        )}
                    </section>
                </>
            )}
        </>
    );
}