import { MESES, diasAte } from "./datas";

export function ocupacao(evento) {
    const disponiveis = evento.vagas_disponiveis ?? evento.vagas;
    const inscritos = Math.max(0, evento.vagas - disponiveis);
    const pct = evento.vagas ? Math.round((inscritos / evento.vagas) * 100) : 0;
    return { inscritos, vagas: evento.vagas, pct };
}

export function quandoComeca(iso, agora = new Date()) {
    const dias = diasAte(iso, agora);
    if (dias <= 0) return "hoje";
    if (dias === 1) return "amanhã";
    const d = new Date(iso);
    return `em ${dias} dias (${d.getDate()} ${MESES[d.getMonth()]})`;
}

export function aconteceNoDia(evento, dia) {
    const inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
    const fim = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 1);
    return new Date(evento.data_inicial) < fim && new Date(evento.data_fim) >= inicio;
}

export function paraInputData(d) {
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mes}-${dia}`;
}