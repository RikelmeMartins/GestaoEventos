import { useEffect, useState } from "react";
import BarraLateral from "./BarraLateral";
import BarraTopo from "./BarraTopo";

export default function Layout({ children }) {
    const [menuAberto, setMenuAberto] = useState(false);
    const fechar = () => setMenuAberto(false);

    useEffect(() => {
        if (!menuAberto) return;
        function tecla(e) {
            if (e.key === "Escape") setMenuAberto(false);
        }
        window.addEventListener("keydown", tecla);
        return () => window.removeEventListener("keydown", tecla);
    }, [menuAberto]);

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