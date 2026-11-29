//go:build integration

package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

// testTranscriptionServer covers #285: the server test run by Snitch, the central key kept sealed and handed only to
// Workers, and the optional wizard step that is done once a server is saved.
func testTranscriptionServer(t *testing.T, pool *pgxpool.Pool) {
	ctx := context.Background()
	const key = "synthetic-transcription-key-0123"
	fake := httptest.NewServer(&fakeASR{models: listing("fixture-model"), key: key, sampleBody: `{"segments":[]}`})
	defer fake.Close()
	h := newInstallHarness(t, pool, true)
	_, workerToken, _, _ := h.register("")

	type settingsView struct {
		Mode      string `json:"mode"`
		Version   string `json:"version"`
		HasAPIKey bool   `json:"has_api_key"`
	}
	settings := func(body string) settingsView {
		t.Helper()
		var v settingsView
		raw := h.adminCall(http.MethodPut, "/api/admin/transcription-settings", []byte(body), http.StatusOK)
		if bytes.Contains(raw, []byte(key)) {
			t.Fatalf("settings answer carries the key: %s", raw)
		}
		if err := json.Unmarshal(raw, &v); err != nil {
			t.Fatal(err)
		}
		return v
	}
	probe := func(body string) transcriptionProbe {
		t.Helper()
		var p transcriptionProbe
		if err := json.Unmarshal(h.adminCall(http.MethodPost, "/api/admin/transcription-settings/test", []byte(body), http.StatusOK), &p); err != nil {
			t.Fatal(err)
		}
		return p
	}
	workerConfig := func() map[string]any {
		t.Helper()
		var v map[string]any
		if err := json.Unmarshal(h.get(h.ts.URL+"/api/worker/transcription-config", workerToken, http.StatusOK), &v); err != nil {
			t.Fatal(err)
		}
		return v
	}
	step := func() string {
		t.Helper()
		var p setupProgress
		if err := json.Unmarshal(h.adminCall(http.MethodGet, "/api/admin/setup-progress", nil, http.StatusOK), &p); err != nil {
			t.Fatal(err)
		}
		for _, s := range p.Steps {
			if s.Step == "transcription" {
				return s.State
			}
		}
		return "absent"
	}

	// The test is for Administrators, with the session's CSRF token.
	testBody := []byte(`{"endpoint":"` + fake.URL + `","model":"fixture-model"}`)
	h.do(h.anon, http.MethodPost, h.ts.URL+"/api/admin/transcription-settings/test", testBody, "", "", true, http.StatusUnauthorized)
	h.do(h.admin, http.MethodPost, h.ts.URL+"/api/admin/transcription-settings/test", testBody, "wrong-csrf", "", true, http.StatusForbidden)
	member, memberCSRF := hfLogin(t, h, pool, "transcription-member", "user")
	h.do(member, http.MethodPost, h.ts.URL+"/api/admin/transcription-settings/test", testBody, memberCSRF, "", true, http.StatusForbidden)
	h.adminCall(http.MethodPost, "/api/admin/transcription-settings/test", []byte(`{"endpoint":"http://x:1/p?token=1"}`), http.StatusBadRequest)

	// Skipping the wizard step is possible; it is done only once a server is saved.
	if got := step(); got != "todo" {
		t.Fatalf("transcription step before anything: %s", got)
	}
	h.adminCall(http.MethodPut, "/api/admin/setup-progress", []byte(`{"step":"transcription","state":"skipped"}`), http.StatusOK)
	if got := step(); got != "skipped" {
		t.Fatalf("transcription step after skip: %s", got)
	}

	// Without the key the server refuses; with it the model transcribes the sample.
	if p := probe(string(testBody)); p.Failure != "unauthorized" {
		t.Fatalf("probe without key: %+v", p)
	}
	if p := probe(`{"endpoint":"` + fake.URL + `","model":"fixture-model","api_key":"` + key + `"}`); p.Sample != "ok" || p.ModelStatus != "listed" {
		t.Fatalf("probe with key: %+v", p)
	}

	// Saving keeps the key sealed: never in an answer, never in plain text in the database.
	saved := settings(`{"mode":"enabled","endpoint":"` + fake.URL + `","model":"fixture-model","language":"fr","api_key":"` + key + `"}`)
	if !saved.HasAPIKey || step() != "done" {
		t.Fatalf("after save: %+v step %s", saved, step())
	}
	var plain int
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM settings WHERE position(convert_to($1,'UTF8') in value) > 0`, key).Scan(&plain); err != nil || plain != 0 {
		t.Fatalf("plain key stored: %d %v", plain, err)
	}
	if raw := h.adminCall(http.MethodGet, "/api/admin/transcription-settings", nil, http.StatusOK); bytes.Contains(raw, []byte(key)) || !bytes.Contains(raw, []byte(`"has_api_key":true`)) {
		t.Fatalf("admin read: %s", raw)
	}
	// The saved key is used for the saved address only, never sent to another host; an empty key tests without one.
	if p := probe(string(testBody)); p.Sample != "ok" {
		t.Fatalf("probe with saved key: %+v", p)
	}
	if p := probe(`{"endpoint":"` + fake.URL + `","model":"fixture-model","api_key":""}`); p.Failure != "unauthorized" {
		t.Fatalf("empty key fell back to the saved one: %+v", p)
	}
	other := httptest.NewServer(&fakeASR{models: listing("fixture-model"), key: key, sampleBody: `{"segments":[]}`})
	defer other.Close()
	if p := probe(`{"endpoint":"` + other.URL + `","model":"fixture-model"}`); p.Failure != "unauthorized" {
		t.Fatalf("saved key went to another host: %+v", p)
	}

	// A Worker receives the key with its configuration; an unauthenticated caller gets nothing.
	if got := workerConfig()["api_key"]; got != key {
		t.Fatalf("worker key: %v", got)
	}
	h.get(h.ts.URL+"/api/worker/transcription-config", "", http.StatusUnauthorized)

	// Omitting the key keeps it and the version; replacing it changes the version, so Workers test again.
	kept := settings(`{"mode":"enabled","endpoint":"` + fake.URL + `","model":"fixture-model","language":"fr"}`)
	if !kept.HasAPIKey || kept.Version != saved.Version {
		t.Fatalf("kept: %+v saved %+v", kept, saved)
	}
	replaced := settings(`{"mode":"enabled","endpoint":"` + fake.URL + `","model":"fixture-model","language":"fr","api_key":"another-synthetic-key"}`)
	if replaced.Version == saved.Version {
		t.Fatal("a new key keeps the version")
	}
	h.adminCall(http.MethodPut, "/api/admin/transcription-settings", []byte(`{"mode":"enabled","endpoint":"`+fake.URL+`","model":"fixture-model","language":"fr","api_key":"bad key"}`), http.StatusBadRequest)
	removed := settings(`{"mode":"enabled","endpoint":"` + fake.URL + `","model":"fixture-model","language":"fr","api_key":""}`)
	if removed.HasAPIKey || workerConfig()["api_key"] != "" {
		t.Fatalf("removed: %+v", removed)
	}

	// A Worker with its own address is another host: it never receives the common server's key.
	settings(`{"mode":"enabled","endpoint":"` + fake.URL + `","model":"fixture-model","language":"fr","api_key":"` + key + `"}`)
	var workerID string
	if err := pool.QueryRow(ctx, `SELECT id FROM workers WHERE revoked_at IS NULL ORDER BY created_at LIMIT 1`).Scan(&workerID); err != nil {
		t.Fatal(err)
	}
	h.adminCall(http.MethodPut, "/api/admin/workers/"+workerID+"/transcription/override", []byte(`{"endpoint_override":"http://other-host:8000"}`), http.StatusOK)
	if got := workerConfig()["api_key"]; got != "" {
		t.Fatalf("override worker got the central key: %v", got)
	}
	h.adminCall(http.MethodDelete, "/api/admin/workers/"+workerID+"/transcription/override", nil, http.StatusOK)

	// Disabling sends the key to no Worker, but does not delete it silently.
	if disabled := settings(`{"mode":"disabled","endpoint":"","model":"","language":""}`); !disabled.HasAPIKey {
		t.Fatalf("disabling deleted the key: %+v", disabled)
	}
	if got := workerConfig()["api_key"]; got != "" {
		t.Fatalf("disabled worker key: %v", got)
	}
}
