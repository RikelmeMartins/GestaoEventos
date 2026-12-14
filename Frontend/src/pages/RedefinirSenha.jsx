import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole, Unlink } from "lucide-react";
import api, { errosDosCampos, mensagemErro } from "../services/api";
import TelaAcesso from "../components/TelaAcesso";
import CampoSenha from "../components/CampoSenha";

export default function RedefinirSenha() {
    const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token"));
    const navigate = useNavigate();

    useEffect(() => {
        if (window.location.hash) {
            window.history.replaceState(null, "", window.location.pathname);
        }
    }, []);

    const [senha, setSenha] = useState("");
    const [confirmacao, setConfirmacao] = useState("");
    const [erro, setErro] = useState("");
    const [campos, setCampos] = useState({});
    const [enviando, setEnviando] = useState(false);

    async function enviar(e) {
        e.preventDefault();
        setErro("");
        if (senha !== confirmacao) {
            setCampos({ confirmacao: ["As senhas não são iguais."] });
            return;
        }
        setCampos({});
        setEnviando(true);
        try {
            const { data } = await api.post("/usuarios/redefinir-senha", { token, senha });
            navigate("/login", { replace: true, state: { mensagem: data.mensagem } });
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        } finally {
            setEnviando(false);
        }
    }

    if (!token) {
        return (
            <TelaAcesso
                icone={Unlink}
                titulo="Link inválido"
                subtitulo="Este endereço não tem o código de redefinição."
                rodape={<Link to="/esqueci-senha">Pedir um novo link</Link>}
            />
        );
    }

    return (
        <TelaAcesso
            icone={LockKeyhole}
            titulo="Criar nova senha"
            subtitulo="Depois de salvar, você vai precisar entrar de novo em todos os aparelhos."
        >
            <form className="form" onSubmit={enviar}>
                {erro && (
                    <p className="erro" role="alert">
                        {erro} <Link to="/esqueci-senha" className="botao-texto">Pedir novo link</Link>
                    </p>
                )}

                <CampoSenha
                    rotulo="Nova senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    dica="Use pelo menos 8 caracteres."
                    erro={campos.senha?.[0]}
                />

                <CampoSenha
                    rotulo="Repita a nova senha"
                    value={confirmacao}
                    onChange={(e) => setConfirmacao(e.target.value)}
                    required
                    autoComplete="new-password"
                    erro={campos.confirmacao?.[0]}
                />

                <button className="botao botao-principal botao-grande botao-largo" disabled={enviando}>
                    {enviando ? "Salvando…" : "Salvar nova senha"}
                </button>
            </form>
        </TelaAcesso>
    );
}