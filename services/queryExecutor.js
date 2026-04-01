const { buildAggregationQuery, runInfluxQuery, seriesToObjects } = require("./influxService")
const { buildNumericOperatorResult, buildAggregateOperatorResult } = require("./operatorMath")
const { formatIstIso } = require("./timeUtils")
const { escapeIdentifier } = require("./fieldResolution")
const { readCache, writeCache, buildChunkCacheKey } = require("./caching")

function emptyOperatorResult(operators) {
    const result = {}

    operators.forEach((operator) => {
        result[operator] = null
    })

    return result    
}                                             

function withOperatorDefaults(operators, computedValues) {
    return {
        ...emptyOperatorResult(operators),
        ...computedValues
    }
}

function mapIntervalResult(row, operators) {
    return withOperatorDefaults(operators, buildAggregateOperatorResult(row, operators))
}

function buildManualResult(values, operators) {
    const sortedValues = [...values].sort((a, b) => a.time - b.time)
    const numericValues = sortedValues.map((item) => item.value)
    return withOperatorDefaults(operators, buildNumericOperatorResult(numericValues, operators))
}

function buildSelectClause(fieldName, operators) {
    const selectParts = []
    const wantsAvgOrMean = operators.includes("avg") || operators.includes("mean")

    if (operators.includes("min")) {
        selectParts.push(`MIN("${fieldName}") AS "min"`)
    }

    if (operators.includes("max")) {
        selectParts.push(`MAX("${fieldName}") AS "max"`)
    }

    if (wantsAvgOrMean) {
        selectParts.push(`MEAN("${fieldName}") AS "mean"`)
    }

    if (operators.includes("consumption")) {
        selectParts.push(`FIRST("${fieldName}") AS "first"`)
        selectParts.push(`LAST("${fieldName}") AS "last"`)
    }

    return selectParts.join(", ")
}

async function queryIntervalAggregation({ deviceId, fieldName, interval, operators, isLastInterval, epoch }) {
    const escapedField = escapeIdentifier(fieldName)
    const selectClause = buildSelectClause(escapedField, operators)
    const rightComparator = isLastInterval ? "<=" : "<"
    const query = buildAggregationQuery({
        device: deviceId,
        selectClause,
        from: interval.startMs,
        to: interval.endMs,
        toComparator: rightComparator
    })
    const queryResult = await runInfluxQuery(query, epoch)
    const rows = seriesToObjects(queryResult)
    const row = rows[0] || {}

    return {
        intervalStart: formatIstIso(interval.startMs),
        intervalEnd: formatIstIso(interval.endMs),
        values: mapIntervalResult(row, operators)
    }
}

async function queryIntervalAggregationFromStringField({ deviceId, fieldName, interval, operators, isLastInterval, epoch }) {
    const escapedField = escapeIdentifier(fieldName)
    const rightComparator = isLastInterval ? "<=" : "<"
    const query = buildAggregationQuery({
        device: deviceId,
        selectClause: `"${escapedField}"`,
        from: interval.startMs,
        to: interval.endMs,
        toComparator: rightComparator,
        orderBy: "time ASC"
    })
    const queryResult = await runInfluxQuery(query, epoch)
    const rows = seriesToObjects(queryResult)

    const parsedValues = rows
        .map((row) => ({
            time: Number(row.time),
            value: Number.parseFloat(row[fieldName])
        }))
        .filter((item) => Number.isFinite(item.time) && Number.isFinite(item.value))

    return {
        intervalStart: formatIstIso(interval.startMs),
        intervalEnd: formatIstIso(interval.endMs),
        values: buildManualResult(parsedValues, operators)
    }
}

async function resolveIntervalWithChunkCache({
    deviceId,
    sensorName,
    periodicity,
    interval,
    operators,
    resolver,
    fieldName,
    mode
}) {
    const chunkCacheKey = buildChunkCacheKey({
        deviceId,
        sensor: sensorName,
        periodicity,
        intervalStartMs: interval.startMs,
        intervalEndMs: interval.endMs,
        operators
    })

    const cachedChunk = await readCache(chunkCacheKey)
    if (cachedChunk && cachedChunk.fieldName === fieldName && cachedChunk.mode === mode) {
        return {
            interval: {
                intervalStart: cachedChunk.intervalStart,
                intervalEnd: cachedChunk.intervalEnd,
                values: cachedChunk.values
            },
            cacheStatus: "HIT"
        }
    }

    const computedInterval = await resolver()
    await writeCache(chunkCacheKey, {
        intervalStart: computedInterval.intervalStart,
        intervalEnd: computedInterval.intervalEnd,
        values: computedInterval.values,
        fieldName,
        mode
    })

    return {
        interval: computedInterval,
        cacheStatus: "MISS"
    }
}

async function processIntervalsInBatches(intervals, worker, batchSize = 48) {
    const results = []

    for (let index = 0; index < intervals.length; index += batchSize) {
        const batch = intervals.slice(index, index + batchSize)
        const batchResults = await Promise.all(batch.map((interval, batchIndex) => worker(interval, index + batchIndex)))
        results.push(...batchResults)
    }

    return results
}

module.exports = {
    emptyOperatorResult,
    withOperatorDefaults,
    mapIntervalResult,
    buildManualResult,
    buildSelectClause,
    queryIntervalAggregation,
    queryIntervalAggregationFromStringField,
    resolveIntervalWithChunkCache,
    processIntervalsInBatches
}