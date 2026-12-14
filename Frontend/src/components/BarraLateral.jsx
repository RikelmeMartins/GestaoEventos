import { Link, NavLink, useNavigate } from "react-router-dom";
import {
    BadgeCheck, CalendarDays, CalendarRange, FolderKanban,
    LayoutGrid, LogOut, Settings, Sparkles, Ticket, Users,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { semestreAtual } from "../utils/datas";
import { iniciais, NOMES_PERFIL } from "../utils/texto";

function Item({ para, icone: Icone, end = false, children }) {
    return (
        <li>
            <NavLink to={para} end={end} className="item-menu">
                <Icone size={18} aria-hidden="true" />
                {children}
            </NavLink>
        </li>
    );
}

export default function BarraLateral({ aberta, onNavegar }) {
    const { usuario, logout, ehOrganizador, ehAdmin } = useAuth();
    const navigate = useNavigate();
    const semestre = semestreAtual();

    function sair() {
        logout();
        onNavegar();
        navigate("/");
    }

    return (
        <aside className={`lateral${aberta ? " aberta" : ""}`}>
            <Link to="/" className="marca" onClick={onNavegar}>
                <span className="marca-icone"><CalendarDays size={20} aria-hidden="true" /></span>
                <span>
                    <strong>Pauta</strong>
                    <small>Eventos acadêmicos</small>
                </span>
            </Link>

            <nav aria-label="Principal" className="menu" onClick={onNavegar}>
                <div className="grupo-menu">
                    <h2>Plataforma</h2>
                    <ul>
                        {ehOrganizador && <Item para="/painel/dashboard" icone={LayoutGrid}>Visão geral</Item>}
                        <Item para="/" end icone={CalendarRange}>Eventos</Item>
                        {usuario && <Item para="/inscricoes" icone={Ticket}>Minhas inscrições</Item>}
                        {ehOrganizador && <Item para="/painel" end icone={FolderKanban}>Meus eventos</Item>}
                        {ehAdmin && <Item para="/admin" icone={Users}>Administração</Item>}
                    </ul>
                </div>

                <div className="grupo-menu">
                    <h2>Conta</h2>
                    <ul>
                        {usuario && <Item para="/conta" icone={Settings}>Configurações</Item>}
                        <Item para="/validar" icone={BadgeCheck}>Validar certificado</Item>
                    </ul>
                </div>
            </nav>

            <div className="cartao-semestre">
                <span className="icone"><Sparkles size={16} aria-hidden="true" /></span>
                <div>
                    <small>Semestre atual</small>
                    <strong>{semestre.rotulo}</strong>
                </div>
            </div>

            {usuario ? (
                <div className="usuario-lateral">
                    <span className="avatar" aria-hidden="true">{iniciais(usuario.nome)}</span>
                    <div className="info">
                        <strong>{usuario.nome}</strong>
                        <small>{NOMES_PERFIL[usuario.perfil]}</small>
                    </div>
                    <button type="button" className="botao-icone" onClick={sair} aria-label="Sair" title="Sair">
                        <LogOut size={18} aria-hidden="true" />
                    </button>
                </div>
            ) : (
                <div className="acesso-lateral">
                    <Link to="/login" className="botao" onClick={onNavegar}>Entrar</Link>
                    <Link to="/cadastro" className="botao botao-principal" onClick={onNavegar}>Criar conta</Link>
                </div>
            )}
        </aside>
    );
}