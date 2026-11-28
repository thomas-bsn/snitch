package httpapi

import (
	"context"
	"encoding/json"
	"net"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"
)

// fakeASR is a synthetic OpenAI-compatible server: it lists models, transcribes, or fails as told.
type fakeASR struct {
	models      any // the /v1/models payload, or nil for a 404
	key         string
	sampleCode  int
	sampleBody  string
	sampleDelay time.Duration
	samples     atomic.Int32
}

func (f *fakeASR) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if f.key != "" && r.Header.Get("Authorization") != "Bearer "+f.key {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}
	switch r.URL.Path {
	case "/v1/models":
		if f.models == nil {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		_ = json.NewEncoder(w).Encode(f.models)
	case "/v1/audio/transcriptions":
		f.samples.Add(1)
		if err := r.ParseMultipartForm(1 << 20); err != nil || r.FormValue("model") == "" || r.FormValue("response_format") != "verbose_json" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		time.Sleep(f.sampleDelay)
		if f.sampleCode != 0 {
			w.WriteHeader(f.sampleCode)
		}
		_, _ = w.Write([]byte(f.sampleBody))
	default:
		w.WriteHeader(http.StatusNotFound)
	}
}

func listing(ids ...string) map[string]any {
	data := []map[string]string{}
	for _, id := range ids {
		data = append(data, map[string]string{"id": id})
	}
	return map[string]any{"object": "list", "data": data}
}

func TestProbeTranscriptionServer(t *testing.T) {
	ok := `{"text":"","segments":[]}`
	cases := []struct {
		name  string
		fake  *fakeASR
		model string
		key   string
		check func(t *testing.T, p transcriptionProbe, f *fakeASR)
	}{
		{"listed model transcribes", &fakeASR{models: listing("Systran/faster-whisper-small", "bad id!"), sampleBody: ok}, "Systran/faster-whisper-small", "", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if !p.Reachable || !p.ModelsListed || p.ModelStatus != "listed" || p.Sample != "ok" || len(p.Models) != 1 {
				t.Fatalf("%+v", p)
			}
		}},
		{"no model given: only the list", &fakeASR{models: listing("a"), sampleBody: ok}, "", "", func(t *testing.T, p transcriptionProbe, f *fakeASR) {
			if p.ModelStatus != "none" || p.Sample != "skipped" || f.samples.Load() != 0 {
				t.Fatalf("%+v", p)
			}
		}},
		{"unlisted model is never sent a sample", &fakeASR{models: listing("a"), sampleBody: ok}, "absent-model", "", func(t *testing.T, p transcriptionProbe, f *fakeASR) {
			if p.ModelStatus != "not_listed" || p.Sample != "skipped" || f.samples.Load() != 0 {
				t.Fatalf("%+v", p)
			}
		}},
		{"server without a model list: the sample decides", &fakeASR{sampleBody: ok}, "manual-model", "", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if !p.Reachable || p.ModelsListed || p.ModelStatus != "unlisted_server" || p.Sample != "ok" {
				t.Fatalf("%+v", p)
			}
		}},
		{"reachable but not a transcription API", &fakeASR{sampleBody: `<html>`}, "m", "", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if !p.Reachable || p.Sample != "failed" || p.SampleFailure != "invalid_response" {
				t.Fatalf("%+v", p)
			}
		}},
		{"model listed but failing", &fakeASR{models: listing("m"), sampleCode: http.StatusInternalServerError}, "m", "", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if p.ModelStatus != "listed" || p.Sample != "failed" || p.SampleFailure != "http_status" || p.SampleStatusCode != 500 {
				t.Fatalf("%+v", p)
			}
		}},
		{"missing key", &fakeASR{models: listing("m"), key: "synthetic-key"}, "m", "", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if !p.Reachable || p.Failure != "unauthorized" || p.Sample != "skipped" {
				t.Fatalf("%+v", p)
			}
		}},
		{"key sent as bearer", &fakeASR{models: listing("m"), key: "synthetic-key", sampleBody: ok}, "m", "synthetic-key", func(t *testing.T, p transcriptionProbe, _ *fakeASR) {
			if p.Failure != "" || p.Sample != "ok" {
				t.Fatalf("%+v", p)
			}
		}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			server := httptest.NewServer(c.fake)
			defer server.Close()
			c.check(t, probeTranscriptionServer(context.Background(), server.URL+"/", c.model, c.key), c.fake)
		})
	}

	t.Run("connection refused", func(t *testing.T) {
		listener, _ := net.Listen("tcp", "127.0.0.1:0")
		address := listener.Addr().String()
		listener.Close()
		if p := probeTranscriptionServer(context.Background(), "http://"+address, "m", ""); p.Reachable || p.Failure != "connection" {
			t.Fatalf("%+v", p)
		}
	})
	t.Run("link-local address refused before any request", func(t *testing.T) {
		if p := probeTranscriptionServer(context.Background(), "http://169.254.169.254", "m", ""); p.Reachable || p.Failure != "address_refused" {
			t.Fatalf("%+v", p)
		}
	})
	t.Run("redirect not followed", func(t *testing.T) {
		target := httptest.NewServer(&fakeASR{models: listing("m")})
		defer target.Close()
		redirect := httptest.NewServer(http.RedirectHandler(target.URL+"/v1/models", http.StatusFound))
		defer redirect.Close()
		if p := probeTranscriptionServer(context.Background(), redirect.URL, "", ""); p.ModelsListed || p.StatusCode != http.StatusFound {
			t.Fatalf("%+v", p)
		}
	})
	t.Run("silent sample is a valid WAV", func(t *testing.T) {
		wav := silentWAV()
		if len(wav) != 44+32000 || string(wav[:4]) != "RIFF" || string(wav[8:12]) != "WAVE" {
			t.Fatalf("length %d", len(wav))
		}
	})
}
