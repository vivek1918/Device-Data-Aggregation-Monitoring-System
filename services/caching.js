const { createHash } = require("crypto")
const { redisClient } = require("../redisClient")
const { normalizeSensorInput, normalizeOperatorsInput } = require("./normalization")

function buildHashedPayloadKey(prefix, version, deviceId, payload) {
    const normalizedDeviceId = String(deviceId || "").trim()
    const hashInput = JSON.stringify(payload)
    const hash = createHash("sha256").update(hashInput).digest("hex")
    return `${prefix}:${version}:${normalizedDeviceId}:${hash}`
}

function buildCacheKey({ deviceId, sensor, periodicity, startTime, endTime, operators, resolvedFieldsSignature }) {
    const payload = {
        sensor: normalizeSensorInput(sensor),
        periodicity: String(periodicity || "").trim().toLowerCase(),
        startTime: String(startTime || "").trim(),
        endTime: String(endTime || "").trim(),
        operators: normalizeOperatorsInput(operators),
        resolvedFieldsSignature: String(resolvedFieldsSignature || "")
    }

    return buildHashedPayloadKey("aggregation", "v5", deviceId, payload)
}

function buildChunkCacheKey({ deviceId, sensor, periodicity, intervalStartMs, intervalEndMs, operators }) {
    const payload = {
        sensor: normalizeSensorInput(sensor),
        periodicity: String(periodicity || "").trim().toLowerCase(),
        intervalStartMs: Number(intervalStartMs),
        intervalEndMs: Number(intervalEndMs),
        operators: normalizeOperatorsInput(operators)
    }

    return buildHashedPayloadKey("aggregation:chunk", "v2", deviceId, payload)
}

async function readCache(cacheKey) {
    if (!redisClient.isOpen) {
        return null
    }

    const cachedValue = await redisClient.get(cacheKey)
    if (!cachedValue) {
        return null
    }

    return JSON.parse(cachedValue)
}

async function writeCache(cacheKey, payload) {
    if (!redisClient.isOpen) {
        return
    }

    await redisClient.set(cacheKey, JSON.stringify(payload))
}

module.exports = {
    buildHashedPayloadKey,
    buildCacheKey,
    buildChunkCacheKey,
    readCache,
    writeCache
}
