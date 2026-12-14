import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import BarraLateral from "./BarraLateral";
import BarraTopo from "./BarraTopo";

const ROTAS_ACESSO = ["/login", "/cadastro", "/esqueci-senha", "/redefinir-senha"];

export default function Layout({ children }) {
    const [menuAberto, setMenuAberto] = useState(false);
    const { pathname } = useLocation();
    const fechar = () => setMenuAberto(false);

    useEffect(() => {
        if (!menuAberto) return;
        function tecla(e) {
            if (e.key === "Escape") setMenuAberto(false);
        }
        window.addEventListener("keydown", tecla);
        return () => window.removeEventListener("keydown", tecla);
    }, [menuAberto]);

    if (ROTAS_ACESSO.includes(pathname)) return children;

    return (
        <div className="app">
            <BarraLateral aberta={menuAberto} onNavegar={fechar} />
            {menuAberto && <div className="fundo-menu" onClick={fechar} aria-hidden="true" />}
            <div className="area">
                <BarraTopo onAbrirMenu={() => setMenuAberto(true)} />
                <main className="canvas">{children}</main>
            </div>
        </div>
    );
}