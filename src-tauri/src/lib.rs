use std::process::Command;

#[tauri::command]
fn open_folder(path: String) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        // Check if running in WSL by looking for Windows interop
        let is_wsl = std::path::Path::new("/mnt/c/Windows").exists();
        
        if is_wsl {
            // Convert Linux path to Windows path and use explorer.exe
            let output = Command::new("wslpath")
                .args(["-w", &path])
                .output()
                .map_err(|e| format!("Failed to convert path: {}", e))?;
            
            let win_path = String::from_utf8_lossy(&output.stdout).trim().to_string();
            
            Command::new("explorer.exe")
                .arg(&win_path)
                .spawn()
                .map_err(|e| format!("Failed to open '{}': {}", win_path, e))?;
        } else {
            // Try xdg-open for native Linux
            Command::new("xdg-open")
                .arg(&path)
                .spawn()
                .map_err(|e| format!("Failed to open '{}': {}. Try installing xdg-utils.", path, e))?;
        }
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn open_file_in_default_viewer(path: String) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        let is_wsl = std::path::Path::new("/mnt/c/Windows").exists();
        
        if is_wsl {
            let output = Command::new("wslpath")
                .args(["-w", &path])
                .output()
                .map_err(|e| format!("Failed to convert path: {}", e))?;
            
            let win_path = String::from_utf8_lossy(&output.stdout).trim().to_string();
            
            Command::new("cmd.exe")
                .args(["/C", "start", "", &win_path])
                .spawn()
                .map_err(|e| format!("Failed to open '{}': {}", win_path, e))?;
        } else {
            Command::new("xdg-open")
                .arg(&path)
                .spawn()
                .map_err(|e| format!("Failed to open '{}': {}. Try installing xdg-utils.", path, e))?;
        }
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", &path])
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        let is_wsl = std::path::Path::new("/mnt/c/Windows").exists();
        
        if is_wsl {
            // Use cmd.exe to start the URL in Windows default browser
            Command::new("cmd.exe")
                .args(["/C", "start", "", &url])
                .spawn()
                .map_err(|e| format!("Failed to open URL '{}': {}", url, e))?;
        } else {
            Command::new("xdg-open")
                .arg(&url)
                .spawn()
                .map_err(|e| format!("Failed to open URL '{}': {}", url, e))?;
        }
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&url)
            .spawn()
            .map_err(|e| format!("Failed to open URL '{}': {}", url, e))?;
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", &url])
            .spawn()
            .map_err(|e| format!("Failed to open URL '{}': {}", url, e))?;
    }
    Ok(())
}

#[tauri::command]
fn clear_read_only_flag(path: String) -> Result<(), String> {
    let metadata = std::fs::metadata(&path).map_err(|e| e.to_string())?;
    let mut perms = metadata.permissions();
    
    // Clear read-only flag (on Windows clears attribute, on Unix adds write permission)
    perms.set_readonly(false);
    
    std::fs::set_permissions(&path, perms).map_err(|e| format!("Failed to clear read-only flag: {}", e))?;
    
    Ok(())
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .invoke_handler(tauri::generate_handler![open_folder, open_file_in_default_viewer, open_url, clear_read_only_flag, search_in_files, replace_in_files])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

#[derive(serde::Serialize)]
struct SearchResult {
    file_path: String,
    line_number: usize,
    line_content: String,
}

#[tauri::command]
fn search_in_files(directory: String, query: String, match_case: bool, whole_word: bool) -> Result<Vec<SearchResult>, String> {
    use walkdir::WalkDir;
    let mut results = Vec::new();

    for entry in WalkDir::new(directory).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            let path = entry.path();
            if let Ok(content) = std::fs::read_to_string(path) {
                for (i, line) in content.lines().enumerate() {
                    let match_found = if match_case {
                         if whole_word {
                             // Simple whole word check (can be improved with regex)
                             line.split_whitespace().any(|word| word == query) || 
                             // Fallback for when split_whitespace isn't enough (punctuation)
                             // For now, let's stick to simple contains if whole_word is false
                             // or exact match if whole_word (which is too strict).
                             // Let's implement a better basic whole word search manually
                            //  line.contains(&query) // Placeholder, refining below
                            false // Temporary, fix logic below
                         } else {
                             line.contains(&query)
                         }
                    } else {
                        if whole_word {
                             // false // Temporary
                             false 
                        } else {
                            line.to_lowercase().contains(&query.to_lowercase())
                        }
                    };

                    // Re-implementing logic clearly
                     let is_match = if match_case {
                        if whole_word {
                            // Check for word boundaries manually or split
                            // This is a naive implementation; ideally use Regex but avoiding extra deps for now if possible
                            // or just use contains for MVP if regex is too heavy.
                            // Let's use simple logic: find index, check char before/after
                            // For simplicity in this step, reverting to simple contains and will improve later if needed
                            // Or better, let's use a helper
                            contains_whole_word(line, &query, true)
                        } else {
                            line.contains(&query)
                        }
                     } else {
                         let line_lower = line.to_lowercase();
                         let query_lower = query.to_lowercase();
                         if whole_word {
                             contains_whole_word(&line_lower, &query_lower, false) // already lowered
                         } else {
                             line_lower.contains(&query_lower)
                         }
                     };

                    if is_match {
                        results.push(SearchResult {
                            file_path: path.to_string_lossy().to_string(),
                            line_number: i + 1,
                            line_content: line.trim().to_string(),
                        });
                        // Limit results per file? No, full search.
                        // Limit total results? Maybe good for performance.
                        if results.len() >= 1000 {
                            break;
                        }
                    }
                }
            }
        }
        if results.len() >= 1000 {
            break;
        }
    }

    Ok(results)
}

#[derive(serde::Serialize)]
struct ReplaceResult {
    file_path: String,
    replacements_count: usize,
}

#[tauri::command]
fn replace_in_files(
    directory: String,
    find_query: String,
    replace_with: String,
    match_case: bool,
    whole_word: bool
) -> Result<Vec<ReplaceResult>, String> {
    use walkdir::WalkDir;
    let mut results = Vec::new();

    for entry in WalkDir::new(&directory).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            let path = entry.path();
            
            // Skip binary files and hidden files
            let file_name = path.file_name().unwrap_or_default().to_string_lossy();
            if file_name.starts_with('.') {
                continue;
            }
            
            if let Ok(content) = std::fs::read_to_string(path) {
                let new_content: String;
                let count: usize;
                
                if whole_word {
                    // For whole word, we need to do a more careful replacement
                    let mut result = content.clone();
                    let mut replacement_count = 0usize;
                    
                    // Simple approach: split by whitespace boundaries won't work well
                    // Use a character-by-character approach
                    let query_to_find = if match_case { find_query.clone() } else { find_query.to_lowercase() };
                    let text_to_search = if match_case { content.clone() } else { content.to_lowercase() };
                    
                    let mut indices: Vec<usize> = Vec::new();
                    let mut search_from = 0;
                    while let Some(idx) = text_to_search[search_from..].find(&query_to_find) {
                        let absolute_idx = search_from + idx;
                        // Check word boundaries
                        let before_ok = absolute_idx == 0 || {
                            let c = text_to_search.chars().nth(absolute_idx - 1).unwrap();
                            !c.is_alphanumeric() && c != '_'
                        };
                        let after_idx = absolute_idx + query_to_find.len();
                        let after_ok = after_idx >= text_to_search.len() || {
                            let c = text_to_search.chars().nth(after_idx).unwrap();
                            !c.is_alphanumeric() && c != '_'
                        };
                        
                        if before_ok && after_ok {
                            indices.push(absolute_idx);
                        }
                        search_from = absolute_idx + 1;
                    }
                    
                    // Replace from end to start to preserve indices
                    for &idx in indices.iter().rev() {
                        let end_idx = idx + find_query.len();
                        result = format!("{}{}{}", &result[..idx], &replace_with, &result[end_idx..]);
                        replacement_count += 1;
                    }
                    
                    new_content = result;
                    count = replacement_count;
                } else {
                    // Simple replace
                    if match_case {
                        count = content.matches(&find_query).count();
                        new_content = content.replace(&find_query, &replace_with);
                    } else {
                        // Case insensitive replace is trickier
                        let mut result = String::new();
                        let mut replacement_count = 0usize;
                        let lower_content = content.to_lowercase();
                        let lower_query = find_query.to_lowercase();
                        
                        let mut last_end = 0;
                        for (start, _) in lower_content.match_indices(&lower_query) {
                            result.push_str(&content[last_end..start]);
                            result.push_str(&replace_with);
                            last_end = start + find_query.len();
                            replacement_count += 1;
                        }
                        result.push_str(&content[last_end..]);
                        
                        new_content = result;
                        count = replacement_count;
                    }
                }
                
                if count > 0 {
                    // Write the file back
                    if let Err(e) = std::fs::write(path, &new_content) {
                        return Err(format!("Failed to write file {}: {}", path.display(), e));
                    }
                    
                    results.push(ReplaceResult {
                        file_path: path.to_string_lossy().to_string(),
                        replacements_count: count,
                    });
                }
            }
        }
    }

    Ok(results)
}

fn contains_whole_word(text: &str, query: &str, case_sensitive: bool) -> bool {
    // Basic implementation: check if query exists and is surrounded by non-alphanumeric chars
    // Note: 'text' and 'query' should already be normalized for case if !case_sensitive (caller handles casing)
    // But for this helper, let's assume valid reference input.
    
    let text_to_search = text; // Caller handles lowercase conversion if needed
    
    // Find all start indices
    let search_bytes = text_to_search.as_bytes();
    let query_bytes = query.as_bytes();
    
    if query_bytes.is_empty() { return false; }

    for (i, _) in text_to_search.match_indices(query) {
         // Check character before
         let char_before_ok = if i == 0 {
             true
         } else {
             let char_before = text_to_search[..i].chars().last().unwrap();
             !char_before.is_alphanumeric() && char_before != '_'
         };

         // Check character after
         let char_after_ok = if i + query.len() >= text_to_search.len() {
             true
         } else {
             let char_after = text_to_search[i + query.len()..].chars().next().unwrap();
             !char_after.is_alphanumeric() && char_after != '_'
         };

         if char_before_ok && char_after_ok {
             return true;
         }
    }
    
    false
}
