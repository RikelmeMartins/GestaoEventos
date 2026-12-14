import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, FileCheck2, FileX2, Search, ShieldX, Upload } from "lucide-react";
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
    const [nomeArquivo, setNomeArquivo] = useState("");

    useEffect(() => {
        setCertificado(null);
        setConferencia(null);
        setNomeArquivo("");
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
        setNomeArquivo(arquivo.name);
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
        <div className="pagina-estreita">
            <div className="titulo">
                <div>
                    <p className="sobretitulo">Autenticidade</p>
                    <h1>Validar certificado</h1>
                    <p>Confira se um certificado emitido pela Pauta é verdadeiro.</p>
                </div>
            </div>

            <form className="painel busca-codigo" onSubmit={enviar}>
                <label htmlFor="codigo-validacao">Código de validação</label>
                <div className="busca-codigo-linha">
                    <div className="campo-icone">
                        <Search size={18} aria-hidden="true" />
                        <input
                            id="codigo-validacao"
                            value={digitado}
                            onChange={(e) => setDigitado(e.target.value)}
                            required
                            placeholder="XXXX-XXXX-XXXX"
                            autoComplete="off"
                            spellCheck={false}
                            aria-describedby="dica-codigo"
                        />
                    </div>
                    <button className="botao botao-principal botao-grande" disabled={carregando}>
                        {carregando ? "Conferindo…" : "Validar"}
                    </button>
                </div>
                <p id="dica-codigo" className="dica-campo">O código fica no rodapé do certificado.</p>
            </form>

            {erro && (
                <div className="selo-validacao invalido" role="alert">
                    <ShieldX size={28} aria-hidden="true" />
                    <div>
                        <strong>Não foi possível validar</strong>
                        <span>{erro}</span>
                    </div>
                </div>
            )}

            {certificado && (
                <section className="painel resultado-validacao" aria-live="polite">
                    <div className="selo-validacao valido">
                        <BadgeCheck size={28} aria-hidden="true" />
                        <div>
                            <strong>Certificado válido</strong>
                            <span>Emitido por {certificado.instituicao} em {dataCurta(certificado.emitido_em)}</span>
                        </div>
                    </div>

                    <dl className="ficha ficha-grade">
                        <div className="largo"><dt>Participante</dt><dd>{certificado.participante}</dd></div>
                        <div className="largo"><dt>Evento</dt><dd>{certificado.evento}</dd></div>
                        <div><dt>Período</dt><dd>{periodo(certificado.data_inicial, certificado.data_fim)}</dd></div>
                        <div><dt>Local</dt><dd>{certificado.local}</dd></div>
                        <div><dt>Carga horária</dt><dd>{certificado.carga_horaria}</dd></div>
                        <div><dt>Frequência</dt><dd>{certificado.frequencia}%</dd></div>
                        <div className="largo"><dt>Código</dt><dd className="codigo">{certificado.codigo}</dd></div>
                    </dl>

                    {certificado.hash_sha256 && (
                        <div className="conferir-arquivo">
                            <h2>Conferir o arquivo PDF <span className="total">(opcional)</span></h2>
                            <label className="soltar-arquivo">
                                <input type="file" accept="application/pdf" className="sr-only" onChange={conferirArquivo} />
                                <Upload size={22} aria-hidden="true" />
                                <strong>{nomeArquivo || "Escolher o PDF do certificado"}</strong>
                                <small>O arquivo é conferido no seu navegador e não é enviado a lugar nenhum.</small>
                            </label>
                            {conferencia === "igual" && (
                                <p className="sucesso com-icone" role="status">
                                    <FileCheck2 size={18} aria-hidden="true" />
                                    Arquivo original: idêntico ao emitido pela instituição, sem alterações.
                                </p>
                            )}
                            {conferencia === "diferente" && (
                                <p className="erro com-icone" role="alert">
                                    <FileX2 size={18} aria-hidden="true" />
                                    Este arquivo não é o emitido com este código. Ele foi alterado ou é uma versão antiga.
                                </p>
                            )}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}