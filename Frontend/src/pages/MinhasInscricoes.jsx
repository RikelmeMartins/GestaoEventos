import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BadgeCheck, CalendarCheck, CalendarClock, Clock, Download, Info, MapPin, Percent, Timer, XCircle,
} from "lucide-react";
import FolhaCalendario from "../components/FolhaCalendario";
import api, { mensagemErro, mensagemErroArquivo } from "../services/api";
import { baixarCertificado } from "../services/certificados";
import { NOMES_SITUACAO, periodo, situacao } from "../utils/datas";

const ABAS = [
    { id: "proximas", nome: "Próximas", vazio: "Você não tem inscrições em eventos que ainda vão acontecer." },
    { id: "encerradas", nome: "Encerradas", vazio: "Nenhum evento em que você se inscreveu terminou ainda." },
    { id: "canceladas", nome: "Canceladas", vazio: "Nenhuma inscrição cancelada." },
];

function grupo(inscricao) {
    if (inscricao.status === "cancelada" || inscricao.evento.status === "cancelado") return "canceladas";
    return situacao(inscricao.evento) === "encerrado" ? "encerradas" : "proximas";
}

function BarraFrequencia({ valor, minimo }) {
    const atingiu = valor > 0 && valor >= minimo;
    return (
        <div className={`frequencia${atingiu ? " atingiu" : ""}`}>
            <div className="ocupacao-texto">
                <span>Frequência <strong>{valor}%</strong></span>
                {minimo > 0 && <span>mínimo {minimo}%</span>}
            </div>
            <div
                className="ocupacao-trilho frequencia-trilho"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={valor}
                aria-label={`Frequência: ${valor}%${minimo > 0 ? `, mínimo ${minimo}%` : ""}`}
            >
                <span style={{ width: `${valor}%` }} />
                {minimo > 0 && <i className="marca-minimo" style={{ left: `${minimo}%` }} aria-hidden="true" />}
            </div>
        </div>
    );
}

function CartaoInscricao({ inscricao, ocupado, onBaixar, onCancelar }) {
    const { evento } = inscricao;
    const g = grupo(inscricao);
    const s = situacao(evento);
    const mostrarFrequencia = g === "encerradas" || (g === "proximas" && s === "acontecendo");

    let pilula = null;
    if (g === "canceladas") {
        pilula = (
            <span className="pilula cancelado">
                {inscricao.status === "cancelada" ? "Inscrição cancelada" : "Evento cancelado"}
            </span>
        );
    } else if (s !== "proximo") {
        pilula = <span className={`pilula ${s}`}>{NOMES_SITUACAO[s]}</span>;
    }

    return (
        <li className="cartao-inscricao">
            <FolhaCalendario data={evento.data_inicial} situacao={g === "canceladas" ? "cancelado" : s} />

            <div className="info">
                <div className="linha-titulo">
                    <Link to={`/eventos/${evento.id}`} className="link-evento">{evento.titulo}</Link>
                    {pilula}
                </div>
                <p className="linha-meta">
                    <span><Clock size={14} aria-hidden="true" /> {periodo(evento.data_inicial, evento.data_fim)}</span>
                    <span><MapPin size={14} aria-hidden="true" /> {evento.local}</span>
                    {g === "encerradas" && inscricao.carga_horaria && (
                        <span><Timer size={14} aria-hidden="true" /> {inscricao.carga_horaria}</span>
                    )}
                </p>

                {g === "encerradas" && !inscricao.certificado_disponivel && inscricao.motivo && (
                    <p className="motivo"><Info size={14} aria-hidden="true" /> {inscricao.motivo}</p>
                )}

                {inscricao.codigo_certificado && (
                    <p className="codigo-certificado">
                        <BadgeCheck size={14} aria-hidden="true" /> Certificado{" "}
                        <Link to={`/validar/${inscricao.codigo_certificado}`}>{inscricao.codigo_certificado}</Link>
                    </p>
                )}
            </div>

            <div className="inscricao-frequencia">
                {mostrarFrequencia && (
                    <BarraFrequencia valor={inscricao.frequencia} minimo={inscricao.frequencia_minima ?? 0} />
                )}
            </div>

            <div className="acoes-inscricao">
                {g === "encerradas" && inscricao.certificado_disponivel && (
                    <button className="botao botao-principal" onClick={() => onBaixar(inscricao)} disabled={ocupado}>
                        <Download size={16} aria-hidden="true" /> {ocupado ? "Gerando…" : "Certificado"}
                    </button>
                )}
                {g === "proximas" && (
                    <button className="botao" onClick={() => onCancelar(inscricao)} disabled={ocupado}>
                        <XCircle size={16} aria-hidden="true" /> {ocupado ? "Aguarde…" : "Cancelar inscrição"}
                    </button>
                )}
            </div>
        </li>
    );
}

export default function MinhasInscricoes() {
    const [inscricoes, setInscricoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [erroAcao, setErroAcao] = useState("");
    const [abaAtual, setAbaAtual] = useState("proximas");
    const [ocupado, setOcupado] = useState(null);

    async function carregar() {
        setErro("");
        try {
            const { data } = await api.get("/inscricoes/minhas");
            setInscricoes(data);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregar();
    }, []);

    async function baixar(inscricao) {
        setErroAcao("");
        setOcupado(inscricao.id);
        try {
            await baixarCertificado(inscricao.id, inscricao.evento.titulo);
            await carregar();
        } catch (error) {
            setErroAcao(await mensagemErroArquivo(error));
        } finally {
            setOcupado(null);
        }
    }

    async function cancelar(inscricao) {
        if (!window.confirm(`Cancelar sua inscrição em "${inscricao.evento.titulo}"?`)) return;
        setErroAcao("");
        setOcupado(inscricao.id);
        try {
            await api.delete(`/eventos/${inscricao.evento.id}/inscricao`);
            await carregar();
        } catch (error) {
            setErroAcao(mensagemErro(error));
        } finally {
            setOcupado(null);
        }
    }

    const daAba = (id) => inscricoes.filter((i) => grupo(i) === id);
    const aba = ABAS.find((a) => a.id === abaAtual);
    const lista = daAba(abaAtual).sort((a, b) =>
        abaAtual === "proximas"
            ? a.evento.data_inicial.localeCompare(b.evento.data_inicial)
            : b.evento.data_inicial.localeCompare(a.evento.data_inicial)
    );

    const encerradas = daAba("encerradas");
    const certificados = encerradas.filter((i) => i.certificado_disponivel).length;
    const media = encerradas.length
        ? Math.round(encerradas.reduce((soma, i) => soma + i.frequencia, 0) / encerradas.length)
        : 0;

    const indicadores = [
        { nome: "Próximas", valor: daAba("proximas").length, icone: CalendarClock, cor: "" },
        { nome: "Encerradas", valor: encerradas.length, icone: CalendarCheck, cor: "verde" },
        { nome: "Certificados disponíveis", valor: certificados, icone: BadgeCheck, cor: "amarelo" },
        { nome: "Frequência média", valor: `${media}%`, icone: Percent, cor: "rosa" },
    ];

    return (
        <>
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Minha agenda</p>
                    <h1>Minhas inscrições</h1>
                    <p>Seus eventos, sua frequência e seus certificados.</p>
                </div>
            </div>

            {erro ? (
                <div className="erro" role="alert">
                    <span>Não foi possível carregar suas inscrições. {erro}</span>
                    <button className="botao-texto" onClick={carregar}>Tentar de novo</button>
                </div>
            ) : (
                <>
                    {!carregando && (
                        <ul className="kpis kpis-linha" aria-label="Resumo das inscrições">
                            {indicadores.map(({ nome, valor, icone: Icone, cor }) => (
                                <li key={nome} className="kpi">
                                    <span className={`kpi-icone ${cor}`}><Icone size={18} aria-hidden="true" /></span>
                                    <span className="kpi-rotulo">{nome}</span>
                                    <strong className="kpi-valor num">{valor}</strong>
                                </li>
                            ))}
                        </ul>
                    )}

                    <section className="painel" aria-label="Inscrições">
                        <div className="abas" role="tablist">
                            {ABAS.map((a) => (
                                <button key={a.id} role="tab" aria-selected={a.id === abaAtual} onClick={() => setAbaAtual(a.id)}>
                                    {a.nome}
                                    {!carregando && <span className="contagem num">{daAba(a.id).length}</span>}
                                </button>
                            ))}
                        </div>

                        {erroAcao && <p className="erro lista-inscricoes" role="alert">{erroAcao}</p>}

                        {carregando ? (
                            <div className="lista-inscricoes" aria-busy="true">
                                <span className="esqueleto" style={{ height: 88, borderRadius: 14 }} />
                                <span className="esqueleto" style={{ height: 88, borderRadius: 14 }} />
                            </div>
                        ) : lista.length === 0 ? (
                            <p className="vazio lista-inscricoes">
                                {aba.vazio}
                                {abaAtual === "proximas" && <> <Link to="/" className="botao-texto">Ver os eventos</Link></>}
                            </p>
                        ) : (
                            <ul className="lista-inscricoes">
                                {lista.map((inscricao) => (
                                    <CartaoInscricao
                                        key={inscricao.id}
                                        inscricao={inscricao}
                                        ocupado={ocupado === inscricao.id}
                                        onBaixar={baixar}
                                        onCancelar={cancelar}
                                    />
                                ))}
                            </ul>
                        )}
                    </section>
                </>
            )}
        </>
    );
}