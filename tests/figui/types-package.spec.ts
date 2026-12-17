import { access, readdir, readFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { expect, test } from "@playwright/test";
import { componentContracts } from "../../playground/src/testing/componentManifest";

const readWorkspaceFile = (path: string) =>
  readFile(new URL(`../../${path}`, import.meta.url), "utf8");

const sourceRoots = ["src/core"];

async function sourceFiles(roots = sourceRoots) {
  const files: string[] = [];
  const visit = async (path: string) => {
    const entries = await readdir(new URL(`../../${path}/`, import.meta.url), {
      withFileTypes: true,
    });
    for (const entry of entries) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) await visit(child);
      else if (entry.name.endsWith(".js")) files.push(child);
    }
  };
  for (const root of roots) await visit(root);
  return files.sort();
}

const customizedBuiltIns = new Set([
  "fig-dialog",
  "fig-popup",
  "fig-toast",
]);

const sharedStyleOwners = new Map([
  ["fig-chit", "src/core/components/fig-swatch.css"],
  ["fig-image", "src/core/components/fig-media.css"],
  ["fig-menu-separator", "src/core/components/fig-separator.css"],
  ["fig-segment", "src/core/components/fig-segmented-control.css"],
  ["fig-split-input", "src/core/components/fig-combo-input.css"],
  ["fig-toast", null],
  ["fig-video", "src/core/components/fig-media.css"],
]);

const registrationPattern =
  /(?:figDefineElement|figDefineCustomizedBuiltIn|figDefineCustomElement|figEditorDefineElement|figLabDefineElement|defineElement|customElements\.define)\(\s*"([^"]+)"/g;

test("declarations cover every registered autonomous custom element", async () => {
  const autonomousSources = await sourceFiles();
  const [sources, declarations] = await Promise.all([
    Promise.all(autonomousSources.map(readWorkspaceFile)),
    readWorkspaceFile("types/index.d.ts"),
  ]);
  const registered = new Set<string>();
  for (const source of sources) {
    for (const match of source.matchAll(registrationPattern)) {
      if (!customizedBuiltIns.has(match[1])) registered.add(match[1]);
    }
  }

  const declared = new Set(
    Array.from(
      declarations.matchAll(/^\s*"([^"]+)":\s+Fig\w+/gm),
      (match) => match[1],
    ),
  );
  expect([...registered].sort()).toEqual([...declared].sort());
  expect(declared.has("fig-toast")).toBe(false);
  expect(declared.has("fig-stack")).toBe(true);
  expect(declared.has("fig-audio-waveform")).toBe(true);
  expect(declared.has("fig-input-slider-wheel")).toBe(false);
});

test("every registered tag has component or shared-owner styles", async () => {
  for (const file of await sourceFiles()) {
    const source = await readWorkspaceFile(file);
    for (const match of source.matchAll(registrationPattern)) {
      const tag = match[1];
      expect(basename(file), `${tag} registration owner`).toBe(`${tag}.js`);
      expect(dirname(file).endsWith("/components"), `${tag} source directory`).toBe(
        true,
      );
      if (tag === "fig-toast") continue;
      await access(
        new URL(
          `../../${sharedStyleOwners.get(tag) ?? `${dirname(file)}/${tag}.css`}`,
          import.meta.url,
        ),
      );
    }
  }
});

test("component directories contain only paired per-tag modules", async () => {
  for (const domain of ["core"]) {
    const entries = await readdir(
      new URL(`../../src/${domain}/components/`, import.meta.url),
      { withFileTypes: true },
    );
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    for (const file of files) {
      expect(file, `${domain} component filename`).toMatch(
        /^fig-[a-z0-9-]+\.(?:css|js)$/,
      );
    }
    const scripts = files
      .filter((file) => file.endsWith(".js"))
      .map((file) => file.slice(0, -3));
    const styles = files
      .filter((file) => file.endsWith(".css"))
      .map((file) => file.slice(0, -4));
    expect(
      scripts.filter((component) => !sharedStyleOwners.has(component)),
      `${domain} JavaScript/CSS pairs`,
    ).toEqual(styles);
    for (const component of scripts) {
      const source = await readWorkspaceFile(
        `src/${domain}/components/${component}.js`,
      );
      const registrations = Array.from(
        source.matchAll(registrationPattern),
        (match) => match[1],
      );
      expect(registrations, `${component}.js registration`).toEqual([
        component,
      ]);
    }
  }
});

for (const [script, stylesheet] of [
  ["fig.js", "fig.css"],
  ["fig.js", "components.css"],
  ["fig-layer.js", "fig-layer.css"],
]) {
  test(`dist/${script} and dist/${stylesheet} provide collapsible layers`, async ({ page }) => {
    await page.goto("/tests/figui/registration-fixture.html");
    await page.addStyleTag({ url: `/dist/${stylesheet}` });
    await page.addScriptTag({ type: "module", url: `/dist/${script}` });
    await page.evaluate(() => {
      document.body.innerHTML = `
        <fig-layer-tree aria-label="Layers">
          <fig-layer>
            <div class="fig-layer-row">Parent</div>
            <fig-layer><div class="fig-layer-row">Child</div></fig-layer>
          </fig-layer>
        </fig-layer-tree>`;
    });
    await expect(page.getByRole("tree", { name: "Layers" })).toHaveCSS("display", "block");
    const child = page.locator("fig-layer > fig-layer");
    await expect(child).toHaveCSS("display", "none");
    await page.getByRole("button", { name: "Expand layer" }).press("Enter");
    await expect(child).toBeVisible();
    await expect(child.locator(".fig-layer-row")).toHaveCSS("display", "flex");
  });
}

test("npm manifest publishes DOM, React, and module declarations", async () => {
  const manifest = JSON.parse(await readWorkspaceFile("package.json"));
  expect(manifest.devDependencies).not.toHaveProperty("@rogieking/figui3-extended");
  expect(manifest.types).toBe("types/index.d.ts");
  expect(manifest.files).toContain("types/");
  expect(manifest.exports["."].types).toBe("./types/index.d.ts");
  expect(manifest.exports["./react"].types).toBe("./types/react.d.ts");
  expect(manifest.exports["./fig-color.js"].types).toBe(
    "./types/fig-color.d.ts",
  );
  expect(manifest.exports["./extended-runtime.js"]).toBe(
    "./dist/extended-runtime.js",
  );
  expect(manifest.exports["./src/extended-runtime.js"]).toBe(
    "./src/core/entrypoints/extended-runtime.js",
  );
  expect(manifest.exports["./fig-input-slider.js"]).toBeUndefined();
  expect(manifest.exports["./propskit.js"].types).toBe(
    "./types/propskit.d.ts",
  );
  expect(manifest.exports["./icons.css"]).toBe("./dist/icons.css");
  expect(manifest.exports["./src/icons.css"]).toBe("./icons.css");
  expect(manifest.exports["./src/fig-layer.js"]).toBe(
    "./src/core/entrypoints/fig-layer.js",
  );
  expect(manifest.exports["./src/fig-input-rotate.js"]).toBeUndefined();
  expect(manifest.exports["./src/fig-input-slider.js"]).toBeUndefined();
  expect(manifest.exports["./src/fig-property.js"]).toBe(
    "./src/core/entrypoints/fig-property.js",
  );
  expect(manifest.exports["./src/fig-property.css"]).toBe(
    "./src/core/entrypoints/fig-property.css",
  );
  expect(manifest.files).toContain("icons.css");
  expect(manifest.files).toContain("icons/manifest.js");
  expect(manifest.files).toContain("icons/manifest.d.ts");
  expect(manifest.files).toContain("src/");
  expect(manifest.files).toContain("propskit.js");
  expect(manifest.files).not.toContain("fig-property.js");
  expect(manifest.files).not.toContain("fig-input-slider.css");
});

test("core registrations all have shared component contracts", async () => {
  const sources = await Promise.all(
    (await sourceFiles(["src/core"])).map(readWorkspaceFile),
  );
  const registered = new Set<string>();
  for (const source of sources) {
    for (const match of source.matchAll(registrationPattern)) {
      registered.add(match[1]);
    }
  }

  expect(componentContracts.map((contract) => contract.tag).sort()).toEqual(
    [...registered].sort(),
  );
});
