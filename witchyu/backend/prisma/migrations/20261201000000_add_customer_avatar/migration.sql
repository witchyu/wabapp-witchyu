CREATE TABLE "CustomerAvatar" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "avatarId" TEXT NOT NULL DEFAULT 'live',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAvatar_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomerAvatar_clientId_key"
ON "CustomerAvatar"("clientId");
