import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

function CartaoInscricao({ inscricao, ocupado, onBaixar, onCancelar }) {
    const { evento } = inscricao;
    const g = grupo(inscricao);
    const s = situacao(evento);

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
                <div className="evento-nome">
                    <Link to={`/eventos/${evento.id}`}>{evento.titulo}</Link>
                    {pilula}
                </div>
                <p className="sublinha">{periodo(evento.data_inicial, evento.data_fim)} · {evento.local}</p>

                {g === "proximas" && s === "acontecendo" && (
                    <p className="sublinha">Sua frequência até agora: {inscricao.frequencia}%</p>
                )}

                {g === "encerradas" && (
                    <p className="sublinha">
                        Frequência de {inscricao.frequencia}% ({inscricao.carga_horaria})
                        {inscricao.frequencia_minima > 0 && ` · mínimo para o certificado: ${inscricao.frequencia_minima}%`}
                    </p>
                )}

                {g === "encerradas" && !inscricao.certificado_disponivel && (
                    <p className="sublinha">{inscricao.motivo}</p>
                )}

                {inscricao.codigo_certificado && (
                    <p className="sublinha">
                        Certificado <Link to={`/validar/${inscricao.codigo_certificado}`}>{inscricao.codigo_certificado}</Link>
                    </p>
                )}
            </div>

            <div className="acoes-inscricao">
                {g === "encerradas" && inscricao.certificado_disponivel && (
                    <button className="botao botao-principal" onClick={() => onBaixar(inscricao)} disabled={ocupado}>
                        {ocupado ? "Gerando…" : "Baixar certificado"}
                    </button>
                )}
                {g === "proximas" && (
                    <button className="botao" onClick={() => onCancelar(inscricao)} disabled={ocupado}>
                        {ocupado ? "Aguarde…" : "Cancelar inscrição"}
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

    return (
        <>
            <div className="titulo">
                <div>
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
                <section aria-label="Inscrições">
                    <div className="abas" role="tablist">
                        {ABAS.map((a) => (
                            <button key={a.id} role="tab" aria-selected={a.id === abaAtual} onClick={() => setAbaAtual(a.id)}>
                                {a.nome}
                                {!carregando && <span className="contagem num">{daAba(a.id).length}</span>}
                            </button>
                        ))}
                    </div>

                    {erroAcao && <p className="erro" role="alert">{erroAcao}</p>}

                    {carregando ? (
                        <div className="lista-inscricoes" aria-busy="true">
                            <span className="esqueleto" style={{ height: 88 }} />
                            <span className="esqueleto" style={{ height: 88 }} />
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
            )}
        </>
    );
}