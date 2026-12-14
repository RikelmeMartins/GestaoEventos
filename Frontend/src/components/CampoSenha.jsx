import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function CampoSenha({ rotulo, erro, dica, acao, ...props }) {
    const [visivel, setVisivel] = useState(false);
    const id = useId();
    const idAjuda = `${id}-ajuda`;

    return (
        <div className="campo">
            <div className="campo-topo">
                <label htmlFor={id}>{rotulo}</label>
                {acao}
            </div>
            <div className="campo-senha">
                <input
                    id={id}
                    type={visivel ? "text" : "password"}
                    aria-invalid={Boolean(erro)}
                    aria-describedby={erro || dica ? idAjuda : undefined}
                    {...props}
                />
                <button
                    type="button"
                    className="mostrar-senha"
                    onClick={() => setVisivel((v) => !v)}
                    aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
                    aria-pressed={visivel}
                >
                    {visivel ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
            </div>
            {erro ? (
                <span id={idAjuda} className="erro-campo">{erro}</span>
            ) : (
                dica && <span id={idAjuda} className="dica-campo">{dica}</span>
            )}
        </div>
    );
}