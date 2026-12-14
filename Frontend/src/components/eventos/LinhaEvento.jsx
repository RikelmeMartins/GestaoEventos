import { Link } from "react-router-dom";
import { ChevronRight, Clock, MapPin, Tag } from "lucide-react";
import FolhaCalendario from "../FolhaCalendario";
import { NOMES_SITUACAO, periodo, rotulo, situacao } from "../../utils/datas";
import { ocupacao } from "../../utils/eventos";
import BarraOcupacao from "./BarraOcupacao";

function Selo({ evento, s }) {
    if (s !== "proximo") return <span className={`pilula ${s}`}>{NOMES_SITUACAO[s]}</span>;
    if (evento.vagas_disponiveis === 0) return <span className="pilula cancelado">Esgotado</span>;
    if (ocupacao(evento).pct >= 80) return <span className="pilula aviso">Últimas vagas</span>;
    return null;
}

export default function LinhaEvento({ evento }) {
    const s = situacao(evento);

    return (
        <li>
            <Link to={`/eventos/${evento.id}`} className="linha-evento">
                <FolhaCalendario data={evento.data_inicial} situacao={s} />

                <div className="linha-info">
                    <div className="linha-titulo">
                        <span>{evento.titulo}</span>
                        <Selo evento={evento} s={s} />
                    </div>
                    <p className="linha-meta">
                        <span><Clock size={14} aria-hidden="true" /> {periodo(evento.data_inicial, evento.data_fim)}</span>
                        <span><MapPin size={14} aria-hidden="true" /> {evento.local}</span>
                        <span>
                            <Tag size={14} aria-hidden="true" />
                            {rotulo(evento.categoria)} · {evento.curso?.sigla ?? "Todos os cursos"}
                        </span>
                    </p>
                </div>

                <div className="linha-ocupacao">
                    <BarraOcupacao evento={evento} />
                </div>

                <ChevronRight size={20} className="linha-seta" aria-hidden="true" />
            </Link>
        </li>
    );
}