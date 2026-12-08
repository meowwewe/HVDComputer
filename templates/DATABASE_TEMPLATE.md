# Thiết kế dữ liệu: {{PROJECT_NAME}}

## Ràng buộc

- Database/engine: {{DATABASE}}
- Mục tiêu tải/availability: {{SCALE_AND_RELIABILITY}}
- Data classification/retention: {{DATA_CLASSIFICATION}}
- Backup/RPO/RTO: {{BACKUP_AND_RECOVERY}}

## Entity và quan hệ

```mermaid
erDiagram
  {{ENTITY_A}} ||--o{ {{ENTITY_B}} : "{{RELATIONSHIP}}"
```

| Entity | Mục đích | Owner/retention | PII/sensitivity |
|---|---|---|---|
| {{ENTITY_NAME}} | {{PURPOSE}} | {{OWNER_AND_RETENTION}} | {{CLASSIFICATION}} |

## Bảng

### `{{TABLE_NAME}}`

| Cột | Kiểu | Null | Default | Ràng buộc | Ý nghĩa |
|---|---|---|---|---|---|
| `{{COLUMN_NAME}}` | {{DATA_TYPE}} | {{NULLABILITY}} | {{DEFAULT}} | {{CONSTRAINT}} | {{DESCRIPTION}} |

- Primary key: {{PRIMARY_KEY}}
- Foreign keys/delete policy: {{FOREIGN_KEYS}}
- Unique/check constraints: {{UNIQUE_AND_CHECKS}}
- Index theo query: {{INDEXES_AND_QUERIES}}
- Snapshot/audit strategy: {{HISTORY_STRATEGY}}

## Migration và transaction

- Thứ tự/schema tương thích: {{MIGRATION_PLAN}}
- Backfill: {{BACKFILL_PLAN}}
- Transaction/idempotency/concurrency: {{WRITE_INVARIANTS}}
- Rollback/forward fix: {{ROLLBACK_PLAN}}
- Kiểm tra fixture: {{MIGRATION_TESTS}}

## Backup, restore và privacy

- Backup destination/format/encryption: {{BACKUP_PLAN}}
- Cách restore thử: {{RESTORE_TEST}}
- Integrity/FK verification: {{INTEGRITY_CHECKS}}
- Data deletion/export/subject access: {{PRIVACY_OPERATIONS}}
- Điều kiện Production approval: {{PRODUCTION_APPROVAL}}
