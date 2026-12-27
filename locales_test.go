package locales

import (
	"testing"
	"testing/fstest"
)

func TestTextFallsBackToEnglish(t *testing.T) {
	c := load(t, fstest.MapFS{})
	for _, tc := range []struct{ code, key, want string }{
		{"de_DE", "tap_to_view", "Zum Ansehen tippen."},
		{"zz", "tap_to_view", "Tap to view."},
		{"de", "no.such", "no.such"},
	} {
		if got := c.Text(tc.code, tc.key, nil); got != tc.want {
			t.Errorf("%s %s: %q, want %q", tc.code, tc.key, got, tc.want)
		}
	}
	if got := c.Text("de", "camera.offline_body", Args{"camera": "Garten {x}"}); got != "Garten {x} nimmt nicht mehr auf" {
		t.Errorf("args: %q", got)
	}
	own := load(t, fstest.MapFS{"locales/en/own.json": {Data: []byte(`{"category":{"hardware":"Hardware","other":"Other"},"hint":"Write {{name}} for {name}"}`)}})
	if got := own.Text("en", "hint", Args{"name": "Garden"}); got != "Write {{name}} for Garden" {
		t.Errorf("template: %q", got)
	}
	if got := own.Text("en", "category.other", nil); got != "Other" {
		t.Errorf("a group with a text named other: %q", got)
	}
	if !c.Has("trigger.smoke") || c.Has("trigger") {
		t.Error("Has knows texts and nothing else")
	}
}

func TestAnotherSourceJoinsTheCatalog(t *testing.T) {
	c := load(t, fstest.MapFS{
		"locales/en/own.json": {Data: []byte(`{"own":{"cars":{"one":"{count} car","other":"{count} cars"}}}`)},
		"locales/pl/own.json": {Data: []byte(`{"own":{"cars":{"one":"{count} auto","few":"{count} auta","many":"{count} aut","other":"{count} auta"}}}`)},
	})
	for count, want := range map[int]string{1: "1 auto", 3: "3 auta", 5: "5 aut", 22: "22 auta"} {
		if got := c.Plural("pl", "own.cars", count, nil); got != want {
			t.Errorf("pl %d: %q, want %q", count, got, want)
		}
	}
	if got := c.Plural("de", "own.cars", 1, nil); got != "1 car" {
		t.Errorf("de falls back with the English form: %q", got)
	}
	if got := c.Plural("de", "subject.people", 1, nil); got != "Person erkannt" {
		t.Errorf("the shared texts are gone: %q", got)
	}
}

func load(t *testing.T, own fstest.MapFS) *Catalog {
	t.Helper()
	c, err := Load(Events, own)
	if err != nil {
		t.Fatal(err)
	}
	return c
}
