package httpapi

import (
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
	"mime/multipart"
	"net"
	"net/http"
	"strings"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
)

// The transcription server test (#285) is run by Snitch itself, on an address an Administrator typed. It only ever
// calls two fixed paths of the OpenAI-compatible API (GET /v1/models, POST /v1/audio/transcriptions with a second of
// synthetic silence), follows no redirect, uses no proxy and returns parsed model identifiers, never a response body.
// LAN and loopback addresses are allowed on purpose: a self-hosted transcription server is usually on the local
// network. Link-local (cloud metadata), multicast and unspecified addresses are always refused.

const (
	probeModelsTimeout = 5 * time.Second
	// The sample must fit in the server's 30 s write timeout; a first model load can be slower, the UI says so.
	probeSampleTimeout = 20 * time.Second
	probeMaxBytes      = 1 << 20
	probeMaxModels     = 200
)

type transcriptionProbe struct {
	Reachable        bool     `json:"reachable"`
	LatencyMs        int64    `json:"latency_ms"`
	Failure          string   `json:"failure"`
	StatusCode       int      `json:"status_code"`
	ModelsListed     bool     `json:"models_listed"`
	Models           []string `json:"models"`
	ModelStatus      string   `json:"model_status"`
	Sample           string   `json:"sample"`
	SampleFailure    string   `json:"sample_failure"`
	SampleStatusCode int      `json:"sample_status_code"`
	SampleLatencyMs  int64    `json:"sample_latency_ms"`
}

// blockedProbeAddress reports an address the test never dials, whatever the name resolved to.
func blockedProbeAddress(ip net.IP) bool {
	return ip == nil || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsInterfaceLocalMulticast() || ip.IsMulticast() || ip.IsUnspecified()
}

var errProbeAddress = errors.New("address refused")

func probeClient(timeout time.Duration) *http.Client {
	dialer := &net.Dialer{Timeout: timeout, Control: func(_, address string, _ syscall.RawConn) error {
		host, _, err := net.SplitHostPort(address)
		if err != nil || blockedProbeAddress(net.ParseIP(host)) {
			return errProbeAddress
		}
		return nil
	}}
	return &http.Client{
		Timeout:       timeout,
		Transport:     &http.Transport{DialContext: dialer.DialContext, Proxy: nil, DisableKeepAlives: true, TLSHandshakeTimeout: timeout, ResponseHeaderTimeout: timeout},
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
}

// probeFailure turns a transport error into a stable cause.
func probeFailure(err error) string {
	var netErr net.Error
	switch {
	case errors.Is(err, errProbeAddress):
		return "address_refused"
	case errors.Is(err, context.DeadlineExceeded), errors.As(err, &netErr) && netErr.Timeout():
		return "timeout"
	default:
		return "connection"
	}
}

func statusFailure(code int) string {
	if code == http.StatusUnauthorized || code == http.StatusForbidden {
		return "unauthorized"
	}
	return "http_status"
}

// silentWAV is one second of 16 kHz mono 16-bit silence: no user audio ever leaves Snitch for a test.
func silentWAV() []byte {
	const rate, samples = 16000, 16000
	var b bytes.Buffer
	b.WriteString("RIFF")
	_ = binary.Write(&b, binary.LittleEndian, uint32(36+samples*2))
	b.WriteString("WAVEfmt ")
	for _, v := range []any{uint32(16), uint16(1), uint16(1), uint32(rate), uint32(rate * 2), uint16(2), uint16(16)} {
		_ = binary.Write(&b, binary.LittleEndian, v)
	}
	b.WriteString("data")
	_ = binary.Write(&b, binary.LittleEndian, uint32(samples*2))
	b.Write(make([]byte, samples*2))
	return b.Bytes()
}

// probeTranscriptionServer checks, in order: the server answers, it lists its models (optional in the API), the
// chosen model is among them, and a real transcription of a synthetic sample returns the contract the Worker needs.
// A model a listing server does not have is never sent a sample, so the test does not make it fetch weights. A server
// that lists nothing gets the sample for the model the Administrator typed: their explicit choice, not a guess.
func probeTranscriptionServer(ctx context.Context, endpoint, model, apiKey string) transcriptionProbe {
	base := strings.TrimRight(endpoint, "/")
	out := transcriptionProbe{Models: []string{}, ModelStatus: "none", Sample: "skipped"}
	authorize := func(req *http.Request) {
		if apiKey != "" {
			req.Header.Set("Authorization", "Bearer "+apiKey)
		}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, base+"/v1/models", nil)
	if err != nil {
		out.Failure = "connection"
		return out
	}
	authorize(req)
	started := time.Now()
	resp, err := probeClient(probeModelsTimeout).Do(req)
	out.LatencyMs = time.Since(started).Milliseconds()
	if err != nil {
		out.Failure = probeFailure(err)
		return out
	}
	out.Reachable = true
	out.StatusCode = resp.StatusCode
	var listing struct {
		Data []struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	body, readErr := io.ReadAll(io.LimitReader(resp.Body, probeMaxBytes))
	resp.Body.Close()
	switch {
	case resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden:
		out.Failure = "unauthorized"
		return out
	case resp.StatusCode >= 200 && resp.StatusCode < 300 && readErr == nil && json.Unmarshal(body, &listing) == nil && listing.Data != nil:
		out.ModelsListed = true
		for _, item := range listing.Data {
			if transcriptionModelPattern.MatchString(item.ID) && len(out.Models) < probeMaxModels {
				out.Models = append(out.Models, item.ID)
			}
		}
	}
	if model == "" {
		return out
	}
	out.ModelStatus = "unlisted_server"
	if out.ModelsListed {
		out.ModelStatus = "not_listed"
		for _, id := range out.Models {
			if id == model {
				out.ModelStatus = "listed"
			}
		}
		if out.ModelStatus == "not_listed" {
			return out
		}
	}

	var form bytes.Buffer
	writer := multipart.NewWriter(&form)
	_ = writer.WriteField("model", model)
	_ = writer.WriteField("response_format", "verbose_json")
	part, _ := writer.CreateFormFile("file", "snitch-test.wav")
	_, _ = part.Write(silentWAV())
	_ = writer.Close()
	sample, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/v1/audio/transcriptions", &form)
	if err != nil {
		out.Sample, out.SampleFailure = "failed", "connection"
		return out
	}
	sample.Header.Set("Content-Type", writer.FormDataContentType())
	authorize(sample)
	started = time.Now()
	resp, err = probeClient(probeSampleTimeout).Do(sample)
	out.SampleLatencyMs = time.Since(started).Milliseconds()
	if err != nil {
		out.Sample, out.SampleFailure = "failed", probeFailure(err)
		return out
	}
	defer resp.Body.Close()
	out.SampleStatusCode = resp.StatusCode
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		out.Sample, out.SampleFailure = "failed", statusFailure(resp.StatusCode)
		return out
	}
	// The same contract the Worker requires: a JSON object with a list of segments (empty for silence).
	var result struct {
		Segments []json.RawMessage `json:"segments"`
	}
	body, readErr = io.ReadAll(io.LimitReader(resp.Body, probeMaxBytes))
	if readErr != nil || json.Unmarshal(body, &result) != nil || result.Segments == nil {
		out.Sample, out.SampleFailure = "failed", "invalid_response"
		return out
	}
	out.Sample = "ok"
	return out
}

// testTranscriptionServer runs the probe on the address in the request. An absent key means the saved one, used only
// when the request names the saved address, so a stored key never leaves for another host; an empty key means none,
// as in a save.
func (s *Server) testTranscriptionServer(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Endpoint string  `json:"endpoint"`
		Model    string  `json:"model"`
		APIKey   *string `json:"api_key"`
	}
	if !decode(w, r, &input) {
		return
	}
	input.Endpoint = strings.TrimSpace(input.Endpoint)
	input.Model = strings.TrimSpace(input.Model)
	if !validWhisperURL(input.Endpoint) || (input.Model != "" && !transcriptionModelPattern.MatchString(input.Model)) {
		fail(w, http.StatusBadRequest, "invalid_transcription_settings")
		return
	}
	key := ""
	if input.APIKey != nil {
		key = strings.TrimSpace(*input.APIKey)
		if key != "" && !validTranscriptionKey(key) {
			fail(w, http.StatusBadRequest, "invalid_transcription_api_key")
			return
		}
	}
	if input.APIKey == nil {
		var saved string
		err := s.Pool.QueryRow(r.Context(), `SELECT endpoint FROM transcription_settings WHERE id=true AND mode='enabled'`).Scan(&saved)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			s.internal(w, err)
			return
		}
		if saved == input.Endpoint {
			state, err := s.transcriptionKey(r.Context())
			if err != nil {
				s.internal(w, err)
				return
			}
			key = state.Key
		}
	}
	reply(w, http.StatusOK, probeTranscriptionServer(r.Context(), input.Endpoint, input.Model, key))
}
