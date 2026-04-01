const { parseCsvValues } = require("../utils/csv")
const { fetchFieldKeys, fetchSensors } = require("./influxService")
const { getDeviceProfile } = require("./deviceProfileService")

const { validateAggregationParams, createError } = require("./validators")
const { buildIntervals } = require("./timeUtils")
const { buildResolvedFieldsSignature, normalizeCacheStatsForFullHit } = require("./normalization")
const { resolveAggregationFieldNameFromKeys } = require("./fieldResolution")
const { transformAggregationOutputByProfile } = require("./transformations")
const { buildCacheKey, readCache, writeCache } = require("./caching")
const {
    queryIntervalAggregation,
    queryIntervalAggregationFromStringField,
    resolveIntervalWithChunkCache,
    processIntervalsInBatches
} = require("./queryExecutor")


async function getDynamicAggregation(params) {
    const validatedParams = await validateAggregationParams(params)
    const deviceId = validatedParams.deviceId
    const sensorList = parseCsvValues(validatedParams.sensor, { unique: true })
    const periodicity = validatedParams.periodicity
    const operators = parseCsvValues(validatedParams.operators, { lowercase: true, unique: true })
    const startTimeMs = Date.parse(validatedParams.startTime)
    const endTimeMs = Date.parse(validatedParams.endTime)
    const deviceProfile = getDeviceProfile(deviceId)

    const availableSensors = await fetchSensors()
    for (const sensor of sensorList) {
        if (!availableSensors.includes(sensor)) {
            throw createError(`Invalid sensor '${sensor}'`, 400)
        }
    }

    const fieldKeys = await fetchFieldKeys()
    const resolvedFields = {}
    for (const sensor of sensorList) {
        resolvedFields[sensor] = await resolveAggregationFieldNameFromKeys(
            sensor,
            fieldKeys,
            availableSensors,
            deviceId,
            startTimeMs,
            endTimeMs
        )
    }
    const resolvedFieldsSignature = buildResolvedFieldsSignature(resolvedFields)

    const cacheKey = buildCacheKey({
        deviceId,
        sensor: sensorList,
        periodicity,
        startTime: validatedParams.startTime,
        endTime: validatedParams.endTime,
        operators,
        resolvedFieldsSignature
    })

    const cachedPayload = await readCache(cacheKey)
    const cachedResolvedSignature = cachedPayload
        ? cachedPayload.resolvedFieldsSignature || buildResolvedFieldsSignature(cachedPayload.resolvedFields || {})
        : null

    if (cachedPayload && cachedResolvedSignature === resolvedFieldsSignature) {
        return {
            ...cachedPayload,
            dataBySensor: transformAggregationOutputByProfile(cachedPayload.dataBySensor || {}, deviceProfile),
            cache: "HIT",
            cacheStats: normalizeCacheStatsForFullHit(cachedPayload)
        }
    }

    const intervals = buildIntervals(startTimeMs, endTimeMs, periodicity)

    const intervalResolverByMode = {
        numeric: ({ deviceId: targetDeviceId, fieldName: targetFieldName, interval, operators, isLastInterval }) => queryIntervalAggregation({
            deviceId: targetDeviceId,
            fieldName: targetFieldName,
            interval,
            operators,
            isLastInterval,
            epoch: "ms"
        }),
        string: ({ deviceId: targetDeviceId, fieldName: targetFieldName, interval, operators, isLastInterval }) => queryIntervalAggregationFromStringField({
            deviceId: targetDeviceId,
            fieldName: targetFieldName,
            interval,
            operators,
            isLastInterval,
            epoch: "ms"
        })
    }

    const sensorResults = await Promise.all(sensorList.map(async (sensorName) => {
        const { fieldName, mode } = resolvedFields[sensorName]
        const resolveIntervalByMode = intervalResolverByMode[mode] || intervalResolverByMode.numeric
        let hitCount = 0
        let missCount = 0

        const data = await processIntervalsInBatches(intervals, async (interval, index) => {
            const chunkResult = await resolveIntervalWithChunkCache({
                deviceId,
                sensorName,
                periodicity,
                interval,
                operators,
                fieldName,
                mode,
                resolver: () => resolveIntervalByMode({
                    deviceId,
                    fieldName,
                    interval,
                    operators,
                    isLastInterval: index === intervals.length - 1
                })
            })

            if (chunkResult.cacheStatus === "HIT") {
                hitCount += 1
            } else {
                missCount += 1
            }

            return chunkResult.interval
        })

        return [sensorName, {
            data,
            cacheStats: {
                hits: hitCount,
                misses: missCount,
                total: intervals.length
            }
        }]
    }))

    const sensorResultMap = Object.fromEntries(sensorResults)
    const rawDataBySensor = Object.fromEntries(Object.entries(sensorResultMap).map(([sensorName, result]) => [sensorName, result.data]))
    const dataBySensor = transformAggregationOutputByProfile(rawDataBySensor, deviceProfile)
    const cacheStatsBySensor = Object.fromEntries(Object.entries(sensorResultMap).map(([sensorName, result]) => [sensorName, result.cacheStats]))
    const totalHits = Object.values(cacheStatsBySensor).reduce((accumulator, current) => accumulator + current.hits, 0)
    const totalMisses = Object.values(cacheStatsBySensor).reduce((accumulator, current) => accumulator + current.misses, 0)

    let cacheState = "MISS"
    if (totalHits > 0 && totalMisses > 0) {
        cacheState = "PARTIAL_HIT"
    } else if (totalHits > 0 && totalMisses === 0) {
        cacheState = "HIT"
    }

    const payload = {
        deviceId,
        sensors: sensorList,
        periodicity,
        operators,
        startTime: validatedParams.startTime,
        endTime: validatedParams.endTime,
        resolvedFields,
        resolvedFieldsSignature,
        intervalCount: intervals.length,
        dataBySensor,
        cache: cacheState,
        cacheStats: {
            hits: totalHits,
            misses: totalMisses,
            total: totalHits + totalMisses,
            bySensor: cacheStatsBySensor
        }
    }

    if (sensorList.length === 1) {
        const singleSensor = sensorList[0]
        payload.sensor = singleSensor
        payload.resolvedFieldName = resolvedFields[singleSensor].fieldName
        payload.data = dataBySensor[singleSensor]
    }

    await writeCache(cacheKey, payload)
    return payload
}

module.exports = {
    getDynamicAggregation
}