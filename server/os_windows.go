package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

func alert(s string) {
	t, _ := syscall.UTF16PtrFromString(title)
	m, _ := syscall.UTF16PtrFromString(s)
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), 0x10030)
}

func openBrowser(url string) {
	for _, p := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
		for _, e := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
			f := filepath.Join(os.Getenv(e), p)
			if _, err := os.Stat(f); err == nil && exec.Command(f, "--app="+url, "--start-maximized").Start() == nil {
				return
			}
		}
	}
	if exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start() != nil {
		alert("請用瀏覽器開啟：" + url)
	}
}

func openPath(p string) error { return exec.Command("explorer.exe", p).Start() }
