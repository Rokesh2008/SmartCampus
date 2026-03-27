import { z } from 'zod';
import { insertLocationSchema, insertPathSchema, insertUserSchema, locations, paths, safeUserSchema } from './schema';
import {
  guideRequestSchema,
  guideResponseSchema,
  routeOptionSchema,
  smartCampusBootstrapSchema,
  smartRouteRequestSchema,
  realtimeSnapshotSchema,
} from './smart-campus';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/auth/login' as const,
      input: insertUserSchema,
      responses: {
        200: safeUserSchema,
        401: errorSchemas.unauthorized,
      },
    },
    register: {
      method: 'POST' as const,
      path: '/api/auth/register' as const,
      input: insertUserSchema,
      responses: {
        201: safeUserSchema,
        400: errorSchemas.validation,
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me' as const,
      responses: {
        200: safeUserSchema,
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout' as const,
      responses: {
        200: z.object({ message: z.string() }),
      },
    }
  },
  locations: {
    list: {
      method: 'GET' as const,
      path: '/api/locations' as const,
      responses: {
        200: z.array(z.custom<typeof locations.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/locations' as const,
      input: insertLocationSchema,
      responses: {
        201: z.custom<typeof locations.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/locations/:id' as const,
      input: insertLocationSchema.partial(),
      responses: {
        200: z.custom<typeof locations.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/locations/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  paths: {
    list: {
      method: 'GET' as const,
      path: '/api/paths' as const,
      responses: {
        200: z.array(z.custom<typeof paths.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/paths' as const,
      input: insertPathSchema,
      responses: {
        201: z.custom<typeof paths.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/paths/:id' as const,
      input: insertPathSchema.partial(),
      responses: {
        200: z.custom<typeof paths.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/paths/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  smartCampus: {
    bootstrap: {
      method: 'GET' as const,
      path: '/api/smart-campus/bootstrap' as const,
      responses: {
        200: smartCampusBootstrapSchema,
      },
    },
    routes: {
      method: 'POST' as const,
      path: '/api/smart-campus/routes' as const,
      input: smartRouteRequestSchema,
      responses: {
        200: z.array(routeOptionSchema),
        400: errorSchemas.validation,
      },
    },
    guide: {
      method: 'POST' as const,
      path: '/api/smart-campus/guide' as const,
      input: guideRequestSchema,
      responses: {
        200: guideResponseSchema,
        400: errorSchemas.validation,
      },
    },
    realtime: {
      method: 'GET' as const,
      path: '/api/smart-campus/realtime' as const,
      responses: {
        200: realtimeSnapshotSchema,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
