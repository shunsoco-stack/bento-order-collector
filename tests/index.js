function load(path) {
  return import(path);
}

await load("./dates.test.js");
await load("./orders.test.js");
await load("./seed.test.js");
await load("./persistence.test.js");
await load("./exports.test.js");
