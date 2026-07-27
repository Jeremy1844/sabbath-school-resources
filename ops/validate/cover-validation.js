export function findMissingResourceCovers(covers, requiredCovers, fileExists) {
    if (!requiredCovers || typeof requiredCovers !== "object") {
        throw new TypeError("requiredCovers must be an object")
    }

    if (typeof fileExists !== "function") {
        throw new TypeError("fileExists must be a function")
    }

    const sourceCovers = covers && typeof covers === "object" ? covers : {}

    return Object.entries(requiredCovers)
        .filter(([kind, filename]) => {
            const configured = typeof sourceCovers[kind] === "string"
                && sourceCovers[kind].trim().length > 0

            return !configured && !fileExists(filename)
        })
        .map(([kind]) => kind)
}
