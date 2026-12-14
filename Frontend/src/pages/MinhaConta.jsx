import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, GraduationCap, KeyRound, Mail, ShieldCheck, ShieldOff } from "lucide-react";
import CampoSenha from "../components/CampoSenha";
import { useAuth } from "../contexts/AuthContext";
import api, { mensagemErro } from "../services/api";
import { iniciais, NOMES_PERFIL } from "../utils/texto";

export default function MinhaConta() {
    const { usuario, atualizarUsuario } = useAuth();

    const [etapa, setEtapa] = useState("inicio");
    const [configuracao, setConfiguracao] = useState(null);
    const [codigo, setCodigo] = useState("");
    const [senha, setSenha] = useState("");
    const [codigos, setCodigos] = useState([]);
    const [copiado, setCopiado] = useState(false);
    const [erro, setErro] = useState("");
    const [aviso, setAviso] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [cursos, setCursos] = useState([]);
    const [cursoEscolhido, setCursoEscolhido] = useState(usuario.curso ? String(usuario.curso.id) : "");
    const [avisoCurso, setAvisoCurso] = useState("");
    const [erroCurso, setErroCurso] = useState("");
    const [avisoSenha, setAvisoSenha] = useState("");
    const [erroSenha, setErroSenha] = useState("");
    const [enviandoSenha, setEnviandoSenha] = useState(false);

    function limpar() {
        setCodigo("");
        setSenha("");
        setErro("");
    }

    async function iniciar() {
        limpar();
        setAviso("");
        setEnviando(true);
        try {
            const { data } = await api.post("/usuarios/2fa/iniciar");
            setConfiguracao(data);
            setEtapa("configurando");
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    async function confirmar(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const { data } = await api.post("/usuarios/2fa/confirmar", { codigo });
            setCodigos(data.codigos_recuperacao);
            setConfiguracao(null);
            setEtapa("codigos");
            atualizarUsuario({ dois_fatores_ativo: true });
            limpar();
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    async function desativar(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const { data } = await api.post("/usuarios/2fa/desativar", { senha, codigo });
            atualizarUsuario({ dois_fatores_ativo: false });
            limpar();
            setAviso(data.mensagem);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    async function copiar() {
        await navigator.clipboard.writeText(codigos.join("\n"));
        setCopiado(true);
    }

    function cancelar() {
        setConfiguracao(null);
        setEtapa("inicio");
        limpar();
    }

    function terminar() {
        setCodigos([]);
        setCopiado(false);
        setEtapa("inicio");
    }

    useEffect(() => {
        api.get("/cursos/")
            .then(({ data }) => setCursos(data))
            .catch(() => setCursos([]));
    }, []);

    async function salvarCurso(e) {
        e.preventDefault();
        setAvisoCurso("");
        setErroCurso("");
        try {
            const { data } = await api.patch("/usuarios/me/curso", {
                curso_id: cursoEscolhido ? Number(cursoEscolhido) : null,
            });
            atualizarUsuario({ curso: data.curso });
            setAvisoCurso("Curso salvo.");
        } catch (error) {
            setErroCurso(mensagemErro(error));
        }
    }

    async function pedirLinkSenha() {
        setAvisoSenha("");
        setErroSenha("");
        setEnviandoSenha(true);
        try {
            const { data } = await api.post("/usuarios/me/redefinir-senha");
            setAvisoSenha(data.mensagem);
        } catch (error) {
            setErroSenha(mensagemErro(error));
        } finally {
            setEnviandoSenha(false);
        }
    }

    let conteudo;

    if (etapa === "codigos") {
        conteudo = (
            <div className="form">
                <p className="sucesso" role="status">Verificação em duas etapas ativada.</p>
                <p>
                    Guarde estes <strong>códigos de recuperação</strong> num lugar seguro. Se você perder o celular,
                    cada um deles permite entrar <strong>uma vez</strong> no lugar do código do app.
                    Eles <strong>não serão mostrados de novo</strong>.
                </p>
                <ul className="codigos-recuperacao">
                    {codigos.map((c) => <li key={c}>{c}</li>)}
                </ul>
                <div className="acoes-form">
                    <button type="button" className="botao" onClick={copiar}>
                        {copiado ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                        {copiado ? "Copiado" : "Copiar códigos"}
                    </button>
                    <button type="button" className="botao botao-principal" onClick={terminar}>Já guardei</button>
                </div>
            </div>
        );
    } else if (usuario.dois_fatores_ativo) {
        conteudo = (
            <form className="form" onSubmit={desativar}>
                <p>Ao entrar, pedimos o código do app autenticador além da senha.</p>
                <p className="dica-campo">Para desativar, confirme sua senha e um código do app (ou um código de recuperação).</p>
                {erro && <p className="erro" role="alert">{erro}</p>}

                <div className="grade-campos">
                    <CampoSenha
                        rotulo="Senha"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                        autoComplete="current-password"
                    />
                    <label className="campo">
                        Código
                        <input
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            required
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={11}
                        />
                    </label>
                </div>

                <div className="acoes-form">
                    <button className="botao botao-perigo" disabled={enviando}>
                        <ShieldOff size={16} aria-hidden="true" />
                        {enviando ? "Desativando…" : "Desativar verificação em duas etapas"}
                    </button>
                </div>
            </form>
        );
    } else if (etapa === "configurando") {
        conteudo = (
            <form className="form" onSubmit={confirmar}>
                <div className="config-2fa">
                    <div className="qr-code">
                        <QRCodeSVG value={configuracao.uri} size={168} bgColor="#ffffff" fgColor="#16172b" />
                    </div>
                    <ol className="passos">
                        <li>Instale um app autenticador no celular (Google Authenticator, Microsoft Authenticator ou Authy).</li>
                        <li>No app, toque em <strong>+</strong> e escaneie o QR Code.</li>
                        <li>Digite abaixo o código de 6 números que aparecer no app.</li>
                    </ol>
                </div>

                <p className="segredo">
                    Não consegue escanear? Digite esta chave no app: <code>{configuracao.segredo}</code>
                </p>

                {erro && <p className="erro" role="alert">{erro}</p>}

                <label className="campo">
                    Código do app
                    <input
                        className="campo-codigo"
                        value={codigo}
                        onChange={(e) => setCodigo(e.target.value)}
                        required
                        autoFocus
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={7}
                    />
                </label>

                <div className="acoes-form">
                    <button type="button" className="botao" onClick={cancelar}>Cancelar</button>
                    <button className="botao botao-principal" disabled={enviando}>
                        {enviando ? "Confirmando…" : "Confirmar e ativar"}
                    </button>
                </div>
            </form>
        );
    } else {
        conteudo = (
            <div className="form">
                {aviso && <p className="sucesso" role="status">{aviso}</p>}
                {erro && <p className="erro" role="alert">{erro}</p>}
                <p>
                    Além da senha, pedimos um código que muda a cada 30 segundos no seu celular.
                    Assim, mesmo que alguém descubra sua senha, não consegue entrar.
                </p>
                <div className="acoes-form">
                    <button type="button" className="botao botao-principal" onClick={iniciar} disabled={enviando}>
                        <ShieldCheck size={16} aria-hidden="true" />
                        {enviando ? "Preparando…" : "Ativar verificação em duas etapas"}
                    </button>
                </div>
            </div>
        );
    }

    const ativa = usuario.dois_fatores_ativo;

    return (
        <div className="pagina-form pagina-larga">
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Conta</p>
                    <h1>Minha conta</h1>
                    <p>Seus dados, sua senha e a segurança do acesso.</p>
                </div>
            </div>

            <div className="form-secoes">
                <section className="painel cartao-perfil" aria-label="Perfil">
                    <span className="avatar avatar-grande" aria-hidden="true">{iniciais(usuario.nome)}</span>
                    <div className="perfil-info">
                        <h2>{usuario.nome}</h2>
                        <p><Mail size={14} aria-hidden="true" /> {usuario.email}</p>
                    </div>
                    <div className="perfil-selos">
                        <span className="pilula acontecendo">{NOMES_PERFIL[usuario.perfil] ?? usuario.perfil}</span>
                        {usuario.curso && <span className="pilula">{usuario.curso.sigla}</span>}
                    </div>
                </section>

                <section className="painel secao-form" aria-labelledby="secao-curso">
                    <h2 id="secao-curso"><GraduationCap size={18} aria-hidden="true" /> Meu curso</h2>
                    <form className="form" onSubmit={salvarCurso}>
                        {avisoCurso && <p className="sucesso" role="status">{avisoCurso}</p>}
                        {erroCurso && <p className="erro" role="alert">{erroCurso}</p>}
                        <div className="linha-form">
                            <label className="campo">
                                Curso que você faz
                                <select value={cursoEscolhido} onChange={(e) => setCursoEscolhido(e.target.value)}>
                                    <option value="">Não informar</option>
                                    {cursos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                                </select>
                            </label>
                            <button className="botao">Salvar curso</button>
                        </div>
                        <p className="dica-campo">Na página de eventos, aparece o atalho “Do meu curso”.</p>
                    </form>
                </section>

                <section className="painel secao-form" aria-labelledby="secao-senha">
                    <h2 id="secao-senha"><KeyRound size={18} aria-hidden="true" /> Senha</h2>
                    <div className="form">
                        {avisoSenha && <p className="sucesso" role="status">{avisoSenha}</p>}
                        {erroSenha && <p className="erro" role="alert">{erroSenha}</p>}
                        <p>
                            Para trocar a senha, enviamos um link para <strong>{usuario.email}</strong>.
                            Assim, só quem tem acesso ao seu e-mail consegue fazer a troca.
                        </p>
                        <div className="acoes-form">
                            <button type="button" className="botao" onClick={pedirLinkSenha} disabled={enviandoSenha}>
                                <Mail size={16} aria-hidden="true" />
                                {enviandoSenha ? "Enviando…" : "Enviar link para trocar a senha"}
                            </button>
                        </div>
                    </div>
                </section>

                <section className="painel secao-form" aria-labelledby="secao-2fa">
                    <div className="secao-topo">
                        <h2 id="secao-2fa"><ShieldCheck size={18} aria-hidden="true" /> Verificação em duas etapas</h2>
                        <span className={`pilula ${ativa ? "positivo" : ""}`}>{ativa ? "Ativa" : "Desativada"}</span>
                    </div>
                    {conteudo}
                </section>
            </div>
        </div>
    );
}