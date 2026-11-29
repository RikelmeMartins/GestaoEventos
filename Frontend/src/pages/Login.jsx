import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { mensagemErro } from "../services/api";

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
            <div className="pagina-form">
                <h1>Verificação em duas etapas</h1>
                <p>Abra o app autenticador no celular e digite o código de 6 números da Pauta.</p>

                <form className="painel form" onSubmit={enviarCodigo}>
                    {erro && <p className="erro" role="alert">{erro}</p>}

                    <label className="campo">
                        Código
                        <input
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            required
                            autoFocus
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={11}
                        />
                    </label>

                    <div className="acoes-login">
                        <button className="botao botao-principal botao-grande" disabled={enviando}>
                            {enviando ? "Verificando…" : "Verificar"}
                        </button>
                        <button type="button" className="botao-texto" onClick={() => voltar()}>Voltar</button>
                    </div>
                </form>

                <p className="rodape-form">Perdeu o celular? Digite um dos seus códigos de recuperação no lugar.</p>
            </div>
        );
    }

    return (
        <div className="pagina-form">
            <h1>Entrar</h1>
            <p>Use o e-mail e a senha da sua conta.</p>

            <form className="painel form" onSubmit={enviarSenha}>
                {location.state?.mensagem && !erro && <p className="sucesso" role="status">{location.state.mensagem}</p>}
                {erro && <p className="erro" role="alert">{erro}</p>}

                <label className="campo">
                    E-mail
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </label>

                <label className="campo">
                    Senha
                    <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoComplete="current-password" />
                </label>

                <div className="acoes-login">
                    <button className="botao botao-principal botao-grande" disabled={enviando}>
                        {enviando ? "Entrando…" : "Entrar"}
                    </button>
                    <Link to="/esqueci-senha" className="botao-texto">Esqueci minha senha</Link>
                </div>
            </form>

            <p className="rodape-form">Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></p>
        </div>
    );
}