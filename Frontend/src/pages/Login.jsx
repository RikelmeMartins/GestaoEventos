import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, LogIn, ShieldCheck } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { mensagemErro } from "../services/api";
import TelaAcesso from "../components/TelaAcesso";
import CampoSenha from "../components/CampoSenha";

export default function Login() {
    const { login, confirmarLogin } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [codigo, setCodigo] = useState("");
    const [tokenTemporario, setTokenTemporario] = useState(null);
    const [erro, setErro] = useState("");
    const [enviando, setEnviando] = useState(false);

    function entrou() {
        navigate(location.state?.de ?? "/", { replace: true });
    }

    function voltar(mensagem = "") {
        setTokenTemporario(null);
        setCodigo("");
        setSenha("");
        setErro(mensagem);
    }

    async function enviarSenha(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const resultado = await login(email, senha);
            if (resultado.requer2fa) setTokenTemporario(resultado.tokenTemporario);
            else entrou();
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    async function enviarCodigo(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            await confirmarLogin(tokenTemporario, codigo);
            entrou();
        } catch (error) {
            if (error.response?.status === 401) voltar("O tempo para informar o código acabou. Entre de novo.");
            else setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    if (tokenTemporario) {
        return (
            <TelaAcesso
                icone={ShieldCheck}
                titulo="Verificação em duas etapas"
                subtitulo="Abra o app autenticador no celular e digite o código de 6 números da Pauta."
                rodape="Perdeu o celular? Digite um dos seus códigos de recuperação no lugar."
            >
                <form className="form" onSubmit={enviarCodigo}>
                    {erro && <p className="erro" role="alert">{erro}</p>}

                    <label className="campo">
                        Código
                        <input
                            className="campo-codigo"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            required
                            autoFocus
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={11}
                        />
                    </label>

                    <button className="botao botao-principal botao-grande botao-largo" disabled={enviando}>
                        {enviando ? "Verificando…" : "Verificar"}
                    </button>
                    <button type="button" className="botao-texto centro" onClick={() => voltar()}>
                        <ArrowLeft size={16} aria-hidden="true" /> Voltar
                    </button>
                </form>
            </TelaAcesso>
        );
    }

    return (
        <TelaAcesso
            icone={LogIn}
            titulo="Entrar"
            subtitulo="Use o e-mail e a senha da sua conta."
            rodape={<>Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></>}
        >
            <form className="form" onSubmit={enviarSenha}>
                {location.state?.mensagem && !erro && <p className="sucesso" role="status">{location.state.mensagem}</p>}
                {erro && <p className="erro" role="alert">{erro}</p>}

                <label className="campo">
                    E-mail
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </label>

                <CampoSenha
                    rotulo="Senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    autoComplete="current-password"
                    acao={<Link to="/esqueci-senha">Esqueci minha senha</Link>}
                />

                <button className="botao botao-principal botao-grande botao-largo" disabled={enviando}>
                    {enviando ? "Entrando…" : "Entrar"}
                </button>
            </form>
        </TelaAcesso>
    );
}