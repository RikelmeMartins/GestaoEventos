"""renomeia fk do curso do usuario

Revision ID: f068da7edb42
Revises: ceca27743c6e
Create Date: 2026-12-05 00:32:52.514175

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f068da7edb42'
down_revision = 'ceca27743c6e'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(
        "ALTER TABLE usuarios RENAME CONSTRAINT fk_eventos_curso_id TO fk_usuarios_curso_id"
    )


def downgrade():
    op.execute(
        "ALTER TABLE usuarios RENAME CONSTRAINT fk_usuarios_curso_id TO fk_eventos_curso_id"
    )
