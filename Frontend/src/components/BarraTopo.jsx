import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Search } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { iniciais } from "../utils/texto";

export default function BarraTopo({ onAbrirMenu }) {
    const { usuario } = useAuth();
    const navigate = useNavigate();
    const [termo, setTermo] = useState("");
    const campo = useRef(null);

    useEffect(() => {
        function atalho(e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                campo.current?.focus();
            }
        }
        window.addEventListener("keydown", atalho);
        return () => window.removeEventListener("keydown", atalho);
    }, []);

    function buscar(e) {
        e.preventDefault();
        const busca = termo.trim();
        navigate(busca ? `/?${new URLSearchParams({ busca })}` : "/");
        setTermo("");
        campo.current?.blur();
    }

    return (
        <header className="barra-topo">
            <button type="button" className="botao-icone menu-celular" onClick={onAbrirMenu} aria-label="Abrir menu">
                <Menu size={20} aria-hidden="true" />
            </button>

            <form className="busca-global" role="search" onSubmit={buscar}>
                <Search size={18} aria-hidden="true" />
                <label htmlFor="busca-global" className="sr-only">Buscar eventos</label>
                <input
                    id="busca-global"
                    ref={campo}
                    type="search"
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    placeholder="Buscar eventos..."
                    autoComplete="off"
                />
                <kbd className="atalho">Ctrl K</kbd>
            </form>

            <div className="direita">
                {usuario ? (
                    <Link to="/conta" className="avatar" title={usuario.nome} aria-label="Minha conta">
                        {iniciais(usuario.nome)}
                    </Link>
                ) : (
                    <Link to="/login" className="botao">Entrar</Link>
                )}
            </div>
        </header>
    );
}