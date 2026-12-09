-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "DataStatus" AS ENUM ('VERIFIED', 'MANUFACTURER_REPORTED', 'ESTIMATED', 'DEMO_DATA', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "PriceTier" AS ENUM ('BUDGET', 'MID_RANGE', 'FLAGSHIP', 'FOLDABLE');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('GBP', 'USD', 'EUR');

-- CreateEnum
CREATE TYPE "PriceCondition" AS ENUM ('LAUNCH_MSRP', 'RETAIL_NEW', 'REFURBISHED', 'USED_GOOD');

-- CreateEnum
CREATE TYPE "OperatingSystem" AS ENUM ('IOS', 'ANDROID', 'HARMONYOS');

-- CreateEnum
CREATE TYPE "CameraPosition" AS ENUM ('MAIN', 'ULTRAWIDE', 'TELEPHOTO', 'PERISCOPE', 'MACRO', 'FRONT');

-- CreateEnum
CREATE TYPE "BenchmarkSuite" AS ENUM ('ANTUTU_V10', 'GEEKBENCH_6_SINGLE', 'GEEKBENCH_6_MULTI', 'THREEDMARK_WILDLIFE_EXTREME', 'THREEDMARK_SOLAR_BAY', 'WILDLIFE_STABILITY_PCT', 'BATTERY_ACTIVE_USE_HOURS', 'CHARGE_0_TO_100_MINS', 'CHARGE_30_MIN_PCT');

-- CreateTable
CREATE TABLE "Manufacturer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "logoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Manufacturer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Smartphone" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "manufacturerId" TEXT NOT NULL,
    "priceTier" "PriceTier" NOT NULL,
    "releaseDate" TIMESTAMP(3) NOT NULL,
    "announcedDate" TIMESTAMP(3),
    "discontinued" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT,
    "imageAttribution" TEXT,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',
    "lastVerifiedAt" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "chipsetId" TEXT NOT NULL,
    "baseRamGb" INTEGER NOT NULL,
    "ramType" TEXT NOT NULL,
    "baseStorageGb" INTEGER NOT NULL,
    "storageType" TEXT NOT NULL,
    "launchPriceGbp" INTEGER,
    "currentPriceGbp" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Smartphone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegionalVariant" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "regionCode" TEXT NOT NULL,
    "modelNumber" TEXT NOT NULL,
    "ramOptionsGb" INTEGER[],
    "storageOptions" INTEGER[],
    "chipsetOverride" TEXT,
    "simConfig" TEXT NOT NULL,
    "mmWave5g" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RegionalVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Chipset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "vendor" TEXT NOT NULL,
    "processNodeNm" DOUBLE PRECISION NOT NULL,
    "foundry" TEXT NOT NULL,
    "releaseYear" INTEGER NOT NULL,
    "modemModel" TEXT,
    "npuTops" DOUBLE PRECISION,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',

    CONSTRAINT "Chipset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CpuConfig" (
    "id" TEXT NOT NULL,
    "chipsetId" TEXT NOT NULL,
    "architecture" TEXT NOT NULL,
    "totalCores" INTEGER NOT NULL,
    "maxClockGhz" DOUBLE PRECISION NOT NULL,
    "clusterLayout" TEXT NOT NULL,
    "l3CacheMb" DOUBLE PRECISION,

    CONSTRAINT "CpuConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GpuConfig" (
    "id" TEXT NOT NULL,
    "chipsetId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "architecture" TEXT,
    "clockMhz" INTEGER,
    "fp32Tflops" DOUBLE PRECISION,
    "rayTracingHardware" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "GpuConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DisplaySpec" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "sizeInches" DOUBLE PRECISION NOT NULL,
    "panelType" TEXT NOT NULL,
    "resolutionWidth" INTEGER NOT NULL,
    "resolutionHeight" INTEGER NOT NULL,
    "ppi" INTEGER NOT NULL,
    "aspectRatio" TEXT NOT NULL,
    "refreshRateHz" INTEGER NOT NULL,
    "minRefreshRateHz" INTEGER,
    "isLtpo" BOOLEAN NOT NULL DEFAULT false,
    "typicalNits" INTEGER,
    "hbmNits" INTEGER,
    "peakHdrNits" INTEGER,
    "hdrStandards" TEXT[],
    "pwmDimmingHz" INTEGER,
    "touchSamplingHz" INTEGER,
    "protectionGlass" TEXT NOT NULL,
    "screenToBodyPct" DOUBLE PRECISION,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',

    CONSTRAINT "DisplaySpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CameraSensor" (
    "id" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "sensorSizeInches" TEXT NOT NULL,
    "sensorAreaMm2" DOUBLE PRECISION,
    "pixelSizeUm" DOUBLE PRECISION,
    "megapixels" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "CameraSensor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CameraModule" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "position" "CameraPosition" NOT NULL,
    "megapixels" DOUBLE PRECISION NOT NULL,
    "aperture" DOUBLE PRECISION NOT NULL,
    "focalLengthMm" INTEGER,
    "opticalZoomX" DOUBLE PRECISION,
    "hasOis" BOOLEAN NOT NULL DEFAULT false,
    "hasEis" BOOLEAN NOT NULL DEFAULT true,
    "autofocusType" TEXT,
    "maxVideoResolution" TEXT NOT NULL,
    "supportsLogVideo" BOOLEAN NOT NULL DEFAULT false,
    "supportsRaw" BOOLEAN NOT NULL DEFAULT true,
    "sensorId" TEXT,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',

    CONSTRAINT "CameraModule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatterySpec" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "capacityMah" INTEGER NOT NULL,
    "chemistry" TEXT NOT NULL,
    "wiredChargingW" INTEGER NOT NULL,
    "wirelessChargingW" INTEGER NOT NULL DEFAULT 0,
    "reverseWirelessW" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "supportsBypassCharge" BOOLEAN NOT NULL DEFAULT false,
    "qi2Magnetic" BOOLEAN NOT NULL DEFAULT false,
    "chargerInBox" BOOLEAN NOT NULL DEFAULT false,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',

    CONSTRAINT "BatterySpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectivitySpec" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "has5g" BOOLEAN NOT NULL DEFAULT true,
    "bands4g" TEXT NOT NULL,
    "bands5g" TEXT NOT NULL,
    "wifiVersion" TEXT NOT NULL,
    "bluetoothVersion" TEXT NOT NULL,
    "bluetoothCodecs" TEXT[],
    "hasNfc" BOOLEAN NOT NULL DEFAULT true,
    "hasUwb" BOOLEAN NOT NULL DEFAULT false,
    "usbVersion" TEXT NOT NULL,
    "usbSpeedGbps" DOUBLE PRECISION NOT NULL,
    "gpsSystems" TEXT[],
    "hasSatellite" BOOLEAN NOT NULL DEFAULT false,
    "satelliteDetails" TEXT,
    "esimSupport" BOOLEAN NOT NULL DEFAULT true,
    "dualSimSupport" BOOLEAN NOT NULL DEFAULT true,
    "hasHeadphoneJack" BOOLEAN NOT NULL DEFAULT false,
    "hasMicroSd" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ConnectivitySpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildSpec" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "heightMm" DOUBLE PRECISION NOT NULL,
    "widthMm" DOUBLE PRECISION NOT NULL,
    "thicknessMm" DOUBLE PRECISION NOT NULL,
    "weightGrams" DOUBLE PRECISION NOT NULL,
    "frameMaterial" TEXT NOT NULL,
    "backMaterial" TEXT NOT NULL,
    "ipRating" TEXT,
    "repairabilityScore" DOUBLE PRECISION,
    "colors" TEXT[],

    CONSTRAINT "BuildSpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SoftwareSupport" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "os" "OperatingSystem" NOT NULL,
    "launchOsVersion" TEXT NOT NULL,
    "uiSkin" TEXT NOT NULL,
    "guaranteedOsUpgrades" INTEGER NOT NULL,
    "securityYears" INTEGER NOT NULL,
    "eolEstimatedDate" TIMESTAMP(3) NOT NULL,
    "bootloaderUnlockable" BOOLEAN NOT NULL DEFAULT false,
    "customRomEcosystem" TEXT,
    "hasDesktopMode" BOOLEAN NOT NULL DEFAULT false,
    "desktopModeName" TEXT,
    "aiFeatures" TEXT[],
    "softwareRestrictions" TEXT,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'MANUFACTURER_REPORTED',

    CONSTRAINT "SoftwareSupport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BenchmarkResult" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "suite" "BenchmarkSuite" NOT NULL,
    "suiteVersion" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "ambientTempC" DOUBLE PRECISION,
    "osVersionTested" TEXT,
    "testedVariantRam" INTEGER,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'VERIFIED',
    "sourceId" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BenchmarkResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetailPrice" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'GBP',
    "amount" INTEGER NOT NULL,
    "condition" "PriceCondition" NOT NULL,
    "storageGb" INTEGER NOT NULL,
    "retailerName" TEXT,
    "retailerUrl" TEXT,
    "dataStatus" "DataStatus" NOT NULL DEFAULT 'VERIFIED',
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RetailPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "baseUrl" TEXT NOT NULL,
    "licenseType" TEXT NOT NULL,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceAttribution" (
    "id" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "SourceAttribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedComparison" (
    "id" TEXT NOT NULL,
    "shareToken" TEXT NOT NULL,
    "smartphoneIds" TEXT[],
    "weightsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedComparison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFavorite" (
    "id" TEXT NOT NULL,
    "sessionKey" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserFavorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "smartphoneId" TEXT NOT NULL,
    "targetPrice" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'GBP',
    "isTriggered" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Manufacturer_name_key" ON "Manufacturer"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Manufacturer_slug_key" ON "Manufacturer"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Smartphone_slug_key" ON "Smartphone"("slug");

-- CreateIndex
CREATE INDEX "Smartphone_manufacturerId_idx" ON "Smartphone"("manufacturerId");

-- CreateIndex
CREATE INDEX "Smartphone_releaseDate_idx" ON "Smartphone"("releaseDate" DESC);

-- CreateIndex
CREATE INDEX "Smartphone_priceTier_idx" ON "Smartphone"("priceTier");

-- CreateIndex
CREATE INDEX "Smartphone_currentPriceGbp_idx" ON "Smartphone"("currentPriceGbp");

-- CreateIndex
CREATE INDEX "Smartphone_chipsetId_idx" ON "Smartphone"("chipsetId");

-- CreateIndex
CREATE UNIQUE INDEX "RegionalVariant_smartphoneId_regionCode_modelNumber_key" ON "RegionalVariant"("smartphoneId", "regionCode", "modelNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Chipset_name_key" ON "Chipset"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Chipset_slug_key" ON "Chipset"("slug");

-- CreateIndex
CREATE INDEX "Chipset_vendor_idx" ON "Chipset"("vendor");

-- CreateIndex
CREATE INDEX "Chipset_processNodeNm_idx" ON "Chipset"("processNodeNm");

-- CreateIndex
CREATE UNIQUE INDEX "CpuConfig_chipsetId_key" ON "CpuConfig"("chipsetId");

-- CreateIndex
CREATE UNIQUE INDEX "GpuConfig_chipsetId_key" ON "GpuConfig"("chipsetId");

-- CreateIndex
CREATE UNIQUE INDEX "DisplaySpec_smartphoneId_key" ON "DisplaySpec"("smartphoneId");

-- CreateIndex
CREATE UNIQUE INDEX "CameraSensor_modelName_key" ON "CameraSensor"("modelName");

-- CreateIndex
CREATE INDEX "CameraModule_smartphoneId_position_idx" ON "CameraModule"("smartphoneId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "BatterySpec_smartphoneId_key" ON "BatterySpec"("smartphoneId");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectivitySpec_smartphoneId_key" ON "ConnectivitySpec"("smartphoneId");

-- CreateIndex
CREATE UNIQUE INDEX "BuildSpec_smartphoneId_key" ON "BuildSpec"("smartphoneId");

-- CreateIndex
CREATE UNIQUE INDEX "SoftwareSupport_smartphoneId_key" ON "SoftwareSupport"("smartphoneId");

-- CreateIndex
CREATE INDEX "BenchmarkResult_suite_score_idx" ON "BenchmarkResult"("suite", "score" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "BenchmarkResult_smartphoneId_suite_suiteVersion_key" ON "BenchmarkResult"("smartphoneId", "suite", "suiteVersion");

-- CreateIndex
CREATE INDEX "RetailPrice_smartphoneId_currency_condition_recordedAt_idx" ON "RetailPrice"("smartphoneId", "currency", "condition", "recordedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "DataSource_name_key" ON "DataSource"("name");

-- CreateIndex
CREATE INDEX "SourceAttribution_smartphoneId_idx" ON "SourceAttribution"("smartphoneId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedComparison_shareToken_key" ON "SavedComparison"("shareToken");

-- CreateIndex
CREATE UNIQUE INDEX "UserFavorite_sessionKey_smartphoneId_key" ON "UserFavorite"("sessionKey", "smartphoneId");

-- CreateIndex
CREATE INDEX "PriceAlert_smartphoneId_isTriggered_idx" ON "PriceAlert"("smartphoneId", "isTriggered");

-- AddForeignKey
ALTER TABLE "Smartphone" ADD CONSTRAINT "Smartphone_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "Manufacturer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Smartphone" ADD CONSTRAINT "Smartphone_chipsetId_fkey" FOREIGN KEY ("chipsetId") REFERENCES "Chipset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegionalVariant" ADD CONSTRAINT "RegionalVariant_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CpuConfig" ADD CONSTRAINT "CpuConfig_chipsetId_fkey" FOREIGN KEY ("chipsetId") REFERENCES "Chipset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GpuConfig" ADD CONSTRAINT "GpuConfig_chipsetId_fkey" FOREIGN KEY ("chipsetId") REFERENCES "Chipset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DisplaySpec" ADD CONSTRAINT "DisplaySpec_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CameraModule" ADD CONSTRAINT "CameraModule_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CameraModule" ADD CONSTRAINT "CameraModule_sensorId_fkey" FOREIGN KEY ("sensorId") REFERENCES "CameraSensor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatterySpec" ADD CONSTRAINT "BatterySpec_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectivitySpec" ADD CONSTRAINT "ConnectivitySpec_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildSpec" ADD CONSTRAINT "BuildSpec_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SoftwareSupport" ADD CONSTRAINT "SoftwareSupport_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BenchmarkResult" ADD CONSTRAINT "BenchmarkResult_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BenchmarkResult" ADD CONSTRAINT "BenchmarkResult_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailPrice" ADD CONSTRAINT "RetailPrice_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceAttribution" ADD CONSTRAINT "SourceAttribution_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceAttribution" ADD CONSTRAINT "SourceAttribution_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFavorite" ADD CONSTRAINT "UserFavorite_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_smartphoneId_fkey" FOREIGN KEY ("smartphoneId") REFERENCES "Smartphone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

