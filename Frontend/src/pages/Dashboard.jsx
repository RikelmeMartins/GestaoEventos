import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import api, { mensagemErro } from "../services/api";
import { MESES, NOMES_SITUACAO, periodo } from "../utils/datas";

const porcento = (valor) => (valor === null ? "—" : `${valor}%`);

function Indicadores({ dados }) {
    const itens = [
        { rotulo: "Eventos", valor: dados.eventos, unidade: `${dados.proximos} por vir` },
        { rotulo: "Inscrições", valor: dados.inscricoes },
        { rotulo: "Ocupação", valor: porcento(dados.ocupacao), unidade: "das vagas" },
        { rotulo: "Comparecimento", valor: porcento(dados.comparecimento), unidade: "nos encerrados" },
        { rotulo: "Frequência média", valor: porcento(dados.frequencia_media) },
        { rotulo: "Certificados", valor: dados.certificados, unidade: "liberados" },
    ];
    return (
        <dl className="numeros indicadores">
            {itens.map((item) => (
                <div key={item.rotulo}>
                    <dt>{item.rotulo}</dt>
                    <dd>{item.valor}{item.unidade && <small>{item.unidade}</small>}</dd>
                </div>
            ))}
        </dl>
    );
}

function InscricoesPorMes({ meses }) {
    const maior = Math.max(1, ...meses.map((m) => m.inscricoes));
    return (
        <section className="painel" aria-labelledby="titulo-meses">
            <div className="painel-cabecalho">
                <h2 id="titulo-meses">Inscrições por mês</h2>
                <span className="total">últimos {meses.length} meses</span>
            </div>
            <ol className="colunas">
                {meses.map((m) => {
                    const [ano, mes] = m.mes.split("-").map(Number);
                    const nome = `${MESES[mes - 1]}/${String(ano).slice(2)}`;
                    return (
                        <li key={m.mes} title={`${nome}: ${m.inscricoes} ${m.inscricoes === 1 ? "inscrição" : "inscrições"}`}>
                            <span className="trilho">
                                <span className="valor num">{m.inscricoes}</span>
                                <span className="coluna" style={{ height: `${(m.inscricoes / maior) * 85}%` }} />
                            </span>
                            <span className="rotulo">{nome}</span>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function InscricoesPorCurso({ cursos }) {
    const maior = Math.max(1, ...cursos.map((c) => c.inscricoes));
    return (
        <section className="painel" aria-labelledby="titulo-cursos">
            <div className="painel-cabecalho">
                <h2 id="titulo-cursos">Inscritos por curso</h2>
            </div>
            {cursos.length === 0 ? (
                <p className="vazio">Nenhuma inscrição ainda.</p>
            ) : (
                <ul className="barras">
                    {cursos.map((c) => (
                        <li key={c.curso} title={`${c.curso}: ${c.inscricoes}`}>
                            <span className="rotulo">{c.curso}</span>
                            <span className="trilho-barra">
                                <span className="barra" style={{ width: `${(c.inscricoes / maior) * 100}%` }} />
                            </span>
                            <span className="num">{c.inscricoes}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function TabelaEventos({ eventos }) {
    return (
        <section className="painel" aria-labelledby="titulo-desempenho">
            <div className="painel-cabecalho">
                <h2 id="titulo-desempenho">Desempenho por evento</h2>
            </div>
            {eventos.length === 0 ? (
                <p className="vazio">Nenhum evento ainda. <Link to="/painel/novo" className="botao-texto">Criar evento</Link></p>
            ) : (
                <div className="rolagem-x">
                    <table className="tabela-dados">
                        <thead>
                            <tr>
                                <th>Evento</th>
                                <th>Situação</th>
                                <th className="num">Inscritos</th>
                                <th className="num">Ocupação</th>
                                <th className="num">Frequência média</th>
                                <th className="num">Certificados</th>
                            </tr>
                        </thead>
                        <tbody>
                            {eventos.map((e) => (
                                <tr key={e.id}>
                                    <td>
                                        <Link to={`/eventos/${e.id}`}>{e.titulo}</Link>
                                        <p className="sublinha">{periodo(e.data_inicial, e.data_fim)}{e.curso && ` · ${e.curso}`}</p>
                                    </td>
                                    <td><span className={`pilula ${e.situacao}`}>{NOMES_SITUACAO[e.situacao]}</span></td>
                                    <td className="num">{e.inscritos}/{e.vagas}</td>
                                    <td className="num">{e.ocupacao}%</td>
                                    <td className="num">{porcento(e.frequencia_media)}</td>
                                    <td className="num">{e.certificados ?? "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

export default function Dashboard() {
    const { ehAdmin } = useAuth();
    const [dados, setDados] = useState(null);
    const [erro, setErro] = useState("");

    function carregar() {
        setErro("");
        api.get("/dashboard/")
            .then((resposta) => setDados(resposta.data))
            .catch((err) => setErro(mensagemErro(err)));
    }

    useEffect(carregar, []);

    return (
        <>
            <div className="titulo">
                <div>
                    <h1>Dashboard</h1>
                    <p>{ehAdmin ? "Números de todos os eventos do sistema." : "Números dos eventos que você organiza."}</p>
                </div>
            </div>

            {erro ? (
                <div className="erro" role="alert">
                    <span>Não foi possível carregar o dashboard. {erro}</span>
                    <button className="botao-texto" onClick={carregar}>Tentar de novo</button>
                </div>
            ) : !dados ? (
                <div aria-busy="true">
                    <span className="esqueleto" style={{ height: 82, marginBottom: 24 }} />
                    <span className="esqueleto" style={{ height: 260, marginBottom: 24 }} />
                    <span className="esqueleto" style={{ height: 200 }} />
                </div>
            ) : (
                <>
                    <Indicadores dados={dados.indicadores} />
                    <div className="grade-dashboard">
                        <InscricoesPorMes meses={dados.por_mes} />
                        <InscricoesPorCurso cursos={dados.por_curso} />
                    </div>
                    <TabelaEventos eventos={dados.eventos} />
                </>
            )}
        </>
    );
}