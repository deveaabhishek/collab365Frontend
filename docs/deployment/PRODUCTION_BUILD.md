# Static deployment

Build with an externally reachable HTTPS `VITE_API_BASE_URL`; Vite embeds it in the static bundle. Never use a developer loopback address for a deployed frontend. Serve `dist/` over HTTPS. Send unknown application paths to `index.html` so React Router can load. Cache hashed files in `dist/assets/` for a long time, but revalidate `index.html` on every visit. Set CSP, frame, referrer and MIME-sniffing headers appropriate to the actual CDN and API origins.

For Nginx on AWS Linux, use `try_files $uri $uri/ /index.html` in the SPA location. For S3 and CloudFront, configure private bucket access and an SPA fallback for 403/404 routes. Deploy infrastructure separately after review; this repository only produces static files.
