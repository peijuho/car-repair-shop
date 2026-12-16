//go:build !windows

package main

import (
	"fmt"
	"os"
	"os/exec"
)

func alert(s string)          { fmt.Fprintln(os.Stderr, s) }
func openBrowser(url string)  { exec.Command("xdg-open", url).Start() }
func openPath(p string) error { return exec.Command("xdg-open", p).Start() }
