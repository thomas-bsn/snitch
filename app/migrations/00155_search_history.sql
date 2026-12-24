-- +goose Up
-- The last transcript searches of each account (#278, ADR 0069): private to it, five at most (kept by the API).
CREATE TABLE search_history (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 query text NOT NULL CHECK (char_length(query) BETWEEN 1 AND 200),
 used_at timestamptz NOT NULL
);
CREATE UNIQUE INDEX search_history_user_query ON search_history (user_id, lower(query));

-- +goose Down
DROP TABLE search_history;
