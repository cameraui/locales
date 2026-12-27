package locales

import (
	"embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"maps"
	"path"
	"regexp"
	"strings"

	"golang.org/x/text/feature/plural"
	"golang.org/x/text/language"
)

const template = "en"

// Events holds the texts of the notifications about events, cameras and storage.
//
//go:embed locales/*/events.json
var Events embed.FS

var (
	placeholder = regexp.MustCompile(`\{\{\w+\}\}|\{\w+\}`)
	formNames   = map[plural.Form]string{
		plural.Zero: "zero", plural.One: "one", plural.Two: "two", plural.Few: "few", plural.Many: "many", plural.Other: "other",
	}
)

// Args fills the {name} placeholders of a text.
type Args map[string]any

// Catalog holds the texts of every language.
type Catalog struct {
	languages map[string]map[string]text
}

type text struct {
	plain string
	forms map[string]string
}

// Load reads the locales/<language>/*.json files of every source into one catalog.
func Load(sources ...fs.FS) (*Catalog, error) {
	c := &Catalog{languages: map[string]map[string]text{}}
	for _, source := range sources {
		names, err := fs.Glob(source, "locales/*/*.json")
		if err != nil {
			return nil, err
		}
		for _, name := range names {
			raw, err := fs.ReadFile(source, name)
			if err != nil {
				return nil, err
			}
			var nested map[string]any
			if err := json.Unmarshal(raw, &nested); err != nil {
				return nil, fmt.Errorf("%s: %w", name, err)
			}
			code := path.Base(path.Dir(name))
			if c.languages[code] == nil {
				c.languages[code] = map[string]text{}
			}
			flatten(c.languages[code], "", nested)
		}
	}
	return c, nil
}

// Text returns the text of key in the language, the English one when the language has none.
func (c *Catalog) Text(code, key string, args Args) string {
	t, _, ok := c.find(code, key)
	if !ok {
		return key
	}
	return fill(t.plain, args)
}

// Plural returns the form of key that fits count, with {count} filled in.
func (c *Catalog) Plural(code, key string, count int, args Args) string {
	t, found, ok := c.find(code, key)
	if !ok {
		return key
	}
	form, ok := t.forms[pluralForm(found, count)]
	if !ok {
		form = t.forms["other"]
	}
	all := Args{"count": count}
	maps.Copy(all, args)
	return fill(form, all)
}

// Has reports whether there is a text for key.
func (c *Catalog) Has(key string) bool {
	_, ok := c.languages[template][key]
	return ok
}

func (c *Catalog) find(code, key string) (t text, found string, ok bool) {
	base, _, _ := strings.Cut(strings.ToLower(strings.ReplaceAll(code, "_", "-")), "-")
	if t, ok := c.languages[base][key]; ok {
		return t, base, true
	}
	t, ok = c.languages[template][key]
	return t, template, ok
}

func flatten(out map[string]text, prefix string, nested map[string]any) {
	for name, value := range nested {
		key := prefix + name
		switch value := value.(type) {
		case string:
			out[key] = text{plain: value}
		case map[string]any:
			if forms, ok := pluralForms(value); ok {
				out[key] = text{forms: forms}
			} else {
				flatten(out, key+".", value)
			}
		}
	}
}

func pluralForms(value map[string]any) (map[string]string, bool) {
	forms := make(map[string]string, len(value))
	for name, form := range value {
		s, ok := form.(string)
		if !ok || !isForm(name) {
			return nil, false
		}
		forms[name] = s
	}
	_, ok := forms["other"]
	return forms, ok
}

func isForm(name string) bool {
	for _, form := range formNames {
		if form == name {
			return true
		}
	}
	return false
}

func pluralForm(code string, count int) string {
	tag, err := language.Parse(code)
	if err != nil {
		return "other"
	}
	return formNames[plural.Cardinal.MatchPlural(tag, max(count, -count), 0, 0, 0, 0)]
}

func fill(s string, args Args) string {
	return placeholder.ReplaceAllStringFunc(s, func(match string) string {
		if value, ok := args[match[1:len(match)-1]]; ok {
			return fmt.Sprint(value)
		}
		return match
	})
}
