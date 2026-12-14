import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Layers, MapPin } from "lucide-react";
import { periodo, situacao } from "../../utils/datas";
import { quandoComeca } from "../../utils/eventos";
import BarraOcupacao from "./BarraOcupacao";

export default function CartaoDestaque({ eventos }) {
    const ordenados = [...eventos].sort((a, b) => a.data_inicial.localeCompare(b.data_inicial));
    const evento =
        ordenados.find((e) => situacao(e) === "acontecendo") ??
        ordenados.find((e) => situacao(e) === "proximo");

    if (!evento) {
        return (
            <section className="destaque sem-evento">
                <span className="destaque-selo">Agenda livre</span>
                <h2>Nenhum evento marcado para os próximos dias</h2>
                <p>Quando um evento for publicado, ele aparece aqui.</p>
            </section>
        );
    }

    const aoVivo = situacao(evento) === "acontecendo";
    const atividades = evento.atividades.length;

    return (
        <section className="destaque" aria-labelledby="titulo-destaque">
            <div>
                <span className={`destaque-selo${aoVivo ? " ao-vivo" : ""}`}>
                    {aoVivo ? "Acontecendo agora" : `Próximo evento · ${quandoComeca(evento.data_inicial)}`}
                </span>
                <h2 id="titulo-destaque">{evento.titulo}</h2>
                <ul className="destaque-meta">
                    <li><CalendarDays size={16} aria-hidden="true" /> {periodo(evento.data_inicial, evento.data_fim)}</li>
                    <li><MapPin size={16} aria-hidden="true" /> {evento.local}</li>
                    <li><Layers size={16} aria-hidden="true" /> {atividades} {atividades === 1 ? "atividade" : "atividades"}</li>
                </ul>
            </div>

            <div className="destaque-rodape">
                <BarraOcupacao evento={evento} />
                <Link to={`/eventos/${evento.id}`} className="botao botao-claro">
                    Ver detalhes <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}