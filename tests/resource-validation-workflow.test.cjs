const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

const workflowPath = path.resolve(
    __dirname,
    "..",
    ".github",
    "workflows",
    "deploy-resources.yml",
)

test("deployment validates the complete corpus before using deploy credentials", () => {
    const source = fs.readFileSync(workflowPath, "utf8")
    const installPosition = source.indexOf("name: Installing dependencies")
    const validationPosition = source.indexOf("name: Validate resources")
    const credentialsPosition = source.indexOf("gpg --quiet")
    const generationPosition = source.indexOf(
        "node ops/deploy/deploy-documents.js",
    )

    assert.ok(installPosition >= 0, "dependency installation step is missing")
    assert.ok(validationPosition >= 0, "resource validation step is missing")
    assert.ok(credentialsPosition >= 0, "credential boundary is missing")
    assert.ok(generationPosition >= 0, "artifact generation step is missing")
    assert.ok(
        installPosition < validationPosition,
        "validation must run after the locked dependencies are installed",
    )
    assert.ok(
        validationPosition < credentialsPosition,
        "validation must run before deployment credentials are decrypted",
    )
    assert.ok(
        validationPosition < generationPosition,
        "validation must run before deployment artifacts are generated",
    )

    const validationStep = source.slice(
        source.lastIndexOf("- run:", validationPosition),
        source.indexOf("- run:", validationPosition + 1),
    )

    assert.match(
        validationStep,
        /node ops\/validate\/validate-resources\.js/,
    )
    assert.match(validationStep, /--lang=['"]\*\*['"]/)
    assert.match(validationStep, /--types=['"]\*\*['"]/)
    assert.match(validationStep, /--resource=['"]\*\*['"]/)
    assert.doesNotMatch(validationStep, /continue-on-error/)
    assert.doesNotMatch(
        validationStep,
        /(?:AWS_|CREDS_|secrets\.|deploy-creds)/,
    )
})
