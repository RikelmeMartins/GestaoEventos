import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, MailCheck } from "lucide-react";
import api, { mensagemErro } from "../services/api";
import TelaAcesso from "../components/TelaAcesso";

export default function EsqueciSenha() {
    const [email, setEmail] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function enviar(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        try {
            const { data } = await api.post("/usuarios/esqueci-senha", { email });
            setMensagem(data.mensagem);
        } catch (error) {
            setErro(mensagemErro(error));
        } finally {
            setEnviando(false);
        }
    }

    const rodape = <>Lembrou a senha? <Link to="/login">Entrar</Link></>;

    if (mensagem) {
        return (
            <TelaAcesso icone={MailCheck} titulo="Confira seu e-mail" rodape={rodape}>
                <div className="form">
                    <p className="sucesso" role="status">{mensagem}</p>
                    <p className="texto-apoio">O link vale por 15 minutos. Confira também a caixa de spam.</p>
                </div>
            </TelaAcesso>
        );
    }

    return (
        <TelaAcesso
            icone={KeyRound}
            titulo="Esqueci minha senha"
            subtitulo="Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha."
            rodape={rodape}
        >
            <form className="form" onSubmit={enviar}>
                {erro && <p className="erro" role="alert">{erro}</p>}

                <label className="campo">
                    E-mail
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </label>

                <button className="botao botao-principal botao-grande botao-largo" disabled={enviando}>
                    {enviando ? "Enviando…" : "Enviar link"}
                </button>
            </form>
        </TelaAcesso>
    );
}