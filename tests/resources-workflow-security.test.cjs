const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

const workflowDirectory = path.resolve(
    __dirname,
    "..",
    ".github",
    "workflows",
)
const workflows = [
    "deploy-assets.yml",
    "deploy-audio.yml",
    "deploy-pdf.yml",
    "deploy-podcasts.yml",
    "deploy-resources.yml",
    "deploy-video.yml",
    "port-from-v2.yml",
    "sync-stage-into-prod.yml",
]
const reviewedActions = {
    "actions/checkout": "11d5960a326750d5838078e36cf38b85af677262",
    "actions/setup-node": "49933ea5288caeca8642d1e84afbd3f7d6820020",
    "actions/github-script":
        "ed597411d8f924073f98dfc5c65a23a2325f34cd",
}

function externalActionReferences(source) {
    return [...source.matchAll(
        /uses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)@([^\s#]+)/g,
    )]
}

function checkoutBlocks(source) {
    const lines = source.split(/\r?\n/)
    const blocks = []

    for (let index = 0; index < lines.length; index += 1) {
        if (!/uses:\s*actions\/checkout@/.test(lines[index])) {
            continue
        }

        let end = index + 1
        while (end < lines.length && !/^\s{6}-\s/.test(lines[end])) {
            end += 1
        }
        blocks.push(lines.slice(index, end).join("\n"))
    }

    return blocks
}

for (const workflow of workflows) {
    test(`${workflow} enforces the resources workflow security policy`, () => {
        const source = fs.readFileSync(
            path.join(workflowDirectory, workflow),
            "utf8",
        )
        const header = source.slice(0, source.indexOf("\njobs:"))
        const references = externalActionReferences(source)

        assert.ok(references.length > 0, "workflow has no reviewed action")
        for (const [, action, ref] of references) {
            assert.equal(
                ref,
                reviewedActions[action],
                `${action} must use its reviewed full commit SHA`,
            )
            assert.match(ref, /^[0-9a-f]{40}$/)
        }

        assert.match(header, /\npermissions:\s*\n(?:[ \t]+.*\n)*?[ \t]+contents:\s*read/)
        assert.doesNotMatch(header, /permissions:\s*(?:write-all|read-all)/)
        assert.doesNotMatch(header, /\n[ \t]+contents:\s*write/)
        assert.match(header, /\nconcurrency:\s*\n/)
        assert.match(source, /^\s{4}environment:\s*resources-/m)

        for (const checkout of checkoutBlocks(source)) {
            assert.match(checkout, /persist-credentials:\s*false/)
        }
    })
}
