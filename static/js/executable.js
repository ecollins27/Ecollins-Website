import { getQuickJS } from "quickjs-emscripten"

const QuickJS = await getQuickJS()
const vm = QuickJS.newContext()

const writeHandle = context.newFunction("write", (...args) => {
    const value = context.dump(args[0]);
    document.getElementById("content").textContent = value;
});

context.setProp(context.global, "__write", writeHandle);
writeHandle.dispose();

vm.dispose()