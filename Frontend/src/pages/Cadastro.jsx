import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { errosDosCampos, mensagemErro } from "../services/api";
import TelaAcesso from "../components/TelaAcesso";
import CampoSenha from "../components/CampoSenha";

const CAMPOS = [
    { nome: "nome", rotulo: "Nome completo", tipo: "text", autoComplete: "name" },
    { nome: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email" },
];

export default function Cadastro() {
    const { cadastrar } = useAuth();
    const navigate = useNavigate();

    const [dados, setDados] = useState({ nome: "", email: "", senha: "" });
    const [erro, setErro] = useState("");
    const [campos, setCampos] = useState({});
    const [enviando, setEnviando] = useState(false);

    function alterar(e) {
        setDados({ ...dados, [e.target.name]: e.target.value });
    }

    async function enviar(e) {
        e.preventDefault();
        setErro("");
        setEnviando(true);
        setCampos({});
        try {
            await cadastrar(dados);
            navigate("/", { replace: true });
        } catch (error) {
            setErro(mensagemErro(error));
            setCampos(errosDosCampos(error));
        } finally {
            setEnviando(false);
        }
    }

    return (
        <TelaAcesso
            icone={UserPlus}
            titulo="Criar conta"
            subtitulo="Toda conta nova começa como participante."
            rodape={<>Já tem conta? <Link to="/login">Entrar</Link></>}
        >
            <form className="form" onSubmit={enviar}>
                {erro && <p className="erro" role="alert">{erro}</p>}

                {CAMPOS.map((c) => (
                    <label key={c.nome} className="campo">
                        {c.rotulo}
                        <input
                            name={c.nome}
                            type={c.tipo}
                            value={dados[c.nome]}
                            onChange={alterar}
                            required
                            autoComplete={c.autoComplete}
                            aria-invalid={Boolean(campos[c.nome])}
                        />
                        {campos[c.nome] && <span className="erro-campo">{campos[c.nome][0]}</span>}
                    </label>
                ))}

                <CampoSenha
                    rotulo="Senha"
                    name="senha"
                    value={dados.senha}
                    onChange={alterar}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    dica="Use pelo menos 8 caracteres."
                    erro={campos.senha?.[0]}
                />

                <button className="botao botao-principal botao-grande botao-largo" disabled={enviando}>
                    {enviando ? "Criando…" : "Criar conta"}
                </button>
            </form>
        </TelaAcesso>
    );
}