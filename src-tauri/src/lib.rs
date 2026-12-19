//! SOULBAR — camada nativa (Tauri 2 / Windows).
//!
//! Responsabilidades desta camada (e somente estas):
//! - Janela transparente, sem bordas, ancorada acima da barra de tarefas.
//! - Sonda do cursor global para permitir "click-through" por pixel:
//!   o frontend decide se o pixel sob o cursor é opaco/interativo e liga ou
//!   desliga a passagem de cliques (`set_click_through`).
//! - Posicionamento por monitor respeitando a área de trabalho (work area) e DPI.
//! - Persistência local em SQLite com histórico de backups.
//! - Ícone de bandeja (mostrar/ocultar, sempre no topo, reposicionar, sair).
//!
//! Nenhuma regra de jogo vive aqui.

mod geometry;
mod save;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::Serialize;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewWindow, WindowEvent,
};

use geometry::{Rect, Placement};

const MAIN: &str = "main";

/// Estado compartilhado entre comandos, eventos e a thread de sonda do cursor.
#[derive(Default)]
struct Shared {
    /// Retângulo externo atual da janela, em pixels físicos.
    rect: Mutex<Rect>,
    visible: AtomicBool,
    click_through: AtomicBool,
    /// Força captura total (ex.: arraste em andamento). Ignora a sonda.
    capture_all: AtomicBool,
    /// Gera um novo id para cada pedido de "ocultar temporariamente".
    hide_token: Mutex<u64>,
}

type SharedState = Arc<Shared>;

#[derive(Serialize, Clone)]
struct CursorProbe {
    /// Coordenadas lógicas (CSS px) relativas ao canto superior esquerdo da janela.
    x: f64,
    y: f64,
    inside: bool,
}

#[derive(Serialize, Clone)]
struct MonitorInfo {
    index: usize,
    name: String,
    x: i32,
    y: i32,
    width: u32,
    height: u32,
    work_x: i32,
    work_y: i32,
    work_width: u32,
    work_height: u32,
    scale_factor: f64,
    primary: bool,
}

fn main_window(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window(MAIN)
        .ok_or_else(|| "janela principal não encontrada".to_string())
}

fn refresh_rect(win: &WebviewWindow, shared: &Shared) {
    if let (Ok(p), Ok(s)) = (win.outer_position(), win.outer_size()) {
        *shared.rect.lock().unwrap() = Rect::new(p.x, p.y, s.width, s.height);
    }
}

fn monitors(win: &WebviewWindow) -> Vec<MonitorInfo> {
    let primary = win.primary_monitor().ok().flatten();
    let primary_pos = primary.as_ref().map(|m| *m.position());
    win.available_monitors()
        .unwrap_or_default()
        .iter()
        .enumerate()
        .map(|(index, m)| {
            let wa = m.work_area();
            MonitorInfo {
                index,
                name: m.name().cloned().unwrap_or_else(|| format!("Monitor {}", index + 1)),
                x: m.position().x,
                y: m.position().y,
                width: m.size().width,
                height: m.size().height,
                work_x: wa.position.x,
                work_y: wa.position.y,
                work_width: wa.size.width,
                work_height: wa.size.height,
                scale_factor: m.scale_factor(),
                primary: Some(*m.position()) == primary_pos,
            }
        })
        .collect()
}

fn work_area_of(m: &MonitorInfo) -> Rect {
    Rect::new(m.work_x, m.work_y, m.work_width, m.work_height)
}

// ---------------------------------------------------------------- comandos

/// Lista os monitores com área de trabalho (exclui a barra de tarefas) e DPI.
#[tauri::command]
fn list_monitors(app: AppHandle) -> Result<Vec<MonitorInfo>, String> {
    Ok(monitors(&main_window(&app)?))
}

/// Dimensiona a janela (tamanho lógico) e a posiciona.
///
/// - `monitor`: índice do monitor desejado (None = monitor atual ou primário).
/// - `saved`: posição física salva (canto inferior direito) — usada se ainda
///   couber em algum monitor; caso contrário, volta ao canto inferior direito.
#[tauri::command]
fn place_window(
    app: AppHandle,
    shared: tauri::State<SharedState>,
    logical_width: f64,
    logical_height: f64,
    monitor: Option<usize>,
    saved: Option<(i32, i32)>,
) -> Result<Placement, String> {
    let win = main_window(&app)?;
    let mons = monitors(&win);
    if mons.is_empty() {
        return Err("nenhum monitor disponível".into());
    }
    let current = win.current_monitor().ok().flatten().map(|m| *m.position());
    let target = monitor
        .and_then(|i| mons.get(i))
        .or_else(|| {
            // Se houver posição salva, use o monitor que a contém.
            saved.and_then(|(rx, by)| {
                mons.iter().find(|m| work_area_of(m).contains_point(rx - 1, by - 1))
            })
        })
        .or_else(|| current.and_then(|c| mons.iter().find(|m| m.x == c.x && m.y == c.y)))
        .or_else(|| mons.iter().find(|m| m.primary))
        .unwrap_or(&mons[0]);

    let size = geometry::physical_size(logical_width, logical_height, target.scale_factor);
    let placement = geometry::place(work_area_of(target), size, saved, target.index);

    // Ajusta tamanho e posição. O tamanho é definido em pixels físicos para
    // evitar arredondamentos diferentes entre monitores com DPIs distintos.
    win.set_size(PhysicalSize::new(placement.width, placement.height))
        .map_err(|e| e.to_string())?;
    win.set_position(PhysicalPosition::new(placement.x, placement.y))
        .map_err(|e| e.to_string())?;
    *shared.rect.lock().unwrap() =
        Rect::new(placement.x, placement.y, placement.width, placement.height);
    Ok(placement)
}

/// Liga/desliga a passagem de cliques da janela inteira. O frontend chama
/// isto quando o cursor entra/sai de um pixel opaco ou interativo.
#[tauri::command]
fn set_click_through(
    app: AppHandle,
    shared: tauri::State<SharedState>,
    enabled: bool,
) -> Result<(), String> {
    let enabled = enabled && !shared.capture_all.load(Ordering::Relaxed);
    if shared.click_through.swap(enabled, Ordering::Relaxed) == enabled {
        return Ok(());
    }
    main_window(&app)?
        .set_ignore_cursor_events(enabled)
        .map_err(|e| e.to_string())
}

/// Captura total do mouse (ex.: durante arraste ou com menus modais).
#[tauri::command]
fn set_capture_all(
    app: AppHandle,
    shared: tauri::State<SharedState>,
    enabled: bool,
) -> Result<(), String> {
    shared.capture_all.store(enabled, Ordering::Relaxed);
    if enabled && shared.click_through.swap(false, Ordering::Relaxed) {
        main_window(&app)?
            .set_ignore_cursor_events(false)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Inicia o arraste nativo da janela.
#[tauri::command]
fn start_drag(app: AppHandle) -> Result<(), String> {
    main_window(&app)?.start_dragging().map_err(|e| e.to_string())
}

/// Retorna a âncora (canto inferior direito, físico) atual — usada para salvar.
#[tauri::command]
fn window_anchor(shared: tauri::State<SharedState>) -> (i32, i32) {
    let r = *shared.rect.lock().unwrap();
    (r.right(), r.bottom())
}

#[tauri::command]
fn set_always_on_top(app: AppHandle, enabled: bool) -> Result<(), String> {
    let win = main_window(&app)?;
    win.set_always_on_top(enabled).map_err(|e| e.to_string())?;
    sync_tray_check(&app, enabled);
    Ok(())
}

#[tauri::command]
fn set_show_in_taskbar(app: AppHandle, enabled: bool) -> Result<(), String> {
    main_window(&app)?
        .set_skip_taskbar(!enabled)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn minimize_window(app: AppHandle) -> Result<(), String> {
    let win = main_window(&app)?;
    // Uma janela fora da barra de tarefas não tem como ser restaurada pelo
    // Windows: nesse caso "minimizar" equivale a recolher para a bandeja.
    win.hide().map_err(|e| e.to_string())
}

/// Oculta a janela por `minutes` minutos (0 = até clicar no ícone da bandeja).
#[tauri::command]
fn hide_for(app: AppHandle, shared: tauri::State<SharedState>, minutes: u64) -> Result<(), String> {
    let win = main_window(&app)?;
    win.hide().map_err(|e| e.to_string())?;
    shared.visible.store(false, Ordering::Relaxed);
    let token = {
        let mut t = shared.hide_token.lock().unwrap();
        *t += 1;
        *t
    };
    if minutes > 0 {
        let app2 = app.clone();
        let shared2: SharedState = (*shared).clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_secs(minutes * 60));
            if *shared2.hide_token.lock().unwrap() == token {
                let _ = show_main(&app2);
            }
        });
    }
    Ok(())
}

#[tauri::command]
fn show_window(app: AppHandle) -> Result<(), String> {
    show_main(&app)
}

#[tauri::command]
fn save_write(app: AppHandle, slot: String, data: String) -> Result<i64, String> {
    save::with_db(&app, |db| save::write(db, &slot, &data))
}

#[tauri::command]
fn save_read(app: AppHandle, slot: String) -> Result<Option<save::SaveRow>, String> {
    save::with_db(&app, |db| save::read_latest(db, &slot))
}

#[tauri::command]
fn save_history(app: AppHandle, slot: String) -> Result<Vec<save::SaveRow>, String> {
    save::with_db(&app, |db| save::history(db, &slot, 10))
}

#[tauri::command]
fn save_delete_slot(app: AppHandle, slot: String) -> Result<(), String> {
    save::with_db(&app, |db| save::delete_slot(db, &slot))
}

/// Encerramento seguro: o frontend já salvou e autoriza a saída.
#[tauri::command]
fn app_exit(app: AppHandle) {
    app.exit(0);
}

// ---------------------------------------------------------------- auxiliares

fn show_main(app: &AppHandle) -> Result<(), String> {
    let win = main_window(app)?;
    win.show().map_err(|e| e.to_string())?;
    if let Some(shared) = app.try_state::<SharedState>() {
        shared.visible.store(true, Ordering::Relaxed);
        *shared.hide_token.lock().unwrap() += 1;
        refresh_rect(&win, &shared);
    }
    let _ = app.emit("soulbar://visibility", true);
    Ok(())
}

fn sync_tray_check(app: &AppHandle, checked: bool) {
    if let Some(item) = app.try_state::<CheckMenuItem<tauri::Wry>>() {
        let _ = item.set_checked(checked);
    }
}

/// Pede ao frontend para salvar e sair; força a saída após 2,5 s.
fn request_quit(app: &AppHandle) {
    let _ = app.emit("soulbar://quit-requested", ());
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(2500));
        app2.exit(0);
    });
}

/// Thread leve que acompanha o cursor global. Só emite eventos quando o
/// cursor está sobre o retângulo da janela (ou acabou de sair dele), para que
/// o frontend faça o teste de pixel e ligue/desligue o click-through.
fn spawn_cursor_probe(app: AppHandle, shared: SharedState) {
    std::thread::Builder::new()
        .name("soulbar-cursor-probe".into())
        .spawn(move || {
            let mut was_inside = false;
            let mut last = (i32::MIN, i32::MIN);
            loop {
                // Fora da janela a sonda roda a ~12 Hz; dentro, a ~60 Hz.
                std::thread::sleep(Duration::from_millis(if was_inside { 16 } else { 80 }));
                if !shared.visible.load(Ordering::Relaxed) {
                    continue;
                }
                let Ok(c) = app.cursor_position() else { continue };
                let rect = *shared.rect.lock().unwrap();
                let (cx, cy) = (c.x.floor() as i32, c.y.floor() as i32);
                let inside = rect.contains_point(cx, cy);
                if inside {
                    if (cx, cy) != last || !was_inside {
                        last = (cx, cy);
                        let sf = app
                            .get_webview_window(MAIN)
                            .and_then(|w| w.scale_factor().ok())
                            .unwrap_or(1.0);
                        let _ = app.emit(
                            "soulbar://cursor",
                            CursorProbe {
                                x: (cx - rect.x) as f64 / sf,
                                y: (cy - rect.y) as f64 / sf,
                                inside: true,
                            },
                        );
                    }
                } else if was_inside {
                    last = (i32::MIN, i32::MIN);
                    let _ = app.emit("soulbar://cursor", CursorProbe { x: -1.0, y: -1.0, inside: false });
                }
                was_inside = inside;
            }
        })
        .expect("falha ao iniciar a sonda do cursor");
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let toggle = MenuItem::with_id(app, "toggle", "Mostrar / Ocultar", true, None::<&str>)?;
    let reset = MenuItem::with_id(app, "reset", "Reposicionar no canto", true, None::<&str>)?;
    let top = CheckMenuItem::with_id(app, "top", "Sempre no topo", true, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Sair do SOULBAR", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&toggle, &reset, &top, &sep, &quit])?;
    app.manage(top.clone());

    let mut builder = TrayIconBuilder::with_id("soulbar-tray")
        .tooltip("SOULBAR")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "toggle" => {
                if let Ok(w) = main_window(app) {
                    if w.is_visible().unwrap_or(false) {
                        let _ = w.hide();
                        if let Some(s) = app.try_state::<SharedState>() {
                            s.visible.store(false, Ordering::Relaxed);
                        }
                    } else {
                        let _ = show_main(app);
                    }
                }
            }
            "reset" => {
                let _ = show_main(app);
                let _ = app.emit("soulbar://reset-position", ());
            }
            "top" => {
                if let Ok(w) = main_window(app) {
                    let now = !w.is_always_on_top().unwrap_or(true);
                    let _ = w.set_always_on_top(now);
                    sync_tray_check(app, now);
                    let _ = app.emit("soulbar://always-on-top", now);
                }
            }
            "quit" => request_quit(app),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let _ = show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

pub fn run() {
    let shared: SharedState = Arc::new(Shared::default());

    tauri::Builder::default()
        .manage(shared.clone())
        .invoke_handler(tauri::generate_handler![
            list_monitors,
            place_window,
            set_click_through,
            set_capture_all,
            start_drag,
            window_anchor,
            set_always_on_top,
            set_show_in_taskbar,
            minimize_window,
            hide_for,
            show_window,
            save_write,
            save_read,
            save_history,
            save_delete_slot,
            app_exit
        ])
        .setup(move |app| {
            let handle = app.handle().clone();
            let win = main_window(&handle).map_err(|e| -> Box<dyn std::error::Error> { e.into() })?;
            refresh_rect(&win, &shared);
            build_tray(&handle)?;
            spawn_cursor_probe(handle.clone(), shared.clone());

            let shared_ev = shared.clone();
            let win_ev = win.clone();
            let handle_ev = handle.clone();
            win.on_window_event(move |event| match event {
                WindowEvent::Moved(_) | WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. } => {
                    refresh_rect(&win_ev, &shared_ev);
                }
                WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();
                    request_quit(&handle_ev);
                }
                _ => {}
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o SOULBAR");
}
