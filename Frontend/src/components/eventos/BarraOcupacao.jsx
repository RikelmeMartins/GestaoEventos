import { ocupacao } from "../../utils/eventos";

export default function BarraOcupacao({ evento }) {
    const { inscritos, vagas, pct } = ocupacao(evento);
    const nivel = pct >= 90 ? " cheio" : pct >= 70 ? " quase" : "";

    return (
        <div className={`ocupacao${nivel}`}>
            <div className="ocupacao-texto">
                <span><strong>{inscritos}</strong> de {vagas} vagas</span>
                <span>{pct}%</span>
            </div>
            <div
                className="ocupacao-trilho"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label={`Ocupação: ${pct}%`}
            >
                <span style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}