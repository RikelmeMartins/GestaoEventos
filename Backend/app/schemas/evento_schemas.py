from marshmallow import fields, Schema, ValidationError, validate, validates_schema, EXCLUDE
from app.schemas.atividade_schemas import AtividadeSchema
from app.services.inscricao_service import vagas_disponiveis
from app.schemas.curso_schemas import CursoSchema

class ResponsavelSchema(Schema):
    id = fields.Int()
    nome = fields.Str()

class EventoSchema(Schema):
    id = fields.Int(dump_only=True)
    titulo = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    descricao = fields.Str(allow_none=True)
    categoria = fields.Str(required=True, validate=validate.Length(max=50))
    data_inicial = fields.DateTime(required=True)
    data_fim = fields.DateTime(required=True)
    local = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    vagas = fields.Int(required=True, validate=validate.Range(min=1))
    frequencia_minima = fields.Int(load_default=0, validate=validate.Range(min=0, max=100))
    curso_id = fields.Int(allow_none=True, load_default=None)
    curso = fields.Nested(CursoSchema, dump_only=True)
    status = fields.Str(dump_only=True)
    criado_em = fields.DateTime(dump_only=True)
    organizador = fields.Nested(ResponsavelSchema, dump_only=True)
    atividades = fields.Nested(AtividadeSchema, many=True, dump_only=True)
    vagas_disponiveis = fields.Function(vagas_disponiveis)

    @validates_schema
    def validar_datas(self, dados, **kwargs):
        inicio, fim = dados.get("data_inicial"), dados.get("data_fim")
        if inicio and fim and fim < inicio:
            raise ValidationError("A data de término deve ser igual ou posterior à de início.", "data_fim")

class FiltroEventosSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    busca = fields.Str(validate=validate.Length(max=100))
    categoria = fields.Str(validate=validate.Length(max=50))
    local = fields.Str(validate=validate.Length(max=200))
    de = fields.Date()
    ate = fields.Date()
    vagas = fields.Bool()
    curso = fields.Int()

    @validates_schema
    def validar_periodo(self, dados, **kwargs):
        de, ate = dados.get("de"), dados.get("ate")
        if de and ate and ate < de:
            raise ValidationError("A data final deve ser igual ou posterior à inicial.", "ate")