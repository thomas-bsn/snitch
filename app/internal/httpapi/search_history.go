package httpapi

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"snitch/internal/httpapi/contract"
)

// Search history (ADR 0069): the last transcript searches of the signed-in account. Every statement is scoped to
// the session's account, no route names another one, and the terms are never logged.

// searchHistorySize is how many searches an account keeps.
const searchHistorySize = 5

func (s *Server) listSearchHistory(w http.ResponseWriter, r *http.Request) {
	ss := r.Context().Value(sessionKey{}).(session)
	rows, err := s.Pool.Query(r.Context(), `SELECT id,query FROM search_history WHERE user_id=$1 ORDER BY used_at DESC,id DESC LIMIT $2`, ss.User.ID, searchHistorySize)
	if err != nil {
		s.internal(w, err)
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[contract.SearchHistoryItem])
	if err != nil {
		s.internal(w, err)
		return
	}
	reply(w, http.StatusOK, contract.SearchHistory{Items: items})
}

func (s *Server) recordSearch(w http.ResponseWriter, r *http.Request) {
	ss := r.Context().Value(sessionKey{}).(session)
	var in contract.SearchHistoryInput
	if !decode(w, r, &in) {
		return
	}
	query := strings.TrimSpace(in.Query)
	// PostgreSQL text cannot hold a NUL.
	if query == "" || utf8.RuneCountInString(query) > 200 || strings.ContainsRune(query, 0) {
		fail(w, http.StatusBadRequest, "invalid_query")
		return
	}
	tx, err := s.Pool.Begin(r.Context())
	if err != nil {
		s.internal(w, err)
		return
	}
	defer tx.Rollback(r.Context())
	// The account row serializes concurrent submissions with each other and with the account's closure.
	var id int64
	err = tx.QueryRow(r.Context(), `SELECT id FROM users WHERE id=$1 AND approved AND deleted_at IS NULL FOR UPDATE`, ss.User.ID).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		fail(w, http.StatusUnauthorized, "unauthorized")
		return
	}
	if err != nil {
		s.internal(w, err)
		return
	}
	// clock_timestamp, not now(): the order is that of the lock, not of the start of the transactions.
	if _, err = tx.Exec(r.Context(), `INSERT INTO search_history(user_id,query,used_at) VALUES($1,$2,clock_timestamp())
ON CONFLICT (user_id,lower(query)) DO UPDATE SET query=EXCLUDED.query,used_at=EXCLUDED.used_at`, id, query); err != nil {
		s.internal(w, err)
		return
	}
	if _, err = tx.Exec(r.Context(), `DELETE FROM search_history WHERE user_id=$1 AND id NOT IN (SELECT id FROM search_history WHERE user_id=$1 ORDER BY used_at DESC,id DESC LIMIT $2)`, id, searchHistorySize); err != nil {
		s.internal(w, err)
		return
	}
	if err = tx.Commit(r.Context()); err != nil {
		s.internal(w, err)
		return
	}
	s.listSearchHistory(w, r)
}

// deleteSearchHistoryItem answers the same for a missing search and for another account's: it changes nothing.
func (s *Server) deleteSearchHistoryItem(w http.ResponseWriter, r *http.Request) {
	ss := r.Context().Value(sessionKey{}).(session)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id < 1 {
		fail(w, http.StatusBadRequest, "invalid_id")
		return
	}
	if _, err = s.Pool.Exec(r.Context(), `DELETE FROM search_history WHERE user_id=$1 AND id=$2`, ss.User.ID, id); err != nil {
		s.internal(w, err)
		return
	}
	s.listSearchHistory(w, r)
}

func (s *Server) clearSearchHistory(w http.ResponseWriter, r *http.Request) {
	ss := r.Context().Value(sessionKey{}).(session)
	if _, err := s.Pool.Exec(r.Context(), `DELETE FROM search_history WHERE user_id=$1`, ss.User.ID); err != nil {
		s.internal(w, err)
		return
	}
	s.listSearchHistory(w, r)
}
