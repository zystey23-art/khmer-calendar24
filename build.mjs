import * as esbuild from "esbuild";
await esbuild.build({ entryPoints: ["src/renderer/app.js"], bundle: true, outfile: "src/renderer/bundle.js", format: "iife", target: "chrome120", minify: true, legalComments: "none", loader: { ".json": "json" } });
console.log("bundled");
