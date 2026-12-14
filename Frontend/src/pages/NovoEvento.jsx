import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, CalendarClock, FileText, Save } from "lucide-react";
import api, { errosDosCampos, mensagemErro } from "../services/api";
import { rotulo } from "../utils/datas";

const VAZIO = {
    titulo: "", categoria: "", curso_id: "", local: "",
    data_inicial: "", data_fim: "", vagas: "", frequencia_minima: "0", descricao: "",
};

function Campo({ rotulo, dica, erro, largo = false, children }) {
    return (
        <label className={`campo${largo ? " largo" : ""}`}>
            {rotulo}
            {children}
            {erro ? <span className="erro-campo">{erro[0]}</span> : dica && <span className="dica-campo">{dica}</span>}
        </label>
    );
}

export default function NovoEvento() {
    const { id } = useParams();
    const editando = Boolean(id);
    const navigate = useNavigate();

    const [dados, setDados] = useState(VAZIO);
    const [erro, setErro] = useState("");
    const [campos, setCampos] = useState({});
    const [enviando, setEnviando] = useState(false);
    const [cursos, setCursos] = useState([]);
    const [categorias, setCategorias] = useState([]);

    useEffect(() => {
        api.get("/cursos/")
            .then(({ data }) => setCursos(data))
            .catch(() => setCursos([]));
        api.get("/eventos/categorias")
            .then(({ data }) => setCategorias(data))
            .catch(() => setCategorias([]));
    }, []);

    useEffect(() => {
        if (!editando) return;
        api.get(`/eventos/${id}`)
            .then(({ data }) => setDados({
                titulo: data.titulo,
                categoria: data.categoria,
                curso_id: data.curso_id ?? "",
                local: data.local,
                data_inicial: data.data_inicial.slice(0, 16),
                data_fim: data.data_fim.slice(0, 16),
                vagas: String(data.vagas),
                frequencia_minima: String(data.frequencia_minima),
                descricao: data.descricao ?? "",
            }))
            .catch((err) => setErro(mensagemErro(err)));
    }, [id, editando]);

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
                vagas: Number(dados.vagas),
                frequencia_minima: Number(dados.frequencia_minima),
                curso_id: dados.curso_id ? Number(dados.curso_id) : null,
                descricao: dados.descricao || null,
            };
            const { data } = editando
                ? await api.put(`/eventos/${id}`, corpo)
                : await api.post("/eventos/", corpo);
            navigate(`/eventos/${data.id}`);
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        } finally {
            setEnviando(false);
        }
    }

    const titulo = editando ? "Editar evento" : "Novo evento";

    return (
        <>
            <nav className="trilha" aria-label="Você está em">
                <Link to="/painel">Meus eventos</Link> <span aria-hidden="true">/</span> <span>{titulo}</span>
            </nav>

            <div className="pagina-form pagina-larga">
                <div className="titulo">
                    <div>
                        <p className="sobretitulo">Organização</p>
                        <h1>{titulo}</h1>
                        <p>
                            {editando
                                ? "As mudanças aparecem na hora para quem já se inscreveu."
                                : "Depois de criar, você poderá adicionar as atividades da programação."}
                        </p>
                    </div>
                </div>

                <form className="form-secoes" onSubmit={enviar}>
                    {erro && <p className="erro" role="alert">{erro}</p>}

                    <section className="painel secao-form" aria-labelledby="secao-sobre">
                        <h2 id="secao-sobre"><FileText size={18} aria-hidden="true" /> Sobre o evento</h2>
                        <div className="grade-campos">
                            <Campo rotulo="Título" erro={campos.titulo} largo>
                                <input name="titulo" value={dados.titulo} onChange={alterar} required maxLength={200}
                                    aria-invalid={Boolean(campos.titulo)} />
                            </Campo>
                            <Campo rotulo="Categoria" dica="Escolha uma existente ou digite uma nova." erro={campos.categoria}>
                                <input name="categoria" value={dados.categoria} onChange={alterar} required maxLength={50}
                                    list="lista-categorias" aria-invalid={Boolean(campos.categoria)} />
                                <datalist id="lista-categorias">
                                    {categorias.map((c) => <option key={c} value={c}>{rotulo(c)}</option>)}
                                </datalist>
                            </Campo>
                            <Campo rotulo="Curso" erro={campos.curso_id}>
                                <select name="curso_id" value={dados.curso_id} onChange={alterar} aria-invalid={Boolean(campos.curso_id)}>
                                    <option value="">Aberto a todos os cursos</option>
                                    {cursos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                                </select>
                            </Campo>
                            <Campo rotulo="Descrição (opcional)" largo>
                                <textarea name="descricao" value={dados.descricao} onChange={alterar} />
                            </Campo>
                        </div>
                    </section>

                    <section className="painel secao-form" aria-labelledby="secao-quando">
                        <h2 id="secao-quando"><CalendarClock size={18} aria-hidden="true" /> Quando e onde</h2>
                        <div className="grade-campos">
                            <Campo rotulo="Início" erro={campos.data_inicial}>
                                <input type="datetime-local" name="data_inicial" value={dados.data_inicial} onChange={alterar}
                                    required aria-invalid={Boolean(campos.data_inicial)} />
                            </Campo>
                            <Campo rotulo="Término" erro={campos.data_fim}>
                                <input type="datetime-local" name="data_fim" value={dados.data_fim} onChange={alterar}
                                    required min={dados.data_inicial || undefined} aria-invalid={Boolean(campos.data_fim)} />
                            </Campo>
                            <Campo rotulo="Local" erro={campos.local} largo>
                                <input name="local" value={dados.local} onChange={alterar} required maxLength={200}
                                    aria-invalid={Boolean(campos.local)} />
                            </Campo>
                        </div>
                    </section>

                    <section className="painel secao-form" aria-labelledby="secao-vagas">
                        <h2 id="secao-vagas"><BadgeCheck size={18} aria-hidden="true" /> Vagas e certificado</h2>
                        <div className="grade-campos">
                            <Campo rotulo="Vagas" erro={campos.vagas}>
                                <input type="number" name="vagas" value={dados.vagas} onChange={alterar} required min={1}
                                    aria-invalid={Boolean(campos.vagas)} />
                            </Campo>
                            <Campo rotulo="Frequência mínima (%)" dica="0 = qualquer presença dá direito ao certificado."
                                erro={campos.frequencia_minima}>
                                <input type="number" name="frequencia_minima" value={dados.frequencia_minima} onChange={alterar}
                                    required min={0} max={100} aria-invalid={Boolean(campos.frequencia_minima)} />
                            </Campo>
                        </div>
                    </section>

                    <div className="rodape-form">
                        <Link to={editando ? `/eventos/${id}` : "/painel"} className="botao botao-grande">Cancelar</Link>
                        <button className="botao botao-principal botao-grande" disabled={enviando}>
                            <Save size={16} aria-hidden="true" />
                            {enviando ? "Salvando…" : editando ? "Salvar alterações" : "Criar evento"}
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}