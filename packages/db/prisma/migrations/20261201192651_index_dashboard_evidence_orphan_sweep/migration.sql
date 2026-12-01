-- CreateIndex
CREATE INDEX "dashboard_evidence_uploads_sweep_idx" ON "dashboard_evidence_uploads"("status", "created_at") WHERE (deleted_at IS NULL);
