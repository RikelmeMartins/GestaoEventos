from marshmallow import fields, Schema, validate, EXCLUDE
from app.models.usuario import PERFIL
from app.schemas.curso_schemas import CursoSchema

class UsuarioSchema(Schema):
    id = fields.Int(dump_only=True)
    nome = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    email = fields.Email(required=True, validate=validate.Length(max=200))
    senha = fields.Str(required=True, load_only=True, validate=validate.Length(min=8, max=128))
    perfil = fields.Str(dump_only=True)
    dois_fatores_ativo = fields.Bool(dump_only=True)
    curso = fields.Nested(CursoSchema, dump_only=True)

class LoginSchema(Schema):
    email = fields.Str(required=True)
    senha = fields.Str(required=True, load_only=True)

class AlterarPerfilSchema(Schema):
    perfil = fields.Str(required=True, validate=validate.OneOf(PERFIL))

class EsqueciSenhaSchema(Schema):
    email = fields.Str(required=True)

class RedefinirSenhaSchema(Schema):
    token = fields.Str(required=True)
    senha = fields.Str(required=True, load_only=True, validate=validate.Length(min=8, max=128))

class FiltroUsuarioSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    busca = fields.Str(validate=validate.Length(max=100))
    perfil = fields.Str(validate=validate.OneOf(PERFIL))