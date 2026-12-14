import { useState } from "react";
import { CalendarRange, Radio, Ticket, TrendingUp } from "lucide-react";
import { semestreAtual, situacao } from "../../utils/datas";
import { ocupacao } from "../../utils/eventos";

export default function Indicadores({ eventos }) {
    const [agora] = useState(() => new Date());
    const semestre = semestreAtual(agora);
    const validos = eventos.filter((e) => e.status !== "cancelado");

    const doSemestre = validos.filter(
        (e) => new Date(e.data_fim) >= semestre.inicio && new Date(e.data_inicial) < semestre.fim
    );
    const abertos = validos.filter((e) => ["proximo", "acontecendo"].includes(situacao(e, agora)));
    const acontecendo = abertos.filter((e) => situacao(e, agora) === "acontecendo").length;
    const vagasAbertas = abertos.reduce((soma, e) => soma + (e.vagas_disponiveis ?? 0), 0);
    const ocupacaoMedia = abertos.length
        ? Math.round(abertos.reduce((soma, e) => soma + ocupacao(e).pct, 0) / abertos.length)
        : 0;

    const itens = [
        { nome: "Eventos no semestre", valor: doSemestre.length, icone: CalendarRange, cor: "" },
        { nome: "Acontecendo agora", valor: acontecendo, icone: Radio, cor: "verde" },
        { nome: "Vagas abertas", valor: vagasAbertas.toLocaleString("pt-BR"), icone: Ticket, cor: "amarelo" },
        { nome: "Ocupação média", valor: `${ocupacaoMedia}%`, icone: TrendingUp, cor: "rosa" },
    ];

    return (
        <ul className="kpis" aria-label="Resumo dos eventos">
            {itens.map(({ nome, valor, icone: Icone, cor }) => (
                <li key={nome} className="kpi">
                    <span className={`kpi-icone ${cor}`}><Icone size={18} aria-hidden="true" /></span>
                    <span className="kpi-rotulo">{nome}</span>
                    <strong className="kpi-valor num">{valor}</strong>
                </li>
            ))}
        </ul>
    );
}