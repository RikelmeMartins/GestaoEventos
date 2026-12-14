export function iniciais(nome = "") {
    return nome
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => parte[0].toUpperCase())
        .join("");
}

export const NOMES_PERFIL = {
    participante: "Participante",
    organizador: "Organizador",
    administrador: "Administrador",
};