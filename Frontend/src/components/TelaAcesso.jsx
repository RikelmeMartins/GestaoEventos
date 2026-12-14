import { Link } from "react-router-dom";
import { ArrowLeft, BadgeCheck, CalendarDays, ShieldCheck, Ticket } from "lucide-react";

const VANTAGENS = [
    { icone: Ticket, texto: "Inscreva-se em eventos e acompanhe as vagas" },
    { icone: BadgeCheck, texto: "Certificados com código de validação" },
    { icone: ShieldCheck, texto: "Conta protegida com verificação em duas etapas" },
];

export default function TelaAcesso({ icone: Icone, titulo, subtitulo, rodape, children }) {
    return (
        <div className="acesso">
            <aside className="acesso-marca">
                <Link to="/" className="marca marca-clara">
                    <span className="marca-icone"><CalendarDays size={20} aria-hidden="true" /></span>
                    <span>
                        <strong>Pauta</strong>
                        <small>Eventos acadêmicos</small>
                    </span>
                </Link>

                <div className="acesso-chamada">
                    <h2>A agenda acadêmica do seu campus em um só lugar.</h2>
                    <ul>
                        {VANTAGENS.map(({ icone: Vantagem, texto }) => (
                            <li key={texto}>
                                <span><Vantagem size={18} aria-hidden="true" /></span>
                                {texto}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="acesso-creditos">Sistema de gestão de eventos acadêmicos</p>
            </aside>

            <main className="acesso-conteudo">
                <div className="acesso-caixa">
                    <Link to="/" className="voltar-inicio">
                        <ArrowLeft size={16} aria-hidden="true" /> Voltar para os eventos
                    </Link>
                    {Icone && <span className="acesso-icone"><Icone size={22} aria-hidden="true" /></span>}
                    <h1>{titulo}</h1>
                    {subtitulo && <p className="acesso-subtitulo">{subtitulo}</p>}
                    {children}
                    {rodape && <p className="rodape-form">{rodape}</p>}
                </div>
            </main>
        </div>
    );
}