from marshmallow import fields, Schema

class CursoSchema(Schema):
    id = fields.Int(dump_only=True)
    nome = fields.Str(dump_only=True)
    sigla = fields.Str(dump_only=True)

class AlterarCursoSchema(Schema):
    curso_id = fields.Int(required=True, allow_none=True)