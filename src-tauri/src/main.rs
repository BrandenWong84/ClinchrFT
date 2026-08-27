#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod db;
mod error;
mod profiling;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::get_transactions,
            commands::create_transaction,
            commands::update_transaction,
            commands::delete_transaction,
            commands::list_subcategories,
            commands::get_subcategory,
            commands::get_accounts,
            commands::create_account,
            commands::update_account,
            commands::delete_account,
            commands::create_category,
            commands::update_category,
            commands::delete_category,
            commands::create_subcategory,
            commands::update_subcategory,
            commands::delete_subcategory,
            commands::get_categories,
            commands::get_app_path,
            // Aggregates for visualizations
            commands::get_transactions_aggregate_by_category,
            commands::get_transactions_aggregate_by_date,
            commands::get_transactions_aggregate_by_subcategory,
            // Dev helpers
            commands::seed_dev_data,
            // CSV import/export and backup/restore
            commands::preview_import_csv,
            commands::apply_import_csv,
            commands::export_transactions_csv_data,
            commands::export_transactions_csv,
            commands::create_backup,
            commands::restore_backup
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
