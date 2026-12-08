# API: {{PROJECT_NAME}}

## Tổng quan

- Base URL theo môi trường: {{API_BASE_URLS}}
- Authentication/authorization: {{AUTH_MODEL}}
- Content type/locale/timezone: {{FORMATS}}
- Error envelope: {{ERROR_ENVELOPE}}
- Pagination/rate limits: {{PAGINATION_AND_LIMITS}}

## Endpoint

### `{{HTTP_METHOD}} {{PATH}}`

- **Mục đích:** {{PURPOSE}}
- **Authentication/role:** {{AUTHORIZATION}}
- **Idempotency:** {{IDEMPOTENCY_RULE}}
- **Query parameters:**

| Tên | Kiểu | Bắt buộc | Giới hạn | Ý nghĩa |
|---|---|---|---|---|
| `{{PARAMETER}}` | {{TYPE}} | {{REQUIRED}} | {{CONSTRAINT}} | {{DESCRIPTION}} |

- **Request:**

```json
{{REQUEST_EXAMPLE}}
```

- **Validation/business rules:** {{VALIDATION_RULES}}
- **Success status/body:**

```json
{{SUCCESS_EXAMPLE}}
```

- **Errors:** {{ERROR_STATUSES_AND_MEANING}}
- **Side effects/transaction:** {{SIDE_EFFECTS}}
- **Privacy/logging:** {{PRIVACY_CONSIDERATIONS}}
- **Tests:** {{TEST_CASES}}
