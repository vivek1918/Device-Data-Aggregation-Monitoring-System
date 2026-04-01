const IST_OFFSET_MINUTES = 330
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000
const MAX_INTERVALS = 10000
const IST_DATE_TIME_REGEX = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/

function createRangeError(message, statusCode = 400) {
    const error = new Error(message)
    error.statusCode = statusCode
    return error
}

function parseIstDateTimeToEpochMs(value) {
    const normalizedValue = String(value).trim()
    const match = normalizedValue.match(IST_DATE_TIME_REGEX)

    if (!match) {
        return null
    }

    const year = Number.parseInt(match[1], 10)
    const month = Number.parseInt(match[2], 10)
    const day = Number.parseInt(match[3], 10)
    const hour = Number.parseInt(match[4], 10)
    const minute = Number.parseInt(match[5], 10)
    const second = Number.parseInt(match[6] || "0", 10)

    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
        return null
    }

    const utcMillis = Date.UTC(year, month - 1, day, hour, minute, second) - (IST_OFFSET_MINUTES * 60 * 1000)
    const validationDate = new Date(utcMillis + (IST_OFFSET_MINUTES * 60 * 1000))

    if (
        validationDate.getUTCFullYear() !== year
        || validationDate.getUTCMonth() !== month - 1
        || validationDate.getUTCDate() !== day
        || validationDate.getUTCHours() !== hour
        || validationDate.getUTCMinutes() !== minute
        || validationDate.getUTCSeconds() !== second
    ) {
        return null
    }

    return utcMillis
}

function parseQueryTimeValue(value) {
    if (value === undefined || value === null || value === "") {
        return null
    }

    const numericValue = Number(value)
    if (Number.isFinite(numericValue)) {
        return Math.trunc(numericValue)
    }

    return parseIstDateTimeToEpochMs(value)
}

function toInfluxTimeLiteral(value) {
    if (value === undefined || value === null || value === "") {
        return null
    }

    return isNaN(value) ? `'${value}'` : `${value}ms`
}

function parseTimeRange(query) {
    const fromRaw = query.from ?? query.startTime ?? query.StartTime ?? query.start ?? query.Start
    const toRaw = query.to ?? query.endTime ?? query.EndTime ?? query.EndTIme ?? query.end ?? query.End

    return {
        from: parseQueryTimeValue(fromRaw),
        to: parseQueryTimeValue(toRaw)
    }
}

function getNextIstBoundary(epochMs, periodicity) {
    const istDate = new Date(epochMs + IST_OFFSET_MS)

    if (periodicity === "hourly") {
        istDate.setUTCMinutes(0, 0, 0)
        istDate.setUTCHours(istDate.getUTCHours() + 1)
        return istDate.getTime() - IST_OFFSET_MS
    }

    istDate.setUTCHours(0, 0, 0, 0)
    istDate.setUTCDate(istDate.getUTCDate() + 1)
    return istDate.getTime() - IST_OFFSET_MS
}

function formatIstIso(epochMs) {
    const istDate = new Date(epochMs + IST_OFFSET_MS)
    const year = istDate.getUTCFullYear()
    const month = String(istDate.getUTCMonth() + 1).padStart(2, "0")
    const day = String(istDate.getUTCDate()).padStart(2, "0")
    const hour = String(istDate.getUTCHours()).padStart(2, "0")
    const minute = String(istDate.getUTCMinutes()).padStart(2, "0")
    const second = String(istDate.getUTCSeconds()).padStart(2, "0")
    const millisecond = String(istDate.getUTCMilliseconds()).padStart(3, "0")

    return `${year}-${month}-${day}T${hour}:${minute}:${second}.${millisecond}+05:30`
}

function buildIntervals(startMs, endMs, periodicity) {
    const intervals = []
    let cursor = startMs

    while (cursor < endMs) {
        const nextBoundary = getNextIstBoundary(cursor, periodicity)
        const intervalEnd = Math.min(nextBoundary, endMs)

        intervals.push({
            startMs: cursor,
            endMs: intervalEnd
        })

        cursor = intervalEnd

        if (intervals.length > MAX_INTERVALS) {
            throw createRangeError(`Time range is too large for ${periodicity} aggregation (>${MAX_INTERVALS} intervals)`, 413)
        }
    }

    return intervals
}

module.exports = {
    IST_OFFSET_MS,
    MAX_INTERVALS,
    parseQueryTimeValue,
    toInfluxTimeLiteral,
    parseTimeRange,
    getNextIstBoundary,
    formatIstIso,
    buildIntervals
}