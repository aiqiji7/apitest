// Thin JSON transport for the official, independently implemented Go SDK.
// Scoring and input normalization belong exclusively to the upstream SDK.
package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"

	lmfpd "github.com/Ikaleio/lm-detector/sdk/go"
)

type inputCase struct {
	Name    string         `json:"name"`
	Strict  bool           `json:"strict"`
	Outputs []lmfpd.Output `json:"outputs"`
}

func run() error {
	inputBytes, err := io.ReadAll(io.LimitReader(os.Stdin, 8*1024*1024+1))
	if err != nil {
		return err
	}
	if len(inputBytes) > 8*1024*1024 {
		return fmt.Errorf("reference input exceeds 8 MiB")
	}
	var input struct {
		DataDir string      `json:"data_dir"`
		Cases   []inputCase `json:"cases"`
	}
	decoder := json.NewDecoder(bytes.NewReader(inputBytes))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		return err
	}
	if err := decoder.Decode(new(any)); err != io.EOF {
		return fmt.Errorf("expected one input object: %v", err)
	}
	if !filepath.IsAbs(input.DataDir) {
		return fmt.Errorf("data_dir must be an absolute local directory")
	}
	if len(input.Cases) == 0 || len(input.Cases) > 128 {
		return fmt.Errorf("invalid reference case count")
	}
	// One absolute local source takes the SDK's direct readDir branch. No Detect,
	// remote source/default URL, background refresh or model API is used here.
	detector, err := lmfpd.Load(context.Background(), lmfpd.LoadOptions{Sources: []string{input.DataDir}})
	if err != nil {
		return err
	}
	type outputCase struct {
		Name     string          `json:"name"`
		Analysis *lmfpd.Analysis `json:"analysis"`
	}
	results := make([]outputCase, 0, len(input.Cases))
	for _, item := range input.Cases {
		analysis, err := detector.Analyze(item.Outputs, item.Strict)
		if err != nil {
			return fmt.Errorf("case %s: %w", item.Name, err)
		}
		results = append(results, outputCase{Name: item.Name, Analysis: analysis})
	}
	digest := sha256.Sum256(inputBytes)
	return json.NewEncoder(os.Stdout).Encode(struct {
		InputSHA256 string       `json:"input_sha256"`
		BuiltAt     string       `json:"built_at"`
		Cases       []outputCase `json:"cases"`
	}{InputSHA256: hex.EncodeToString(digest[:]), BuiltAt: detector.BuiltAt(), Cases: results})
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
