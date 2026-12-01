import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { mensagemErro } from "../services/api";
import { dataCurta, periodo } from "../utils/datas";

export default function Validar() {
    const { codigo } = useParams();
    const navigate = useNavigate();

    const [digitado, setDigitado] = useState(codigo ?? "");
    const [certificado, setCertificado] = useState(null);
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [conferencia, setConferencia] = useState(null);

    useEffect(() => {
        setCertificado(null);
        setConferencia(null);
        setErro("");
        if (!codigo) return;

        setCarregando(true);
        api.get(`/certificados/${encodeURIComponent(codigo)}`)
            .then(({ data }) => setCertificado(data))
            .catch((err) => setErro(mensagemErro(err)))
            .finally(() => setCarregando(false));
    }, [codigo]);

    async function conferirArquivo(e) {
        const arquivo = e.target.files[0];
        if (!arquivo) return;
        const bytes = await arquivo.arrayBuffer();
        const resumo = await crypto.subtle.digest("SHA-256", bytes);
        const hex = Array.from(new Uint8Array(resumo), (b) => b.toString(16).padStart(2, "0")).join("");
        setConferencia(hex === certificado.hash_sha256 ? "igual" : "diferente");
    }

    function enviar(e) {
        e.preventDefault();
        navigate(`/validar/${encodeURIComponent(digitado.trim())}`);
    }

    return (
        <div className="pagina-form">
            <h1>Validar certificado</h1>
            <p>Digite o código que aparece no rodapé do certificado.</p>

            <form className="painel form" onSubmit={enviar}>
                <label className="campo">
                    Código de validação
                    <input value={digitado} onChange={(e) => setDigitado(e.target.value)} required placeholder="XXXX-XXXX-XXXX" autoComplete="off" />
                </label>
                <button className="botao botao-principal botao-grande" disabled={carregando}>
                    {carregando ? "Conferindo…" : "Validar"}
                </button>
            </form>

            {erro && <p className="erro resultado-validacao" role="alert">{erro}</p>}

            {certificado && (
                <section className="painel resultado-validacao" aria-live="polite">
                    <p className="sucesso">Certificado válido.</p>
                    <dl className="ficha">
                        <div><dt>Instituição</dt><dd>{certificado.instituicao}</dd></div>
                        <div><dt>Participante</dt><dd>{certificado.participante}</dd></div>
                        <div><dt>Evento</dt><dd>{certificado.evento}</dd></div>
                        <div><dt>Período</dt><dd>{periodo(certificado.data_inicial, certificado.data_fim)}</dd></div>
                        <div><dt>Local</dt><dd>{certificado.local}</dd></div>
                        <div><dt>Carga horária</dt><dd>{certificado.carga_horaria}</dd></div>
                        <div><dt>Frequência</dt><dd>{certificado.frequencia}%</dd></div>
                        <div><dt>Emitido em</dt><dd>{dataCurta(certificado.emitido_em)}</dd></div>
                        <div><dt>Código</dt><dd>{certificado.codigo}</dd></div>
                    </dl>
                    {certificado.hash_sha256 && (
                        <div className="conferir-arquivo">
                            <label className="campo">
                                Conferir o arquivo PDF (opcional)
                                <input type="file" accept="application/pdf" onChange={conferirArquivo} />
                            </label>
                            <p className="segredo">O arquivo é conferido no seu navegador e não é enviado a lugar nenhum.</p>
                            {conferencia === "igual" && (
                                <p className="sucesso" role="status">Arquivo original: idêntico ao emitido pela instituição, sem alterações.</p>
                            )}
                            {conferencia === "diferente" && (
                                <p className="erro" role="alert">Este arquivo não é o emitido com este código. Ele foi alterado ou é uma versão antiga.</p>
                            )}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}