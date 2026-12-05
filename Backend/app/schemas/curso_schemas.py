from marshmallow import fields, Schema, post_load, pre_load, validate

class CursoSchema(Schema):
    id = fields.Int(dump_only=True)
    nome = fields.Str(dump_only=True)
    sigla = fields.Str(dump_only=True)

class AlterarCursoSchema(Schema):
    curso_id = fields.Int(required=True, allow_none=True)

class CursoEntradaSchema(Schema):
    nome = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    sigla = fields.Str(required=True, validate=validate.Regexp(r"^[A-Za-z0-9]{1,10}$", error="Use até 10 letras ou números, sem espaços."))

    @pre_load
    def limpar(self, dados, **kwargs):
        if isinstance(dados, dict):
            dados = {**dados}
            for campo in ("nome", "sigla"):
                if isinstance(dados.get(campo), str):
                    dados[campo] = dados[campo].strip()

        return dados

    @post_load
    def padronizar(self, dados, **kwargs):
        dados["sigla"] = dados["sigla"].upper()
        return dados