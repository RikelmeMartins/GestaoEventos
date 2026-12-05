import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { semestreAtual } from "../utils/datas";
import Marca from "./Marca";

const NOMES_PERFIL = { participante: "Participante", organizador: "Organizador", administrador: "Administrador"};

export default function Topo() {
    const { usuario, logout, ehOrganizador, ehAdmin } = useAuth();
    const navigate = useNavigate();
    const [aberto, setAberto] = useState(false);

    function sair() {
        logout();
        setAberto(false);
        navigate("/")
    }

    const fechar = () => setAberto(false);

    const conta = usuario ? (
        <>
            <Link to="/conta" className="nome" onClick={fechar}>{usuario.nome} · {NOMES_PERFIL[usuario.perfil]}</Link>
            <button className="botao-texto" onClick={sair}>Sair</button>
        </>
        ) : (
        <>
            <Link to="/login" className="botao-texto" onClick={fechar}>Entrar</Link>
            <Link to="/cadastro" className="botao botao-principal" onClick={fechar}>Criar conta</Link>
        </>
    );
    return (
        <header className="topo">
            <Link to="/" className="marca" onClick={fechar}>
                <Marca />
                Pauta <small>{semestreAtual().rotulo}</small>
            </Link>

            <nav aria-label="Principal">
                <NavLink to="/" end>Eventos</NavLink>
                {usuario && <NavLink to="/inscricoes">Minhas inscrições</NavLink>}
                {ehOrganizador && <NavLink to="/painel" end>Meus eventos</NavLink>}
                {ehOrganizador && <NavLink to="/painel/dashboard">Dashboard</NavLink>}
                {ehAdmin && <NavLink to="/admin">Admin</NavLink>}
            </nav>

            <div className="conta">{conta}</div>

            <button className="botao menu-botao" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
                {aberto ? "Fechar" : "Menu"}
            </button>

            {aberto && (
                <div className="menu-sheet">
                    <NavLink to="/" end onClick={fechar}>Eventos</NavLink>
                    {usuario && <NavLink to="/inscricoes" onClick={fechar}>Minhas inscrições</NavLink>}
                    {ehOrganizador && <NavLink to="/painel" end onClick={fechar}>Meus eventos</NavLink>}
                    {ehOrganizador && <NavLink to="/painel/dashboard" onClick={fechar}>Dashboard</NavLink>}
                    {ehAdmin && <NavLink to="/admin" onClick={fechar}>Admin</NavLink>}
                    {conta}
                </div>
            )}
        </header>
    );
}
