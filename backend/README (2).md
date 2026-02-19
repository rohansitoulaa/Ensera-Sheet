# @ensera/plugin-backend

Backend SDK for Ensera plugins.

This package provides **runtime authentication**, **instance scoping**, and **consistent error handling** for plugin backends.  
It is designed to make **unsafe patterns fail loudly** and to stay **framework-portable** (Express today, Fastify / Next.js later).

---

## What this package is

**o** A runtime authentication layer for plugin backends  
**o** A strict instance-scoping enforcement mechanism  
**o** A small set of guard and helper utilities  
**o** A thin Express adapter over framework-agnostic logic  

---

## What this package is NOT

**o** A database abstraction  
**o** A routing framework  
**o** A CRUD generator  
**o** An opinion on your data model  
**o** A replacement for your backend architecture  

All domain logic, storage, and schema decisions belong to the **plugin author**.

---

## Installation

```bash
npm install @ensera/plugin-backend
```

**o** `express` is a peer dependency  
**o** Express is the only supported adapter today  

---

## Minimal setup (Express)

```ts
import express from "express";
import { pluginAuth, pluginErrorHandler } from "@ensera/plugin-backend";

const app = express();

app.use(express.json());

app.use(
  pluginAuth({
    secrets: [process.env.PLUGIN_JWT_SECRET!],
    featureSlug: process.env.FEATURE_SLUG, // optional but recommended
  })
);

// register routes here

app.use(pluginErrorHandler());

app.listen(8001);
```

**o** Once `pluginAuth()` is mounted, every request is authenticated  
**o** All requests receive an instance-scoped context  
**o** Forgetting to mount auth is a hard failure  

---

## Runtime plugin scope

After authentication, Ensera attaches a verified scope to each request.

```ts
type PluginScope = {
  userId: string;
  workspaceId: string;
  spaceId: string;
  instanceId: string;
  featureSlug: string;

  roles?: string[];
  perms?: string[];
};
```

**o** This scope is minted by Ensera Core  
**o** This scope is authoritative  
**o** You must not override or fabricate it  

Access it via:

```ts
req.plugin
```

---

## Instance-scoped routes (MANDATORY)

All plugin backend routes **must** be instance-scoped.

This is enforced using `withInstance()`.

---

### Correct (required pattern)

```ts
import { withInstance } from "@ensera/plugin-backend";

app.get(
  "/api/example",
  withInstance(async (instanceId, req, res) => {
    res.json({ instanceId });
  })
);
```

**o** The handler cannot run without `instanceId`  
**o** Instance scope is enforced before your logic executes  
**o** Forgetting instance scoping causes a hard runtime error  

---

### Incorrect (do NOT do this)

```ts
app.get("/api/bad", (req, res) => {
  res.json({ ok: true });
});
```

**o** This route is unsafe  
**o** This route bypasses instance scoping  
**o** This pattern is considered invalid  

---

## `withInstance()` enforcement

`withInstance()` enforces the platform invariant:

> Every plugin backend route must be instance-scoped.

If instance scope is missing, the request fails immediately:

```json
{
  "message": "Instance scope missing. All plugin backend routes must be instance-scoped.",
  "code": "INSTANCE_SCOPE_MISSING"
}
```

**o** This failure is intentional  
**o** This failure is loud  
**o** This failure prevents cross-instance data leaks  

---

## Error handling

This package provides a standard error type and error handler.

---

### Throwing a platform error

```ts
import { PluginError } from "@ensera/plugin-backend";

throw new PluginError({
  status: 403,
  code: "FORBIDDEN",
  message: "You do not have access to this resource",
});
```

---

### Error response shape

```json
{
  "message": "You do not have access to this resource",
  "code": "FORBIDDEN",
  "requestId": "req_123"
}
```

**o** Errors are JSON-only  
**o** Errors never leak internals  
**o** Errors always include a stable `code`  

---

### Error handler (required)

Always mount the error handler last:

```ts
app.use(pluginErrorHandler());
```

**o** Missing this handler is a configuration error  
**o** Unhandled errors fall back to a safe 500 response  

---

## Guards (optional)

### Require a specific feature

```ts
import { requireFeature } from "@ensera/plugin-backend";

app.use(requireFeature("kanban"));
```

**o** Prevents feature identity mismatches  
**o** Strongly recommended for production  

---

### Require a permission (future-proof)

```ts
import { requirePermission, withInstance } from "@ensera/plugin-backend";

app.post(
  "/api/admin",
  requirePermission("admin"),
  withInstance(async (instanceId, req, res) => {
    res.json({ ok: true });
  })
);
```

**o** Permission claims are optional today  
**o** The API is stable for future expansion  

---

## Environment variables

**o** `PLUGIN_JWT_SECRET` (required)  
Single runtime JWT secret  

**o** `PLUGIN_JWT_SECRETS` (optional)  
Comma-separated secrets for rotation  

**o** `FEATURE_SLUG` (optional)  
Enforce feature identity  

**o** `PORT` (optional)  
Backend port (default: `8001`)  

In local development, `ens dev` injects these automatically.

---

## Security model (summary)

**o** Runtime JWTs are minted by Ensera Core  
**o** Tokens are instance-scoped and short-lived  
**o** Feature mismatches can be enforced  
**o** Secrets support rotation  
**o** Instance scoping is mandatory by construction  

---

## Framework support

**o** Express — supported  
**o** Fastify — planned  
**o** Next.js route handlers — planned  

The core authentication and scoping logic is framework-agnostic.

---

## Design principles

**o** Secure by default  
**o** Fail loudly on misuse  
**o** No domain assumptions  
**o** No database opinions  
**o** Platform concerns only  

---

## License

Internal platform SDK.
