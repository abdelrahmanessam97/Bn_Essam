import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router, type Request, type Response } from "express";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

type OpenApiOperation = {
  security?: Array<Record<string, string[]>>;
  summary?: string;
  [key: string]: unknown;
};

type OpenApiSpec = {
  info: { title: string; version: string; description?: string };
  tags?: Array<{ name: string; description?: string }>;
  paths: Record<string, Record<string, OpenApiOperation>>;
  components?: Record<string, unknown>;
  security?: Array<Record<string, string[]>>;
  "x-realtime"?: { admin: string; web: string };
  [key: string]: unknown;
};

type Audience = "admin" | "web" | "mobile";

const HTTP_METHODS = new Set([
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "head",
]);

const PUBLIC_AUTH_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

const WEB_PATHS = new Set([
  "/api/health",
  "/api/content",
  "/api/content/sections/{sectionId}",
  "/api/theme",
  "/api/definitions",
  "/api/languages",
  "/api/languages/{code}",
  "/api/projects",
  "/api/projects/{idOrSlug}",
  "/api/media",
  "/api/media/resume",
]);

// public submissions, available only under /api/web
const WEB_ONLY_OPERATIONS = new Set(["post /api/messages"]);

const audienceInfo: Record<Audience, { title: string; description: string }> = {
  admin: {
    title: "Profile2 Admin API",
    description:
      "Admin web portal API. Every route except health, login, session refresh, logout, and password recovery requires a Bearer access token.",
  },
  web: {
    title: "Profile2 Web API",
    description:
      "Public portfolio website API. Read endpoints return the content shown on the public website, and visitors can send contact messages.",
  },
  mobile: {
    title: "Profile2 Mobile API",
    description:
      "Admin mobile app API. Every route except health, login, session refresh, logout, and password recovery requires a Bearer access token.",
  },
};

function resolveOpenApiPath(): string {
  const candidates = [
    path.resolve(process.cwd(), "docs/openapi.yaml"),
    path.resolve(currentDir, "../../docs/openapi.yaml"),
    path.resolve(currentDir, "../../../docs/openapi.yaml"),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error("Could not locate docs/openapi.yaml");
  }
  return found;
}

const openApiSpec = YAML.parse(
  fs.readFileSync(resolveOpenApiPath(), "utf8"),
) as OpenApiSpec;

function rewritePath(apiPath: string, audience: Audience): string {
  return apiPath.replace(/^\/api\//, `/api/${audience}/`);
}

function isPublicOperation(apiPath: string, method: string): boolean {
  if (apiPath === "/api/health") {
    return true;
  }
  if (PUBLIC_AUTH_PATHS.has(apiPath)) {
    return true;
  }
  return apiPath === "/api/auth/logout" && method === "post";
}

function buildAudienceSpec(audience: Audience): OpenApiSpec {
  const spec = structuredClone(openApiSpec);
  const paths: OpenApiSpec["paths"] = {};

  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    const operations: Record<string, OpenApiOperation> = {};

    for (const [method, operation] of Object.entries(pathItem)) {
      if (!HTTP_METHODS.has(method)) {
        operations[method] = operation;
        continue;
      }

      const isWebOnly = WEB_ONLY_OPERATIONS.has(`${method} ${apiPath}`);
      if (audience === "web") {
        const isPublicRead = method === "get" && WEB_PATHS.has(apiPath);
        if (!isPublicRead && !isWebOnly) {
          continue;
        }
        const publicOperation = { ...operation };
        delete publicOperation.security;
        if (apiPath === "/api/content") {
          publicOperation.summary = "Get public website content and visible sections";
        }
        if (apiPath === "/api/projects") {
          publicOperation.summary = "List visible portfolio projects";
        }
        operations[method] = publicOperation;
        continue;
      }
      if (isWebOnly) {
        continue;
      }

      const protectedOperation = { ...operation };
      if (typeof protectedOperation.summary === "string") {
        protectedOperation.summary = protectedOperation.summary
          .replace("Get public website content", "Get website content")
          .replace("Get public theme", "Get theme");
      }
      if (isPublicOperation(apiPath, method)) {
        if (apiPath !== "/api/auth/logout") {
          delete protectedOperation.security;
        }
      } else {
        protectedOperation.security = [{ bearerAuth: [] }];
        const responses = {
          ...((protectedOperation.responses as Record<string, unknown>) ?? {}),
        };
        responses["401"] ??= {
          $ref: "#/components/responses/UnauthorizedError",
        };
        protectedOperation.responses = responses;
      }
      operations[method] = protectedOperation;
    }

    const hasOperation = Object.keys(operations).some((key) =>
      HTTP_METHODS.has(key),
    );
    if (hasOperation) {
      paths[rewritePath(apiPath, audience)] = operations;
    }
  }

  const usedTags = new Set<string>();
  for (const pathItem of Object.values(paths)) {
    for (const operation of Object.values(pathItem)) {
      const tags = operation.tags;
      if (Array.isArray(tags)) {
        for (const tag of tags) {
          if (typeof tag === "string") usedTags.add(tag);
        }
      }
    }
  }

  spec.info = {
    ...spec.info,
    title: audienceInfo[audience].title,
    description: [
      audienceInfo[audience].description,
      spec["x-realtime"]?.[audience === "web" ? "web" : "admin"],
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
  delete spec["x-realtime"];
  spec.paths = paths;
  if (spec.tags) {
    spec.tags = spec.tags.filter((tag) => usedTags.has(tag.name));
  }
  if (audience === "web") {
    delete spec.security;
    if (spec.components) {
      const components = { ...spec.components };
      delete components.securitySchemes;
      spec.components = components;
    }
  }

  return spec;
}

const audienceSpecs: Record<Audience, OpenApiSpec> = {
  admin: buildAudienceSpec("admin"),
  web: buildAudienceSpec("web"),
  mobile: buildAudienceSpec("mobile"),
};

export const swaggerRouter = Router();

function isAudience(value: string): value is Audience {
  return value === "admin" || value === "web" || value === "mobile";
}

swaggerRouter.get("/openapi.json", (_req: Request, res: Response) => {
  res.redirect("/api/docs/admin/openapi.json");
});

swaggerRouter.get(
  "/:audience/openapi.json",
  (req: Request, res: Response, next) => {
    const audience = String(req.params.audience);
    if (!isAudience(audience)) {
      next();
      return;
    }
    res.status(200).json(audienceSpecs[audience]);
  },
);

const docsUrls = [
  { url: "/api/docs/admin/openapi.json", name: "Admin" },
  { url: "/api/docs/web/openapi.json", name: "Web" },
  { url: "/api/docs/mobile/openapi.json", name: "Mobile" },
];

for (const audience of ["admin", "web", "mobile"] as const) {
  swaggerRouter.use(
    `/${audience}`,
    swaggerUi.serveFiles(audienceSpecs[audience], {}),
    swaggerUi.setup(audienceSpecs[audience], {
      customSiteTitle: audienceInfo[audience].title,
    }),
  );
}

swaggerRouter.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(undefined, {
    explorer: true,
    customSiteTitle: "Profile2 API Docs",
    swaggerOptions: {
      urls: docsUrls,
      "urls.primaryName": "Admin",
    },
  }),
);
