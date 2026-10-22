# Jesi Laundry API: Frontend Guide

Audience: the frontend team. Source of truth: the code in `src/` and the contract in `docs/openapi.json`. When this guide and the contract disagree, the contract wins; please report the difference.

Contents

1. [Base URL, versioning, route groups](#1-base-url-versioning-route-groups)
2. [Response and error format](#2-response-and-error-format)
3. [Admin authentication](#3-admin-authentication)
4. [Public endpoints](#4-public-endpoints)
5. [Admin endpoints](#5-admin-endpoints)
6. [Inquiry form flow](#6-inquiry-form-flow)
7. [Media upload flow](#7-media-upload-flow)
8. [Locations and Google Maps](#8-locations-and-google-maps)
9. [Data conventions](#9-data-conventions)
10. [Languages](#10-languages)
11. [Missing or undecided](#11-missing-or-undecided)

---

## 1. Base URL, versioning, route groups

- Every path is under **`/api/v1`**. Examples below omit the prefix in tables (`/services` means `/api/v1/services`).
- Hosts named in the contract (`servers` in `docs/openapi.json`):
  - Local: `http://localhost:3000/api/v1`
  - Production: `https://{apiProject}.vercel.app/api/v1`. **This is a placeholder; the real host is not decided yet** (see [section 11](#11-missing-or-undecided)).
- Intended deployment (README §4.2, `docs/PLAN.md` D4): the browser talks only to the frontend host, and the frontend project forwards `/api/*` to the API project with a Vercel rewrite. The admin cookie is then same-origin. The frontend project must also set `x-vercel-enable-rewrite-caching: 0` on `/api/*` so that only the API's CDN caches.

| Group    | Prefix           | Who uses it                                 | Auth                       |
| -------- | ---------------- | ------------------------------------------- | -------------------------- |
| Health   | `/health`        | monitoring, optional frontend check         | none                       |
| Public   | `/…` (no prefix) | the public website                          | none                       |
| Admin    | `/admin/…`       | the admin panel                             | session cookie + roles     |
| Internal | `/internal/…`    | **Vercel Cron only. Not for the frontend.** | `CRON_SECRET` bearer token |

Do not call `/internal/*` from a browser. It answers 401 without the secret and the secret must never reach the frontend.

Unknown paths (public and admin) answer `404` with `error.code = "NOT_FOUND"` and message `Route not found`.

---

## 2. Response and error format

### Success

```json
{ "data": { "…": "…" } }
```

Paginated lists add `meta`:

```json
{
  "data": [{ "…": "…" }],
  "meta": { "page": 1, "pageSize": 20, "total": 42, "totalPages": 3 }
}
```

`totalPages` is `0` when `total` is `0`. A page beyond the last one returns an empty `data` array (not an error).

Admin creates and updates can add warnings. These are cautions, not errors, and the change was saved:

```json
{ "data": { "…": "…" }, "meta": { "warnings": [{ "field": "latitude", "message": "…" }] } }
```

Examples from the contract: coordinates outside Indonesia, an active service without an active price, a promotion that has already ended.

`204 No Content` has no body (deletes, reorders, logout, password changes).

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [
      {
        "path": "body.phone",
        "message": "Must be a valid Indonesian phone number",
        "code": "custom"
      }
    ],
    "requestId": "9f2c1c1e-…"
  }
}
```

- `code`: one of the codes below. Branch on `code`, never on `message`.
- `message`: English, human-readable, safe to log, not meant for end users.
- `details`: optional. Its shape depends on the code (see below).
- `requestId`: always present. The same value is in the `X-Request-Id` response header. Show it to users on unexpected errors and include it in bug reports. You may send your own `X-Request-Id` (8 to 128 characters of `A-Za-z0-9._-`); otherwise the server generates a UUID.
- Errors always carry `Cache-Control: no-store`.

### Error codes and statuses

| Code                | Status | When                                                                                                                          |
| ------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`  | 400    | Invalid body, query, or path param; also a malformed JSON body (`message`: `Malformed request body`).                         |
| `BOT_CHECK_FAILED`  | 400    | Turnstile token missing, invalid, expired, or already used (inquiry form only).                                               |
| `UNAUTHENTICATED`   | 401    | No or invalid session; wrong login credentials (one generic message for unknown email, wrong password, and disabled account). |
| `FORBIDDEN`         | 403    | Role not allowed, or the `Origin` check failed on an admin write.                                                             |
| `NOT_FOUND`         | 404    | Unknown route, unknown or non-public resource.                                                                                |
| `CONFLICT`          | 409    | Duplicate slug/label/email, resource still in use, or a business rule (see admin tables).                                     |
| `PAYLOAD_TOO_LARGE` | 413    | JSON body larger than 100 kB.                                                                                                 |
| `RATE_LIMITED`      | 429    | Too many requests. Carries `Retry-After`.                                                                                     |
| `INTERNAL_ERROR`    | 500    | Unexpected failure. Also returned by media sign/register when Cloudinary is not configured.                                   |

### `details` shapes

- **`VALIDATION_ERROR`**: array of `{ path, message, code }`. `path` is dotted and starts with the part of the request: `body.email`, `query.pageSize`, `params.id`, `body.hours.0.opensAt`. Use it to attach messages to form fields. A body with unknown keys is **not** an error: unknown keys are silently dropped.
- **`CONFLICT` for "still in use"** (deleting a category or media that something uses): array of up to 50 `{ type, id, name }` items naming what blocks the delete.
- Other codes have no `details`.

### Status codes you may see

`200`, `201` (create), `204` (no body), `304` (conditional GET on public routes, see section 4), `400`, `401`, `403`, `404`, `409`, `413`, `429`, `500`. Which of these a given endpoint can return is listed per operation in `docs/openapi.json`.

### 429 behavior

- Public API: 300 requests per minute per visitor (keyed on the hashed client IP). `/health` is not limited.
- Inquiry form: 5 per hour per visitor, and **rejected attempts count**.
- Admin login: 5 per 15 minutes per visitor. Change password: 5 per 15 minutes per admin.
- The response has the header **`Retry-After: <seconds>`** (an integer, at least 1) and `error.code = "RATE_LIMITED"`. Wait that long before retrying; disable the submit button and show the countdown.
- If the limiter store is down, public reads and the inquiry form let the request through (fail open). Login and change-password are refused with 429 instead (fail closed), so a login can be refused with a short `Retry-After` even though the user did nothing wrong.

---

## 3. Admin authentication

### Session cookie

- Name: **`jl_session`** (the default of `SESSION_COOKIE_NAME`; check the `Set-Cookie` header in each environment before hard-coding it).
- Attributes: `HttpOnly`, **`Path=/api/v1/admin`**, `Secure` in production (and whenever `SameSite=None`), `SameSite` from `COOKIE_SAMESITE` (`Lax` by default; `None` only as a fallback when the browser talks directly to the API host). A host-only cookie unless `COOKIE_DOMAIN` is set.
- JavaScript cannot read it. The browser sends it only to paths under `/api/v1/admin`, so public calls never carry it.
- Lifetime: `SESSION_TTL_DAYS` (default **7 days**). A session with less than one day left is extended to a full lifetime on use and the cookie is re-issued. `GET /admin/auth/me` returns `session.expiresAt`.
- The user's role and active flag are read on every request, so a demotion or deactivation applies immediately.

### Endpoints

| Method | Path                   | Body                               | Success                                                   | Errors                           |
| ------ | ---------------------- | ---------------------------------- | --------------------------------------------------------- | -------------------------------- |
| POST   | `/admin/auth/login`    | `{ email, password }`              | `200` `{ data: { user } }` + `Set-Cookie`                 | 400, 401, 403 (Origin), 413, 429 |
| POST   | `/admin/auth/logout`   | none                               | `204`, cookie cleared. Works even if the session is gone. | 403 (Origin)                     |
| GET    | `/admin/auth/me`       | none                               | `200` `{ data: { user, session: { expiresAt } } }`        | 401                              |
| PATCH  | `/admin/auth/password` | `{ currentPassword, newPassword }` | `204`. Ends **all other** sessions of this admin.         | 400, 401, 403, 413, 429          |

`user` = `{ id, email, name, role }` with `role` one of `OWNER` or `EDITOR`. No other fields are returned.

Rules:

- `email`: valid email, max 254 characters, lower-cased by the server. `password` at login: 1 to 256 characters.
- `newPassword`: **12 to 128 characters**, length only (no composition rules), and must differ from `currentPassword` (error on `body.newPassword`).
- A wrong `currentPassword` is a `401`. Treat it as "wrong password", not as "session expired"; call `GET /admin/auth/me` if you need to tell the two apart.
- Login failures are deliberately identical (`401`) for unknown email, wrong password, and disabled account.

Typical flow: on app start call `GET /admin/auth/me`. `200` means signed in; `401` means show the login form. On any later `401` from an admin call, treat the session as expired and return to the login form.

### Origin check (CSRF) for writes

Every admin request with method **POST, PUT, PATCH, or DELETE** (login and logout included) must carry an `Origin` header that **exactly** matches one entry of the server's `CORS_ORIGINS` list (scheme + host + port, no trailing slash). A missing header, `Origin: null`, or any other value answers `403 FORBIDDEN` (`Origin not allowed`). GET requests are not checked.

Browsers set `Origin` automatically on `fetch` POST/PUT/PATCH/DELETE. Do not strip it, and do not send admin writes from server-side code or tools without setting it. In production every entry must be `https` and not a local address. Preview deployments get a new origin per deploy, so the backend's `CORS_ORIGINS` for the Preview environment must be updated to match.

### CORS and credentials

- Allowed origins: the same `CORS_ORIGINS` list on every route. An origin outside the list gets no CORS headers (the browser blocks the response). Responses carry `Vary: Origin`.
- `Access-Control-Allow-Credentials: true` is sent **on `/api/v1/admin/*` only**. Public routes never allow credentials.
- If the browser calls the API host directly (no proxy), every admin `fetch` needs `credentials: 'include'`, and the backend must run with `COOKIE_SAMESITE=none` (cross-site cookie, `Secure`). With the planned same-origin proxy, `credentials: 'same-origin'` (the default) is enough and `SameSite=Lax` applies.

```ts
await fetch('/api/v1/admin/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
  credentials: 'include', // required only without the same-origin proxy
})
```

### Roles

Two roles exist: **`OWNER`** and **`EDITOR`**. OWNER can do everything.

| Area                                                                             | OWNER | EDITOR |
| -------------------------------------------------------------------------------- | :---: | :----: |
| Own session (`/admin/auth/*`)                                                    |  yes  |  yes   |
| Service categories, services, prices, testimonials, gallery, FAQs, promotions    |  yes  |  yes   |
| Service areas (`/admin/outlets/{id}/service-areas`, `/admin/service-areas/{id}`) |  yes  |  yes   |
| Media library (sign, register, list, alt text, delete)                           |  yes  |  yes   |
| Inquiries: list, read, change status/note                                        |  yes  |  yes   |
| Inquiries: **delete**                                                            |  yes  |   no   |
| Business profile (`/admin/site`)                                                 |  yes  |   no   |
| Outlets (`/admin/outlets…`, including hours and set-primary)                     |  yes  |   no   |
| Admin accounts (`/admin/admin-users…`)                                           |  yes  |   no   |
| Audit log (`/admin/audit-logs`)                                                  |  yes  |   no   |

A role violation is `403 FORBIDDEN` (without the Origin message). Hide the corresponding menu items for EDITOR using `user.role` from login or `/me`, but never rely on hiding: the server enforces it.

---

## 4. Public endpoints

All are `GET` except the inquiry form (section 6). No authentication.

### Choosing the language (`?lang=`)

- **Always send `?lang=<code>` on public `GET`s that carry text** (`/site`, `/site/structured-data`, `/outlets`, `/service-categories`, `/services`, `/testimonials`, `/gallery`, `/faqs`, `/promotions`). The codes come from `GET /locales` (`id` and `en` today). Without `lang` the API answers in the default language (`id`).
- **The API ignores the `Accept-Language` header completely.** One URL is always one language, so the CDN caches every URL (including its `?lang=`) on its own, with no `Vary`. A frontend that relies on the browser's language header instead of sending `?lang=` would get Indonesian everywhere.
- A code that is not supported (`?lang=fr`, `?lang=`, `?lang=EN`, `?lang=en-US`) answers `400 VALIDATION_ERROR` with `details[0].path` `query.lang`. Codes are lowercase and exact.
- Language dependent responses carry `meta.locale` (the language of the texts) and `meta.fallback`. Paginated lists keep their page numbers in the same `meta`.
- **Fallback.** The default language exists for every item; other languages may be missing. When the requested language has no translation for an item, that item is shown in the default language and gets `fallback: true`; `meta.fallback` is `true` when at least one item in the response fell back. Fallback is per item (all texts of one item come from one language, except that a service also flags a fallback in its category or price labels). A fully translated response has `fallback: false` everywhere. Show a "not available in English yet" hint, or nothing, as you prefer.
- Non-text parts never change with the language: slugs, prices, numbers, URLs, phone numbers, coordinates, images, outlet names and addresses, service area names, the customer name of a testimonial, and the business `name`/`legalName`.
- Error `message`s stay in English and `error.code` stays stable in every language: translate them in the frontend from `error.code` and `details[].path`.
- The inquiry notification email to the owner is always in the default language.

### Caching, conditional requests, pagination

- Every public `GET` (except `/health`) is sent with
  `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=600`.
  The CDN caches for 60 seconds and may serve a stale copy for up to 10 more minutes while it revalidates; browsers always revalidate (`max-age=0`). **An admin edit can take about a minute to appear** on the public site.
- Responses carry an `ETag` (weak, generated by Express). Send it back as `If-None-Match` to get `304 Not Modified` with no body. Browsers do this automatically.
- `/health`, `POST /inquiries`, errors, and all admin responses are `Cache-Control: no-store`.
- Paginated public lists accept `page` (integer ≥ 1, default 1) and `pageSize` (integer 1 to 100, default 20) and return `meta`. Lists marked "not paginated" return everything up to the stated cap.
- **There is no `sort` or free-text search parameter on public lists.** Order is fixed (shown below). Boolean filters are the strings `true` or `false` (anything else is `400`).
- Slugs match `^[a-z0-9]+(?:-[a-z0-9]+)*$`, max 170 characters. A malformed slug is `400`; a well-formed unknown or non-public slug is `404`.

### Endpoint table

| Method | Path                    | Params (all text endpoints also take `lang`)                                | Response `data`                                                                                                           | Paginated | Order                                 |
| ------ | ----------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------- |
| GET    | `/health`               | none                                                                        | `{ status: "ok" \| "degraded", db: "up" \| "down" }`. Always `200`, even when the DB is down. No-store, not rate limited. | no        | n/a                                   |
| GET    | `/locales`              | none                                                                        | `{ default: "id", supported: [{ code, name }] }`. Not language dependent.                                                 | no        | `supported` list order                |
| GET    | `/site`                 | none                                                                        | Homepage bundle (below). `404` until the business profile exists.                                                         | no        | n/a                                   |
| GET    | `/site/structured-data` | none                                                                        | schema.org `LocalBusiness` JSON-LD object. `404` until the profile exists.                                                | no        | n/a                                   |
| GET    | `/outlets`              | none                                                                        | Array of outlets (active only).                                                                                           | no        | primary first, then `sortOrder`, name |
| GET    | `/outlets/{slug}`       | path `slug`                                                                 | One active outlet plus `serviceAreas`.                                                                                    | no        | n/a                                   |
| GET    | `/service-categories`   | none                                                                        | Active categories, each with its active `services` (each with `prices`). Max 100 categories, 100 services each.           | no        | `sortOrder`, name                     |
| GET    | `/services`             | `page`, `pageSize`, `category` (category slug), `featured` (`true`/`false`) | Array of service cards with `prices` and `category`. Only active services in active categories.                           | yes       | `sortOrder`, name                     |
| GET    | `/services/{slug}`      | path `slug`                                                                 | One service: card fields + `description`.                                                                                 | no        | n/a                                   |
| GET    | `/testimonials`         | `page`, `pageSize`, `featured` (`true`/`false`)                             | Approved testimonials only.                                                                                               | yes       | `sortOrder`, newest first             |
| GET    | `/gallery`              | `page`, `pageSize`                                                          | Published gallery photos.                                                                                                 | yes       | `sortOrder`, newest first             |
| GET    | `/faqs`                 | none                                                                        | Published FAQs, max 100.                                                                                                  | no        | `sortOrder`, oldest first             |
| GET    | `/promotions`           | none                                                                        | Promotions that are active **and** whose `startsAt`..`endsAt` window contains now.                                        | no        | `sortOrder`, latest start first       |
| POST   | `/inquiries`            | JSON body, see section 6                                                    | `201` `{ id }`                                                                                                            | n/a       | n/a                                   |

### Response shapes

Shared pieces:

```ts
type Media = { url: string; width: number; height: number; altText: string | null }
type Price = {
  label: string
  unit: 'KG' | 'ITEM' | 'PAIR' | 'SQUARE_METER' | 'SET'
  price: number // integer Rupiah
  isStartingPrice: boolean // show as "mulai dari"
  minQuantity: number | null
  turnaroundHours: number | null
  note: string | null
}
type ServiceCard = {
  name: string
  slug: string
  summary: string
  isFeatured: boolean
  image: Media | null
  prices: Price[] // active prices only
  category?: { name: string; slug: string } // present in /services and /services/{slug}, not inside /service-categories
  fallback?: boolean // top-level items only (see "Choosing the language"); not on cards nested in /service-categories
}
type Outlet = {
  name: string
  slug: string
  isPrimary: boolean
  address: {
    line: string
    village: string | null
    district: string
    city: string
    province: string
    postalCode: string | null
    full: string
  }
  location: {
    lat: number
    lng: number
    googlePlaceId: string | null
    googleMapsUrl: string | null
    directionsUrl: string
    searchUrl: string
  }
  contact: { phone: string | null; whatsappUrl: string | null }
  timezone: string // e.g. "Asia/Jakarta"
  operatingHours: {
    dayOfWeek: number /* 1=Mon … 7=Sun */
    isClosed: boolean
    opensAt: string | null
    closesAt: string | null /* "HH:mm" */
  }[]
  photo: Media | null
}
```

- `/outlets/{slug}`: `Outlet & { serviceAreas: { name: string; deliveryFee: number; freeDeliveryMinOrder: number | null }[] }` (both amounts in Rupiah).
- `/service-categories`: `{ name, slug, description: string | null, services: ServiceCard[], fallback }[]`.
- `/services/{slug}`: `ServiceCard & { description: string | null }`.
- `/testimonials`: `{ id, customerName, customerLabel: string | null, rating: 1..5, content, avatar: Media | null, service: { name, slug } | null, fallback }[]`.
- `/gallery`: `{ id, caption: string | null, image: Media, fallback }[]`.
- `/faqs`: `{ id, question, answer, fallback }[]`.
- `/promotions`: `{ title, slug, description: string | null, badgeText: string | null, terms: string | null, startsAt, endsAt, image: Media | null, fallback }[]` (timestamps are UTC ISO 8601).
- `/site`:

```ts
{
  businessProfile: {
    name; legalName: string | null; tagline: string | null; about: string | null
    phone: string | null; email: string | null
    whatsappNumber: string; whatsappUrl: string        // wa.me link, includes the greeting text when one is set
    social: { instagramUrl; tiktokUrl; facebookUrl; googleBusinessUrl }   // each string | null
    foundedYear: number | null; timezone: string
    seo: { title: string | null; description: string | null }
    logo: Media | null; ogImage: Media | null
    fallback: boolean
  }
  primaryOutlet: Outlet | null
  featuredServices: ServiceCard[]      // up to 8
  featuredTestimonials: Testimonial[]  // up to 6, same shape as /testimonials items
  promotions: Promotion[]              // running now, same shape as /promotions items
  faqs: Faq[]                          // published, same shape as /faqs items
}
```

This sketch is condensed from `docs/openapi.json` (`GET /site`); generate types from the contract rather than copying it.

- An outlet's `contact.phone` and `contact.whatsappUrl` fall back to the business profile values when the outlet has none of its own. The language only affects the greeting text inside `whatsappUrl`; an outlet also has a `fallback` flag for that greeting.
- `/site/structured-data` answers `{ data: <JSON-LD>, meta: { locale, fallback: false } }`.

### Example

```http
GET /api/v1/services?category=cuci-kiloan&featured=true&page=1&pageSize=12&lang=en
```

```json
{
  "data": [
    {
      "name": "Cuci Kiloan",
      "slug": "cuci-kiloan",
      "summary": "…",
      "isFeatured": true,
      "image": {
        "url": "https://res.cloudinary.com/…",
        "width": 1200,
        "height": 800,
        "altText": null
      },
      "prices": [
        {
          "label": "Reguler",
          "unit": "KG",
          "price": 7000,
          "isStartingPrice": false,
          "minQuantity": 3,
          "turnaroundHours": 48,
          "note": null
        }
      ],
      "category": { "name": "By the Kilo", "slug": "kiloan" },
      "fallback": false
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 12,
    "total": 1,
    "totalPages": 1,
    "locale": "en",
    "fallback": false
  }
}
```

(Illustrative values; the field names and types are from the contract.)

---

## 5. Admin endpoints

General rules for everything below:

- Path prefix `/api/v1/admin`; all require the session cookie (`401` otherwise) and the roles shown.
- Writes (POST/PUT/PATCH/DELETE) need the allowed `Origin` header (section 3).
- Resources are addressed by **UUID `id`**, not slug. A malformed id is `400`; an unknown one `404`.
- Admin lists are paginated (`page` default 1, `pageSize` 1 to 100 default 20), include inactive/unpublished items, and return `meta`. Filter booleans are the strings `true`/`false`. `q` is a case-insensitive text search (1 to 100 characters): categories and services match name and slug, outlets match name, city, and slug, testimonials match customer name and content, promotions match title and slug, FAQs match question and answer, media matches public id and alt text, inquiries match name, email, message, and phone.
- `PATCH` is partial: send only the fields to change. For nullable optional fields, `null` (or `""` where stated) clears the value.
- Creates answer `201`, updates `200` (the full updated resource, possibly with `meta.warnings`), deletes and reorders `204`.
- Admin DTOs add `id`, `isActive`/`isPublished`, `sortOrder`, `createdAt`, `updatedAt`, and `…Id` fields next to expanded `image`/`photo`/`avatar` objects (`{ url, width, height, altText }`). The full shapes are in the contract.
- Slugs: omit `slug` on create and the server generates it from the **default-language** name/title and makes it unique (`-2`, `-3`). A supplied slug that is taken is `409`. There is one slug per entity, the same in every language.
- **Texts live in `translations`** (next to the non-text fields). See "Writing translations" below.

### Reordering (all `…/reorder` endpoints)

`PATCH` with `{ "ids": ["<uuid>", "…"] }`: 1 to 100 unique ids, in the new order. The server numbers them 1…n in one step. Any unknown id is `400` and nothing changes. Scoped variants:

- `PATCH /services/reorder` also needs `categoryId`, and every id must be a service of that category.
- `PATCH /outlets/{id}/service-areas/reorder` and `PATCH /services/{id}/prices/reorder`: every id must belong to the outlet/service in the path.

### Writing translations

Every entity with visitor-facing text (business profile, service categories, services, prices, testimonials, gallery items, FAQs, promotions) returns and accepts a `translations` map: language code to that language's texts.

```json
// POST /faqs
{
  "isPublished": true,
  "translations": {
    "id": { "question": "Apakah ada antar-jemput?", "answer": "Ada." },
    "en": { "question": "Do you offer pickup?", "answer": "Yes." }
  }
}
```

- **Reading** (`GET` and every response) returns **all** stored languages: `"translations": { "id": { … }, "en": { … } }`. The plain text fields (`name`, `question`, …) no longer exist at the top level. Where an admin response names a related row (`service.name` in a testimonial or inquiry, `category.name` in a service), it is the default-language name.
- **Creating**: `translations` must contain the **default language** (`id`) and may contain any other supported language. A key that is not in `GET /locales` is `400` (`details[].path` `body.translations.<code>`). The only exception is the gallery, where `translations` is optional on create: without it the item gets an empty `id` caption.
- **Updating** (`PATCH`): send only the languages to write; each one is created or updated, other languages stay as they are. Inside a language, the required texts (for example `name` and `summary` of a service) must be sent; an omitted optional text keeps its value and `null` clears it. The default language can be updated but never removed.
- **Everything is one transaction**, together with the audit row: if any part fails nothing is saved. The audit entry records which languages were written (`metadata.locales`), never the texts.
- **Deleting one language**: `DELETE …/{id}/translations/{locale}` answers `204`; `400` for the default language (or an unsupported code), `404` for a missing entity or a language that has no translation. The business profile uses `DELETE /site/translations/{locale}` (OWNER only). Deleting the entity deletes all its translations.
- Text search (`q`) in admin lists looks in all languages. Public lists are ordered by `sortOrder` then slug (never by name); use the `…/reorder` endpoints to arrange them. Price labels must be unique within one service **per language** (`409`).
- The limits of each text (for example `name` 2 to 100) are the same as before and apply to every language.

### Auth

See section 3.

### Business profile (OWNER only)

| Method | Path    | Params | Body / notes                                                                                                                                                                 | Response                     | Errors             |
| ------ | ------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------ |
| GET    | `/site` | none   | Returns the profile as stored, with all `translations` (`tagline`, `about`, `whatsappGreeting`, `metaTitle`, `metaDescription`) and `logoId`, `ogImageId`.                   | `200`; `404` until it exists | 401, 403, 404      |
| PATCH  | `/site` | none   | Creates the profile when missing (then `name`, `whatsappNumber`, and the default language in `translations` are required; `name` and `whatsappNumber` can never be cleared). | `200` profile                | 400, 401, 403, 413 |

```json
{
  "name": "Jesi Laundry",
  "translations": {
    "id": {
      "tagline": "Bersih, wangi, tepat waktu",
      "about": "…",
      "whatsappGreeting": "Halo Jesi Laundry, saya ingin bertanya…",
      "metaTitle": "Jesi Laundry",
      "metaDescription": "…"
    },
    "en": { "tagline": "Clean, fresh, on time" }
  },
  "whatsappNumber": "081234567890",
  "phone": "0274123456",
  "email": "halo@example.id",
  "instagramUrl": "https://www.instagram.com/jesilaundry",
  "foundedYear": 2018,
  "timezone": "Asia/Jakarta",
  "logoId": "<media uuid>",
  "ogImageId": null
}
```

Limits: `name` 2 to 100, `legalName` ≤ 150, `tagline` ≤ 160, `about` ≤ 5000, `whatsappGreeting` ≤ 300, `metaTitle` ≤ 70, `metaDescription` ≤ 160, `foundedYear` 1900 up to the current year. Social links must be `https` URLs on the platform's own domain (instagram.com, tiktok.com, facebook.com/fb.com/fb.me; `googleBusinessUrl`: google.com, g.page, goo.gl, maps.app.goo.gl). `logoId`/`ogImageId` must be existing media (`400` on the field otherwise). Phone numbers are normalized to E.164 (`+62…`) and must be valid Indonesian numbers.

### Outlets (OWNER only)

| Method | Path                            | Params / filters                    | Body                     | Response / notes                                                                                                          | Errors             |
| ------ | ------------------------------- | ----------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| GET    | `/outlets`                      | `page`, `pageSize`, `q`, `isActive` | none                     | Paginated outlets                                                                                                         | 400, 401, 403      |
| POST   | `/outlets`                      | none                                | outlet fields            | `201` outlet (+ `meta.warnings` when coordinates are outside Indonesia). The first active outlet becomes primary.         | 400, 403, 409, 413 |
| PATCH  | `/outlets/reorder`              | none                                | `{ ids }`                | `204`                                                                                                                     | 400, 403, 413      |
| GET    | `/outlets/{id}`                 | path `id`                           | none                     | Outlet + `operatingHours` + `serviceAreas`                                                                                | 400, 404           |
| PATCH  | `/outlets/{id}`                 | path `id`                           | partial outlet fields    | `200`. `isPrimary` cannot be changed here. The primary outlet cannot be deactivated (`409`).                              | 400, 404, 409, 413 |
| DELETE | `/outlets/{id}`                 | path `id`                           | none                     | `204`. Its hours and service areas are deleted; inquiries keep their rows with the outlet cleared. Primary outlet: `409`. | 400, 404, 409      |
| POST   | `/outlets/{id}/set-primary`     | path `id`                           | none                     | `200` outlet. Atomic. Inactive outlet: `409`.                                                                             | 400, 404, 409      |
| PUT    | `/outlets/{id}/operating-hours` | path `id`                           | `{ hours: [7 entries] }` | `200` outlet detail. Replaces the whole week.                                                                             | 400, 404, 413      |

Create body:

```json
{
  "name": "Jesi Laundry Cabang Utara",
  "addressLine": "Jl. Contoh No. 12",
  "village": "Sinduadi",
  "district": "Mlati",
  "city": "Sleman",
  "province": "DI Yogyakarta",
  "postalCode": "55284",
  "latitude": -7.7501,
  "longitude": 110.3611,
  "googlePlaceId": "ChIJ…",
  "googleMapsUrl": "https://maps.app.goo.gl/…",
  "phone": "0274123456",
  "whatsappNumber": "081234567890",
  "photoId": "<media uuid>",
  "isActive": true
}
```

Required: `name` (2 to 100), `addressLine` (≤ 255), `district`, `city`, `province` (each ≤ 100), `latitude` (-90 to 90), `longitude` (-180 to 180). `postalCode` must be exactly 5 digits. `googlePlaceId` matches `[A-Za-z0-9_-]+`, max 255. `googleMapsUrl` must be an `https` Google Maps URL (google.com/maps, maps.google.com, maps.app.goo.gl, goo.gl/maps), max 500.

Operating hours body, exactly seven entries, one per day (`1` = Monday … `7` = Sunday). An entry is closed or open; times are `HH:mm`, closing after opening, midnight written `23:59`:

```json
{
  "hours": [
    { "dayOfWeek": 1, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" },
    { "dayOfWeek": 2, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" },
    { "dayOfWeek": 3, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" },
    { "dayOfWeek": 4, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" },
    { "dayOfWeek": 5, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" },
    { "dayOfWeek": 6, "isClosed": false, "opensAt": "08:00", "closesAt": "18:00" },
    { "dayOfWeek": 7, "isClosed": true }
  ]
}
```

### Service areas (OWNER and EDITOR)

| Method | Path                                  | Body                                                       | Response / notes                              | Errors             |
| ------ | ------------------------------------- | ---------------------------------------------------------- | --------------------------------------------- | ------------------ |
| GET    | `/outlets/{id}/service-areas`         | none                                                       | Array (not paginated), active or not          | 400, 404           |
| POST   | `/outlets/{id}/service-areas`         | `{ name, deliveryFee?, freeDeliveryMinOrder?, isActive? }` | `201`. Name unique within the outlet (`409`). | 400, 404, 409, 413 |
| PATCH  | `/outlets/{id}/service-areas/reorder` | `{ ids }`                                                  | `204`                                         | 400, 404, 413      |
| PATCH  | `/service-areas/{id}`                 | partial of the create body                                 | `200`                                         | 400, 404, 409, 413 |
| DELETE | `/service-areas/{id}`                 | none                                                       | `204`                                         | 400, 404           |

```json
{ "name": "Mlati", "deliveryFee": 5000, "freeDeliveryMinOrder": 50000, "isActive": true }
```

`name` 2 to 100; amounts are integer Rupiah from 0 to 100,000,000 (`deliveryFee` defaults to 0; `freeDeliveryMinOrder` may be `null`).

### Catalog (OWNER and EDITOR)

| Method | Path                                             | Params / filters                                                | Body                                 | Response / notes                                                                                           | Errors             |
| ------ | ------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------ |
| GET    | `/service-categories`                            | `page`, `pageSize`, `q`, `isActive`                             | none                                 | Paginated categories with `serviceCount`                                                                   | 400                |
| POST   | `/service-categories`                            | none                                                            | `{ translations, slug?, isActive? }` | `201`                                                                                                      | 400, 409, 413      |
| PATCH  | `/service-categories/reorder`                    | none                                                            | `{ ids }`                            | `204`                                                                                                      | 400, 413           |
| GET    | `/service-categories/{id}`                       | path `id`                                                       | none                                 | `200`                                                                                                      | 400, 404           |
| PATCH  | `/service-categories/{id}`                       | path `id`                                                       | partial                              | `200`. Deactivating hides its services from the public API without changing them.                          | 400, 404, 409, 413 |
| DELETE | `/service-categories/{id}`                       | path `id`                                                       | none                                 | `204`. `409` while it still has services (`details` lists up to 50). Deactivate instead.                   | 400, 404, 409      |
| DELETE | `/service-categories/{id}/translations/{locale}` | path `id`, `locale`                                             | none                                 | `204`. `400` for the default language.                                                                     | 400, 404           |
| GET    | `/services`                                      | `page`, `pageSize`, `q`, `categoryId`, `isActive`, `isFeatured` | none                                 | Paginated, ordered by category then service order; each with `activePriceCount`                            | 400                |
| POST   | `/services`                                      | none                                                            | service fields                       | `201` (+ warning when active without an active price). Category and image must exist (`400` on the field). | 400, 409, 413      |
| PATCH  | `/services/reorder`                              | none                                                            | `{ ids, categoryId }`                | `204`                                                                                                      | 400, 404, 413      |
| GET    | `/services/{id}`                                 | path `id`                                                       | none                                 | Service with **all** prices (inactive included)                                                            | 400, 404           |
| PATCH  | `/services/{id}`                                 | path `id`                                                       | partial                              | `200`. Changing `categoryId` moves it to the end of the new category.                                      | 400, 404, 409, 413 |
| DELETE | `/services/{id}`                                 | path `id`                                                       | none                                 | `204`. Prices go with it; testimonials and inquiries keep their rows with the service cleared.             | 400, 404           |
| DELETE | `/services/{id}/translations/{locale}`           | path `id`, `locale`                                             | none                                 | `204`. `400` for the default language.                                                                     | 400, 404           |
| GET    | `/services/{id}/prices`                          | path `id`                                                       | none                                 | Array (not paginated), active or not                                                                       | 400, 404           |
| POST   | `/services/{id}/prices`                          | path `id`                                                       | price fields                         | `201`. Label unique within the service, ignoring case (`409`).                                             | 400, 404, 409, 413 |
| PATCH  | `/services/{id}/prices/reorder`                  | path `id`                                                       | `{ ids }`                            | `204`                                                                                                      | 400, 404, 413      |
| PATCH  | `/service-prices/{id}`                           | path `id`                                                       | partial                              | `200` (+ warning when deactivating the last active price of an active service)                             | 400, 404, 409, 413 |
| DELETE | `/service-prices/{id}`                           | path `id`                                                       | none                                 | `204`                                                                                                      | 400, 404           |
| DELETE | `/service-prices/{id}/translations/{locale}`     | path `id`, `locale`                                             | none                                 | `204`. `400` for the default language.                                                                     | 400, 404           |

Bodies:

```json
// POST /service-categories
{
  "isActive": true,
  "translations": {
    "id": { "name": "Cuci Kiloan", "description": "Cuci, kering, setrika per kilo" },
    "en": { "name": "Wash by the Kilo" }
  }
}

// POST /services
{
  "categoryId": "<category uuid>",
  "imageId": "<media uuid>",
  "isFeatured": false,
  "isActive": true,
  "translations": {
    "id": { "name": "Cuci Setrika", "summary": "Bersih dan rapi dalam 2 hari", "description": "…" },
    "en": { "name": "Wash and Iron", "summary": "Clean and neat in 2 days" }
  }
}

// POST /services/{id}/prices
{
  "unit": "KG",
  "price": 7000,
  "isStartingPrice": false,
  "minQuantity": 3,
  "turnaroundHours": 48,
  "isActive": true,
  "translations": {
    "id": { "label": "Reguler 2 hari", "note": "Minimal 3 kg" },
    "en": { "label": "Regular 2 days", "note": "Minimum 3 kg" }
  }
}
```

Limits (per language): category `name` 2 to 100, `description` ≤ 500; service `name` 2 to 100, `summary` 1 to 200, `description` ≤ 5000; price `label` 2 to 100, `unit` one of `KG | ITEM | PAIR | SQUARE_METER | SET`, `price` integer 0 to 100,000,000 (0 means free), `minQuantity` > 0 and ≤ 10000 (decimals allowed), `turnaroundHours` integer 1 to 8760, `note` ≤ 200.

### Testimonials (OWNER and EDITOR)

There is **no public submission form**; testimonials are entered here.

| Method | Path                                       | Params / filters                                                                               | Body               | Response / notes                                                       | Errors        |
| ------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------- | ------------- |
| GET    | `/testimonials`                            | `page`, `pageSize`, `q`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `isFeatured`, `serviceId` | none               | Paginated, every status                                                | 400           |
| POST   | `/testimonials`                            | none                                                                                           | testimonial fields | `201`. `status` defaults to `APPROVED`. Service and avatar must exist. | 400, 413      |
| PATCH  | `/testimonials/reorder`                    | none                                                                                           | `{ ids }`          | `204`                                                                  | 400, 413      |
| GET    | `/testimonials/{id}`                       | path `id`                                                                                      | none               | `200`                                                                  | 400, 404      |
| PATCH  | `/testimonials/{id}`                       | path `id`                                                                                      | partial content    | `200`. Status is **not** changed here.                                 | 400, 404, 413 |
| DELETE | `/testimonials/{id}`                       | path `id`                                                                                      | none               | `204`                                                                  | 400, 404      |
| DELETE | `/testimonials/{id}/translations/{locale}` | path `id`, `locale`                                                                            | none               | `204`. `400` for the default language.                                 | 400, 404      |
| PATCH  | `/testimonials/{id}/status`                | path `id`                                                                                      | `{ status }`       | `200`. Any status can move to any other.                               | 400, 404, 413 |

```json
{
  "customerName": "Budi Santoso",
  "rating": 5,
  "translations": {
    "id": { "customerLabel": "Pelanggan sejak 2022", "content": "Cepat dan rapi." },
    "en": { "customerLabel": "Customer since 2022", "content": "Fast and neat." }
  },
  "avatarId": null,
  "serviceId": "<service uuid>",
  "isFeatured": true,
  "status": "APPROVED"
}
```

`customerName` 2 to 100 (a name, not translated), `customerLabel` ≤ 100, `rating` integer 1 to 5, `content` 1 to 1000.

### Gallery (OWNER and EDITOR)

| Method | Path                                  | Params / filters                  | Body                                       | Response / notes                                                                               | Errors        |
| ------ | ------------------------------------- | --------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------- |
| GET    | `/gallery`                            | `page`, `pageSize`, `isPublished` | none                                       | Paginated; items hold `mediaId` and `media`                                                    | 400           |
| POST   | `/gallery`                            | none                              | `{ mediaId, translations?, isPublished? }` | `201`. `mediaId` must be registered media (`400`), and can appear in the gallery once (`409`). | 400, 409, 413 |
| PATCH  | `/gallery/reorder`                    | none                              | `{ ids }`                                  | `204`                                                                                          | 400, 413      |
| GET    | `/gallery/{id}`                       | path `id`                         | none                                       | `200`                                                                                          | 400, 404      |
| PATCH  | `/gallery/{id}`                       | path `id`                         | `{ translations?, isPublished? }`          | `200`. The image cannot be swapped: delete and add a new item.                                 | 400, 404, 413 |
| DELETE | `/gallery/{id}`                       | path `id`                         | none                                       | `204`. Only the gallery row is removed; the image stays in the media library.                  | 400, 404      |
| DELETE | `/gallery/{id}/translations/{locale}` | path `id`, `locale`               | none                                       | `204`. `400` for the default language.                                                         | 400, 404      |

`translations: { id: { caption: "…" }, en: { caption: "…" } }`; each `caption` is 1 to 200 characters or `null`.

### FAQs (OWNER and EDITOR)

| Method | Path                               | Params / filters                       | Body                             | Response                               | Errors        |
| ------ | ---------------------------------- | -------------------------------------- | -------------------------------- | -------------------------------------- | ------------- |
| GET    | `/faqs`                            | `page`, `pageSize`, `q`, `isPublished` | none                             | Paginated                              | 400           |
| POST   | `/faqs`                            | none                                   | `{ translations, isPublished? }` | `201`                                  | 400, 413      |
| PATCH  | `/faqs/reorder`                    | none                                   | `{ ids }`                        | `204`                                  | 400, 413      |
| GET    | `/faqs/{id}`                       | path `id`                              | none                             | `200`                                  | 400, 404      |
| PATCH  | `/faqs/{id}`                       | path `id`                              | partial                          | `200`                                  | 400, 404, 413 |
| DELETE | `/faqs/{id}`                       | path `id`                              | none                             | `204`                                  | 400, 404      |
| DELETE | `/faqs/{id}/translations/{locale}` | path `id`, `locale`                    | none                             | `204`. `400` for the default language. | 400, 404      |

`question` 5 to 300, `answer` 1 to 5000 (per language).

### Promotions (OWNER and EDITOR)

| Method | Path                                     | Params / filters                                                                        | Body             | Response / notes                                                                  | Errors        |
| ------ | ---------------------------------------- | --------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------- | ------------- |
| GET    | `/promotions`                            | `page`, `pageSize`, `q`, `isActive`, `state` (`running`/`scheduled`/`ended`/`inactive`) | none             | Paginated; each item has a computed `state` (same windows as the public API)      | 400           |
| POST   | `/promotions`                            | none                                                                                    | promotion fields | `201` (+ warning if it has already ended)                                         | 400, 409, 413 |
| PATCH  | `/promotions/reorder`                    | none                                                                                    | `{ ids }`        | `204`                                                                             | 400, 413      |
| GET    | `/promotions/{id}`                       | path `id`                                                                               | none             | `200`                                                                             | 400, 404      |
| PATCH  | `/promotions/{id}`                       | path `id`                                                                               | partial          | `200`. A single date is checked against the stored other one (`400` on `endsAt`). | 400, 404, 413 |
| DELETE | `/promotions/{id}`                       | path `id`                                                                               | none             | `204`                                                                             | 400, 404      |
| DELETE | `/promotions/{id}/translations/{locale}` | path `id`, `locale`                                                                     | none             | `204`. `400` for the default language.                                            | 400, 404      |

```json
{
  "translations": {
    "id": {
      "title": "Diskon Akhir Tahun",
      "description": "Diskon 10% untuk semua layanan kiloan",
      "badgeText": "Diskon 10%",
      "terms": "Berlaku untuk pelanggan baru."
    },
    "en": { "title": "Year-end Discount", "badgeText": "10% off" }
  },
  "imageId": "<media uuid>",
  "startsAt": "2026-12-01T00:00:00+07:00",
  "endsAt": "2026-12-31T23:59:59+07:00",
  "isActive": true
}
```

`startsAt`/`endsAt` are ISO 8601 date-times with `Z` or an offset (a bare date is rejected), and `endsAt` must be after `startsAt`. `title` 3 to 120, `badgeText` ≤ 40, `description` and `terms` ≤ 5000 (per language).

### Inquiries

Roles: OWNER and EDITOR, except delete (OWNER only). Contains personal data; do not log or cache it client-side. The hashed IP and user agent are never returned.

| Method | Path              | Params / filters                                                                                                                 | Body                      | Response / notes                                                                                                                                                                                                                                          | Errors        |
| ------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| GET    | `/inquiries`      | `page`, `pageSize`, `status` (`NEW`/`CONTACTED`/`CONVERTED`/`CLOSED`/`SPAM`), `type`, `serviceId`, `outletId`, `from`, `to`, `q` | none                      | Paginated, **newest first**. `from`/`to`: ISO date-time with offset, or a plain date read as a day in Asia/Jakarta (a plain `to` covers the whole day). `q` searches name, email, message, phone (a phone may be typed `0812…`, `+62812…`, or partially). | 400           |
| GET    | `/inquiries/{id}` | path `id`                                                                                                                        | none                      | `200`. Reading changes nothing.                                                                                                                                                                                                                           | 400, 404      |
| PATCH  | `/inquiries/{id}` | path `id`                                                                                                                        | `{ status?, adminNote? }` | `200`. Only these two fields change; any status can move to any other. The acting admin becomes `handledBy`.                                                                                                                                              | 400, 404, 413 |
| DELETE | `/inquiries/{id}` | path `id`                                                                                                                        | none                      | `204`. **OWNER only.** Permanent; for personal-data erasure requests.                                                                                                                                                                                     | 400, 404      |

Item fields: `id`, `type`, `status`, `name`, `phone` (E.164), `email`, `message`, `pickupAddress`, `preferredPickupAt`, `service: {id,name,slug} | null`, `outlet: {id,name,slug} | null`, `adminNote`, `handledBy: {id,name} | null`, `notifiedAt`, `createdAt`, `updatedAt`.

```json
{ "status": "CONTACTED", "adminNote": "Sudah dihubungi via WhatsApp." }
```

`adminNote` 1 to 1000 characters, or `null` to clear.

### Media (OWNER and EDITOR)

| Method | Path          | Params / filters                                | Body                     | Response / notes                                                                                                            | Errors                              |
| ------ | ------------- | ----------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| GET    | `/media`      | `page`, `pageSize`, `q` (public id or alt text) | none                     | Paginated, newest first; each item has `usageCount`                                                                         | 400                                 |
| POST   | `/media/sign` | none                                            | none                     | `200` `{ cloudName, apiKey, timestamp, signature, folder }`                                                                 | 500 if Cloudinary is not configured |
| POST   | `/media`      | none                                            | `{ publicId, altText? }` | `201` media. Registers an image already uploaded to Cloudinary.                                                             | 400, 409, 413, 500                  |
| PATCH  | `/media/{id}` | path `id`                                       | `{ altText }`            | `200`. `""` or `null` clears it.                                                                                            | 400, 404, 413                       |
| DELETE | `/media/{id}` | path `id`                                       | none                     | `204`. `409` while any record uses it (`details` lists up to 50). The file on Cloudinary is deleted after the database row. | 400, 404, 409                       |

Full flow in section 7.

### Admin accounts (OWNER only)

| Method | Path                               | Params / filters                            | Body                                  | Response / notes                                                                                                                                                              | Errors             |
| ------ | ---------------------------------- | ------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| GET    | `/admin-users`                     | `page`, `pageSize`, `q`, `role`, `isActive` | none                                  | Paginated: `{ id, email, name, role, isActive, lastLoginAt, createdAt }`                                                                                                      | 400                |
| POST   | `/admin-users`                     | none                                        | `{ email, name, password, role }`     | `201`. Email unique (`409`), stored lower-case.                                                                                                                               | 400, 409, 413      |
| GET    | `/admin-users/{id}`                | path `id`                                   | none                                  | `200`                                                                                                                                                                         | 400, 404           |
| PATCH  | `/admin-users/{id}`                | path `id`                                   | `{ email?, name?, role?, isActive? }` | `200`. Deactivating ends all that account's sessions. The last active OWNER cannot be demoted or deactivated; you cannot change your own role or deactivate yourself (`409`). | 400, 404, 409, 413 |
| DELETE | `/admin-users/{id}`                | path `id`                                   | none                                  | `204`. You cannot delete yourself or the last OWNER (`409`).                                                                                                                  | 400, 404, 409      |
| POST   | `/admin-users/{id}/reset-password` | path `id`                                   | `{ password }`                        | `204`. Ends all that account's sessions. For your own account use `PATCH /admin/auth/password` (`409`).                                                                       | 400, 404, 409, 413 |

```json
{
  "email": "editor@example.id",
  "name": "Siti Editor",
  "password": "a-long-passphrase-123",
  "role": "EDITOR"
}
```

`name` 2 to 100; passwords 12 to 128 characters.

### Audit log (OWNER only)

`GET /audit-logs`: `page`, `pageSize`, `entityType` (≤ 50 characters), `adminUserId`, `from`, `to` (ISO date-times). Newest first. Item: `{ id, action, entityType, entityId, metadata, createdAt, adminUser: { id, name, email } | null }`. `action` is one of `CREATE | UPDATE | DELETE | LOGIN | LOGOUT`. The hashed IP is never returned; rows are not deleted automatically.

---

## 6. Inquiry form flow

`POST /api/v1/inquiries` is public, JSON, `Content-Type: application/json`.

### Fields

| Field               | Required                     | Rules                                                                                                              |
| ------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `type`              | no                           | `GENERAL` (default), `PICKUP_REQUEST`, `PRICE_QUESTION`, `COMPLAINT`                                               |
| `name`              | yes                          | 2 to 100 characters, single line (whitespace collapsed)                                                            |
| `phone`             | yes                          | Indonesian number (`0812…`, `62812…`, `+62 812-…` all accepted; foreign numbers rejected). Stored as E.164 `+62…`. |
| `email`             | no                           | valid email, max 254                                                                                               |
| `message`           | yes                          | 5 to 2000 characters, line breaks kept                                                                             |
| `serviceSlug`       | no                           | slug of a **public** service; unknown slug is `400` on `body.serviceSlug`                                          |
| `outletSlug`        | no                           | slug of an active outlet; unknown slug is `400` on `body.outletSlug`                                               |
| `pickupAddress`     | when `type = PICKUP_REQUEST` | 1 to 500 characters, line breaks kept                                                                              |
| `preferredPickupAt` | no                           | ISO 8601 date-time with `Z` or an offset; must be between now and 60 days ahead                                    |
| `turnstileToken`    | yes in practice              | Cloudflare Turnstile response token, max 2048 characters. Field name is exactly **`turnstileToken`**.              |
| `website`           | no                           | **Honeypot.** Must stay empty (see below).                                                                         |

### Turnstile

1. Render the Cloudflare Turnstile widget (the **site key** is a frontend value; the backend holds only the secret key and never returns it).
2. On submit, send the widget's token as `turnstileToken`.
3. The server verifies the token with Cloudflare (`siteverify`, with the visitor IP). Tokens are single use and valid for about 5 minutes. A missing, invalid, expired, reused token, or a failed verification call all answer `400` with `error.code = "BOT_CHECK_FAILED"`.
4. On `BOT_CHECK_FAILED`: reset the widget (`turnstile.reset(widgetId)`) to get a fresh token, keep the user's input, and ask them to try again. Reset the widget after every submit, successful or not.
5. Turnstile is always enforced in production (it can only be disabled in non-production environments).

### Honeypot

Add an input named `website` that real visitors never see or fill (hide it visually, e.g. positioned off-screen, and keep it out of the tab order and out of autofill with `tabindex="-1"` and `autocomplete="off"`). If it contains text, the server answers **`201` like a success** but stores the message as `SPAM` and sends no email. So the frontend must keep it empty and must not use the name `website` for a real field (for example a "website URL" input).

### Rate limit

5 requests per hour per visitor. Rejected attempts (validation or Turnstile failures) count too, so do client-side validation first and do not auto-retry. Over the limit: `429` + `Retry-After` (section 2).

### Success

```http
POST /api/v1/inquiries
Content-Type: application/json

{
  "type": "PICKUP_REQUEST",
  "name": "Budi Santoso",
  "phone": "081234567890",
  "email": "budi@example.com",
  "message": "Mau jemput cucian 5 kg.",
  "serviceSlug": "cuci-kiloan",
  "outletSlug": "jesi-laundry-pusat",
  "pickupAddress": "Jl. Mawar No. 3, Sleman",
  "preferredPickupAt": "2026-10-25T09:00:00+07:00",
  "turnstileToken": "<token from the widget>",
  "website": ""
}
```

```json
HTTP/1.1 201 Created
{ "data": { "id": "3f0c9e0e-…" } }
```

The response contains only the new inquiry `id`; the submitted data is never echoed. The owner is notified by email in the background (a mail failure does not change the response). Show a generic "message received" screen.

### Errors

| Status | Code                | Meaning for the form                                                                                                                                                                                           |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`  | `details[].path` is `body.<field>`, e.g. `body.phone`, `body.pickupAddress` (`Required for pickup requests`), `body.preferredPickupAt` (`Must be between now and 60 days ahead`). Show each next to its field. |
| 400    | `BOT_CHECK_FAILED`  | Reset Turnstile and retry.                                                                                                                                                                                     |
| 413    | `PAYLOAD_TOO_LARGE` | Body over 100 kB.                                                                                                                                                                                              |
| 429    | `RATE_LIMITED`      | Show `Retry-After`.                                                                                                                                                                                            |
| 500    | `INTERNAL_ERROR`    | Show the `requestId`.                                                                                                                                                                                          |

Order of checks on the server: rate limit, body validation, honeypot, Turnstile, slug lookups. So a form with a validation error and no token reports the validation error first.

---

## 7. Media upload flow

Images go **directly from the browser to Cloudinary**; the API never receives the file. Admin only (OWNER and EDITOR).

### Steps

1. **Sign**: `POST /api/v1/admin/media/sign` (no body, `Origin` header required).

   ```json
   {
     "data": {
       "cloudName": "…",
       "apiKey": "…",
       "timestamp": 1790000000,
       "signature": "…",
       "folder": "jesi-laundry"
     }
   }
   ```

   The signature covers exactly `folder` and `timestamp`. Upload right after signing and sign again for each upload (a signature is tied to its timestamp).

2. **Upload** to Cloudinary: `POST https://api.cloudinary.com/v1_1/<cloudName>/image/upload` as `multipart/form-data` with exactly these fields:

   | Field       | Value                   |
   | ----------- | ----------------------- |
   | `file`      | the image file          |
   | `api_key`   | `apiKey` from step 1    |
   | `timestamp` | `timestamp` from step 1 |
   | `signature` | `signature` from step 1 |
   | `folder`    | `folder` from step 1    |

   Do not add other signed parameters (the signature would not match). Do not send credentials/cookies to Cloudinary. The Cloudinary response contains `public_id` (it starts with `<folder>/`).

3. **Register** with the backend: `POST /api/v1/admin/media` with `{ "publicId": "<public_id>", "altText": "…" }`. The server asks Cloudinary about the asset and stores what Cloudinary reports (URL, width, height, format, bytes), never what the client sends. The response is the media record (`id`, `publicId`, `url`, `width`, `height`, `format`, `bytes`, `altText`, `usageCount`, `uploadedBy`, `createdAt`, `updatedAt`).

4. **Use** the media `id` as `logoId`, `ogImageId`, `photoId`, `imageId`, `avatarId`, or gallery `mediaId` in other admin writes.

### Limits and types

- Allowed formats: **JPEG, PNG, WebP, AVIF** (Cloudinary reports JPEG as `jpg`).
- Maximum size: **5 MB** (5 × 1024 × 1024 bytes).
- Must be an uploaded image inside the upload folder; `publicId` must start with `<folder>/` and contain only `A-Za-z0-9_-./`, max 255.
- These limits are enforced **at registration (step 3), not at upload (step 2)**. A file that breaks them is deleted from Cloudinary and step 3 answers `400` with `details[].path = "body.publicId"`. Check type and size in the browser before step 2 to avoid the round trip.
- Registering the same asset twice is `409`. Alt text is at most 200 characters, one line.
- When Cloudinary is not configured on the server (local development), sign and register answer `500`.

### Alt text and deletion

`PATCH /admin/media/{id}` with `{ "altText": "…" }` (empty string or `null` clears). `DELETE /admin/media/{id}` is `409` while any record still references the image; `details` lists up to 50 users as `{ type, id, name }`. Remove or replace those references first.

### Delivered image URLs

Public responses carry a ready-to-use `url` (HTTPS, Cloudinary) plus `width` and `height`. Set the `width` and `height` attributes on `<img>` to avoid layout shift. The API stores and returns the original upload; any resizing is done with Cloudinary delivery transformations in the URL (a frontend decision, see section 11).

---

## 8. Locations and Google Maps

Each outlet (public `/outlets`, `/outlets/{slug}`, `/site` → `primaryOutlet`) has:

| Field                    | Type           | Notes                                                                                                                                                 |
| ------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `location.lat`           | number         | Latitude, -90 to 90                                                                                                                                   |
| `location.lng`           | number         | Longitude, -180 to 180                                                                                                                                |
| `location.googlePlaceId` | string \| null | Google Place ID, if the owner entered one                                                                                                             |
| `location.googleMapsUrl` | string \| null | Owner-entered link to the place on Google Maps (allow-listed Google hosts only, `https`)                                                              |
| `location.directionsUrl` | string         | Server-built link: `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>` (plus `destination_place_id` when a Place ID exists). No API key. |
| `location.searchUrl`     | string         | Server-built link: `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` (plus `query_place_id` when a Place ID exists). No API key.          |
| `address.full`           | string         | Server-composed one-line address                                                                                                                      |

Use `directionsUrl` for the "Petunjuk arah" button and `searchUrl` (or `googleMapsUrl`) for "Lihat di Google Maps". These are plain links and need no key.

Coordinates outside a rough Indonesia box (lat -11 to 6, lng 95 to 141) are **accepted** by the admin API but flagged in `meta.warnings`, because latitude and longitude are often swapped. The admin form should surface those warnings.

### Embedding the map (frontend's job)

The backend never holds or returns a Maps API key. The frontend embeds the map with the **Maps Embed API**, as written in the spec (`docs/PROMPT_JESI_LAUNDRY_BACKEND.md`):

```html
<iframe
  title="Lokasi Jesi Laundry"
  width="100%"
  height="400"
  style="border:0"
  loading="lazy"
  allowfullscreen
  referrerpolicy="no-referrer-when-downgrade"
  src="https://www.google.com/maps/embed/v1/place?key=PUBLIC_EMBED_KEY&q=place_id:PLACE_ID&zoom=17"
>
</iframe>
```

If `googlePlaceId` is `null`, use `q=<lat>,<lng>` instead of `q=place_id:…`.

> **Warning: the Maps Embed API key lives in the frontend and is visible to every visitor.** Treat it as public, not secret. In Google Cloud Console, restrict that key to **HTTP referrers** (the production frontend domain and your preview domains) and to the **Maps Embed API** only. Do not reuse a key that has other APIs enabled.

---

## 9. Data conventions

- **Money**: integer **Rupiah** (no decimals, no cents), e.g. `7000` = Rp 7.000. Applies to `price`, `deliveryFee`, `freeDeliveryMinOrder`. Format with `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`. `price: 0` means free. Admin writes accept 0 to 100,000,000.
- **Timestamps**: ISO 8601 in **UTC** with `Z` (e.g. `2026-10-22T03:15:00.000Z`) for `createdAt`, `updatedAt`, `startsAt`, `endsAt`, `preferredPickupAt`, `session.expiresAt`, and so on. Convert for display with the business time zone, **`Asia/Jakarta`** (also returned as `timezone` on the business profile and outlets). Admin writes that take a date-time accept a `Z` or offset form (a bare date is rejected for promotions); inquiry list filters `from`/`to` also accept a plain date, read as a day in Asia/Jakarta.
- **Opening hours** are not timestamps: `dayOfWeek` 1 (Monday) to 7 (Sunday) and `"HH:mm"` strings in the outlet's local time.
- **IDs**: UUID strings. Public outlets, services, categories, and promotions are identified by **`slug`** and expose no `id`; testimonials, gallery items, and FAQs expose `id` only (no detail endpoint). Admin always uses `id`.
- **Slugs**: lowercase letters, digits, and single hyphens.
- **Phone numbers** are stored and returned as E.164 (`+62…`). WhatsApp links come ready-made as `whatsappUrl` (`https://wa.me/62…`, with `?text=` when a greeting is set).
- **Enums** (all uppercase strings unless noted):
  - `role`: `OWNER`, `EDITOR`
  - `unit` (price): `KG`, `ITEM`, `PAIR`, `SQUARE_METER`, `SET`
  - testimonial `status`: `PENDING`, `APPROVED`, `REJECTED`
  - inquiry `type`: `GENERAL`, `PICKUP_REQUEST`, `PRICE_QUESTION`, `COMPLAINT`
  - inquiry `status`: `NEW`, `CONTACTED`, `CONVERTED`, `CLOSED`, `SPAM`
  - promotion `state` (admin, computed; lowercase): `running`, `scheduled`, `ended`, `inactive`
  - audit `action`: `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `LOGOUT`
- **Strings** are trimmed; control characters are removed; single-line fields collapse whitespace.
- **Nullable vs missing**: nullable response fields are typed `T | null` in the contract (the key is present). In `PATCH` bodies, an omitted key means "no change".
- **Retention** (for privacy copy): `SPAM` inquiries are deleted after 30 days and `CLOSED` inquiries after 365 days of no change (server-configurable). Other statuses are never deleted automatically.

---

## 10. Languages

The API serves its content in Indonesian (`id`, the default) and English (`en`), and more languages can be added without a database migration.

- **Choose the language with `?lang=<code>`** on every public text endpoint (section 4). **The frontend must always send `?lang=`**: the API ignores `Accept-Language`, so that each URL means one language and the CDN can cache it. Without `?lang=` you get Indonesian.
- `GET /locales` lists the supported languages (`code`, and `name` in that language, for a language switcher) and the default one. Fetch it once, or hard-code the codes you build UI for.
- Responses are flat and already in one language. `meta.locale` says which, `meta.fallback` and the per-item `fallback` say whether the default language was used because a translation is missing.
- Texts that are translated: business profile (`tagline`, `about`, WhatsApp greeting, SEO title and description), service categories (`name`, `description`), services (`name`, `summary`, `description`), prices (`label`, `note`), testimonials (`content`, `customerLabel`), gallery captions, FAQs, and promotions (`title`, `description`, `badgeText`, `terms`).
- Texts that are **not** translated: business `name`/`legalName`, outlet names and addresses, service area names, customer names, slugs, media `altText` (admin-only today), and everything numeric.
- **UI chrome (buttons, labels, headings) and API error messages are the frontend's job.** Error `message`s are English; `error.code` and `details[].path` are stable, so map them to your own localized texts.
- Slugs are the same in every language (one slug per entity), so build localized URLs as `/en/services/<slug>`.
- The admin API reads and writes all languages at once (section 5, "Writing translations").
- Inquiry notification emails to the owner stay in the default language.

### Adding a language (step by step)

1. In `src/core/i18n/locales.ts`, add one entry to `LOCALES`, for example `{ code: 'fr', name: 'Français' }`. This is the only code change; the default language stays `id`. No schema change, no migration.
2. Deploy. `GET /locales` now lists it, `?lang=fr` is accepted, and the admin API accepts `fr` in `translations`.
3. Fill in the translations through the admin API (`PATCH …/{id}` with `translations: { fr: { … } }`). Items without a French text show the default language (`fallback: true`) until they are translated.
4. Add the language to the frontend switcher.

Removing a language from the list makes `?lang=` and writes reject it; stored rows stay in the database.

---

## 11. Missing or undecided

Not available in the API today (do not build against these):

- **Translated media alt text and articles**. `altText` is admin-only, and the unreleased `Article` model has no translations yet.
- **Articles / blog**. An `Article` table and `ArticleStatus` enum exist in the database schema, but there are **no endpoints** for them.
- **Public testimonial submission**. Testimonials are admin-entered only.
- **Sorting and text search on public lists**. Order is fixed; there is no `sort` or `q` on public endpoints.
- **Online ordering, accounts, or payment**. The only visitor-to-owner channels are the inquiry form and the WhatsApp/phone links.
- **Password reset by email for admins**. An OWNER resets another admin's password (`POST /admin/admin-users/{id}/reset-password`); the last OWNER recovers through a server-side command.
- **Admin-side search/sort options beyond the filters listed in section 5**.
- **Runtime OpenAPI/Swagger endpoint**. The contract is the file `docs/openapi.json` in the repo; no `/openapi.json` route is served. Generate client types from the file.

Needs a decision or a value from outside this repo:

1. **Production API host / frontend domain.** The contract uses a placeholder, and `CORS_ORIGINS` must contain the exact frontend origin(s), including Preview origins.
2. **Same-origin proxy vs. direct calls.** Planned: proxy `/api/*` through the frontend project's Vercel rewrite (`SameSite=Lax`). If direct calls are chosen, the backend switches to `COOKIE_SAMESITE=none` and every admin fetch needs `credentials: 'include'`.
3. **Client IP header behind the proxy.** The rate limits key on the visitor IP; the header must be measured on a Preview deployment before go-live (README, go-live checklist). Until then, all visitors might share one limit bucket.
4. **Turnstile site key** (public, frontend) and the matching secret (backend) per environment.
5. **Maps Embed API key** and its referrer restriction (section 8).
6. **Image delivery**: whether the frontend applies Cloudinary URL transformations (responsive widths, `f_auto`, `q_auto`) or uses the stored `url` as is.
7. **Public cache latency**: edits take up to about a minute (up to about two with a double CDN) to show. Decide whether the admin panel shows a "changes appear within a minute" notice.
8. **Session-expiry UX**: the cookie lasts 7 days by default and renews near expiry; decide how the admin panel reacts to a `401` mid-edit (keep the draft, redirect to login).
9. **Error copy**: the texts shown to users for each `error.code` and each validation `path`.
10. **Admin UI scope for EDITOR**: which menu items to hide (section 3 table) and whether to show a read-only view of OWNER-only areas (the API gives `403`, not a read-only mode).
