import api from "./api";

export async function baixarCertificado(inscricaoId, titulo) {
    const { data } = await api.get(`/inscricoes/${inscricaoId}/certificado`, { responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = `certificado - ${titulo}.pdf`;
    link.click();
    URL.revokeObjectURL(link.href);
}