const { buildAggregationQuery, fetchFieldKeys, fetchSensors, runInfluxQuery, seriesToObjects } = require("./influxService")
const { createError } = require("./validators")

function escapeIdentifier(value) {
    return String(value).replace(/"/g, "\\\"")
}

async function hasAnyDataForField({ deviceId, fieldName, startTimeMs, endTimeMs }) {
    const escapedField = escapeIdentifier(fieldName)
    const query = buildAggregationQuery({
        device: deviceId,
        selectClause: `"${escapedField}"`,
        from: startTimeMs,
        to: endTimeMs,
        orderBy: "time DESC",
        limit: 1
    })

    const queryResult = await runInfluxQuery(query, "ms")
    const rows = seriesToObjects(queryResult)
    return rows.length > 0
}

async function resolveAggregationFieldNameFromKeys(sensor, fieldKeys, availableSensors, deviceId, startTimeMs, endTimeMs) {
    const lowerToActual = new Map(fieldKeys.map((fieldKey) => [String(fieldKey).toLowerCase(), fieldKey]))

    const numericField = lowerToActual.get(String(sensor).toLowerCase())
    if (numericField) {
        const hasRangeData = await hasAnyDataForField({
            deviceId,
            fieldName: numericField,
            startTimeMs,
            endTimeMs
        })

        if (hasRangeData) {
            return { fieldName: numericField, mode: "numeric" }
        }

        const hasAnyHistoricalData = await hasAnyDataForField({
            deviceId,
            fieldName: numericField
        })

        if (hasAnyHistoricalData) {
            return { fieldName: numericField, mode: "numeric" }
        }
    }

    const stringCandidate = lowerToActual.get(`${sensor}_value_string`.toLowerCase())
    if (stringCandidate) {
        const hasRangeStringData = await hasAnyDataForField({
            deviceId,
            fieldName: stringCandidate,
            startTimeMs,
            endTimeMs
        })

        if (hasRangeStringData) {
            return { fieldName: stringCandidate, mode: "string" }
        }

        const hasAnyHistoricalStringData = await hasAnyDataForField({
            deviceId,
            fieldName: stringCandidate
        })

        if (hasAnyHistoricalStringData) {
            return { fieldName: stringCandidate, mode: "string" }
        }
    }

    throw createError(
        `Invalid sensor '${sensor}'. Available sensors: ${availableSensors.join(", ")}`,
        400
    )
}

module.exports = {
    escapeIdentifier,
    hasAnyDataForField,
    resolveAggregationFieldNameFromKeys
}
