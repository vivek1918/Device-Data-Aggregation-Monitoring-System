function parseCsvValues(input, { lowercase = false, unique = false } = {}) {
    const rawValues = Array.isArray(input) ? input : [input]

    const parsed = rawValues
        .flatMap((item) => String(item || "").split(","))
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => (lowercase ? item.toLowerCase() : item))

    if (!unique) {
        return parsed
    }

    return [...new Set(parsed)]
}

function toCsvString(values) {
    return values.join(",")
}

module.exports = {
    parseCsvValues,
    toCsvString
}