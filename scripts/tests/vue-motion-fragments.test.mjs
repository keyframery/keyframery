import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"

for (const [slug, part] of [["segmented-control", "SegmentedControlItem"], ["checkbox", "Checkbox"], ["radio", "Radio"]]) {
  test(`Vue Motion binds ${part} to its own button alongside the SDK form input`, () => {
    const code = fs.readFileSync(new URL(`../../frameworks/vue-motion/${slug}/${part}.vue`, import.meta.url), "utf8")
    assert.doesNotMatch(code, new RegExp(`<${part}Part [^>]*v-move=`))
    assert.match(code, /<template v-if="!\$slots\.render" #render="\{ props: buttonProps, children \}">/)
    assert.match(code, /<button v-bind="buttonProps" v-move="moves">\s*<component :is="children" \/>\s*<\/button>/)
    assert.match(code, /<slot :name="name" v-bind="s \?\? \{\}" \/>/)
  })
}
