from contextlib import contextmanager
from typing import Iterator

import psycopg
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.core.config import settings

_pool: ConnectionPool | None = None

def _get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=settings.database_url,
            min_size=1,
            max_size=5,
            kwargs={"row_factory": dict_row},
            check=ConnectionPool.check_connection # safely handles Neon idle sleep
        )
    return _pool

def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


def vector_literal(values: list[float]) -> str:
    if len(values) != settings.embedding_dim:
        raise ValueError(
            f"Expected {settings.embedding_dim}-dim vector, got {len(values)}"
        )
    return "[" + ",".join(f"{float(v):.8f}" for v in values) + "]"


@contextmanager
def get_conn() -> Iterator[psycopg.Connection]:
    with _get_pool().connection() as conn:
        yield conn
