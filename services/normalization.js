function normalizeStringArray(values) {
    if (!Array.isArray(values)) {
        return []
    }

    return values
        .map((value) => String(value).trim())
        .filter((value) => value.length > 0)
        .sort((left, right) => left.localeCompare(right))
}

function normalizeSensorInput(sensor) {
    if (Array.isArray(sensor)) {
        return normalizeStringArray(sensor)
    }

    return String(sensor || "").trim()
}

function normalizeOperatorsInput(operators) {
    return normalizeStringArray(operators)
}

function normalizeSensorKey(value) {
    return String(value || "").trim().toUpperCase()
}

function toParamMap(paramList) {
    const map = new Map()
    if (!Array.isArray(paramList)) {
        return map
    }

    paramList.forEach((item) => {
        const name = item && item.paramName ? String(item.paramName).trim().toLowerCase() : ""
        if (!name) {
            return
        }

        map.set(name, item.paramValue)
    })

    return map
}

function toNumericParam(paramMap, key, fallbackValue) {
    const value = Number.parseFloat(paramMap.get(key))
    return Number.isFinite(value) ? value : fallbackValue
}

function toOptionalNumericParam(paramMap, key) {
    const value = Number.parseFloat(paramMap.get(key))
    return Number.isFinite(value) ? value : null
}

function buildResolvedFieldsSignature(resolvedFields) {
    return Object.entries(resolvedFields)
        .sort(([sensorA], [sensorB]) => sensorA.localeCompare(sensorB))
        .map(([sensor, details]) => `${sensor}:${details.fieldName}:${details.mode}`)
        .join("|")
}

function normalizeCacheStatsForFullHit(payload) {
    const sensors = Array.isArray(payload.sensors)
        ? payload.sensors
        : (payload.sensor ? [payload.sensor] : [])

    const existingBySensor = payload.cacheStats && payload.cacheStats.bySensor
        ? payload.cacheStats.bySensor
        : {}

    const bySensor = {}
    let total = 0

    sensors.forEach((sensorName) => {
        const sensorStats = existingBySensor[sensorName] || {}
        const sensorTotal = Number(sensorStats.total)
        const resolvedTotal = Number.isFinite(sensorTotal)
            ? sensorTotal
            : Number(payload.intervalCount) || 0

        bySensor[sensorName] = {
            hits: resolvedTotal,
            misses: 0,
            total: resolvedTotal
        }
        total += resolvedTotal
    })

    if (total === 0) {
        const fallbackTotal = Number(payload.cacheStats && payload.cacheStats.total)
        total = Number.isFinite(fallbackTotal) ? fallbackTotal : 0
    }

    return {
        hits: total,
        misses: 0,
        total,
        bySensor
    }
}

module.exports = {
    normalizeStringArray,
    normalizeSensorInput,
    normalizeOperatorsInput,
    normalizeSensorKey,
    toParamMap,
    toNumericParam,
    toOptionalNumericParam,
    buildResolvedFieldsSignature,
    normalizeCacheStatsForFullHit
}
