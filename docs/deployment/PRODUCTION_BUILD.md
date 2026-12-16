# Static deployment

Set `VITE_PRODUCTION_API_BASE_URL` to the approved production HTTPS origin before running `npm run build`. For staging, set `VITE_STAGING_API_BASE_URL` and run `npm run build -- --mode staging`. Vite embeds the selected origin in the static bundle and rejects loopback for deployment builds. Serve `dist/` over HTTPS. Send unknown application paths to `index.html` so React Router can load. Cache hashed files in `dist/assets/` for a long time, but revalidate `index.html` on every visit. Set CSP, frame, referrer and MIME-sniffing headers appropriate to the actual CDN and API origins. [API cutover and rollback](../API_CONNECTION_GUIDE.md)

For Nginx on AWS Linux, use `try_files $uri $uri/ /index.html` in the SPA location. For S3 and CloudFront, configure private bucket access and an SPA fallback for 403/404 routes. Deploy infrastructure separately after review; this repository only produces static files.
