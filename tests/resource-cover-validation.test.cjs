const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const { pathToFileURL } = require("node:url")

const repositoryRoot = path.resolve(__dirname, "..")
const coverValidationPath = path.join(
    repositoryRoot,
    "ops",
    "validate",
    "cover-validation.js",
)
const validatorPath = path.join(
    repositoryRoot,
    "ops",
    "validate",
    "validate-resources.js",
)
const requiredCovers = {
    portrait: "cover.png",
    landscape: "cover-landscape.png",
    square: "cover-square.png",
}

async function findMissingResourceCovers(covers, existingFiles = []) {
    const module = await import(pathToFileURL(coverValidationPath).href)
    const existing = new Set(existingFiles)

    return module.findMissingResourceCovers(
        covers,
        requiredCovers,
        filename => existing.has(filename),
    )
}

test("configured cover metadata satisfies every required cover", async () => {
    const missing = await findMissingResourceCovers({
        portrait: "https://cdn.example/portrait.png",
        landscape: "https://cdn.example/landscape.png",
        square: "https://cdn.example/square.png",
    })

    assert.deepEqual(missing, [])
})

test("local cover files satisfy absent metadata", async () => {
    const missing = await findMissingResourceCovers(
        undefined,
        Object.values(requiredCovers),
    )

    assert.deepEqual(missing, [])
})

test("only genuinely absent covers are reported", async () => {
    const missing = await findMissingResourceCovers(
        {
            portrait: "https://cdn.example/portrait.png",
            landscape: "   ",
        },
        [requiredCovers.landscape],
    )

    assert.deepEqual(missing, ["square"])
})

test("missing cover metadata and files reports all required variants", async () => {
    const missing = await findMissingResourceCovers(undefined)

    assert.deepEqual(missing, ["portrait", "landscape", "square"])
})

test("resource validation checks raw YAML before normalized deployment data", () => {
    const source = fs.readFileSync(validatorPath, "utf8")
    const yamlReadPosition = source.indexOf("yaml.load")
    const normalizationPosition = source.indexOf("getResourceInfo(")

    assert.ok(yamlReadPosition >= 0, "validator must read the source YAML")
    assert.ok(
        yamlReadPosition < normalizationPosition,
        "source YAML must be read before deployment normalization",
    )
    assert.match(source, /findMissingResourceCovers\s*\(/)
    assert.doesNotMatch(source, /!resourceInfo\s*&&/)
})
