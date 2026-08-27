use std::fmt;

/// Structured error types for Clinchr application.
/// Each variant is serialized as "ERR_*:..." format for Tauri transport.
#[derive(Debug)]
pub enum AppError {
    /// Database connection or initialization failed
    DbOpen(String),
    /// Database query execution failed
    DbQuery(String),
    /// Resource not found (account, category, transaction, etc.)
    NotFound(String),
    /// Foreign key constraint violation (referenced resource doesn't exist)
    ForeignKeyViolation,
    /// Unique constraint violation (duplicate entry)
    DuplicateEntry,
    /// Input validation failed (invalid amount, date, etc.)
    ValidationError(String),
    /// Invalid monetary amount
    InvalidAmount(String),
    /// File I/O error (CSV import/export, file operations)
    IoError(String),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AppError::DbOpen(msg) => write!(f, "ERR_DB_OPEN:{}", msg),
            AppError::DbQuery(msg) => write!(f, "ERR_DB_QUERY:{}", msg),
            AppError::NotFound(msg) => write!(f, "ERR_NOT_FOUND:{}", msg),
            AppError::ForeignKeyViolation => write!(f, "ERR_FOREIGN_KEY"),
            AppError::DuplicateEntry => write!(f, "ERR_DUPLICATE"),
            AppError::ValidationError(msg) => write!(f, "ERR_VALIDATION:{}", msg),
            AppError::InvalidAmount(msg) => write!(f, "ERR_INVALID_AMOUNT:{}", msg),
            AppError::IoError(msg) => write!(f, "ERR_IO:{}", msg),
        }
    }
}

impl std::error::Error for AppError {}

// ============================================================================
// Conversion Implementations
// ============================================================================

impl From<rusqlite::Error> for AppError {
    fn from(err: rusqlite::Error) -> Self {
        use rusqlite::Error;

        match err {
            Error::QueryReturnedNoRows => {
                AppError::NotFound("Query returned no results".to_string())
            }
            Error::SqliteFailure(code, msg) => {
                let extended_code = code.extended_code;
                // FOREIGN_KEY_CONSTRAINT = 787
                if extended_code == 787 {
                    AppError::ForeignKeyViolation
                }
                // UNIQUE_CONSTRAINT = 2067
                else if extended_code == 2067 {
                    AppError::DuplicateEntry
                }
                // CHECK_CONSTRAINT = 275
                else if extended_code == 275 {
                    AppError::ValidationError(msg.unwrap_or_default())
                }
                // Generic database error
                else {
                    AppError::DbQuery(msg.unwrap_or_default())
                }
            }
            Error::InvalidQuery => {
                AppError::DbQuery("Invalid SQL query".to_string())
            }
            Error::InvalidColumnIndex(_) | Error::InvalidColumnName(_) => {
                AppError::DbQuery("Invalid column".to_string())
            }
            _ => AppError::DbQuery(err.to_string()),
        }
    }
}

impl From<std::io::Error> for AppError {
    fn from(err: std::io::Error) -> Self {
        AppError::IoError(err.to_string())
    }
}

// ============================================================================
// Tests
// ============================================================================

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_db_open_error_format() {
        let err = AppError::DbOpen("database locked".to_string());
        assert_eq!(err.to_string(), "ERR_DB_OPEN:database locked");
    }

    #[test]
    fn test_db_query_error_format() {
        let err = AppError::DbQuery("syntax error".to_string());
        assert_eq!(err.to_string(), "ERR_DB_QUERY:syntax error");
    }

    #[test]
    fn test_not_found_error_format() {
        let err = AppError::NotFound("account 123".to_string());
        assert_eq!(err.to_string(), "ERR_NOT_FOUND:account 123");
    }

    #[test]
    fn test_foreign_key_error_format() {
        let err = AppError::ForeignKeyViolation;
        assert_eq!(err.to_string(), "ERR_FOREIGN_KEY");
    }

    #[test]
    fn test_duplicate_entry_error_format() {
        let err = AppError::DuplicateEntry;
        assert_eq!(err.to_string(), "ERR_DUPLICATE");
    }

    #[test]
    fn test_validation_error_format() {
        let err = AppError::ValidationError("amount must be positive".to_string());
        assert_eq!(
            err.to_string(),
            "ERR_VALIDATION:amount must be positive"
        );
    }

    #[test]
    fn test_invalid_amount_error_format() {
        let err = AppError::InvalidAmount("100.999".to_string());
        assert_eq!(err.to_string(), "ERR_INVALID_AMOUNT:100.999");
    }

    #[test]
    fn test_io_error_format() {
        let err = AppError::IoError("file not found".to_string());
        assert_eq!(err.to_string(), "ERR_IO:file not found");
    }

    #[test]
    fn test_error_is_send_sync() {
        // Verify that AppError can be sent across threads (required for Tauri)
        fn check_send_sync<T: Send + Sync>() {}
        check_send_sync::<AppError>();
    }

    #[test]
    fn test_error_debug_format() {
        let err = AppError::ForeignKeyViolation;
        let debug_str = format!("{:?}", err);
        assert_eq!(debug_str, "ForeignKeyViolation");
    }

    #[test]
    fn test_error_is_error_trait() {
        use std::error::Error;
        let err: Box<dyn Error> = Box::new(AppError::DuplicateEntry);
        let _ = err.to_string();
    }
}
