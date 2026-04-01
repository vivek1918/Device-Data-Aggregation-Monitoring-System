const { normalizeSensorKey, toParamMap, toNumericParam, toOptionalNumericParam } = require("./normalization")

function buildTransformConfigMap(profile) {
    const configMap = new Map()
    const paramSource = profile && profile.params && typeof profile.params === "object"
        ? profile.params
        : {}

    Object.entries(paramSource).forEach(([sensorKey, rawParamList]) => {
        const paramMap = toParamMap(rawParamList)
        const normalizedKey = normalizeSensorKey(sensorKey)
        configMap.set(normalizedKey, {
            m: toNumericParam(paramMap, "m", 1),
            c: toNumericParam(paramMap, "c", 0),
            min: toOptionalNumericParam(paramMap, "min"),
            max: toOptionalNumericParam(paramMap, "max")
        })
    })

    return configMap
}

function buildUnitMap(profile) {
    const unitMap = new Map()
    const unitSource = profile && profile.unitSelected && typeof profile.unitSelected === "object"
        ? profile.unitSelected
        : {}

    Object.entries(unitSource).forEach(([sensorKey, unit]) => {
        unitMap.set(normalizeSensorKey(sensorKey), String(unit || "").trim())
    })

    return unitMap
}

function buildSensorNameMap(profile) {
    const nameMap = new Map()
    const sensors = profile && Array.isArray(profile.sensors) ? profile.sensors : []

    sensors.forEach((sensor) => {
        const sensorId = normalizeSensorKey(sensor && sensor.sensorId)
        if (!sensorId) {
            return
        }

        const sensorName = String((sensor && sensor.sensorName) || "").trim()
        nameMap.set(sensorId, sensorName || String(sensor.sensorId || "").trim())
    })

    return nameMap
}

function applySensorTransform(value, transformConfig, options = {}) {
    const { clamp = true } = options
    if (!Number.isFinite(value)) {
        return value
    }

    const config = transformConfig || { m: 1, c: 0, min: null, max: null }
    let transformed = (config.m * value) + config.c

    if (clamp && Number.isFinite(config.min) && transformed < config.min) {
        transformed = config.min
    }

    if (clamp && Number.isFinite(config.max) && transformed > config.max) {
        transformed = config.max
    }

    return transformed
}

function withUnitIfAvailable(value, unit) {
    if (!Number.isFinite(value) || !unit) {
        return value
    }

    return `${value} ${unit}`
}

function transformIntervalValues(rawValues, transformConfig, unit) {
    const transformedValues = {}

    Object.entries(rawValues || {}).forEach(([operatorName, rawValue]) => {
        const shouldClamp = operatorName !== "consumption"
        const transformed = applySensorTransform(rawValue, transformConfig, { clamp: shouldClamp })
        transformedValues[operatorName] = withUnitIfAvailable(transformed, unit)
    })

    return transformedValues
}

function transformAggregationOutputByProfile(dataBySensor, profile) {
    const transformConfigMap = buildTransformConfigMap(profile)
    const unitMap = buildUnitMap(profile)
    const sensorNameMap = buildSensorNameMap(profile)
    const responseData = {}

    Object.entries(dataBySensor || {}).forEach(([sensorId, intervals]) => {
        const normalizedKey = normalizeSensorKey(sensorId)
        const transformConfig = transformConfigMap.get(normalizedKey)
        const unit = unitMap.get(normalizedKey)
        const sensorName = sensorNameMap.get(normalizedKey) || String(sensorId).trim()

        const transformedIntervals = Array.isArray(intervals)
            ? intervals.map((interval) => ({
                intervalStart: interval.intervalStart,
                intervalEnd: interval.intervalEnd,
                values: transformIntervalValues(interval.values, transformConfig, unit)
            }))
            : []

        responseData[sensorName] = transformedIntervals
    })

    return responseData
}

module.exports = {
    buildTransformConfigMap,
    buildUnitMap,
    buildSensorNameMap,
    applySensorTransform,
    withUnitIfAvailable,
    transformIntervalValues,
    transformAggregationOutputByProfile
}
