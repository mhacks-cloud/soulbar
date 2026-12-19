//! Persistência local em SQLite. Cada gravação gera uma nova linha; mantemos
//! as últimas N por slot para permitir recuperação de saves corrompidos.

use std::path::PathBuf;
use std::sync::Mutex;

use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use tauri::{AppHandle, Manager};

const KEEP_PER_SLOT: i64 = 10;

#[derive(Debug, Serialize, Clone, PartialEq)]
pub struct SaveRow {
    pub id: i64,
    pub slot: String,
    pub created_at: i64,
    pub data: String,
}

static DB: Mutex<Option<Connection>> = Mutex::new(None);

fn db_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("soulbar.db"))
}

pub fn open(path: &std::path::Path) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    init(&conn)?;
    Ok(conn)
}

pub fn init(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "PRAGMA journal_mode=WAL;
         PRAGMA synchronous=NORMAL;
         CREATE TABLE IF NOT EXISTS saves (
             id INTEGER PRIMARY KEY AUTOINCREMENT,
             slot TEXT NOT NULL,
             created_at INTEGER NOT NULL,
             data TEXT NOT NULL
         );
         CREATE INDEX IF NOT EXISTS idx_saves_slot ON saves(slot, id DESC);",
    )
}

pub fn with_db<T>(
    app: &AppHandle,
    f: impl FnOnce(&Connection) -> rusqlite::Result<T>,
) -> Result<T, String> {
    let mut guard = DB.lock().map_err(|_| "banco travado".to_string())?;
    if guard.is_none() {
        *guard = Some(open(&db_path(app)?).map_err(|e| e.to_string())?);
    }
    f(guard.as_ref().unwrap()).map_err(|e| e.to_string())
}

fn now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

pub fn write(conn: &Connection, slot: &str, data: &str) -> rusqlite::Result<i64> {
    let tx = conn.unchecked_transaction()?;
    tx.execute(
        "INSERT INTO saves(slot, created_at, data) VALUES (?1, ?2, ?3)",
        params![slot, now(), data],
    )?;
    let id = tx.last_insert_rowid();
    tx.execute(
        "DELETE FROM saves WHERE slot = ?1 AND id NOT IN
            (SELECT id FROM saves WHERE slot = ?1 ORDER BY id DESC LIMIT ?2)",
        params![slot, KEEP_PER_SLOT],
    )?;
    tx.commit()?;
    Ok(id)
}

fn map_row(r: &rusqlite::Row) -> rusqlite::Result<SaveRow> {
    Ok(SaveRow { id: r.get(0)?, slot: r.get(1)?, created_at: r.get(2)?, data: r.get(3)? })
}

pub fn read_latest(conn: &Connection, slot: &str) -> rusqlite::Result<Option<SaveRow>> {
    conn.query_row(
        "SELECT id, slot, created_at, data FROM saves WHERE slot = ?1 ORDER BY id DESC LIMIT 1",
        params![slot],
        map_row,
    )
    .optional()
}

pub fn history(conn: &Connection, slot: &str, limit: i64) -> rusqlite::Result<Vec<SaveRow>> {
    let mut stmt = conn.prepare(
        "SELECT id, slot, created_at, data FROM saves WHERE slot = ?1 ORDER BY id DESC LIMIT ?2",
    )?;
    let rows = stmt.query_map(params![slot, limit], map_row)?;
    rows.collect()
}

pub fn delete_slot(conn: &Connection, slot: &str) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM saves WHERE slot = ?1", params![slot]).map(|_| ())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mem() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        init(&c).unwrap();
        c
    }

    #[test]
    fn roundtrip_latest() {
        let c = mem();
        write(&c, "main", "{\"a\":1}").unwrap();
        write(&c, "main", "{\"a\":2}").unwrap();
        assert_eq!(read_latest(&c, "main").unwrap().unwrap().data, "{\"a\":2}");
        assert!(read_latest(&c, "other").unwrap().is_none());
    }

    #[test]
    fn keeps_only_last_backups() {
        let c = mem();
        for i in 0..25 {
            write(&c, "main", &i.to_string()).unwrap();
        }
        let h = history(&c, "main", 100).unwrap();
        assert_eq!(h.len(), KEEP_PER_SLOT as usize);
        assert_eq!(h[0].data, "24");
        assert_eq!(h.last().unwrap().data, "15");
    }

    #[test]
    fn delete_slot_clears_only_that_slot() {
        let c = mem();
        write(&c, "a", "1").unwrap();
        write(&c, "b", "2").unwrap();
        delete_slot(&c, "a").unwrap();
        assert!(read_latest(&c, "a").unwrap().is_none());
        assert!(read_latest(&c, "b").unwrap().is_some());
    }
}
