//go:build integration

package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"sync"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"snitch/internal/httpapi/contract"
)

const searchesPath = "/api/account/searches"

func testSearchHistory(t *testing.T, pool *pgxpool.Pool) {
	h := newVoiceHarness(t, pool)
	alice, bob := h.newUser("fixture-alice"), h.newUser("fixture-bob")
	parse := func(raw []byte) []contract.SearchHistoryItem {
		t.Helper()
		var out contract.SearchHistory
		if err := json.Unmarshal(raw, &out); err != nil || out.Items == nil {
			t.Fatalf("history answer %s: %v", raw, err)
		}
		return out.Items
	}
	list := func(u *voiceUser) []contract.SearchHistoryItem {
		t.Helper()
		return parse(h.userCall(u, "GET", searchesPath, nil, http.StatusOK))
	}
	record := func(u *voiceUser, query string) []contract.SearchHistoryItem {
		t.Helper()
		return parse(h.userCall(u, "POST", searchesPath, map[string]any{"query": query}, http.StatusOK))
	}
	want := func(items []contract.SearchHistoryItem, queries ...string) {
		t.Helper()
		got := []string{}
		for _, item := range items {
			got = append(got, item.Query)
		}
		if !slices.Equal(got, queries) {
			t.Fatalf("history %q, want %q", got, queries)
		}
	}

	want(list(alice))
	// Trimmed, most recent first; the same words in another case move to the top and keep their identifier.
	first := record(alice, "  Éclair bleu ")
	want(first, "Éclair bleu")
	record(alice, "grenade")
	again := record(alice, "éclair BLEU")
	want(again, "éclair BLEU", "grenade")
	if again[0].Id != first[0].Id {
		t.Fatalf("a reused search changed its identifier: %d, then %d", first[0].Id, again[0].Id)
	}
	// Only the five most recent stay.
	for _, query := range []string{"trois", "quatre", "cinq", "six"} {
		record(alice, query)
	}
	want(list(alice), "six", "cinq", "quatre", "trois", "éclair BLEU")

	for _, bad := range []string{"", "   ", strings.Repeat("é", 201), "a\x00b"} {
		h.userCall(alice, "POST", searchesPath, map[string]any{"query": bad}, http.StatusBadRequest)
	}
	record(bob, strings.Repeat("é", 200))
	h.userCall(bob, "DELETE", searchesPath, nil, http.StatusOK)

	// Another account, even the Super-administrator, neither sees nor removes these searches.
	record(bob, "secret de Bob")
	want(list(alice), "six", "cinq", "quatre", "trois", "éclair BLEU")
	want(parse(h.adminCall("GET", searchesPath, nil, http.StatusOK)))
	target := list(alice)[1]
	want(parse(h.userCall(bob, "DELETE", fmt.Sprintf("%s/%d", searchesPath, target.Id), nil, http.StatusOK)), "secret de Bob")
	h.adminCall("DELETE", fmt.Sprintf("%s/%d", searchesPath, target.Id), nil, http.StatusOK)
	want(list(alice), "six", "cinq", "quatre", "trois", "éclair BLEU")

	// One removal, repeatable; then the whole history of this account only.
	for range 2 {
		want(parse(h.userCall(alice, "DELETE", fmt.Sprintf("%s/%d", searchesPath, target.Id), nil, http.StatusOK)), "six", "quatre", "trois", "éclair BLEU")
	}
	h.userCall(alice, "DELETE", searchesPath+"/zero", nil, http.StatusBadRequest)
	want(parse(h.userCall(alice, "DELETE", searchesPath, nil, http.StatusOK)))
	want(list(alice))
	want(list(bob), "secret de Bob")

	// Concurrent submissions of one account never leave more than five searches, nor duplicates.
	var wg sync.WaitGroup
	statuses := make([]int, 24)
	for i := range statuses {
		wg.Go(func() {
			statuses[i], _ = h.userStatus(alice, "POST", searchesPath, map[string]any{"query": fmt.Sprintf("parallèle %d", i%8)})
		})
	}
	wg.Wait()
	for _, status := range statuses {
		if status != http.StatusOK {
			t.Fatalf("concurrent submissions answered %v", statuses)
		}
	}
	seen := map[string]bool{}
	items := list(alice)
	for _, item := range items {
		seen[item.Query] = true
	}
	if len(items) != 5 || len(seen) != 5 {
		t.Fatalf("after concurrent submissions: %+v", items)
	}

	// The rows disappear with the account, though the account row itself is kept.
	bobID := h.userID(bob.name)
	h.userCall(bob, "DELETE", "/api/account", nil, http.StatusOK)
	var left int
	if err := pool.QueryRow(context.Background(), `SELECT count(*) FROM search_history WHERE user_id=$1`, bobID).Scan(&left); err != nil || left != 0 {
		t.Fatalf("searches left after the account closed: %d, %v", left, err)
	}
	h.userCall(bob, "GET", searchesPath, nil, http.StatusUnauthorized)
}
