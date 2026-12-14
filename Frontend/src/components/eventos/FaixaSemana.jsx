import { useState } from "react";
import { diaDaSemana } from "../../utils/datas";
import { aconteceNoDia, paraInputData } from "../../utils/eventos";

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function FaixaSemana({ eventos, diaEscolhido, onEscolher }) {
    const [hoje] = useState(() => new Date());
    const dias = Array.from(
        { length: 7 },
        (_, i) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i)
    );
    const validos = eventos.filter((e) => e.status !== "cancelado");

    return (
        <section className="painel semana" aria-labelledby="titulo-semana">
            <div className="painel-cabecalho">
                <h2 id="titulo-semana">Próximos 7 dias</h2>
                {diaEscolhido && (
                    <button type="button" className="botao-texto" onClick={() => onEscolher(null)}>
                        Ver todos os dias
                    </button>
                )}
            </div>

            <ol className="dias-semana">
                {dias.map((dia, i) => {
                    const chave = paraInputData(dia);
                    const doDia = validos.filter((e) => aconteceNoDia(e, dia));
                    const escolhido = diaEscolhido === chave;
                    const qtd = doDia.length;

                    return (
                        <li key={chave}>
                            <button
                                type="button"
                                className={`dia-semana${i === 0 ? " hoje" : ""}`}
                                aria-pressed={escolhido}
                                aria-label={`${diaDaSemana(dia)}: ${qtd} ${qtd === 1 ? "evento" : "eventos"}`}
                                onClick={() => onEscolher(escolhido ? null : chave)}
                            >
                                <span className="dia-nome">{i === 0 ? "Hoje" : SEMANA[dia.getDay()]}</span>
                                <strong className="num">{dia.getDate()}</strong>
                                <span className="pontos" aria-hidden="true">
                                    {doDia.slice(0, 3).map((e) => <i key={e.id} />)}
                                </span>
                                <span className="dia-qtd">
                                    {qtd === 0 ? "Livre" : `${qtd} ${qtd === 1 ? "evento" : "eventos"}`}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}