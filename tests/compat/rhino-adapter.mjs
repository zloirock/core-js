const classpath = argv._.join(path.delimiter);

await $`java -cp ${ classpath } org.mozilla.javascript.tools.shell.Main -require tests/compat/rhino-runner.js`;
