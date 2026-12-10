# Pre-production security checklist

- [ ] Use a unique, high-entropy JWT secret and HTTPS.
- [ ] Configure exact frontend origin; do not use wildcard CORS.
- [ ] Create Atlas DB user with least-privilege access and restrict network access.
- [ ] Create vector index with the exact embedding dimension returned by the configured model.
- [ ] Confirm Atlas vector filter fields include owner_id and document_id (and status if used).
- [ ] Confirm private Cloudinary `raw` assets cannot be fetched anonymously; test authenticated delivery and deletion.
- [ ] Add rate limits to registration, login, upload and chat endpoints.
- [ ] Add email verification, password reset and session revocation before public launch.
- [ ] Test that account B cannot read/delete account A's documents, chunks, conversations or messages by guessing IDs.
- [ ] Test expired JWT, malformed ObjectIds, duplicate PDF upload, encrypted PDF, oversized PDF and parser failures.
- [ ] Add malware scanning and abuse monitoring for uploaded files.
- [ ] Set upload and request timeouts; move PDF ingestion to a separate durable worker before scaling.
- [ ] Configure database backups and retention policies.
