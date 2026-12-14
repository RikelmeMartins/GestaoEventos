import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarClock, FileText, GraduationCap, Mic, Save, Sparkles, Wrench } from "lucide-react";
import api, { errosDosCampos, mensagemErro } from "../services/api";
import { periodo } from "../utils/datas";

const TIPOS = [
    { valor: "palestra", nome: "Palestra", icone: Mic },
    { valor: "minicursos", nome: "Minicurso", icone: GraduationCap },
    { valor: "workshop", nome: "Workshop", icone: Wrench },
    { valor: "outro", nome: "Outro", icone: Sparkles },
];

const VAZIO = { titulo: "", tipo: "palestra", palestrante: "", local: "", data_inicio: "", data_fim: "", descricao: "" };

function Campo({ rotulo, dica, erro, largo = false, children }) {
    return (
        <label className={`campo${largo ? " largo" : ""}`}>
            {rotulo}
            {children}
            {erro ? <span className="erro-campo">{erro[0]}</span> : dica && <span className="dica-campo">{dica}</span>}
        </label>
    );
}

export default function NovaAtividade() {
    const { id, atividadeId } = useParams();
    const editando = Boolean(atividadeId);
    const navigate = useNavigate();

    const [evento, setEvento] = useState(null);
    const [dados, setDados] = useState(VAZIO);
    const [erro, setErro] = useState("");
    const [campos, setCampos] = useState({});
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        api.get(`/eventos/${id}`)
            .then(({ data }) => {
                setEvento(data);
                if (!editando) return;

                const atividade = data.atividades.find((a) => a.id === Number(atividadeId));
                if (!atividade) {
                    setErro("Atividade não encontrada neste evento.");
                    return;
                }
                setDados({
                    titulo: atividade.titulo,
                    tipo: atividade.tipo,
                    palestrante: atividade.palestrante ?? "",
                    local: atividade.local ?? "",
                    data_inicio: atividade.data_inicio.slice(0, 16),
                    data_fim: atividade.data_fim.slice(0, 16),
                    descricao: atividade.descricao ?? "",
                });
            })
            .catch((err) => setErro(mensagemErro(err)));
    }, [id, atividadeId, editando]);

    function alterar(e) {
        setDados({ ...dados, [e.target.name]: e.target.value });
    }

    async function enviar(e) {
        e.preventDefault();
        setErro("");
        setCampos({});
        setEnviando(true);
        try {
            const corpo = {
                ...dados,
                palestrante: dados.palestrante || null,
                local: dados.local || null,
                descricao: dados.descricao || null,
            };
            if (editando) await api.put(`/atividades/${atividadeId}`, corpo);
            else await api.post(`/eventos/${id}/atividades`, corpo);
            navigate(`/eventos/${id}`);
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        } finally {
            setEnviando(false);
        }
    }

    const limiteInicio = evento?.data_inicial.slice(0, 16);
    const limiteFim = evento?.data_fim.slice(0, 16);
    const dicaPeriodo = evento ? `O evento vai de ${periodo(evento.data_inicial, evento.data_fim)}.` : "";
    const titulo = editando ? "Editar atividade" : "Nova atividade";

    return (
        <>
            <nav className="trilha" aria-label="Você está em">
                <Link to="/painel">Meus eventos</Link> <span aria-hidden="true">/</span>{" "}
                <Link to={`/eventos/${id}`}>{evento?.titulo ?? "…"}</Link> <span aria-hidden="true">/</span>{" "}
                <span>{titulo}</span>
            </nav>

            <div className="pagina-form pagina-larga">
                <div className="titulo">
                    <div>
                        <p className="sobretitulo">Programação</p>
                        <h1>{titulo}</h1>
                        <p>{evento ? <>Em <strong>{evento.titulo}</strong></> : "Carregando evento…"}</p>
                    </div>
                </div>

                <form className="form-secoes" onSubmit={enviar}>
                    {erro && <p className="erro" role="alert">{erro}</p>}

                    <section className="painel secao-form" aria-labelledby="secao-sobre">
                        <h2 id="secao-sobre"><FileText size={18} aria-hidden="true" /> Sobre a atividade</h2>
                        <div className="grade-campos">
                            <fieldset className="opcoes-tipo largo">
                                <legend>Tipo</legend>
                                <div className="chips">
                                    {TIPOS.map(({ valor, nome, icone: Icone }) => (
                                        <label key={valor} className="chip-opcao">
                                            <input
                                                type="radio"
                                                name="tipo"
                                                value={valor}
                                                checked={dados.tipo === valor}
                                                onChange={alterar}
                                                className="sr-only"
                                            />
                                            <Icone size={16} aria-hidden="true" /> {nome}
                                        </label>
                                    ))}
                                </div>
                                {campos.tipo && <span className="erro-campo">{campos.tipo[0]}</span>}
                            </fieldset>
                            <Campo rotulo="Título" erro={campos.titulo} largo>
                                <input name="titulo" value={dados.titulo} onChange={alterar} required
                                    aria-invalid={Boolean(campos.titulo)} />
                            </Campo>
                            <Campo rotulo="Palestrante (opcional)" erro={campos.palestrante} largo>
                                <input name="palestrante" value={dados.palestrante} onChange={alterar}
                                    aria-invalid={Boolean(campos.palestrante)} />
                            </Campo>
                            <Campo rotulo="Descrição (opcional)" largo>
                                <textarea name="descricao" value={dados.descricao} onChange={alterar} />
                            </Campo>
                        </div>
                    </section>

                    <section className="painel secao-form" aria-labelledby="secao-quando">
                        <h2 id="secao-quando"><CalendarClock size={18} aria-hidden="true" /> Quando e onde</h2>
                        <div className="grade-campos">
                            <Campo rotulo="Início" dica={dicaPeriodo} erro={campos.data_inicio}>
                                <input type="datetime-local" name="data_inicio" value={dados.data_inicio} onChange={alterar}
                                    required min={limiteInicio} max={limiteFim} aria-invalid={Boolean(campos.data_inicio)} />
                            </Campo>
                            <Campo rotulo="Término" erro={campos.data_fim}>
                                <input type="datetime-local" name="data_fim" value={dados.data_fim} onChange={alterar}
                                    required min={dados.data_inicio || limiteInicio} max={limiteFim}
                                    aria-invalid={Boolean(campos.data_fim)} />
                            </Campo>
                            <Campo rotulo="Local (opcional)" dica="Só se for diferente do local do evento." erro={campos.local} largo>
                                <input name="local" value={dados.local} onChange={alterar}
                                    aria-invalid={Boolean(campos.local)} />
                            </Campo>
                        </div>
                    </section>

                    <div className="rodape-form">
                        <Link to={`/eventos/${id}`} className="botao botao-grande">Cancelar</Link>
                        <button className="botao botao-principal botao-grande" disabled={enviando || !evento}>
                            <Save size={16} aria-hidden="true" />
                            {enviando ? "Salvando…" : editando ? "Salvar alterações" : "Adicionar atividade"}
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}