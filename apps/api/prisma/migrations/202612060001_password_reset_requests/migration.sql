CREATE TABLE IF NOT EXISTS "PasswordResetRequest" (
    "id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attemptedLogin" TEXT NOT NULL,
    "contactPhone" TEXT,
    "note" TEXT,
    "userFound" BOOLEAN NOT NULL DEFAULT false,
    "userId" UUID,
    "userPublicId" INTEGER,
    "userName" TEXT,
    "userLogin" TEXT,
    "userEmail" TEXT,
    "userPhone" TEXT,
    "userRole" TEXT,
    "sanatoriumId" UUID,
    "sanatoriumName" TEXT,
    "submittedIp" TEXT,
    "submittedDevice" TEXT,
    "reviewedBy" UUID,
    "reviewedAt" TIMESTAMP(3),
    "decisionReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PasswordResetRequest_status_createdAt_idx" ON "PasswordResetRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "PasswordResetRequest_userId_status_idx" ON "PasswordResetRequest"("userId", "status");
CREATE INDEX IF NOT EXISTS "PasswordResetRequest_attemptedLogin_idx" ON "PasswordResetRequest"("attemptedLogin");
