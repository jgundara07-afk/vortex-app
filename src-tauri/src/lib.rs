use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use serde_json::json;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

struct LaunchState {
    idea: String,
    cwd: String,
    tool: String,
    out: PathBuf,
    cancelled: AtomicBool,
}

fn arg_value(args: &[String], name: &str) -> Option<String> {
    let prefix = format!("--{name}=");
    if let Some(hit) = args.iter().find(|arg| arg.starts_with(&prefix)) {
        return Some(hit[prefix.len()..].to_string());
    }
    let flag = format!("--{name}");
    let index = args.iter().position(|arg| arg == &flag)?;
    args.get(index + 1).cloned()
}

fn launch_context(state: &LaunchState) -> serde_json::Value {
    json!({
        "idea": state.idea,
        "cwd": state.cwd,
        "tool": state.tool,
        "out": state.out.to_string_lossy(),
        "shell": "tauri",
        "canCancel": true
    })
}

/// Cancel writes .vortex/CANCELLED and never writes DONE or a prompt. Nothing is sent.
fn mark_cancelled(state: &LaunchState) {
    if state.cancelled.swap(true, Ordering::SeqCst) {
        return;
    }
    if state.out.join("DONE").exists() {
        return;
    }
    if fs::create_dir_all(&state.out).is_err() {
        return;
    }
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|value| value.as_secs())
        .unwrap_or(0);
    let body = json!({
        "timestamp_unix": stamp,
        "tool": state.tool,
        "shell": "tauri",
        "reason": "cancel"
    });
    let _ = fs::write(state.out.join("CANCELLED"), format!("{body}\n"));
}

#[tauri::command]
fn cancel_launch(app: tauri::AppHandle, state: tauri::State<'_, LaunchState>) -> Result<(), String> {
    mark_cancelled(&state);
    app.exit(0);
    Ok(())
}

pub fn run() {
    let args: Vec<String> = std::env::args().collect();
    let cwd = arg_value(&args, "cwd")
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_default().to_string_lossy().to_string());
    let out_arg = arg_value(&args, "out").unwrap_or_else(|| ".vortex".to_string());
    let out_path = PathBuf::from(&out_arg);
    let out = if out_path.is_absolute() {
        out_path
    } else {
        PathBuf::from(&cwd).join(out_path)
    };

    let state = LaunchState {
        idea: arg_value(&args, "idea").unwrap_or_default(),
        cwd,
        tool: arg_value(&args, "tool").unwrap_or_else(|| "chat".to_string()),
        out,
        cancelled: AtomicBool::new(false),
    };
    let init_script = format!(
        "window.vortexDesktop = Object.freeze({});",
        serde_json::to_string(&launch_context(&state)).unwrap_or_else(|_| "{}".to_string())
    );

    tauri::Builder::default()
        .manage(state)
        .invoke_handler(tauri::generate_handler![cancel_launch])
        .setup(move |app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Vortex")
                .inner_size(1440.0, 900.0)
                .min_inner_size(360.0, 560.0)
                .resizable(true)
                .initialization_script(init_script.as_str())
                .build()?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                let state = window.app_handle().state::<LaunchState>();
                mark_cancelled(&state);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Vortex");
}
