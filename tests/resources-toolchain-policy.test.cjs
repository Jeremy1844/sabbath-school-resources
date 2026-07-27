const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

const repositoryRoot = path.resolve(__dirname, "..")
const workflowDirectory = path.join(
    repositoryRoot,
    ".github",
    "workflows",
)
const nodeVersion = "24.18.0"
const workflows = [
    "deploy-assets.yml",
    "deploy-audio.yml",
    "deploy-pdf.yml",
    "deploy-podcasts.yml",
    "deploy-resources.yml",
    "deploy-video.yml",
]

for (const workflow of workflows) {
    test(`${workflow} uses the frozen resources toolchain`, () => {
        const source = fs.readFileSync(
            path.join(workflowDirectory, workflow),
            "utf8",
        )

        assert.match(
            source,
            /uses: actions\/setup-node@(?:v4|[0-9a-f]{40}\s+# v4\.)/,
        )
        assert.match(
            source,
            new RegExp(`node-version:\\s*['"]${nodeVersion}['"]`),
        )
        assert.match(source, /run: corepack enable/)
        assert.match(
            source,
            /run: yarn install --frozen-lockfile --non-interactive/,
        )
        assert.doesNotMatch(source, /npm install --global yarn/)
        assert.doesNotMatch(source, /run: yarn install\s*(?:\r?\n|$)/)
    })
}

test("package metadata pins Yarn and the supported Node release line", () => {
    const packageJson = JSON.parse(
        fs.readFileSync(path.join(repositoryRoot, "package.json"), "utf8"),
    )

    assert.equal(packageJson.packageManager, "yarn@1.22.22")
    assert.equal(packageJson.engines?.node, ">=24.18.0 <25")
})
