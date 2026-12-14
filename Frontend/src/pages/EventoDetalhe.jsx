import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft, Ban, BadgeCheck, CalendarClock, CalendarDays, CalendarPlus, CheckCircle2, Clock,
    Download, GraduationCap, Layers, MapPin, Pencil, Plus, Tag, Ticket, Trash2, UserRound, Users,
} from "lucide-react";
import FolhaCalendario from "../components/FolhaCalendario";
import BarraOcupacao from "../components/eventos/BarraOcupacao";
import { useAuth } from "../contexts/AuthContext";
import { baixarCertificado } from "../services/certificados";
import api, { mensagemErro, mensagemErroArquivo } from "../services/api";
import {
    NOMES_SITUACAO, agruparPorDia, baixarIcs, dataCurta, diaDaSemana, diasAte, duracaoEmDias, hora, periodo, rotulo, situacao,
} from "../utils/datas";

function Numeros({ evento, s }) {
    const dias = duracaoEmDias(evento.data_inicial, evento.data_fim);
    const horas = Math.round((new Date(evento.data_fim) - new Date(evento.data_inicial)) / 36e5);
    const faltam = diasAte(evento.data_inicial);

    let ultimo = null;
    if (s === "encerrado") ultimo = { rotulo: "Terminou há", valor: -diasAte(evento.data_fim), unidade: "dias" };
    else if (s === "acontecendo") {
        const restam = diasAte(evento.data_fim);
        ultimo = restam === 0 ? { rotulo: "Termina", valor: "Hoje" } : { rotulo: "Termina em", valor: restam, unidade: "dias" };
    } else if (s === "proximo") {
        ultimo = faltam === 1 ? { rotulo: "Começa", valor: "Amanhã" } : { rotulo: "Começa em", valor: faltam, unidade: "dias" };
    }
    if (ultimo) ultimo = { ...ultimo, icone: CalendarClock, cor: "rosa" };

    const aberto = s === "proximo" || s === "acontecendo";
    const vagas = !aberto
        ? { rotulo: "Vagas", valor: evento.vagas, unidade: "lugares" }
        : evento.vagas_disponiveis === 0
            ? { rotulo: "Vagas", valor: "Esgotado" }
            : { rotulo: "Vagas restantes", valor: evento.vagas_disponiveis, unidade: `de ${evento.vagas}` };

    const itens = [
        { ...vagas, icone: Ticket, cor: "amarelo" },
        { rotulo: "Atividades", valor: evento.atividades.length, icone: Layers, cor: "" },
        dias > 1
            ? { rotulo: "Duração", valor: dias, unidade: "dias", icone: Clock, cor: "verde" }
            : { rotulo: "Duração", valor: horas, unidade: horas === 1 ? "hora" : "horas", icone: Clock, cor: "verde" },
        ultimo,
    ].filter(Boolean);

    return (
        <ul className="kpis kpis-linha" aria-label="Resumo do evento">
            {itens.map(({ rotulo: nome, valor, unidade, icone: Icone, cor }) => (
                <li key={nome} className="kpi">
                    <span className={`kpi-icone ${cor}`}><Icone size={18} aria-hidden="true" /></span>
                    <span className="kpi-rotulo">{nome}</span>
                    <strong className="kpi-valor num">{valor}{unidade && <small>{unidade}</small>}</strong>
                </li>
            ))}
        </ul>
    );
}

function Programacao({ atividades, linkNova, podeGerenciar, onExcluir }) {
    const dias = agruparPorDia(atividades);
    return (
        <section className="painel" aria-labelledby="titulo-programacao">
            <div className="painel-cabecalho">
                <div>
                    <h2 id="titulo-programacao">Programação</h2>
                    {dias.length > 0 && (
                        <p className="total">
                            {atividades.length} {atividades.length === 1 ? "atividade" : "atividades"} em {dias.length} {dias.length === 1 ? "dia" : "dias"}
                        </p>
                    )}
                </div>
                {linkNova && (
                    <Link to={linkNova} className="botao">
                        <Plus size={16} aria-hidden="true" /> Adicionar atividade
                    </Link>
                )}
            </div>

            {dias.length === 0 ? (
                <p className="vazio">A programação deste evento ainda não foi publicada.</p>
            ) : (
                <div className="cronograma">
                    {dias.map(({ dia, atividades: doDia }) => (
                        <div key={dia.toDateString()}>
                            <h3 className="cronograma-data">{diaDaSemana(dia)}</h3>
                            <ol className="cronograma-lista">
                                {doDia.map((a) => (
                                    <li key={a.id} className="cronograma-item">
                                        <span className="cronograma-hora num">
                                            {hora(a.data_inicio)}
                                            <small>{hora(a.data_fim)}</small>
                                        </span>
                                        <div className="cronograma-cartao">
                                            <div className="cronograma-topo">
                                                <h4>{a.titulo}</h4>
                                                <span className="pilula">{rotulo(a.tipo)}</span>
                                            </div>
                                            {(a.palestrante || a.local) && (
                                                <p className="quem">
                                                    {a.palestrante && <span><UserRound size={14} aria-hidden="true" /> {a.palestrante}</span>}
                                                    {a.local && <span><MapPin size={14} aria-hidden="true" /> {a.local}</span>}
                                                </p>
                                            )}
                                            {podeGerenciar && (
                                                <div className="gerenciar-atividade">
                                                    <Link to={`/painel/eventos/${a.evento_id}/atividades/${a.id}/editar`} className="botao-texto">
                                                        <Pencil size={14} aria-hidden="true" /> Editar
                                                    </Link>
                                                    <button className="botao-texto perigo" onClick={() => onExcluir(a)}>
                                                        <Trash2 size={14} aria-hidden="true" /> Excluir
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default function EventoDetalhe() {
    const { id } = useParams();
    const { usuario, ehAdmin } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [evento, setEvento] = useState(null);
    const [erro, setErro] = useState("");
    const [inscrito, setInscrito] = useState(false);
    const [minhaInscricao, setMinhaInscricao] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [erroInscricao, setErroInscricao] = useState("");
    const [avisoInscricao, setAvisoInscricao] = useState("");

    const carregar = useCallback(async () => {
        try {
            const { data } = await api.get(`/eventos/${id}`);
            setEvento(data);
            if (usuario) {
                const minhas = await api.get("/inscricoes/minhas");
                const minha = minhas.data.find((i) => i.evento_id === data.id && i.status === "ativa");
                setInscrito(Boolean(minha));
                setMinhaInscricao(minha ?? null);
            } else {
                setInscrito(false);
                setMinhaInscricao(null);
            }
        } catch (err) {
            setErro(mensagemErro(err));
        }
    }, [id, usuario]);

    useEffect(() => {
        setEvento(null);
        setErro("");
        setErroInscricao("");
        setAvisoInscricao("");
        carregar();
    }, [carregar]);

    async function alternarInscricao() {
        if (!usuario) {
            navigate("/login", { state: { de: location.pathname } });
            return;
        }
        setErroInscricao("");
        setAvisoInscricao("");
        setEnviando(true);
        try {
            if (inscrito) {
                await api.delete(`/eventos/${id}/inscricao`);
            } else {
                await api.post(`/eventos/${id}/inscricao`);
                setAvisoInscricao(`Inscrição confirmada! Enviamos os detalhes para ${usuario.email}.`);
            }
            await carregar();
        } catch (err) {
            setErroInscricao(mensagemErro(err));
        } finally {
            setEnviando(false);
        }
    }

    async function certificado() {
        setErroInscricao("");
        setEnviando(true);
        try {
            await baixarCertificado(minhaInscricao.id, evento.titulo);
        } catch (error) {
            setErroInscricao(await mensagemErroArquivo(error));
        } finally {
            setEnviando(false);
        }
    }

    async function cancelarEvento() {
        if (!window.confirm("Cancelar este evento? Essa ação não pode ser desfeita.")) return;
        try {
            const { data } = await api.post(`/eventos/${id}/cancelar`);
            setEvento(data);
        } catch (err) {
            alert(mensagemErro(err));
        }
    }

    async function excluirAtividade(atividade) {
        if (!window.confirm(`Excluir a atividade "${atividade.titulo}"?`)) return;
        try {
            await api.delete(`/atividades/${atividade.id}`);
            setEvento({ ...evento, atividades: evento.atividades.filter((a) => a.id !== atividade.id) });
        } catch (err) {
            alert(mensagemErro(err));
        }
    }

    const trilha = (
        <nav className="trilha" aria-label="Você está em">
            <Link to="/"><ArrowLeft size={16} aria-hidden="true" /> Eventos</Link>
            <span aria-hidden="true">/</span>
            <span>{evento?.titulo ?? "…"}</span>
        </nav>
    );

    if (erro) {
        return (
            <>
                {trilha}
                <h1 className="titulo">Evento</h1>
                <div className="erro" role="alert">
                    <span>{erro}</span>
                    <Link to="/" className="botao-texto">Voltar para os eventos</Link>
                </div>
            </>
        );
    }

    if (!evento) {
        return (
            <div aria-busy="true">
                {trilha}
                <span className="esqueleto" style={{ height: 220, borderRadius: 16, marginBottom: 24 }} />
                <span className="esqueleto" style={{ height: 110, borderRadius: 16, marginBottom: 24 }} />
                <span className="esqueleto" style={{ height: 320, borderRadius: 16 }} />
            </div>
        );
    }

    const s = situacao(evento);
    const podeSalvar = s === "proximo" || s === "acontecendo";
    const podeGerenciar = s !== "cancelado" && (ehAdmin || evento.organizador?.id === usuario?.id);
    const esgotado = evento.vagas_disponiveis === 0 && !inscrito;

    return (
        <>
            {trilha}

            <header className={`capa-evento ${s}`}>
                <div className="capa-faixa" aria-hidden="true" />
                <div className="capa-conteudo">
                    <FolhaCalendario data={evento.data_inicial} situacao={s} />
                    <div className="info">
                        <div className="capa-selos">
                            {s !== "proximo" && <span className={`pilula ${s}`}>{NOMES_SITUACAO[s]}</span>}
                            <span className="pilula"><Tag size={12} aria-hidden="true" /> {rotulo(evento.categoria)}</span>
                            <span className="pilula"><GraduationCap size={12} aria-hidden="true" /> {evento.curso?.sigla ?? "Todos os cursos"}</span>
                        </div>
                        <h1>{evento.titulo}</h1>
                        <ul className="capa-meta">
                            <li><CalendarDays size={16} aria-hidden="true" /> {periodo(evento.data_inicial, evento.data_fim)}</li>
                            <li><MapPin size={16} aria-hidden="true" /> {evento.local}</li>
                            <li><Users size={16} aria-hidden="true" /> {evento.organizador?.nome ?? "—"}</li>
                        </ul>
                    </div>
                </div>
            </header>

            {s === "cancelado" && (
                <p className="aviso-cancelado" role="status">
                    <Ban size={18} aria-hidden="true" />
                    <span>Este evento foi cancelado. {evento.descricao}</span>
                </p>
            )}

            <Numeros evento={evento} s={s} />

            <div className="grade-detalhe">
                <div className="coluna-principal">
                    {s !== "cancelado" && (
                        <section className="painel" aria-labelledby="titulo-sobre">
                            <div className="painel-cabecalho">
                                <h2 id="titulo-sobre">Sobre o evento</h2>
                            </div>
                            <p className="descricao">{evento.descricao || "O organizador ainda não escreveu uma descrição."}</p>
                        </section>
                    )}

                    <Programacao
                        atividades={evento.atividades}
                        linkNova={podeGerenciar ? `/painel/eventos/${evento.id}/atividades/nova` : null}
                        podeGerenciar={podeGerenciar}
                        onExcluir={excluirAtividade}
                    />
                </div>

                <aside className="lado-evento">
                    {podeSalvar && (
                        <section className="painel" aria-labelledby="titulo-inscricao">
                            <h2 id="titulo-inscricao">Inscrição</h2>
                            <BarraOcupacao evento={evento} />

                            {inscrito && (
                                <p className="status-inscrito">
                                    <CheckCircle2 size={16} aria-hidden="true" /> Você está inscrito neste evento.
                                </p>
                            )}

                            <div className="inscricao-acoes">
                                <button
                                    className={`botao botao-grande${inscrito ? "" : " botao-principal"}`}
                                    onClick={alternarInscricao}
                                    disabled={enviando || esgotado}
                                >
                                    {enviando ? "Aguarde…" : esgotado ? "Vagas esgotadas" : inscrito ? "Cancelar inscrição" : "Inscrever-se"}
                                </button>
                                <button className="botao botao-grande" onClick={() => baixarIcs(evento)}>
                                    <CalendarPlus size={16} aria-hidden="true" /> Salvar na agenda
                                </button>
                            </div>

                            {avisoInscricao && <p className="sucesso" role="status">{avisoInscricao}</p>}
                            {erroInscricao && <p className="erro" role="alert">{erroInscricao}</p>}
                        </section>
                    )}

                    {minhaInscricao && s === "encerrado" && (
                        <section className="painel" aria-labelledby="titulo-certificado">
                            <h2 id="titulo-certificado">Certificado</h2>
                            <p className="texto-apoio">
                                O evento terminou. Se você atingiu a frequência mínima, o certificado já está disponível.
                            </p>
                            <button className="botao botao-principal botao-grande" onClick={certificado} disabled={enviando}>
                                <Download size={16} aria-hidden="true" /> {enviando ? "Gerando…" : "Baixar certificado"}
                            </button>
                            {erroInscricao && <p className="erro" role="alert">{erroInscricao}</p>}
                        </section>
                    )}

                    <section className="painel" aria-labelledby="titulo-detalhes">
                        <h2 id="titulo-detalhes">Detalhes</h2>
                        <dl className="ficha">
                            <div><dt><UserRound size={15} aria-hidden="true" /> Responsável</dt><dd>{evento.organizador?.nome ?? "—"}</dd></div>
                            <div><dt><MapPin size={15} aria-hidden="true" /> Local</dt><dd>{evento.local}</dd></div>
                            <div><dt><Tag size={15} aria-hidden="true" /> Categoria</dt><dd>{rotulo(evento.categoria)}</dd></div>
                            <div><dt><GraduationCap size={15} aria-hidden="true" /> Curso</dt><dd>{evento.curso?.nome ?? "Aberto a todos"}</dd></div>
                            <div>
                                <dt><BadgeCheck size={15} aria-hidden="true" /> Certificado</dt>
                                <dd>{evento.frequencia_minima > 0 ? `${evento.frequencia_minima}% de presença` : "Qualquer presença"}</dd>
                            </div>
                            <div><dt><CalendarDays size={15} aria-hidden="true" /> Publicado em</dt><dd>{evento.criado_em ? dataCurta(evento.criado_em) : "—"}</dd></div>
                        </dl>
                    </section>

                    {podeGerenciar && (
                        <section className="painel" aria-labelledby="titulo-gerenciar">
                            <h2 id="titulo-gerenciar">Gerenciar</h2>
                            <div className="gerenciar">
                                <Link to={`/painel/eventos/${evento.id}/inscritos`} className="botao">
                                    <Users size={16} aria-hidden="true" /> Inscritos e presença
                                </Link>
                                <Link to={`/painel/eventos/${evento.id}/editar`} className="botao">
                                    <Pencil size={16} aria-hidden="true" /> Editar evento
                                </Link>
                                <button className="botao botao-perigo" onClick={cancelarEvento}>
                                    <Ban size={16} aria-hidden="true" /> Cancelar evento
                                </button>
                            </div>
                        </section>
                    )}
                </aside>
            </div>
        </>
    );
}