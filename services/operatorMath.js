function toRoundedNumber(value) {
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) {
        return null
    }

    return Number(numericValue.toFixed(6))
}

function calculateAverage(values) {
    if (values.length === 0) {
        return null
    }

    const sum = values.reduce((accumulator, current) => accumulator + current, 0)
    return toRoundedNumber(sum / values.length)
}

function calculateMin(values) {
    if (values.length === 0) {
        return null
    }

    return toRoundedNumber(Math.min(...values))
}

function calculateMax(values) {
    if (values.length === 0) {
        return null
    }

    return toRoundedNumber(Math.max(...values))
}

function calculateConsumption(values) {
    if (values.length === 0) {
        return null
    }

    return toRoundedNumber(values[values.length - 1] - values[0])
}

function buildOperatorResult(operators, resolverMap) {
    const result = {}

    operators.forEach((operator) => {
        if (operator === "avg" || operator === "mean") {
            if (typeof resolverMap.avg === "function") {
                result[operator] = resolverMap.avg()
            }
            return
        }

        const resolver = resolverMap[operator]
        if (typeof resolver === "function") {
            result[operator] = resolver()
        }
    })

    return result
}

function buildNumericOperatorResult(values, operators) {
    return buildOperatorResult(operators, {
        count: () => values.length,
        avg: () => calculateAverage(values),
        min: () => calculateMin(values),
        max: () => calculateMax(values),
        consumption: () => calculateConsumption(values)
    })
}

function buildAggregateOperatorResult(row, operators) {
    return buildOperatorResult(operators, {
        avg: () => toRoundedNumber(row.mean),
        min: () => toRoundedNumber(row.min),
        max: () => toRoundedNumber(row.max),
        consumption: () => {
            const first = toRoundedNumber(row.first)
            const last = toRoundedNumber(row.last)
            return first === null || last === null ? null : toRoundedNumber(last - first)
        }
    })
}

module.exports = {
    toRoundedNumber,
    buildNumericOperatorResult,
    buildAggregateOperatorResult
}