using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [(name = "compat", worker = (
    modules = [
      (name = "cloudflare-runner.mjs", esModule = embed "cloudflare-runner.mjs"),
      (name = "tests.js", esModule = embed "tests.js"),
      (name = "compat-data.js", esModule = embed "compat-data.js"),
      (name = "common-runner.js", esModule = embed "common-runner.js"),
    ],
  ))],
);
