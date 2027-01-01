# BriefReady API Contract

Reference specification for the **BriefReady FastAPI backend** (`backend/`). All Pydantic schemas are defined in `backend/app/schemas.py`.

## Base URL & Interactive Docs

| Environment        | URL                                |
| ------------------ | ---------------------------------- |
| Default base URL   | `http://localhost:8000/api/v1`     |
| Interactive Swagger | `http://127.0.0.1:8000/docs`      |
| OpenAPI JSON       | `http://127.0.0.1:8000/openapi.json` |

All routes documented below are mounted under `API_PREFIX` (default: `/api/v1`).

## Configuration & CORS

Settings are loaded from environment variables or `backend/.env` (`backend/app/config.py`):

| Variable               | Type        | Default                                            | Description |
| ---------------------- | ----------- | -------------------------------------------------- | ----------- |
| `APP_NAME`             | `string`    | `"BriefReady API"`                                 | Application name returned by `/health` and OpenAPI. |
| `APP_VERSION`          | `string`    | `"0.1.0"`                                          | API version string. |
| `API_PREFIX`           | `string`    | `"/api/v1"`                                        | Prefix for all API routers. |
| `EXTRACTOR_BACKEND`    | `string`    | `"rule_fallback"`                                  | Active extractor: `"rule_fallback"` (offline/dev) or `"hf_lora"` (fine-tuned Qwen2.5-1.5B LoRA). |
| `HF_BASE_MODEL`        | `string`    | `"Qwen/Qwen2.5-1.5B-Instruct"`                     | Base Hugging Face model ID when using `hf_lora`. |
| `HF_LORA_ADAPTER_PATH` | `string`    | `""`                                               | Path to trained LoRA adapter directory when using `hf_lora`. |
| `DATABASE_PATH`        | `string`    | `"briefready.db"`                                  | Path to the SQLite database file. |
| `CORS_ORIGINS`         | `list[str]` | `["http://localhost:5173", "http://127.0.0.1:5173"]` | Allowed browser origins (`allow_credentials=True`, all methods/headers). |

## Privacy Guarantee

- **Raw client messages are processed statelessly in memory and are never stored.**
- Every analysis response explicitly sets `processing_info.raw_message_stored` to `false` (and `/health` returns `raw_messages_stored: false`).
- SQLite (`briefready.db`) persists **only** approved structured briefs created via `POST /briefs` (`id`, `version`, `parent_brief_id`, `project_title`, `client_name`, `project_type`, `approved_by`, `approved_at`, `items_json`, `exclusions_json`, `open_questions_json`).

---

## Shared Enums & Types

### `FindingStatus`

String enum (`StrEnum`): `"confirmed" | "unclear" | "missing"`

### `QuoteSpan`

```json
{
  "start": 8,
  "end": 14,
  "matched_text": "modern"
}
```

| Field          | Type     | Description |
| -------------- | -------- | ----------- |
| `start`        | `int`    | Inclusive 0-based start character index in the input message. |
| `end`          | `int`    | Exclusive end character index in the input message. |
| `matched_text` | `string` | Exact substring `message[start:end]`. |

### `Finding`

| Field            | Type               | Default | Description |
| ---------------- | ------------------ | ------- | ----------- |
| `category`       | `string`           | —       | Checklist category ID (e.g., `"style"`, `"timeline"`). |
| `label`          | `string`           | —       | Human-readable category label. |
| `status`         | `FindingStatus`    | —       | `"confirmed"`, `"unclear"`, or `"missing"`. |
| `value`          | `string`           | `""`    | Extracted or combined summary detail. |
| `quote`          | `string`           | `""`    | Primary quote extracted from the message. |
| `quote_verified` | `bool`             | `false` | `true` if `quote` matched the source message (exact or whitespace/case-normalized). |
| `quote_span`     | `QuoteSpan \| null`| `null`  | Character offsets when verified; `null` otherwise. |
| `needs_review`   | `bool`             | `false` | `true` when quote verification failed and human review is needed. |
| `question`       | `string \| null`   | `null`  | Focused clarifying question when status is not `"confirmed"`. |
| `is_exclusion`   | `bool`             | `false` | `true` for out-of-scope items (e.g., `"No login needed"`). |

### `Contradiction`

| Field     | Type        | Default | Description |
| --------- | ----------- | ------- | ----------- |
| `topic`   | `string`    | —       | Conflict topic (e.g., `"Page Structure"`, `"Authentication Scope"`, `"Site Complexity"`). |
| `message` | `string`    | —       | Explanation of the conflict. |
| `quotes`  | `list[str]` | `[]`    | Conflicting phrases found in the message. |

### `ReadinessSummary`

| Field                  | Type   | Description |
| ---------------------- | ------ | ----------- |
| `confirmed_count`      | `int`  | Number of checklist findings with status `"confirmed"`. |
| `unclear_count`        | `int`  | Number of checklist findings with status `"unclear"`. |
| `missing_count`        | `int`  | Number of checklist findings with status `"missing"`. |
| `open_decisions_count` | `int`  | `unclear_count + missing_count`. |
| `ready_for_approval`   | `bool` | `true` only when `open_decisions_count == 0` and no finding has `needs_review == true`. |

### `ProcessingInfo`

| Field                | Type     | Default | Description |
| -------------------- | -------- | ------- | ----------- |
| `backend`            | `string` | —       | Active extractor backend name (e.g., `"rule_fallback"`, `"hf_lora"`). |
| `location`           | `string` | —       | Processing location label (e.g., `"local_in_memory_rules"`). |
| `raw_message_stored` | `bool`   | `false` | Always `false`. |

### `BriefItem`

| Field          | Type            | Default | Description |
| -------------- | --------------- | ------- | ----------- |
| `category`     | `string`        | —       | Checklist category ID. |
| `label`        | `string`        | —       | Human-readable category label. |
| `status`       | `FindingStatus` | —       | `"confirmed"`, `"unclear"`, or `"missing"`. |
| `value`        | `string`        | `""`    | Agreed detail or exclusion summary. |
| `is_exclusion` | `bool`          | `false` | `true` for exclusions. |

### `ScopeChange`

| Field            | Type     | Default | Description |
| ---------------- | -------- | ------- | ----------- |
| `change_type`    | `string` | —       | `"added_scope"`, `"modified_scope"`, `"added_exclusion"`, or `"removed_exclusion"`. |
| `category`       | `string` | —       | Checklist category ID. |
| `label`          | `string` | —       | Human-readable category label. |
| `previous_value` | `string` | `""`    | Value from the saved approved brief (empty for additions). |
| `new_value`      | `string` | `""`    | Updated value (empty for removed exclusions). |

---

## Meta Endpoints

### `GET /health`

Returns API health status, active extractor backend, processing location, and storage guarantee.

**Response (`200 OK`)**

| Field                 | Type     | Description |
| --------------------- | -------- | ----------- |
| `status`              | `string` | `"ok"` when healthy. |
| `app`                 | `string` | Configured `APP_NAME`. |
| `version`             | `string` | Configured `APP_VERSION`. |
| `extractor_backend`   | `string` | Active extractor backend name. |
| `processing_location` | `string` | Where extraction executes in memory. |
| `raw_messages_stored` | `bool`   | Always `false`. |

**Example Response**

```json
{
  "status": "ok",
  "app": "BriefReady API",
  "version": "0.1.0",
  "extractor_backend": "rule_fallback",
  "processing_location": "local_in_memory_rules",
  "raw_messages_stored": false
}
```

---

### `GET /checklist`

Returns the structured checklist items used for gap analysis.

**Query Parameters**

| Parameter      | Type     | Default     | Description |
| -------------- | -------- | ----------- | ----------- |
| `project_type` | `string` | `"website"` | Checklist key (currently supported: `"website"`). |

**Response (`200 OK`)**: `list[ChecklistItem]`

| Field              | Type        | Default | Description |
| ------------------ | ----------- | ------- | ----------- |
| `id`               | `string`    | —       | Category identifier. |
| `label`            | `string`    | —       | Display label. |
| `description`      | `string`    | —       | Description of what should be specified. |
| `required`         | `bool`      | `true`  | Whether the item is required for approval. |
| `default_question` | `string`    | —       | Focused question surfaced when unclear/missing. |
| `vague_terms`      | `list[str]` | `[]`    | Terms that downgrade short quotes from confirmed to unclear. |

**Errors**: `400 Bad Request` if `project_type` is unsupported.

**Example Response** (`GET /api/v1/checklist?project_type=website`)

```json
[
  {
    "id": "project_type",
    "label": "Project Type",
    "description": "Type of website or product to build (e.g., landing page, portfolio, store).",
    "required": true,
    "default_question": "What kind of website are you looking to build?",
    "vague_terms": []
  },
  {
    "id": "style",
    "label": "Visual Style",
    "description": "Look, feel, layout references, or brand guidelines.",
    "required": true,
    "default_question": "Can you share two websites whose style you like?",
    "vague_terms": ["modern", "clean", "minimal", "sleek", "nice", "cool", "professional"]
  },
  {
    "id": "timeline",
    "label": "Timeline / Launch Date",
    "description": "Concrete delivery deadline or launch milestone.",
    "required": true,
    "default_question": "What exact date must the website be live?",
    "vague_terms": ["quickly", "quick", "asap", "soon", "fast", "urgent", "rush"]
  },
  {
    "id": "pages_features",
    "label": "Pages & Features",
    "description": "Specific pages needed and key visitor actions or integrations.",
    "required": true,
    "default_question": "Which pages do you need, and what should visitors be able to do?",
    "vague_terms": []
  },
  {
    "id": "content_assets",
    "label": "Text & Photos",
    "description": "Who supplies copywriting, images, branding, and logos.",
    "required": true,
    "default_question": "Who will provide the text, logo, and photos?",
    "vague_terms": []
  },
  {
    "id": "completion_criteria",
    "label": "Completion Criteria",
    "description": "What counts as finished and ready for final client approval.",
    "required": true,
    "default_question": "What must be true for you to consider the project finished?",
    "vague_terms": []
  }
]
```

---

## Analysis Endpoints

### `POST /analyze`

Extracts structured requirements, verifies quotes with exact character offsets, identifies exclusions, flags contradictions, and computes readiness in memory without storing the raw message.

**Request Body (`AnalyzeRequest`)**

| Field          | Type     | Default     | Constraints / Description |
| -------------- | -------- | ----------- | ------------------------- |
| `message`      | `string` | — (required) | Raw client message (`min_length=1`, `max_length=10000`). |
| `project_type` | `string` | `"website"` | Checklist project type. |

**Response (`200 OK`, `AnalyzeResponse`)**

| Field             | Type                  | Description |
| ----------------- | --------------------- | ----------- |
| `project_type`    | `string`              | Normalized (trimmed, lowercased) project type. |
| `findings`        | `list[Finding]`       | One finding per checklist item (6 for `"website"`). |
| `exclusions`      | `list[Finding]`       | Extracted out-of-scope items (`is_exclusion: true`). |
| `contradictions`  | `list[Contradiction]` | Conflicting statements detected in the message. |
| `readiness`       | `ReadinessSummary`    | Counts and `ready_for_approval` flag. |
| `processing_info` | `ProcessingInfo`      | Backend metadata and `raw_message_stored: false`. |

**Errors**: `400 Bad Request` (invalid `project_type` or bad input), `422 Unprocessable Entity` (validation failure), `503 Service Unavailable` (extractor runtime error, e.g., missing LoRA adapter).

**Example Request**

```json
{
  "message": "Build a modern website quickly. No login needed.",
  "project_type": "website"
}
```

**Example Response** (`rule_fallback` backend)

```json
{
  "project_type": "website",
  "findings": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "website",
      "quote": "website",
      "quote_verified": true,
      "quote_span": {
        "start": 15,
        "end": 22,
        "matched_text": "website"
      },
      "needs_review": false,
      "question": null,
      "is_exclusion": false
    },
    {
      "category": "style",
      "label": "Visual Style",
      "status": "unclear",
      "value": "Requested 'modern' style without references",
      "quote": "modern",
      "quote_verified": true,
      "quote_span": {
        "start": 8,
        "end": 14,
        "matched_text": "modern"
      },
      "needs_review": false,
      "question": "Can you share two websites whose style you like?",
      "is_exclusion": false
    },
    {
      "category": "timeline",
      "label": "Timeline / Launch Date",
      "status": "unclear",
      "value": "Vague timeline ('quickly')",
      "quote": "quickly",
      "quote_verified": true,
      "quote_span": {
        "start": 23,
        "end": 30,
        "matched_text": "quickly"
      },
      "needs_review": false,
      "question": "What exact date must the website be live?",
      "is_exclusion": false
    },
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "Which pages do you need, and what should visitors be able to do?",
      "is_exclusion": false
    },
    {
      "category": "content_assets",
      "label": "Text & Photos",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "Who will provide the text, logo, and photos?",
      "is_exclusion": false
    },
    {
      "category": "completion_criteria",
      "label": "Completion Criteria",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "What must be true for you to consider the project finished?",
      "is_exclusion": false
    }
  ],
  "exclusions": [
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Out of scope: No login needed",
      "quote": "No login needed",
      "quote_verified": true,
      "quote_span": {
        "start": 32,
        "end": 47,
        "matched_text": "No login needed"
      },
      "needs_review": false,
      "question": null,
      "is_exclusion": true
    }
  ],
  "contradictions": [],
  "readiness": {
    "confirmed_count": 1,
    "unclear_count": 2,
    "missing_count": 3,
    "open_decisions_count": 5,
    "ready_for_approval": false
  },
  "processing_info": {
    "backend": "rule_fallback",
    "location": "local_in_memory_rules",
    "raw_message_stored": false
  }
}
```

---

### `POST /analyze/incorporate`

Analyzes a client's follow-up reply and merges it into prior findings and exclusions while preserving already-confirmed items.

Merge rules (`backend/app/api/routes_analyze.py`):
- A finding is replaced when the incoming finding is `"confirmed"`, or when the previous finding was `"missing"` and the incoming finding is non-missing.
- Exclusions are deduplicated by normalized `(value, category)` and appended.
- Readiness is recomputed over the merged findings.
- Contradictions reflect those detected in `reply_message`.

**Request Body (`IncorporateReplyRequest`)**

| Field                 | Type            | Default      | Constraints / Description |
| --------------------- | --------------- | ------------ | ------------------------- |
| `previous_findings`   | `list[Finding]` | — (required) | Findings from the prior `/analyze` (or user-edited) state. |
| `previous_exclusions` | `list[Finding]` | `[]`         | Exclusions from the prior state. |
| `reply_message`       | `string`        | — (required) | Client's reply text (`min_length=1`, `max_length=10000`). |
| `project_type`        | `string`        | `"website"`  | Checklist project type. |

**Response (`200 OK`, `AnalyzeResponse`)**: Same shape as `POST /analyze`.

**Example Request**

```json
{
  "previous_findings": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "website",
      "quote": "website",
      "quote_verified": true,
      "quote_span": { "start": 15, "end": 22, "matched_text": "website" },
      "needs_review": false,
      "question": null,
      "is_exclusion": false
    },
    {
      "category": "timeline",
      "label": "Timeline / Launch Date",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "What exact date must the website be live?",
      "is_exclusion": false
    }
  ],
  "previous_exclusions": [],
  "reply_message": "We need it live soon. No login required.",
  "project_type": "website"
}
```

**Example Response**

```json
{
  "project_type": "website",
  "findings": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "website",
      "quote": "website",
      "quote_verified": true,
      "quote_span": { "start": 15, "end": 22, "matched_text": "website" },
      "needs_review": false,
      "question": null,
      "is_exclusion": false
    },
    {
      "category": "timeline",
      "label": "Timeline / Launch Date",
      "status": "unclear",
      "value": "Vague timeline ('soon')",
      "quote": "soon",
      "quote_verified": true,
      "quote_span": { "start": 16, "end": 20, "matched_text": "soon" },
      "needs_review": false,
      "question": "What exact date must the website be live?",
      "is_exclusion": false
    },
    {
      "category": "style",
      "label": "Visual Style",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "Can you share two websites whose style you like?",
      "is_exclusion": false
    },
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "Which pages do you need, and what should visitors be able to do?",
      "is_exclusion": false
    },
    {
      "category": "content_assets",
      "label": "Text & Photos",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "Who will provide the text, logo, and photos?",
      "is_exclusion": false
    },
    {
      "category": "completion_criteria",
      "label": "Completion Criteria",
      "status": "missing",
      "value": "",
      "quote": "",
      "quote_verified": false,
      "quote_span": null,
      "needs_review": false,
      "question": "What must be true for you to consider the project finished?",
      "is_exclusion": false
    }
  ],
  "exclusions": [
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Out of scope: No login required",
      "quote": "No login required",
      "quote_verified": true,
      "quote_span": { "start": 22, "end": 39, "matched_text": "No login required" },
      "needs_review": false,
      "question": null,
      "is_exclusion": true
    }
  ],
  "contradictions": [],
  "readiness": {
    "confirmed_count": 1,
    "unclear_count": 1,
    "missing_count": 4,
    "open_decisions_count": 5,
    "ready_for_approval": false
  },
  "processing_info": {
    "backend": "rule_fallback",
    "location": "local_in_memory_rules",
    "raw_message_stored": false
  }
}
```

---

## Brief Storage & Change Tracking Endpoints

### `POST /briefs`

Saves an approved structured brief (with UTC timestamp and version number) to SQLite. If `parent_brief_id` is provided, `version` is automatically set to `parent.version + 1`; otherwise it starts at `1`.

**Request Body (`BriefCreate`)**

| Field             | Type              | Default      | Constraints / Description |
| ----------------- | ----------------- | ------------ | ------------------------- |
| `project_title`   | `string`          | — (required) | Brief title (`min_length=1`, `max_length=200`). |
| `client_name`     | `string`          | `""`         | Client name. |
| `project_type`    | `string`          | `"website"`  | Project type (stored trimmed and lowercased). |
| `approved_by`     | `string`          | `""`         | Name(s) of approver(s). |
| `items`           | `list[BriefItem]` | — (required) | Structured checklist items. |
| `exclusions`      | `list[BriefItem]` | `[]`         | Explicit out-of-scope items. |
| `open_questions`  | `list[str]`       | `[]`         | Any unresolved questions saved with this snapshot. |
| `parent_brief_id` | `int \| null`     | `null`       | Optional ID of a prior brief to version from. |

**Response (`201 Created`, `BriefRecord`)**

| Field             | Type              | Description |
| ----------------- | ----------------- | ----------- |
| `id`              | `int`             | Auto-increment primary key. |
| `version`         | `int`             | `1` for new briefs, or `parent.version + 1`. |
| `parent_brief_id` | `int \| null`     | Parent brief ID if versioned. |
| `project_title`   | `string`          | Trimmed project title. |
| `client_name`     | `string`          | Trimmed client name. |
| `project_type`    | `string`          | Normalized project type. |
| `approved_by`     | `string`          | Trimmed approver name(s). |
| `approved_at`     | `string`          | ISO-8601 UTC timestamp generated by the server. |
| `items`           | `list[BriefItem]` | Saved checklist items. |
| `exclusions`      | `list[BriefItem]` | Saved exclusions. |
| `open_questions`  | `list[str]`       | Saved open questions. |

**Errors**: `404 Not Found` if `parent_brief_id` does not exist.

**Example Request**

```json
{
  "project_title": "Sunrise Bakery Website",
  "client_name": "Maya Patel",
  "project_type": "website",
  "approved_by": "Maya Patel & Alex Chen",
  "items": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "Bakery marketing website",
      "is_exclusion": false
    },
    {
      "category": "timeline",
      "label": "Timeline / Launch Date",
      "status": "confirmed",
      "value": "May 15, 2027",
      "is_exclusion": false
    }
  ],
  "exclusions": [
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Out of scope: No login needed",
      "is_exclusion": true
    }
  ],
  "open_questions": [],
  "parent_brief_id": null
}
```

**Example Response (`201 Created`)**

```json
{
  "id": 1,
  "version": 1,
  "parent_brief_id": null,
  "project_title": "Sunrise Bakery Website",
  "client_name": "Maya Patel",
  "project_type": "website",
  "approved_by": "Maya Patel & Alex Chen",
  "approved_at": "2027-01-01T11:00:00.000000+00:00",
  "items": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "Bakery marketing website",
      "is_exclusion": false
    },
    {
      "category": "timeline",
      "label": "Timeline / Launch Date",
      "status": "confirmed",
      "value": "May 15, 2027",
      "is_exclusion": false
    }
  ],
  "exclusions": [
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Out of scope: No login needed",
      "is_exclusion": true
    }
  ],
  "open_questions": []
}
```

---

### `GET /briefs`

Lists saved approved briefs ordered newest first (`ORDER BY id DESC`).

**Query Parameters**

| Parameter | Type  | Default | Constraints |
| --------- | ----- | ------- | ----------- |
| `limit`   | `int` | `50`    | `1 <= limit <= 200` |

**Response (`200 OK`)**: `list[BriefRecord]`

**Example Response**

```json
[
  {
    "id": 1,
    "version": 1,
    "parent_brief_id": null,
    "project_title": "Sunrise Bakery Website",
    "client_name": "Maya Patel",
    "project_type": "website",
    "approved_by": "Maya Patel & Alex Chen",
    "approved_at": "2027-01-01T11:00:00.000000+00:00",
    "items": [
      {
        "category": "project_type",
        "label": "Project Type",
        "status": "confirmed",
        "value": "Bakery marketing website",
        "is_exclusion": false
      }
    ],
    "exclusions": [
      {
        "category": "pages_features",
        "label": "Pages & Features",
        "status": "confirmed",
        "value": "Out of scope: No login needed",
        "is_exclusion": true
      }
    ],
    "open_questions": []
  }
]
```

---

### `GET /briefs/{brief_id}`

Fetches a single approved brief record by ID.

**Path Parameters**

| Parameter  | Type  | Description |
| ---------- | ----- | ----------- |
| `brief_id` | `int` | Primary key of the saved brief. |

**Response (`200 OK`)**: `BriefRecord`

**Errors**: `404 Not Found` (`"Brief {brief_id} not found."`).

**Example Response**

```json
{
  "id": 1,
  "version": 1,
  "parent_brief_id": null,
  "project_title": "Sunrise Bakery Website",
  "client_name": "Maya Patel",
  "project_type": "website",
  "approved_by": "Maya Patel & Alex Chen",
  "approved_at": "2027-01-01T11:00:00.000000+00:00",
  "items": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "Bakery marketing website",
      "is_exclusion": false
    }
  ],
  "exclusions": [
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Out of scope: No login needed",
      "is_exclusion": true
    }
  ],
  "open_questions": []
}
```

---

### `POST /briefs/{brief_id}/check-changes`

Diffs updated scope items and exclusions against a saved approved brief version (`backend/app/core/change_tracker.py`).

Comparison rules:
- Values are compared after collapsing whitespace, trimming, and casefolding.
- `added_scope`: previous value for category is empty and new value is non-empty.
- `modified_scope`: both previous and new values are non-empty and differ.
- `added_exclusion`: exclusion exists in request `exclusions` but not in saved brief exclusions.
- `removed_exclusion`: exclusion exists in saved brief exclusions but not in request `exclusions`.

**Path Parameters**

| Parameter  | Type  | Description |
| ---------- | ----- | ----------- |
| `brief_id` | `int` | ID of the saved approved brief to compare against. |

**Request Body (`ChangeCheckRequest`)**

| Field        | Type              | Default      | Description |
| ------------ | ----------------- | ------------ | ----------- |
| `items`      | `list[BriefItem]` | — (required) | Candidate updated checklist items. |
| `exclusions` | `list[BriefItem]` | `[]`         | Candidate updated exclusion items. |

**Response (`200 OK`, `ChangeCheckResponse`)**

| Field           | Type                | Description |
| --------------- | ------------------- | ----------- |
| `brief_id`      | `int`               | ID of the baseline brief. |
| `brief_version` | `int`               | Version number of the baseline brief. |
| `has_changes`   | `bool`              | `true` when `changes` is non-empty. |
| `changes`       | `list[ScopeChange]` | Detected scope and exclusion changes. |

**Errors**: `404 Not Found` (`"Brief {brief_id} not found."`).

**Example Request**

```json
{
  "items": [
    {
      "category": "project_type",
      "label": "Project Type",
      "status": "confirmed",
      "value": "e-commerce store",
      "is_exclusion": false
    },
    {
      "category": "pages_features",
      "label": "Pages & Features",
      "status": "confirmed",
      "value": "Home, Menu, Contact, Checkout",
      "is_exclusion": false
    }
  ],
  "exclusions": []
}
```

**Example Response**

```json
{
  "brief_id": 1,
  "brief_version": 1,
  "has_changes": true,
  "changes": [
    {
      "change_type": "modified_scope",
      "category": "project_type",
      "label": "Project Type",
      "previous_value": "Bakery marketing website",
      "new_value": "e-commerce store"
    },
    {
      "change_type": "added_scope",
      "category": "pages_features",
      "label": "Pages & Features",
      "previous_value": "",
      "new_value": "Home, Menu, Contact, Checkout"
    },
    {
      "change_type": "removed_exclusion",
      "category": "pages_features",
      "label": "Pages & Features",
      "previous_value": "Out of scope: No login needed",
      "new_value": ""
    }
  ]
}
```
