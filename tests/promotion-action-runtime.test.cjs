const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

const workflowPath = path.resolve(
    __dirname,
    "..",
    ".github",
    "workflows",
    "sync-stage-into-prod.yml",
)
const githubScriptSha =
    "ed597411d8f924073f98dfc5c65a23a2325f34cd"

test("production promotion uses a reviewed Node 24 action for the immutable merge", () => {
    const source = fs.readFileSync(workflowPath, "utf8")
    const verificationPosition = source.indexOf(
        "name: Verify immutable stage revision",
    )
    const mergePosition = source.indexOf(
        "name: Merge verified stage revision",
    )
    const mergeBlock = source.slice(mergePosition)

    assert.ok(verificationPosition >= 0, "verification step is missing")
    assert.ok(mergePosition >= 0, "merge step is missing")
    assert.ok(
        verificationPosition < mergePosition,
        "verification must complete before the merge step",
    )
    assert.doesNotMatch(source, /devmasx\/merge-branch/)
    assert.match(
        mergeBlock,
        new RegExp(`uses:\\s*actions/github-script@${githubScriptSha}`),
    )
    assert.match(
        mergeBlock,
        /github-token:\s*\${{\s*secrets\.PERSONAL_GH_TOKEN\s*}}/,
    )
    assert.match(mergeBlock, /await github\.rest\.repos\.merge\s*\(/)
    assert.match(mergeBlock, /base:\s*["']prod["']/)
    assert.match(mergeBlock, /head:\s*context\.sha/)
    assert.doesNotMatch(mergeBlock, /head:\s*["']stage["']/)
    assert.equal(
        (source.match(/PERSONAL_GH_TOKEN/g) || []).length,
        1,
        "the production PAT must be exposed only to the merge step",
    )
})
