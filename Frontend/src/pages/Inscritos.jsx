import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BadgeCheck, ExternalLink, Info, Percent, Search, UserCheck, Users } from "lucide-react";
import api, { mensagemErro } from "../services/api";
import { dataCurta, diaDaSemana, frequencia, hora, jaComecou } from "../utils/datas";
import { iniciais } from "../utils/texto";

function atividadeInicial(atividades) {
    const comecadas = atividades.filter((a) => jaComecou(a.data_inicio));
    return (comecadas.at(-1) ?? atividades[0])?.id ?? null;
}

function normalizar(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function Inscritos() {
    const { id } = useParams();
    const [evento, setEvento] = useState(null);
    const [inscritos, setInscritos] = useState([]);
    const [atividadeId, setAtividadeId] = useState(null);
    const [erro, setErro] = useState("");
    const [erroPresenca, setErroPresenca] = useState("");
    const [salvando, setSalvando] = useState(null);
    const [busca, setBusca] = useState("");

    useEffect(() => {
        Promise.all([api.get(`/eventos/${id}`), api.get(`/eventos/${id}/inscritos`)])
            .then(([respostaEvento, respostaInscritos]) => {
                setEvento(respostaEvento.data);
                setInscritos(respostaInscritos.data);
                setAtividadeId(atividadeInicial(respostaEvento.data.atividades));
            })
            .catch((err) => setErro(mensagemErro(err)));
    }, [id]);

    async function marcarPresenca(inscricao, presente) {
        setErroPresenca("");
        setSalvando(inscricao.id);
        try {
            const { data } = await api.put(`/atividades/${atividadeId}/presencas/${inscricao.id}`, { presente });
            setInscritos(inscritos.map((i) => (i.id === data.id ? data : i)));
        } catch (err) {
            setErroPresenca(mensagemErro(err));
        } finally {
            setSalvando(null);
        }
    }

    const trilha = (
        <nav className="trilha" aria-label="Você está em">
            <Link to="/painel">Meus eventos</Link> <span aria-hidden="true">/</span>{" "}
            <Link to={`/eventos/${id}`}>{evento?.titulo ?? "…"}</Link> <span aria-hidden="true">/</span>{" "}
            <span>Inscritos</span>
        </nav>
    );

    if (erro) {
        return (
            <>
                {trilha}
                <div className="erro" role="alert">
                    <span>{erro}</span>
                    <Link to="/painel" className="botao-texto">Voltar ao painel</Link>
                </div>
            </>
        );
    }

    if (!evento) {
        return (
            <div aria-busy="true">
                {trilha}
                <span className="esqueleto" style={{ width: 320, height: 34, marginBottom: 24 }} />
                <span className="esqueleto" style={{ height: 240 }} />
            </div>
        );
    }

    const atividades = evento.atividades;
    const atividade = atividades.find((a) => a.id === atividadeId);
    const podeMarcar = evento.status !== "cancelado" && atividade && jaComecou(atividade.data_inicio);
    const minimo = evento.frequencia_minima;

    const linhas = inscritos.map((i) => {
        const freq = frequencia(i.atividades_presentes, atividades);
        return { ...i, freq, atinge: freq > 0 && freq >= minimo };
    });
    const presentes = inscritos.filter((i) => i.atividades_presentes.includes(atividadeId)).length;
    const atingem = linhas.filter((l) => l.atinge).length;

    const termo = normalizar(busca.trim());
    const visiveis = termo
        ? linhas.filter((l) => normalizar(`${l.usuario.nome} ${l.usuario.email}`).includes(termo))
        : linhas;

    let aviso = "";
    if (evento.status === "cancelado") aviso = "Evento cancelado: não há presença para registrar.";
    else if (atividades.length === 0) aviso = "Cadastre a programação do evento para poder registrar presença.";
    else if (atividade && !podeMarcar) aviso = "A presença poderá ser marcada quando esta atividade começar.";

    const indicadores = [
        { nome: "Inscritos", valor: inscritos.length, extra: `de ${evento.vagas}`, icone: Users, cor: "" },
        {
            nome: "Presentes nesta atividade",
            valor: atividade ? presentes : "—",
            extra: atividade ? `de ${inscritos.length}` : "",
            icone: UserCheck,
            cor: "verde",
        },
        { nome: "Atingem a frequência mínima", valor: atingem, extra: "", icone: BadgeCheck, cor: "amarelo" },
        {
            nome: "Frequência mínima",
            valor: `${minimo}%`,
            extra: minimo === 0 ? "qualquer presença" : "",
            icone: Percent,
            cor: "rosa",
        },
    ];

    return (
        <>
            {trilha}

            <div className="titulo">
                <div>
                    <p className="sobretitulo">Gestão do evento</p>
                    <h1>Inscritos e presença</h1>
                    <p>{evento.titulo}</p>
                </div>
                <Link to={`/eventos/${id}`} className="botao">
                    <ExternalLink size={16} aria-hidden="true" /> Página do evento
                </Link>
            </div>

            <ul className="kpis kpis-linha" aria-label="Resumo da presença">
                {indicadores.map(({ nome, valor, extra, icone: Icone, cor }) => (
                    <li key={nome} className="kpi">
                        <span className={`kpi-icone ${cor}`}><Icone size={18} aria-hidden="true" /></span>
                        <span className="kpi-rotulo">{nome}</span>
                        <strong className="kpi-valor num">{valor}{extra && <small>{extra}</small>}</strong>
                    </li>
                ))}
            </ul>

            <section className="painel" aria-labelledby="titulo-chamada">
                <div className="painel-cabecalho">
                    <h2 id="titulo-chamada">Lista de presença</h2>
                    {atividade && (
                        <span className="total">{presentes} de {inscritos.length} presentes nesta atividade</span>
                    )}
                </div>

                {inscritos.length === 0 ? (
                    <p className="vazio">Ninguém se inscreveu neste evento ainda.</p>
                ) : (
                    <>
                        <div className="controles-chamada">
                            {atividades.length > 0 && (
                                <label className="campo seletor-atividade">
                                    Chamada da atividade
                                    <select value={atividadeId ?? ""} onChange={(e) => setAtividadeId(Number(e.target.value))}>
                                        {atividades.map((a) => (
                                            <option key={a.id} value={a.id}>
                                                {diaDaSemana(new Date(a.data_inicio))} · {hora(a.data_inicio)} · {a.titulo}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <label className="campo busca-inscrito">
                                Buscar participante
                                <span className="campo-lupa">
                                    <Search size={16} aria-hidden="true" />
                                    <input
                                        type="search"
                                        value={busca}
                                        onChange={(e) => setBusca(e.target.value)}
                                        placeholder="Nome ou e-mail"
                                    />
                                </span>
                            </label>
                        </div>

                        {aviso && <p className="aviso-presenca"><Info size={16} aria-hidden="true" /> {aviso}</p>}
                        {erroPresenca && <p className="erro" role="alert">{erroPresenca}</p>}

                        {visiveis.length === 0 ? (
                            <p className="vazio">Ninguém encontrado com “{busca}”.</p>
                        ) : (
                            <table className="tabela tabela-inscritos">
                                <thead>
                                    <tr>
                                        <th>Presente</th>
                                        <th>Participante</th>
                                        <th>Inscrito em</th>
                                        <th className="num">Frequência</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visiveis.map((i) => (
                                        <tr key={i.id}>
                                            <td className="col-presenca">
                                                <input
                                                    type="checkbox"
                                                    checked={i.atividades_presentes.includes(atividadeId)}
                                                    disabled={!podeMarcar || salvando === i.id}
                                                    onChange={(e) => marcarPresenca(i, e.target.checked)}
                                                    aria-label={`Presença de ${i.usuario.nome}`}
                                                />
                                            </td>
                                            <td className="col-participante">
                                                <div className="pessoa">
                                                    <span className="avatar" aria-hidden="true">{iniciais(i.usuario.nome)}</span>
                                                    <div>
                                                        <strong>{i.usuario.nome}</strong>
                                                        <span>{i.usuario.email}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="col-data num">{dataCurta(i.criada_em)}, {hora(i.criada_em)}</td>
                                            <td className="col-frequencia">
                                                <div className={`freq-celula${i.atinge ? " atinge" : ""}`}>
                                                    <span className="mini-trilho" aria-hidden="true">
                                                        <span style={{ width: `${i.freq}%` }} />
                                                    </span>
                                                    <span className="num">{i.freq}%</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </>
                )}
            </section>
        </>
    );
}