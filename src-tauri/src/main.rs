#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use reqwest::{redirect::Policy, Client, Url};
use serde_json::{json, Value};
use std::{fs, io::ErrorKind, process::Command, time::Duration};
use tauri::Manager;

#[tauri::command]
fn legacy_data(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app.path().data_dir().map_err(|e| e.to_string())?
        .join("daysdone").join("migration-v1.json");
    match fs::read_to_string(path) {
        Ok(text) => Ok(Some(text)),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn open_project() -> Result<(), String> {
    Command::new("explorer.exe")
        .arg("https://github.com/Zm1924/daysdone")
        .spawn().map(|_| ()).map_err(|e| e.to_string())
}

#[tauri::command]
async fn dav(client: tauri::State<'_, Client>, opts: Value) -> Result<Value, String> {
    let url = Url::parse(opts["url"].as_str().unwrap_or_default())
        .map_err(|_| "目录地址无效")?;
    if url.scheme() != "https" || !url.username().is_empty() || url.password().is_some()
        || !url.path().ends_with("/daysdone-v1.json") || url.query().is_some() || url.fragment().is_some() {
        return Err("请输入 HTTPS 目录地址".into());
    }
    let mut request = match opts["method"].as_str() {
        Some("GET") => client.get(url),
        Some("PUT") => client.put(url).body(opts["data"].as_str().ok_or("缺少任务数据")?.to_owned()),
        _ => return Err("不支持的请求".into()),
    };
    for key in ["Authorization", "If-Match", "If-None-Match", "Content-Type"] {
        if let Some(value) = opts["headers"][key].as_str() {
            request = request.header(key, value);
        }
    }
    let response = request.send().await.map_err(|e| e.without_url().to_string())?;
    let status = response.status().as_u16();
    let mut headers = json!({});
    if let Some(tag) = response.headers().get("etag").and_then(|v| v.to_str().ok()) {
        headers["etag"] = json!(tag);
    }
    let data = response.text().await.map_err(|_| "读取响应失败")?;
    Ok(json!({"status":status,"headers":headers,"data":data}))
}

fn main() {
    let client = Client::builder().redirect(Policy::none())
        .timeout(Duration::from_secs(20)).build().expect("HTTPS client");
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .manage(client)
        .invoke_handler(tauri::generate_handler![dav, open_project, legacy_data])
        .run(tauri::generate_context!())
        .expect("DaysDone startup failed");
}
