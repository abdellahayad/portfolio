const test = require("node:test");
const assert = require("node:assert");
const run = require("../js/shell.js");
const projects = [{ name: "cub3D", repo: "cub3d-1337", tech: ["C"], text: "A maze." }];

test("minishell commands", () => {
  assert.equal(run("  ls ", projects).text, "cub3D");
  assert.match(run("cat CUB3D", projects).text, /A maze/);
  assert.equal(run("open cub3d", projects).url, "https://github.com/abdellahayad/cub3d-1337");
  assert.match(run("cat nope", projects).text, /nope: No such project/);
  assert.match(run("open", projects).text, /missing project name/);
  assert.match(run("vim", projects).text, /command not found/);
  assert.equal(run("", projects).text, "");
});
