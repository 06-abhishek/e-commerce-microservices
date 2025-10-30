// src/utils/proxy.ts
import {
  createProxyMiddleware,
  responseInterceptor,
} from "http-proxy-middleware";
import http from "http";
import https from "https";
import { services } from "../config";
import logger from "./logger";

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 1000 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 1000 });

export const setup_proxy = (app: any) => {
  Object.entries(services).forEach(([serviceName, serviceUrl]) => {
    logger.info(`Proxying /api/${serviceName} ---> ${serviceUrl}`);

    app.use(
      `/api/${serviceName}`,
      createProxyMiddleware({
        target: serviceUrl,
        changeOrigin: true,
        xfwd: true, // add X-Forwarded-* headers
        secure: false,
        preserveHeaderKeyCase: true,
        // Use keepAlive agent to reuse connections to the microservices
        agent: serviceUrl.startsWith("https") ? httpsAgent : httpAgent,

        // Timeouts: how long to wait for the proxied server to respond
        proxyTimeout: 120000, // ms - timeout waiting for target to respond
        timeout: 120000, // ms - socket timeout

        // Path rewrite: remove the /api/service prefix
        pathRewrite: {
          [`^/api/${serviceName}`]: "",
        },

        /**
         * When the gateway has already parsed the body (express.json),
         * we need to forward it manually to the proxy request.
         * This handles POST/PUT/PATCH where req.body exists as an object.
         */
        onProxyReq: (proxyReq: any, req: any, res: any) => {
          try {
            // If body is present and content-type is JSON, write it to proxy request
            if (
              req.body &&
              Object.keys(req.body).length > 0 &&
              !proxyReq.headersSent
            ) {
              const contentType =
                proxyReq.getHeader("content-type") ||
                proxyReq.getHeader("Content-Type");
              const isJSON =
                !contentType ||
                String(contentType).includes("application/json");
              const bodyData = isJSON ? JSON.stringify(req.body) : req.body;

              if (isJSON) {
                proxyReq.setHeader("Content-Type", "application/json");
                proxyReq.setHeader(
                  "Content-Length",
                  Buffer.byteLength(bodyData)
                );
                proxyReq.write(bodyData);
              } else {
                // If non-JSON and body is a Buffer/string, write it directly
                if (Buffer.isBuffer(bodyData) || typeof bodyData === "string") {
                  proxyReq.setHeader(
                    "Content-Length",
                    Buffer.byteLength(bodyData)
                  );
                  proxyReq.write(bodyData);
                }
              }
            }
          } catch (err: any) {
            logger.error(
              `onProxyReq error for ${req.method} ${req.url} : ${err.message}`
            );
          }
        },

        // Handle errors cleanly so clients don't hang
        onError: (err: any, req: any, res: any) => {
          logger.error(
            `Proxy error: ${err?.message || err} -> ${req.method} ${req.url}`
          );
          if (!res.headersSent) {
            res.writeHead(502, { "Content-Type": "application/json" });
          }
          const body = JSON.stringify({
            status: false,
            message: "Bad gateway - upstream service error",
            error: err?.message || "proxy_error",
          });
          res.end(body);
        },

        // optional: intercept responses if you want to log or manipulate them
        onProxyRes: (proxyRes: any, req: any, res: any) => {
          // you can read headers or status here; keep minimal work to avoid blocking
          logger.info(
            `Proxy response ${req.method} ${req.originalUrl} -> ${proxyRes.statusCode}`
          );
        },
      } as any)
    );
  });
};
