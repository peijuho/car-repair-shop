// 汽車修護廠管理系統：本機資料庫程式（只接受這台電腦自己連線）
package main

import (
	"crypto/sha256"
	"database/sql"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"

	_ "github.com/mattn/go-sqlite3"
)

//go:embed web/index.html
var page []byte

// 這個 exe 內建畫面的版本（畫面內容的雜湊）。用來判斷已經在執行的是不是舊版。
func ver() string { h := sha256.Sum256(page); return hex.EncodeToString(h[:6]) }

const (
	addr   = "127.0.0.1:18765"
	appURL = "http://" + addr + "/"
	title  = "汽車修護廠管理系統"
	keep   = 60 // 保留幾天的每日備份
)

type app struct {
	mu      sync.Mutex
	db      *sql.DB
	dir     string
	lastRev int64 // 上次備份時的版次
	lastDay string
	lastAt  string
	extErr  string
}

func dsn(p string, ro bool) string {
	u := strings.NewReplacer("%", "%25", "?", "%3f", "#", "%23").Replace(filepath.ToSlash(p))
	if !strings.HasPrefix(u, "/") {
		u = "/" + u
	}
	u = "file://" + u + "?_busy_timeout=8000&_synchronous=FULL"
	if ro {
		u += "&mode=ro"
	}
	return u
}

func check(db *sql.DB) error {
	var s string
	if err := db.QueryRow("PRAGMA quick_check").Scan(&s); err != nil {
		return err
	}
	if s != "ok" {
		return errors.New(s)
	}
	return nil
}

func open(dir string) (*app, error) {
	if err := os.MkdirAll(filepath.Join(dir, "備份"), 0o700); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite3", dsn(filepath.Join(dir, "car.db"), false))
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if err = check(db); err != nil {
		return nil, fmt.Errorf("資料庫檔案損壞：%w", err)
	}
	for _, q := range []string{
		"CREATE TABLE IF NOT EXISTS rec(tbl TEXT NOT NULL,k TEXT NOT NULL,v TEXT NOT NULL,PRIMARY KEY(tbl,k)) WITHOUT ROWID",
		"CREATE TABLE IF NOT EXISTS meta(id INTEGER PRIMARY KEY CHECK(id=1),rev INTEGER NOT NULL)",
		"INSERT OR IGNORE INTO meta VALUES(1,0)",
	} {
		if _, err = db.Exec(q); err != nil {
			return nil, err
		}
	}
	return &app{db: db, dir: dir, lastRev: -1}, nil
}

func (a *app) rev() (r int64, err error) {
	err = a.db.QueryRow("SELECT rev FROM meta").Scan(&r)
	return
}

func (a *app) bdir() string { return filepath.Join(a.dir, "備份") }
func (a *app) ext() string {
	b, _ := os.ReadFile(filepath.Join(a.dir, "第二備份位置.txt"))
	return strings.TrimSpace(strings.TrimPrefix(string(b), "\ufeff"))
}

// 先寫暫存檔並檢查，確定完好才取代同名備份
func (a *app) snapshot(name string) error {
	tmp, dst := filepath.Join(a.bdir(), "tmp.db"), filepath.Join(a.bdir(), name)
	os.Remove(tmp)
	if _, err := a.db.Exec("VACUUM INTO ?", tmp); err != nil {
		return err
	}
	b, err := sql.Open("sqlite3", dsn(tmp, true))
	if err != nil {
		return err
	}
	err = check(b)
	b.Close()
	if err != nil {
		return err
	}
	return os.Rename(tmp, dst)
}

func copyFile(src, dst string) error {
	b, err := os.ReadFile(src)
	if err != nil {
		return err
	}
	if err = os.WriteFile(dst+".tmp", b, 0o600); err != nil {
		return err
	}
	return os.Rename(dst+".tmp", dst)
}

var daily = regexp.MustCompile(`^car_\d{8}\.db$`)

func (a *app) backup() error {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.backupLocked()
}

func (a *app) backupLocked() error {
	r, err := a.rev()
	if err != nil {
		return err
	}
	now := time.Now()
	day := now.Format("20060102")
	name := "car_" + day + ".db"
	if r != a.lastRev || day != a.lastDay {
		if err = a.snapshot(name); err != nil {
			return err
		}
		a.lastRev, a.lastDay, a.lastAt = r, day, now.Format("2006-01-02 15:04")
		es, _ := os.ReadDir(a.bdir())
		var old []string
		for _, e := range es {
			if daily.MatchString(e.Name()) {
				old = append(old, e.Name())
			}
		}
		sort.Strings(old)
		for len(old) > keep {
			os.Remove(filepath.Join(a.bdir(), old[0]))
			old = old[1:]
		}
	}
	a.extErr = ""
	if x := a.ext(); x != "" {
		if err := copyFile(filepath.Join(a.bdir(), name), filepath.Join(x, name)); err != nil {
			a.extErr = "第二備份位置無法寫入：" + x
		}
	}
	return nil
}

func rows(db *sql.DB) (map[string][]json.RawMessage, error) {
	q, err := db.Query("SELECT tbl,v FROM rec")
	if err != nil {
		return nil, err
	}
	defer q.Close()
	m := map[string][]json.RawMessage{}
	for q.Next() {
		var t, v string
		if err = q.Scan(&t, &v); err != nil {
			return nil, err
		}
		m[t] = append(m[t], json.RawMessage(v))
	}
	return m, q.Err()
}

type op struct {
	Op string          `json:"op"`
	T  string          `json:"t"`
	K  string          `json:"k"`
	V  json.RawMessage `json:"v"`
}

var errStale = errors.New("stale")

func (a *app) commit(rev int64, ops []op) (int64, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	tx, err := a.db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	var cur int64
	if err = tx.QueryRow("SELECT rev FROM meta").Scan(&cur); err != nil {
		return 0, err
	}
	if cur != rev {
		return 0, errStale
	}
	for _, o := range ops {
		switch o.Op {
		case "put":
			if o.K == "" || !json.Valid(o.V) {
				return 0, errors.New("資料格式不正確")
			}
			_, err = tx.Exec("INSERT INTO rec VALUES(?,?,?) ON CONFLICT(tbl,k) DO UPDATE SET v=excluded.v", o.T, o.K, string(o.V))
		case "del":
			_, err = tx.Exec("DELETE FROM rec WHERE tbl=? AND k=?", o.T, o.K)
		case "clear":
			_, err = tx.Exec("DELETE FROM rec WHERE tbl=?", o.T)
		default:
			err = errors.New("不明的動作")
		}
		if err != nil {
			return 0, err
		}
	}
	if _, err = tx.Exec("UPDATE meta SET rev=rev+1"); err != nil {
		return 0, err
	}
	return cur + 1, tx.Commit()
}

var anyBackup = regexp.MustCompile(`^car_[\p{Han}\d_]+\.db$`)

// 從自動備份還原；還原前先把目前資料另存一份
func (a *app) restore(name string) error {
	if !anyBackup.MatchString(name) {
		return errors.New("備份檔名不正確")
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	b, err := sql.Open("sqlite3", dsn(filepath.Join(a.bdir(), name), true))
	if err != nil {
		return err
	}
	defer b.Close()
	if err = check(b); err != nil {
		return fmt.Errorf("備份檔無法使用：%w", err)
	}
	q, err := b.Query("SELECT tbl,k,v FROM rec")
	if err != nil {
		return err
	}
	var all [][3]string
	for q.Next() {
		var x [3]string
		if err = q.Scan(&x[0], &x[1], &x[2]); err != nil {
			q.Close()
			return err
		}
		all = append(all, x)
	}
	q.Close()
	if err = q.Err(); err != nil {
		return err
	}
	if err = a.snapshot("car_還原前_" + time.Now().Format("20060102_150405") + ".db"); err != nil {
		return err
	}
	tx, err := a.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.Exec("DELETE FROM rec"); err != nil {
		return err
	}
	for _, x := range all {
		if _, err = tx.Exec("INSERT INTO rec VALUES(?,?,?)", x[0], x[1], x[2]); err != nil {
			return err
		}
	}
	if _, err = tx.Exec("UPDATE meta SET rev=rev+1"); err != nil {
		return err
	}
	return tx.Commit()
}

func (a *app) setExt(p string) error {
	f := filepath.Join(a.dir, "第二備份位置.txt")
	if p == "" {
		err := os.Remove(f)
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	if !filepath.IsAbs(p) {
		return errors.New(`請輸入完整路徑，例如 E:\修車廠備份`)
	}
	if err := os.MkdirAll(p, 0o700); err != nil {
		return errors.New("無法建立這個資料夾，請確認隨身碟已插上、路徑正確")
	}
	t := filepath.Join(p, "寫入測試.tmp")
	if err := os.WriteFile(t, []byte("ok"), 0o600); err != nil {
		return errors.New("這個資料夾無法寫入")
	}
	os.Remove(t)
	return os.WriteFile(f, []byte(p), 0o600)
}

func reply(w http.ResponseWriter, v any, err error) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if err != nil {
		c := http.StatusInternalServerError
		if errors.Is(err, errStale) {
			c = http.StatusConflict
		}
		w.WriteHeader(c)
		v = map[string]string{"error": err.Error()}
	}
	json.NewEncoder(w).Encode(v)
}

func (a *app) handler(quit func()) http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Write(page)
	})
	m.HandleFunc("/api/ping", func(w http.ResponseWriter, r *http.Request) { io.WriteString(w, title) })
	m.HandleFunc("/api/ver", func(w http.ResponseWriter, r *http.Request) { io.WriteString(w, ver()) })
	m.HandleFunc("/api/all", func(w http.ResponseWriter, r *http.Request) {
		a.mu.Lock()
		defer a.mu.Unlock()
		d, err := rows(a.db)
		if err != nil {
			reply(w, nil, err)
			return
		}
		v, err := a.rev()
		reply(w, map[string]any{"rev": v, "data": d}, err)
	})
	m.HandleFunc("/api/info", func(w http.ResponseWriter, r *http.Request) {
		a.mu.Lock()
		defer a.mu.Unlock()
		es, _ := os.ReadDir(a.bdir())
		l := []string{}
		for _, e := range es {
			if anyBackup.MatchString(e.Name()) {
				l = append(l, e.Name())
			}
		}
		sort.Sort(sort.Reverse(sort.StringSlice(l)))
		reply(w, map[string]any{"dir": a.dir, "last": a.lastAt, "ext": a.ext(), "extErr": a.extErr, "list": l}, nil)
	})
	post := func(p string, f func(r *http.Request) (any, error)) {
		m.HandleFunc(p, func(w http.ResponseWriter, r *http.Request) {
			if r.Method != http.MethodPost {
				http.Error(w, "POST only", http.StatusMethodNotAllowed)
				return
			}
			r.Body = http.MaxBytesReader(w, r.Body, 512<<20)
			v, err := f(r)
			reply(w, v, err)
		})
	}
	ok := map[string]bool{"ok": true}
	post("/api/commit", func(r *http.Request) (any, error) {
		var b struct {
			Rev int64
			Ops []op
		}
		if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
			return nil, err
		}
		v, err := a.commit(b.Rev, b.Ops)
		return map[string]int64{"rev": v}, err
	})
	post("/api/backup", func(*http.Request) (any, error) { return ok, a.backup() })
	post("/api/opendir", func(*http.Request) (any, error) { return ok, openPath(a.bdir()) })
	text := func(r *http.Request) (string, error) {
		var s string
		err := json.NewDecoder(r.Body).Decode(&s)
		return strings.TrimSpace(s), err
	}
	post("/api/restore", func(r *http.Request) (any, error) {
		s, err := text(r)
		if err != nil {
			return nil, err
		}
		return ok, a.restore(s)
	})
	post("/api/ext", func(r *http.Request) (any, error) {
		s, err := text(r)
		if err != nil {
			return nil, err
		}
		a.mu.Lock()
		defer a.mu.Unlock()
		if err = a.setExt(s); err != nil {
			return nil, err
		}
		return ok, a.backupLocked()
	})
	post("/api/quit", func(*http.Request) (any, error) {
		if err := a.backup(); err != nil {
			return nil, fmt.Errorf("備份失敗，尚未結束：%w", err)
		}
		time.AfterFunc(300*time.Millisecond, quit)
		return ok, nil
	})
	// 只允許本系統自己的畫面存取，其他網站不能讀寫
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		o := r.Header.Get("Origin")
		if r.Host != addr || (o != "" && o != "http://"+addr) ||
			(strings.HasPrefix(r.URL.Path, "/api/") && r.URL.Path != "/api/ping" && r.URL.Path != "/api/ver" && r.Header.Get("X-Car") != "1") {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		m.ServeHTTP(w, r)
	})
}

func show() {
	if os.Getenv("CAR_NOBROWSER") == "" {
		openBrowser(appURL)
	}
}

func main() {
	ln, err := net.Listen("tcp", addr)
	if err != nil { // 已經在執行：同一版就直接開畫面；舊版就請它先結束（會先備份），再由新版接手
		c := http.Client{Timeout: 8 * time.Second}
		get := func(p string) string {
			r, e := c.Get(appURL + p)
			if e != nil {
				return ""
			}
			defer r.Body.Close()
			if r.StatusCode != 200 {
				return "?"
			}
			b, _ := io.ReadAll(io.LimitReader(r.Body, 200))
			return string(b)
		}
		if get("api/ping") != title {
			alert("無法啟動：連接埠 18765 被其他程式占用。\n請重新開機後再試。\n\n" + err.Error())
			os.Exit(1)
		}
		if get("api/ver") == ver() {
			show()
			return
		}
		q, _ := http.NewRequest("POST", appURL+"api/quit", strings.NewReader("{}"))
		q.Header.Set("X-Car", "1")
		q.Header.Set("Content-Type", "application/json")
		if r, e := c.Do(q); e == nil {
			r.Body.Close()
		}
		for i := 0; i < 50 && err != nil; i++ {
			time.Sleep(200 * time.Millisecond)
			ln, err = net.Listen("tcp", addr)
		}
		if err != nil {
			alert("電腦上還開著舊版的汽車修護廠管理系統。\n請在舊版畫面按「編輯 → 結束系統」，再重新開啟新版。")
			os.Exit(1)
		}
	}
	dir := os.Getenv("CAR_DATA")
	if dir == "" {
		home, e := os.UserHomeDir()
		if e != nil {
			alert("找不到使用者資料夾：" + e.Error())
			os.Exit(1)
		}
		dir = filepath.Join(home, "修車廠資料")
	}
	a, err := open(dir)
	if err != nil {
		alert("資料庫無法開啟，為了保護資料已停止啟動。\n請保留整個資料夾，不要刪除：\n" + dir + "\n\n" + err.Error())
		os.Exit(1)
	}
	if err = a.backup(); err != nil {
		alert("自動備份失敗，請檢查磁碟空間。\n" + err.Error())
	}
	go func() {
		for range time.Tick(30 * time.Minute) {
			a.backup()
		}
	}()
	done := make(chan struct{})
	var once sync.Once
	srv := &http.Server{Handler: a.handler(func() { once.Do(func() { close(done) }) }), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		if e := srv.Serve(ln); e != nil && e != http.ErrServerClosed {
			alert("程式意外停止：" + e.Error())
			os.Exit(1)
		}
	}()
	show()
	<-done
	srv.Close()
	a.mu.Lock()
	a.db.Close()
}
