const { z } = require("zod");

const logSchema = z.object({
  level: z.string(),
  message: z.string(),
  resourceId: z.string(),
  timestamp: z.string(),
  traceId: z.string(),
  spanId: z.string(),
  commit: z.string(),
  metadata: z.object({
    parentResourceId: z.string(),
  }),
});

module.exports = { logSchema };
