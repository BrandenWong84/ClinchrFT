use rusqlite::{params, Connection};
use std::env;
use std::path::PathBuf;

fn default_db_path() -> Option<PathBuf> {
    if let Ok(p) = env::var("CLINCHRFT_DB_PATH") {
        return Some(PathBuf::from(p));
    }
    if let Ok(appdata) = env::var("APPDATA") {
        let mut pb = PathBuf::from(appdata);
        pb.push("ClinchrFT");
        pb.push("clinchrft.db");
        return Some(pb);
    }
    None
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let db_path = default_db_path().ok_or("Could not determine DB path; set CLINCHRFT_DB_PATH or APPDATA")?;
    println!("Using DB: {}", db_path.display());
    if !db_path.exists() {
        return Err(format!("DB file does not exist: {}", db_path.display()).into());
    }

    let mut conn = Connection::open(&db_path)?;
    // Find duplicate category names (collect into Vec so we don't hold a borrow on conn)
    let duplicates: Vec<String> = {
        let mut stmt = conn.prepare("SELECT name FROM categories GROUP BY name HAVING COUNT(*) > 1")?;
        let dup_rows = stmt
            .query_map([], |r| Ok(r.get::<_, String>(0)?))?
            .collect::<Result<Vec<_>, rusqlite::Error>>()?;
        dup_rows
    };

    if duplicates.is_empty() {
        println!("No duplicate category names found.");
        return Ok(());
    }

    println!("Found {} duplicate category name(s)", duplicates.len());
    for name in duplicates {
        println!("Processing group: {}", name);
        // select rows ordered by created_at asc (oldest first) and collect ids
        let ids: Vec<String> = {
            let mut s = conn.prepare("SELECT id FROM categories WHERE name = ? ORDER BY created_at ASC")?;
            let v = s
                .query_map(params![name], |r| Ok(r.get::<_, String>(0)?))?
                .collect::<Result<Vec<_>, rusqlite::Error>>()?;
            v
        };
        if ids.len() <= 1 { continue }
        let canonical = ids[0].clone();
        let duplicates_ids = &ids[1..];
        println!("Keeping canonical id {} and merging {} duplicates", canonical, duplicates_ids.len());

        for dup in duplicates_ids {
            let tx = conn.transaction()?;
            // reassign transactions
            tx.execute("UPDATE transactions SET category_id = ?1 WHERE category_id = ?2", params![canonical, dup])?;
            // reassign subcategories (they reference category_id)
            tx.execute("UPDATE subcategories SET category_id = ?1 WHERE category_id = ?2", params![canonical, dup])?;
            // delete duplicate category row
            tx.execute("DELETE FROM categories WHERE id = ?1", params![dup])?;
            tx.commit()?;
            println!("Merged and deleted duplicate id {}", dup);
        }
    }

    println!("Merge complete.");
    Ok(())
}
